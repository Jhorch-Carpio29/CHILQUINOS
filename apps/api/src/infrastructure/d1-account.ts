import type { AccountInput } from "@chaski/contracts";
import type { AccountRecord, AccountRepository } from "../application/use-cases/account";

export class D1AccountRepository implements AccountRepository {
  constructor(private readonly db: D1Database) {}

  async get(userId: string): Promise<AccountRecord | null> {
    return this.db
      .prepare(
        `SELECT u.name, u.bio, u.community, u.avatar_key AS avatarKey, m.status AS mentorStatus
         FROM users u LEFT JOIN mentors m ON m.user_id = u.id WHERE u.id = ?`,
      )
      .bind(userId)
      .first<AccountRecord>();
  }

  async update(userId: string, i: AccountInput) {
    await this.db
      .prepare("UPDATE users SET name = ?, bio = ?, community = ? WHERE id = ?")
      .bind(i.name, i.bio, i.community, userId)
      .run();
  }

  async setAvatarKey(userId: string, key: string | null) {
    await this.db.prepare("UPDATE users SET avatar_key = ? WHERE id = ?").bind(key, userId).run();
  }

  async sendMentorToReview(userId: string) {
    await this.db
      .prepare("UPDATE mentors SET status = 'pendiente' WHERE user_id = ? AND status IN ('aprobado','pausado')")
      .bind(userId)
      .run();
  }
}
