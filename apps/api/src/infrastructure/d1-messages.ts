import type { QuestionTarget } from "@chaski/contracts";
import type { ConversationRecord, ConversationRepository, MessageRecord } from "../application/use-cases/conversations";
import type { QuestionRecord, QuestionRepository } from "../application/use-cases/questions";

const CONVERSATION = `SELECT c.id, c.mentor_id AS mentorId, m.user_id AS mentorUserId, m.display_name AS mentorName, mu.avatar_key AS mentorPhotoKey,
  c.student_id AS studentId, su.name AS studentName, c.last_at AS lastAt, c.closed_by AS closedBy, c.report_reason AS reportReason,
  COALESCE((SELECT body FROM messages x WHERE x.conversation_id = c.id ORDER BY x.created_at DESC LIMIT 1), '') AS lastMessage,
  (SELECT COUNT(*) FROM messages x WHERE x.conversation_id = c.id AND x.sender_id <> c.student_id AND x.created_at > c.student_read_at) AS unreadStudent,
  (SELECT COUNT(*) FROM messages x WHERE x.conversation_id = c.id AND x.sender_id = c.student_id AND x.created_at > c.mentor_read_at) AS unreadMentor
  FROM conversations c
  JOIN mentors m ON m.id = c.mentor_id
  JOIN users mu ON mu.id = m.user_id
  JOIN users su ON su.id = c.student_id`;

export class D1ConversationRepository implements ConversationRepository {
  constructor(private readonly db: D1Database) {}

  async findId(mentorId: string, studentId: string) {
    const row = await this.db.prepare("SELECT id FROM conversations WHERE mentor_id = ? AND student_id = ?").bind(mentorId, studentId).first<{ id: string }>();
    return row?.id ?? null;
  }
  async create(c: { id: string; mentorId: string; studentId: string; at: string }) {
    await this.db
      .prepare("INSERT OR IGNORE INTO conversations (id, mentor_id, student_id, created_at, last_at) VALUES (?,?,?,?,?)")
      .bind(c.id, c.mentorId, c.studentId, c.at, c.at)
      .run();
  }
  async get(id: string) {
    return this.db.prepare(`${CONVERSATION} WHERE c.id = ?`).bind(id).first<ConversationRecord>();
  }
  async listFor(userId: string) {
    return (await this.db.prepare(`${CONVERSATION} WHERE c.student_id = ?1 OR m.user_id = ?1 ORDER BY c.last_at DESC LIMIT 100`).bind(userId).all<ConversationRecord>()).results;
  }
  async reported() {
    return (await this.db.prepare(`${CONVERSATION} WHERE c.report_reason IS NOT NULL ORDER BY c.last_at DESC LIMIT 100`).all<ConversationRecord>()).results;
  }
  async messages(id: string) {
    const rows = await this.db
      .prepare("SELECT id, conversation_id AS conversationId, sender_id AS senderId, body, created_at AS createdAt FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 200")
      .bind(id)
      .all<MessageRecord>();
    return rows.results.reverse();
  }
  async addMessage(m: MessageRecord) {
    await this.db.batch([
      this.db.prepare("INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?,?,?,?,?)").bind(m.id, m.conversationId, m.senderId, m.body, m.createdAt),
      this.db.prepare("UPDATE conversations SET last_at = ? WHERE id = ?").bind(m.createdAt, m.conversationId),
    ]);
  }
  async markRead(id: string, asMentor: boolean, at: string) {
    const column = asMentor ? "mentor_read_at" : "student_read_at";
    await this.db.prepare(`UPDATE conversations SET ${column} = ? WHERE id = ?`).bind(at, id).run();
  }
  async setClosed(id: string, userId: string | null) {
    await this.db.prepare("UPDATE conversations SET closed_by = ? WHERE id = ?").bind(userId, id).run();
  }
  async setReport(id: string, reason: string | null) {
    await this.db.prepare("UPDATE conversations SET report_reason = ? WHERE id = ?").bind(reason, id).run();
  }
}

const QUESTION = `SELECT q.id, q.target, q.target_id AS targetId, q.user_id AS userId, u.name AS userName, q.body, q.answer, q.created_at AS createdAt,
  COALESCE(CASE q.target WHEN 'curso' THEN (SELECT title FROM courses WHERE id = q.target_id)
    ELSE (SELECT display_name FROM mentors WHERE id = q.target_id) END, '') AS targetTitle
  FROM questions q JOIN users u ON u.id = q.user_id`;

export class D1QuestionRepository implements QuestionRepository {
  constructor(private readonly db: D1Database) {}

  async list(target: QuestionTarget, targetId: string) {
    return (await this.db.prepare(`${QUESTION} WHERE q.target = ? AND q.target_id = ? ORDER BY q.created_at DESC LIMIT 100`).bind(target, targetId).all<QuestionRecord>()).results;
  }
  async pending(mentorId?: string) {
    const stmt = mentorId
      ? this.db.prepare(`${QUESTION} WHERE q.answer IS NULL AND q.target = 'mentor' AND q.target_id = ? ORDER BY q.created_at LIMIT 100`).bind(mentorId)
      : this.db.prepare(`${QUESTION} WHERE q.answer IS NULL ORDER BY q.created_at LIMIT 100`);
    return (await stmt.all<QuestionRecord>()).results;
  }
  async get(id: string) {
    return this.db.prepare(`${QUESTION} WHERE q.id = ?`).bind(id).first<QuestionRecord>();
  }
  async add(q: { id: string; target: QuestionTarget; targetId: string; userId: string; body: string; createdAt: string }) {
    await this.db
      .prepare("INSERT INTO questions (id, target, target_id, user_id, body, created_at) VALUES (?,?,?,?,?,?)")
      .bind(q.id, q.target, q.targetId, q.userId, q.body, q.createdAt)
      .run();
  }
  async answer(id: string, answer: string, at: string) {
    await this.db.prepare("UPDATE questions SET answer = ?, answered_at = ? WHERE id = ?").bind(answer, at, id).run();
  }
  async remove(id: string) {
    await this.db.prepare("DELETE FROM questions WHERE id = ?").bind(id).run();
  }
}
