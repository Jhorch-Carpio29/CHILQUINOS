import { z } from "zod";

const webUrl = z.url({ protocol: /^https?$/ });

/* ───────── Roles ───────── */
export const ROLES = ["joven", "tutor", "mentor", "curador", "moderador", "admin"] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;

/* ───────── Errores ───────── */
export const apiErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/* ───────── Auth ───────── */
export const requestOtpSchema = z.object({ email: z.email().max(254) });
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;

export const verifyOtpSchema = z.object({
  email: z.email().max(254),
  code: z.string().regex(/^\d{6}$/, "El código tiene 6 dígitos"),
});
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const passwordSchema = z.string().min(8, "La contraseña necesita al menos 8 caracteres").max(128);

/** Crear la cuenta o poner una contraseña nueva: el código demuestra que el correo es tuyo. */
export const registerSchema = verifyOtpSchema.extend({
  password: passwordSchema,
  name: z.string().trim().min(2).max(80).optional(),
  /** Tipo de cuenta que elige una persona nueva. No cambia los roles de cuentas existentes. */
  as: z.enum(["joven", "mentor"]).optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({ email: z.email().max(254), password: z.string().min(1).max(128) });
export type LoginInput = z.infer<typeof loginSchema>;

export const userSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string().nullable(),
  roles: z.array(roleSchema),
  createdAt: z.string(),
});
export type User = z.infer<typeof userSchema>;

export const sessionResponseSchema = z.object({ user: userSchema.nullable() });
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

/* ───────── Cuenta propia ───────── */
export const accountInputSchema = z.object({
  name: z.string().trim().min(2).max(80).nullable(),
  bio: z.string().max(500).nullable(),
  community: z.string().max(80).nullable(),
});
export type AccountInput = z.infer<typeof accountInputSchema>;
export const accountSchema = accountInputSchema.extend({
  avatarUrl: z.string().nullable(),
  photosEnabled: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;

/** Fila del panel de usuarios. */
export type AdminUser = User & { avatarUrl: string | null; blocked: boolean };

/* ───────── Portada ───────── */
export const photoCaptionSchema = z.object({ caption: z.string().max(120).nullable() });
export const photoOrderSchema = z.object({ ids: z.array(z.string()).max(20) });
export const PHOTO_PLACES = ["portada", "ingreso", "logo"] as const;
export const photoPlaceSchema = z.enum(PHOTO_PLACES);
export type PhotoPlace = z.infer<typeof photoPlaceSchema>;

export interface SitePhoto {
  id: string;
  url: string;
  caption: string | null;
}

/* ───────── Catálogo ───────── */
export const OPPORTUNITY_KINDS = ["beca", "admision", "curso", "programa"] as const;
export const opportunityKindSchema = z.enum(OPPORTUNITY_KINDS);
export type OpportunityKind = z.infer<typeof opportunityKindSchema>;

export const institutionSchema = z.object({
  id: z.string(),
  name: z.string().min(2).max(160),
  type: z.enum(["universidad", "instituto", "cetpro", "entidad", "otro"]),
  city: z.string().max(80),
  website: webUrl.nullable(),
  description: z.string().max(2000).nullable(),
});
export type Institution = z.infer<typeof institutionSchema>;
export const institutionInputSchema = institutionSchema.omit({ id: true });
export type InstitutionInput = z.infer<typeof institutionInputSchema>;

export const opportunitySchema = z.object({
  id: z.string(),
  kind: opportunityKindSchema,
  title: z.string().min(3).max(200),
  summary: z.string().max(2000),
  requirements: z.string().max(4000).nullable(),
  institutionId: z.string().nullable(),
  institutionName: z.string().nullable(),
  city: z.string().max(80).nullable(),
  costPenPerMonth: z.number().int().nonnegative().nullable(),
  opensAt: z.string().nullable(),
  closesAt: z.string().nullable(),
  sourceUrl: webUrl,
  verifiedAt: z.string(),
  status: z.enum(["vigente", "cerrada"]),
  /** Afiche o foto (ruta del API). Se sube aparte. */
  imageUrl: z.string().nullable(),
});
export type Opportunity = z.infer<typeof opportunitySchema>;

export const opportunityInputSchema = z.object({
  kind: opportunityKindSchema,
  title: z.string().min(3).max(200),
  summary: z.string().max(2000),
  requirements: z.string().max(4000).nullable(),
  institutionId: z.string().nullable(),
  city: z.string().max(80).nullable(),
  costPenPerMonth: z.number().int().nonnegative().nullable(),
  opensAt: z.iso.date().nullable(),
  closesAt: z.iso.date().nullable(),
  sourceUrl: webUrl,
});
export type OpportunityInput = z.infer<typeof opportunityInputSchema>;

export const opportunityQuerySchema = z.object({
  kind: opportunityKindSchema.optional(),
  q: z.string().max(100).optional(),
  city: z.string().max(80).optional(),
  maxCost: z.coerce.number().int().nonnegative().optional(),
  closingInDays: z.coerce.number().int().positive().max(365).optional(),
  includeClosed: z.coerce.boolean().optional(),
});
export type OpportunityQuery = z.infer<typeof opportunityQuerySchema>;

/* ───────── Perfil, ruta y avisos ───────── */
export const profileInputSchema = z.object({
  birthYear: z.number().int().min(1950).max(2100).nullable(),
  schoolYear: z.string().max(40).nullable(),
  interests: z.array(z.string().min(2).max(40)).max(8),
  monthlyBudgetPen: z.number().int().nonnegative().max(100000).nullable(),
  wantsToLeave: z.boolean().nullable(),
  guardianEmail: z.email().max(254).nullable(),
});
export type ProfileInput = z.infer<typeof profileInputSchema>;
export const profileSchema = profileInputSchema.extend({ guardianConsentAt: z.string().nullable() });
export type Profile = z.infer<typeof profileSchema>;

export const routeItemSchema = z.object({
  opportunity: opportunitySchema,
  score: z.number(),
  reasons: z.array(z.string()),
});
export type RouteItem = z.infer<typeof routeItemSchema>;

export const notificationSchema = z.object({
  id: z.string(),
  opportunityId: z.string(),
  milestone: z.number().int(),
  title: z.string(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type Notification = z.infer<typeof notificationSchema>;

/* ───────── Mentores ───────── */
export const MENTOR_SITUATIONS = ["estudiando", "egresado", "titulado", "trabajando"] as const;
export const mentorSituationSchema = z.enum(MENTOR_SITUATIONS);
export type MentorSituation = z.infer<typeof mentorSituationSchema>;

const year = z.number().int().min(1950).max(2100);
const secureUrl = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(200)]);

export const EXPERIENCE_KINDS = ["trabajo", "practicas", "voluntariado", "proyecto", "liderazgo"] as const;
export const experienceSchema = z.object({
  kind: z.enum(EXPERIENCE_KINDS),
  title: z.string().trim().min(2).max(100),
  place: z.string().trim().max(100),
  from: year,
  /** null: sigue en ello. */
  to: year.nullable(),
  description: z.string().trim().max(600),
});
export type Experience = z.infer<typeof experienceSchema>;

export const achievementSchema = z.object({ title: z.string().trim().min(2).max(120), place: z.string().trim().max(100), year: year.nullable() });
export type Achievement = z.infer<typeof achievementSchema>;

/** Trayectoria del mentor: todo opcional, para que pueda completarla por partes. */
export const mentorDetailsSchema = z.object({
  headline: z.string().trim().max(140),
  cycle: z.string().trim().max(40),
  admissionYear: year.nullable(),
  admissionMode: z.string().trim().max(80),
  scholarships: z.string().trim().max(300),
  motivation: z.string().trim().max(600),
  advice: z.string().trim().max(600),
  experiences: z.array(experienceSchema).max(10),
  achievements: z.array(achievementSchema).max(10),
  skills: z.array(z.string().trim().min(1).max(40)).max(15),
  linkedin: secureUrl,
  portfolio: secureUrl,
});
export type MentorDetails = z.infer<typeof mentorDetailsSchema>;
export const EMPTY_MENTOR_DETAILS: MentorDetails = {
  headline: "", cycle: "", admissionYear: null, admissionMode: "", scholarships: "", motivation: "", advice: "",
  experiences: [], achievements: [], skills: [], linkedin: "", portfolio: "",
};

/* ── Documentos del mentor ── */
export const DOCUMENT_KINDS = ["cv", "constancia", "titulo", "certificado"] as const;
export const documentKindSchema = z.enum(DOCUMENT_KINDS);
export type DocumentKind = z.infer<typeof documentKindSchema>;
export const documentInputSchema = z.object({
  kind: documentKindSchema,
  title: z.string().trim().min(2).max(100),
  shared: z.boolean(),
});
export type DocumentInput = z.infer<typeof documentInputSchema>;
export const documentReviewSchema = z.object({
  status: z.enum(["pendiente", "verificado", "rechazado"]),
  note: z.string().trim().max(300).optional(),
});
export type DocumentReview = z.infer<typeof documentReviewSchema>;

/** Vista completa: solo el propio mentor y moderación. */
export interface MentorDocument extends DocumentInput {
  id: string;
  mime: string;
  size: number;
  status: DocumentReview["status"];
  note: string | null;
  createdAt: string;
  url: string;
}
/** Lo que ve un estudiante autorizado. */
export type SharedDocument = Pick<MentorDocument, "id" | "kind" | "title" | "url">;

export const mentorSchema = z.object({
  id: z.string(),
  displayName: z.string().min(2).max(100),
  /** Foto de la cuenta del mentor (ruta del API). */
  photoUrl: z.string().nullable(),
  highSchool: z.string().max(120).nullable(),
  graduationYear: z.number().int().min(1950).max(2100).nullable(),
  situation: mentorSituationSchema.nullable(),
  career: z.string().max(120),
  institution: z.string().max(160),
  city: z.string().max(80),
  story: z.string().max(4000),
  realCosts: z.string().max(2000).nullable(),
  helpsWith: z.array(z.string().max(60)).max(10),
  schedule: z.string().max(200).nullable(),
  languages: z.array(z.string().max(30)).max(5),
  details: mentorDetailsSchema,
  status: z.enum(["pendiente", "aprobado", "pausado", "suspendido"]),
  /** Lo marca administración: aparece primero y en el inicio. */
  featured: z.boolean(),
  /** Solo presente si el solicitante puede contactar (autenticado y con consentimiento). */
  whatsappUrl: z.string().nullable(),
  contactBlockedReason: z.string().nullable(),
  /** Moderación comprobó una constancia o un título. */
  verifiedStudies: z.boolean(),
});
export type Mentor = z.infer<typeof mentorSchema> & {
  /** Documentos que quien mira puede abrir. */
  documents: SharedDocument[];
};

export const mentorInputSchema = mentorSchema
  .omit({ id: true, status: true, featured: true, photoUrl: true, whatsappUrl: true, contactBlockedReason: true, verifiedStudies: true, details: true })
  .extend({
    whatsappNumber: z.string().regex(/^\+?\d{9,15}$/, "Número inválido"),
    situation: mentorSituationSchema,
    birthYear: z.number().int().min(1950).max(2100),
    details: mentorDetailsSchema.default(EMPTY_MENTOR_DETAILS),
  });
export type MentorInput = z.infer<typeof mentorInputSchema>;

export const mentorStatusSchema = z.enum(["aprobado", "pendiente", "suspendido"]);
export const mentorModerationSchema = z.object({
  status: mentorStatusSchema,
  /** Observación para el mentor (qué debe corregir o por qué se suspende). */
  note: z.string().trim().max(500).optional(),
});
export const mentorFeaturedSchema = z.object({ featured: z.boolean() });

/** Datos que solo ven el propio mentor y la moderación. */
export interface MentorPrivate {
  files: MentorDocument[];
  reviewNote: string | null;
  views: number;
  contacts: number;
}

export const reportSchema = z.object({
  id: z.string(),
  mentorId: z.string(),
  mentorName: z.string(),
  reason: z.string(),
  status: z.string(),
  createdAt: z.string(),
});
export type Report = z.infer<typeof reportSchema>;

export const reportInputSchema = z.object({
  mentorId: z.string(),
  reason: z.string().min(10).max(1000),
});
export type ReportInput = z.infer<typeof reportInputSchema>;

/* ───────── Chat ───────── */
export const chatRequestSchema = z.object({
  message: z.string().min(1).max(500),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const chatResponseSchema = z.object({
  answer: z.string(),
  sources: z.array(
    z.object({ id: z.string(), title: z.string(), url: z.string(), verifiedAt: z.string() }),
  ),
  degraded: z.boolean(),
});
export type ChatResponse = z.infer<typeof chatResponseSchema>;

/* ───────── Comunicados y preguntas frecuentes ───────── */
export const POST_KINDS = ["aviso", "faq"] as const;
export const POST_AUDIENCES = ["todos", "estudiantes", "mentores"] as const;
export const sitePostInputSchema = z.object({
  kind: z.enum(POST_KINDS),
  title: z.string().trim().min(3).max(140),
  body: z.string().trim().min(3).max(600),
  audience: z.enum(POST_AUDIENCES),
  active: z.boolean(),
});
export type SitePostInput = z.infer<typeof sitePostInputSchema>;
export type SitePost = SitePostInput & { id: string; createdAt: string };
export type PostKind = SitePostInput["kind"];
export type PostAudience = SitePostInput["audience"];

/* ───────── Actividad (auditoría) ───────── */
export interface AuditEntry {
  id: string;
  actorEmail: string | null;
  action: string;
  entity: string;
  createdAt: string;
}

/* ───────── Estadísticas del panel ───────── */
export interface Stats {
  users: { total: number; students: number; newThisWeek: number };
  opportunities: { open: number; closingSoon: number };
  mentors: { approved: number; pending: number };
  follows: number;
  emailsSent: number;
  openReports: number;
  byKind: { kind: OpportunityKind; count: number }[];
  byRole: { role: Role; count: number }[];
  closingSoonList: { id: string; title: string; closesAt: string }[];
  /** Registros por día de los últimos 30 días, del más antiguo al más reciente. */
  signups: { day: string; count: number }[];
  mostFollowed: { id: string; title: string; follows: number }[];
}

/* ───────── Utilidades ───────── */
export const listResponse = <T extends z.ZodType>(item: T) =>
  z.object({ items: z.array(item), total: z.number().int().nonnegative() });
