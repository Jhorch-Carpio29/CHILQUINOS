import type { Role, SitePost, SitePostInput } from "@chaski/contracts";
import { notFound } from "../../domain/errors";
import type { AuditLog, Clock, Hasher } from "../ports";

export interface PostRepository {
  list(): Promise<SitePost[]>;
  get(id: string): Promise<SitePost | null>;
  save(post: SitePost): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Comunicados y preguntas frecuentes que el administrador publica en el sitio. */
export class ContentService {
  constructor(
    private readonly repo: PostRepository,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  /** Lo que puede ver esta persona: solo lo publicado y dirigido a ella. */
  async visibleTo(roles: readonly Role[]): Promise<{ items: SitePost[] }> {
    const audiences = ["todos", ...(roles.includes("joven") ? ["estudiantes"] : []), ...(roles.includes("mentor") ? ["mentores"] : [])];
    return { items: (await this.repo.list()).filter((p) => p.active && audiences.includes(p.audience)) };
  }

  async all(): Promise<{ items: SitePost[] }> {
    return { items: await this.repo.list() };
  }

  async create(actorId: string, input: SitePostInput) {
    const post: SitePost = { ...input, id: this.hasher.id(), createdAt: this.clock.now().toISOString() };
    await this.repo.save(post);
    await this.audit.record({ actorId, action: "create", entity: "post", entityId: post.id });
    return post;
  }

  async update(actorId: string, id: string, input: SitePostInput) {
    const current = await this.repo.get(id);
    if (!current) throw notFound("Publicación no encontrada");
    const post: SitePost = { ...input, id, createdAt: current.createdAt };
    await this.repo.save(post);
    await this.audit.record({ actorId, action: "update", entity: "post", entityId: id });
    return post;
  }

  async remove(actorId: string, id: string) {
    if (!(await this.repo.get(id))) return;
    await this.repo.remove(id);
    await this.audit.record({ actorId, action: "delete", entity: "post", entityId: id });
  }
}
