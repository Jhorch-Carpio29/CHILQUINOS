import type { Question, QuestionList, QuestionTarget } from "@chaski/contracts";
import { forbidden, notFound } from "../../domain/errors";
import { can } from "../../domain/permissions";
import type { Clock, Hasher, Mailer, UserRecord } from "../ports";
import type { CourseRepository } from "./courses";
import type { MentorRepository } from "./mentors";

export interface QuestionRecord {
  id: string;
  target: QuestionTarget;
  targetId: string;
  targetTitle: string;
  userId: string;
  userName: string | null;
  body: string;
  answer: string | null;
  createdAt: string;
}

export interface QuestionRepository {
  list(target: QuestionTarget, targetId: string): Promise<QuestionRecord[]>;
  /** Sin respuesta: de un mentor concreto, o todas. */
  pending(mentorId?: string): Promise<QuestionRecord[]>;
  get(id: string): Promise<QuestionRecord | null>;
  add(q: { id: string; target: QuestionTarget; targetId: string; userId: string; body: string; createdAt: string }): Promise<void>;
  answer(id: string, answer: string, at: string): Promise<void>;
  remove(id: string): Promise<void>;
}

interface Place {
  /** Quién responde: el mentor o administración. */
  answers: boolean;
  /** Quién puede borrar además de quien preguntó. */
  moderates: boolean;
  path: string;
}

/** Preguntas públicas. Solo se muestran a todos una vez respondidas: responder es moderar. */
export class QuestionService {
  constructor(
    private readonly repo: QuestionRepository,
    private readonly mentors: MentorRepository,
    private readonly courses: Pick<CourseRepository, "get">,
    private readonly users: { findById(id: string): Promise<UserRecord | null> },
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly mailer: Mailer,
    private readonly appOrigin: string,
  ) {}

  async list(target: QuestionTarget, targetId: string, viewer: UserRecord | null): Promise<QuestionList> {
    const place = await this.place(target, targetId, viewer);
    const items = (await this.repo.list(target, targetId))
      .filter((q) => q.answer !== null || place.answers || place.moderates || q.userId === viewer?.id)
      .map((q) => this.present(q, viewer));
    return { items, canAnswer: place.answers };
  }

  async ask(target: QuestionTarget, targetId: string, viewer: UserRecord, body: string) {
    await this.place(target, targetId, viewer);
    await this.repo.add({ id: this.hasher.id(), target, targetId, userId: viewer.id, body, createdAt: this.clock.now().toISOString() });
    return this.list(target, targetId, viewer);
  }

  async answer(id: string, viewer: UserRecord, text: string) {
    const q = await this.find(id);
    const place = await this.place(q.target, q.targetId, viewer);
    if (!place.answers) throw forbidden();
    const first = q.answer === null;
    await this.repo.answer(id, text, this.clock.now().toISOString());
    // Solo la primera vez: corregir una respuesta no vuelve a enviar correo.
    if (first) await this.notify(q.userId, place.path);
  }

  async remove(id: string, viewer: UserRecord) {
    const q = await this.find(id);
    const place = await this.place(q.target, q.targetId, viewer);
    if (q.userId !== viewer.id && !place.answers && !place.moderates) throw forbidden();
    await this.repo.remove(id);
  }

  /** Lo que espera respuesta de quien mira. */
  async pending(viewer: UserRecord) {
    let rows: QuestionRecord[] = [];
    if (can(viewer.roles, "courses:write")) {
      rows = await this.repo.pending();
      // Las preguntas a un mentor las responde él, no administración.
      rows = rows.filter((q) => q.target === "curso");
    } else {
      const mentor = await this.mentors.getByUser(viewer.id);
      if (mentor) rows = await this.repo.pending(mentor.id);
    }
    return { items: rows.map((q) => this.present(q, viewer)) };
  }

  private present(q: QuestionRecord, viewer: UserRecord | null): Question {
    return {
      id: q.id,
      target: q.target,
      targetId: q.targetId,
      targetTitle: q.targetTitle,
      body: q.body,
      answer: q.answer,
      askedBy: q.userName?.trim().split(/\s+/)[0] || "Alguien",
      createdAt: q.createdAt,
      mine: q.userId === viewer?.id,
    };
  }

  private async place(target: QuestionTarget, targetId: string, viewer: UserRecord | null): Promise<Place> {
    if (target === "curso") {
      const course = await this.courses.get(targetId);
      const manager = !!viewer && can(viewer.roles, "courses:write");
      if (!course || (!course.published && !manager)) throw notFound("Curso no encontrado");
      return { answers: manager, moderates: manager, path: `/cursos/${targetId}` };
    }
    const mentor = await this.mentors.get(targetId);
    const owner = !!viewer && mentor?.userId === viewer.id;
    const staff = !!viewer && can(viewer.roles, "mentor:moderate");
    if (!mentor || (mentor.status !== "aprobado" && !owner && !staff)) throw notFound("Mentor no encontrado");
    return { answers: owner, moderates: staff, path: `/mentores/${targetId}` };
  }

  private async find(id: string) {
    const q = await this.repo.get(id);
    if (!q) throw notFound("Pregunta no encontrada");
    return q;
  }

  private async notify(userId: string, path: string) {
    try {
      const user = await this.users.findById(userId);
      if (user) await this.mailer.send(user.email, "Respondieron tu pregunta en Chaski", `<p>Ya hay respuesta para tu pregunta.</p><p><a href="${this.appOrigin}${path}">Ver la respuesta</a></p>`);
    } catch (error) {
      console.error("No se pudo avisar la respuesta", error);
    }
  }
}
