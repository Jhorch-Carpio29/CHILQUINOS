import type { Opportunity, OpportunityInput, OpportunityQuery } from "@chaski/contracts";
import type { AuditLog, Clock, Hasher } from "../ports";
import { DomainError, notFound } from "../../domain/errors";
import { statusFor } from "../../domain/milestones";

export interface OpportunityRow extends Omit<Opportunity, "status"> {}

export interface CatalogRepository {
  search(query: OpportunityQuery, now: Date): Promise<OpportunityRow[]>;
  get(id: string): Promise<OpportunityRow | null>;
  insert(row: OpportunityRow): Promise<void>;
  update(row: OpportunityRow): Promise<void>;
  remove(id: string): Promise<void>;
}

function assertDates({ opensAt, closesAt }: OpportunityInput) {
  if (opensAt && closesAt && closesAt < opensAt) {
    throw new DomainError("BAD_DATES", "La fecha de cierre no puede ser anterior a la de apertura", 400);
  }
}

export class CatalogService {
  constructor(
    private readonly repo: CatalogRepository,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  private withStatus(row: OpportunityRow): Opportunity {
    return { ...row, status: statusFor(row.closesAt, this.clock.now()) };
  }

  async list(query: OpportunityQuery) {
    const rows = await this.repo.search(query, this.clock.now());
    const items = rows.map((r) => this.withStatus(r));
    return { items, total: items.length };
  }

  async get(id: string) {
    const row = await this.repo.get(id);
    if (!row) throw notFound("Convocatoria no encontrada");
    return this.withStatus(row);
  }

  async create(actorId: string, input: OpportunityInput) {
    assertDates(input);
    const row: OpportunityRow = {
      id: this.hasher.id(),
      ...input,
      institutionName: null,
      imageUrl: null,
      verifiedAt: this.clock.now().toISOString(),
    };
    await this.repo.insert(row);
    await this.audit.record({ actorId, action: "create", entity: "opportunity", entityId: row.id });
    return this.get(row.id);
  }

  async update(actorId: string, id: string, input: OpportunityInput) {
    assertDates(input);
    const current = await this.repo.get(id);
    if (!current) throw notFound("Convocatoria no encontrada");
    await this.repo.update({
      ...current,
      ...input,
      verifiedAt: this.clock.now().toISOString(),
    });
    await this.audit.record({ actorId, action: "update", entity: "opportunity", entityId: id });
    return this.get(id);
  }

  async remove(actorId: string, id: string) {
    await this.repo.remove(id);
    await this.audit.record({ actorId, action: "delete", entity: "opportunity", entityId: id });
  }
}
