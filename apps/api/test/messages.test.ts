import { describe, expect, it } from "vitest";
import { courseInputSchema } from "@chaski/contracts";
import { ConversationService, type ConversationRecord, type ConversationRepository, type MessageRecord } from "../src/application/use-cases/conversations";
import { QuestionService, type QuestionRecord, type QuestionRepository } from "../src/application/use-cases/questions";
import type { MentorRepository } from "../src/application/use-cases/mentors";
import type { ProfileRepository } from "../src/application/use-cases/profile";
import type { Hasher, UserRecord } from "../src/application/ports";

const user = (id: string, roles: UserRecord["roles"]): UserRecord => ({ id, email: `${id}@x.pe`, name: `${id} Quispe`, roles, createdAt: "" });
const admin = user("admin", ["admin"]);
const mentorUser = user("rosa", ["mentor"]);
const adult = user("ana", ["joven"]);
const minor = user("luis", ["joven"]);
const other = user("otro", ["joven"]);

function setup() {
  let n = 0;
  let t = 0;
  const hasher: Hasher = { sha256: async (v) => v, randomToken: () => "t", randomDigits: () => "1", id: () => `id${++n}` };
  const clock = { now: () => new Date(Date.UTC(2026, 11, 8, 12, 0, ++t)) };
  const mails: string[] = [];
  const mailer = { sendOtp: async () => {}, send: async (to: string) => void mails.push(to) };
  const mentors = {
    get: async (id: string) => (id === "m1" ? { id, userId: "rosa", status: "aprobado" } : null),
    getByUser: async (id: string) => (id === "rosa" ? { id: "m1", userId: "rosa", status: "aprobado" } : null),
  } as unknown as MentorRepository;
  const profiles = { get: async (id: string) => ({ birthYear: id === "luis" ? 2011 : 2000, guardianConsentAt: null }) } as unknown as ProfileRepository;
  const users = { findById: async (id: string) => user(id, ["joven"]) };

  const convs = new Map<string, { id: string; studentId: string; closedBy: string | null; reportReason: string | null; read: [string, string] }>();
  const sent: MessageRecord[] = [];
  const row = (id: string): ConversationRecord => {
    const c = convs.get(id)!;
    const mine = sent.filter((m) => m.conversationId === id);
    return {
      id, mentorId: "m1", mentorUserId: "rosa", mentorName: "Rosa", mentorPhotoKey: null, studentId: c.studentId, studentName: "Ana",
      lastMessage: mine.at(-1)?.body ?? "", lastAt: mine.at(-1)?.createdAt ?? "", closedBy: c.closedBy, reportReason: c.reportReason,
      unreadStudent: mine.filter((m) => m.senderId !== c.studentId && m.createdAt > c.read[0]).length,
      unreadMentor: mine.filter((m) => m.senderId === c.studentId && m.createdAt > c.read[1]).length,
    };
  };
  const convRepo: ConversationRepository = {
    findId: async (_m, s) => [...convs.values()].find((c) => c.studentId === s)?.id ?? null,
    create: async (c) => void convs.set(c.id, { id: c.id, studentId: c.studentId, closedBy: null, reportReason: null, read: ["", ""] }),
    get: async (id) => (convs.has(id) ? row(id) : null),
    listFor: async (u) => [...convs.keys()].map(row).filter((c) => c.studentId === u || c.mentorUserId === u),
    reported: async () => [...convs.keys()].map(row).filter((c) => c.reportReason),
    messages: async (id) => sent.filter((m) => m.conversationId === id),
    addMessage: async (m) => void sent.push(m),
    markRead: async (id, asMentor, at) => void (convs.get(id)!.read[asMentor ? 1 : 0] = at),
    setClosed: async (id, u) => void (convs.get(id)!.closedBy = u),
    setReport: async (id, r) => void (convs.get(id)!.reportReason = r),
  };

  const asked: QuestionRecord[] = [];
  const questionRepo: QuestionRepository = {
    list: async (target, id) => asked.filter((q) => q.target === target && q.targetId === id),
    pending: async (m) => asked.filter((q) => !q.answer && (!m || q.targetId === m)),
    get: async (id) => asked.find((q) => q.id === id) ?? null,
    add: async (q) => void asked.push({ ...q, targetTitle: "", userName: `${q.userId} Quispe`, answer: null }),
    answer: async (id, a) => void (asked.find((q) => q.id === id)!.answer = a),
    remove: async (id) => void asked.splice(asked.findIndex((q) => q.id === id), 1),
  };
  const courses = { get: async (id: string) => (id === "c1" ? ({ id, published: true } as never) : null) };
  return {
    chat: new ConversationService(convRepo, mentors, profiles, users, clock, hasher, { record: async () => {} }, mailer, "https://x"),
    questions: new QuestionService(questionRepo, mentors, courses, users, clock, hasher, mailer, "https://x"),
    mails,
  };
}

describe("mensajes privados", () => {
  it("un menor sin autorización no puede escribir a un mentor", async () => {
    const { chat } = setup();
    await expect(chat.start("m1", minor, "Hola")).rejects.toMatchObject({ code: "CONTACT_BLOCKED" });
  });

  it("solo los dos participantes leen; el equipo, únicamente si hay un reporte", async () => {
    const { chat } = setup();
    const { id } = await chat.start("m1", adult, "Hola, ¿cómo ingresaste?");
    await expect(chat.open(id, other)).rejects.toMatchObject({ status: 404 });
    await expect(chat.open(id, admin)).rejects.toMatchObject({ status: 404 });
    expect((await chat.open(id, mentorUser)).messages).toHaveLength(1);
    await chat.report(id, adult, "Me pidió dinero por ayudar");
    expect((await chat.open(id, admin)).messages).toHaveLength(1);
  });

  it("cuenta lo no leído, avisa una vez por correo y respeta el cierre", async () => {
    const { chat, mails } = setup();
    const { id } = await chat.start("m1", adult, "Hola");
    await chat.send(id, adult, "¿Sigues ahí?");
    expect(mails).toEqual(["rosa@x.pe"]);
    expect(await chat.unread("rosa")).toBe(2);
    await chat.open(id, mentorUser);
    expect(await chat.unread("rosa")).toBe(0);
    await chat.setClosed(id, mentorUser, true);
    await expect(chat.send(id, adult, "Hola")).rejects.toMatchObject({ code: "CONVERSATION_CLOSED" });
    await expect(chat.setClosed(id, adult, false)).rejects.toMatchObject({ status: 409 });
  });
});

describe("preguntas públicas", () => {
  it("se ven a todos solo cuando el mentor responde", async () => {
    const { questions, mails } = setup();
    await questions.ask("mentor", "m1", minor, "¿Cuánto cuesta vivir en Ayacucho?");
    expect((await questions.list("mentor", "m1", null)).items).toEqual([]);
    expect((await questions.list("mentor", "m1", minor)).items).toHaveLength(1);
    const [q] = (await questions.pending(mentorUser)).items;
    await expect(questions.answer(q!.id, other, "No sé")).rejects.toMatchObject({ status: 403 });
    await questions.answer(q!.id, mentorUser, "Unos 600 soles al mes.");
    const [shown] = (await questions.list("mentor", "m1", null)).items;
    expect([shown!.askedBy, shown!.answer]).toEqual(["luis", "Unos 600 soles al mes."]);
    expect(mails).toEqual(["luis@x.pe"]);
  });

  it("las de un curso las responde administración", async () => {
    const { questions } = setup();
    await questions.ask("curso", "c1", adult, "¿Se puede entrar tarde?");
    const [q] = (await questions.pending(admin)).items;
    await expect(questions.answer(q!.id, mentorUser, "Sí")).rejects.toMatchObject({ status: 403 });
    await questions.answer(q!.id, admin, "Sí, cuando quieras.");
    expect((await questions.list("curso", "c1", null)).items).toHaveLength(1);
  });
});

describe("precio", () => {
  it("un cero se entiende como gratis", () => {
    const price = courseInputSchema.shape.price;
    expect(["0", "S/ 0", "Gratis", "0.00", "S/ 50"].map((v) => price.parse(v))).toEqual(["", "", "", "", "S/ 50"]);
  });
});
