import type { Context } from "hono";
import type { AccountService } from "../../application/use-cases/account";
import type { AuthService } from "../../application/use-cases/auth";
import type { CatalogService } from "../../application/use-cases/catalog";
import type { ChatService } from "../../application/use-cases/chat";
import type { FollowService } from "../../application/use-cases/follows";
import type { MentorService } from "../../application/use-cases/mentors";
import type { MentorDocumentService } from "../../application/use-cases/mentor-documents";
import type { ProfileService } from "../../application/use-cases/profile";
import type { CoverService } from "../../application/use-cases/covers";
import type { InstitutionService } from "../../application/use-cases/institutions";
import type { SiteService } from "../../application/use-cases/site";
import type { GalleryService } from "../../application/use-cases/gallery";
import type { CourseService } from "../../application/use-cases/courses";
import type { ConversationService } from "../../application/use-cases/conversations";
import type { QuestionService } from "../../application/use-cases/questions";
import type { ContentService } from "../../application/use-cases/content";
import type { AuditLog, AuditReader, BotVerifier, RateLimiter, StatsReader, UserRecord, UserRepository } from "../../application/ports";
import { forbidden, unauthorized } from "../../domain/errors";
import { can, type Permission } from "../../domain/permissions";

export interface Services {
  auth: AuthService;
  accounts: AccountService;
  covers: CoverService;
  activity: AuditReader;
  institutions: InstitutionService;
  stats: StatsReader;
  site: SiteService;
  gallery: GalleryService;
  courses: CourseService;
  conversations: ConversationService;
  questions: QuestionService;
  content: ContentService;
  bots: BotVerifier;
  turnstileSiteKey: string | null;
  catalog: CatalogService;
  chat: ChatService;
  profiles: ProfileService;
  follows: FollowService;
  mentors: MentorService;
  documents: MentorDocumentService;
  users: UserRepository;
  limiter: RateLimiter;
  audit: AuditLog;
  secureCookies: boolean;
}

export type Env = { Variables: { user: UserRecord | null; s: Services } };

export function currentUser(c: Context<Env>): UserRecord {
  const user = c.get("user");
  if (!user) throw unauthorized();
  return user;
}

export const need = (permission: Permission) => async (c: Context<Env>, next: () => Promise<void>) => {
  if (!can(currentUser(c).roles, permission)) throw forbidden();
  await next();
};
