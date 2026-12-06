import type { Notification } from "@chaski/contracts";
import { milestoneFor } from "../../domain/milestones";
import type { Clock, Hasher, Mailer } from "../ports";

export interface DueFollow {
  userId: string;
  email: string;
  emailOptIn: boolean;
  opportunityId: string;
  title: string;
  closesAt: string;
}

export interface NotifyMessage {
  notificationId: string;
  to: string;
  title: string;
  opportunityId: string;
}

export interface FollowRepository {
  follow(userId: string, opportunityId: string): Promise<void>;
  unfollow(userId: string, opportunityId: string): Promise<void>;
  followedIds(userId: string): Promise<string[]>;
  followsClosingFrom(today: string): Promise<DueFollow[]>;
  /** false si ese aviso ya existía (clave única usuario+convocatoria+hito). */
  insertNotification(n: { id: string; userId: string; opportunityId: string; milestone: number; title: string }): Promise<boolean>;
  listNotifications(userId: string): Promise<Notification[]>;
  markRead(userId: string, notificationId: string, now: string): Promise<void>;
  markEmailed(notificationId: string, now: string): Promise<void>;
}

export interface NotifyQueue {
  send(message: NotifyMessage): Promise<unknown>;
}

export class FollowService {
  constructor(
    private readonly repo: FollowRepository,
    private readonly queue: NotifyQueue,
    private readonly mailer: Mailer,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly appOrigin: string,
  ) {}

  follow(userId: string, opportunityId: string) {
    return this.repo.follow(userId, opportunityId);
  }
  unfollow(userId: string, opportunityId: string) {
    return this.repo.unfollow(userId, opportunityId);
  }
  async followed(userId: string) {
    return { ids: await this.repo.followedIds(userId) };
  }
  async notifications(userId: string) {
    return { items: await this.repo.listNotifications(userId) };
  }
  markRead(userId: string, id: string) {
    return this.repo.markRead(userId, id, this.clock.now().toISOString());
  }

  /** Lo ejecuta el Cron diario. Es idempotente: repetirlo no duplica avisos. */
  async generateDueNotifications(): Promise<number> {
    const now = this.clock.now();
    let created = 0;
    for (const f of await this.repo.followsClosingFrom(now.toISOString().slice(0, 10))) {
      const milestone = milestoneFor(f.closesAt, now);
      if (milestone === null) continue;
      const id = this.hasher.id();
      const title = `${f.title}: ${milestone === 1 ? "cierra mañana" : `cierra en ${milestone} días`}`;
      const isNew = await this.repo.insertNotification({ id, userId: f.userId, opportunityId: f.opportunityId, milestone, title });
      if (!isNew) continue;
      created++;
      if (f.emailOptIn) await this.queue.send({ notificationId: id, to: f.email, title, opportunityId: f.opportunityId });
    }
    return created;
  }

  /** Consumidor de la cola: envía el correo de un aviso. */
  async deliver(m: NotifyMessage) {
    const link = `${this.appOrigin}/convocatorias/${m.opportunityId}`;
    const safeTitle = m.title.replace(/[<>&"]/g, "");
    await this.mailer.send(m.to, safeTitle, `<p>${safeTitle}</p><p><a href="${link}">Ver en Chaski</a></p>`);
    await this.repo.markEmailed(m.notificationId, this.clock.now().toISOString());
  }
}
