import type { Institution, InstitutionInput } from "@chaski/contracts";
import { notFound } from "../../domain/errors";
import type { AuditLog, Hasher } from "../ports";

export interface InstitutionRepository {
  list(): Promise<Institution[]>;
  get(id: string): Promise<Institution | null>;
  upsert(institution: Institution): Promise<void>;
  remove(id: string): Promise<void>;
}

export class InstitutionService {
  constructor(
    private readonly repo: InstitutionRepository,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  async list() {
    const items = await this.repo.list();
    return { items, total: items.length };
  }

  create(actorId: string, input: InstitutionInput) {
    return this.save(actorId, "create", { id: this.hasher.id(), ...input });
  }

  async update(actorId: string, id: string, input: InstitutionInput) {
    if (!(await this.repo.get(id))) throw notFound("Institución no encontrada");
    return this.save(actorId, "update", { id, ...input });
  }

  async remove(actorId: string, id: string) {
    await this.repo.remove(id);
    await this.audit.record({ actorId, action: "delete", entity: "institution", entityId: id });
  }

  private async save(actorId: string, action: string, institution: Institution) {
    await this.repo.upsert(institution);
    await this.audit.record({ actorId, action, entity: "institution", entityId: institution.id });
    return institution;
  }
}
