import type {
  AuditEntry,
  Account,
  AccountInput,
  AdminCourse,
  Conversation,
  ConversationDetail,
  ConversationReport,
  Inbox,
  LibraryItem,
  Question,
  QuestionList,
  QuestionTarget,
  Course,
  CourseDetail,
  CourseInput,
  Enrollee,
  GalleryItem,
  MaterialInput,
  MyCourse,
  DocumentInput,
  DocumentReview,
  AdminUser,
  ChatResponse,
  Institution,
  InstitutionInput,
  Stats,
  RegisterInput,
  SitePhoto,
  SitePost,
  SitePostInput,
  Mentor,
  MentorInput,
  MentorPrivate,
  PhotoPlace,
  Notification,
  Profile,
  ProfileInput,
  Report,
  ReportInput,
  RouteItem,
  Opportunity,
  OpportunityInput,
  OpportunityQuery,
  SessionResponse,
  User,
} from "@chaski/contracts";
import { toFittedJpeg } from "../features/account/resizeImage";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/v1${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.code ?? "ERROR", data?.error?.message ?? "Algo salió mal");
  }
  return data as T;
}

const qs = (q: Record<string, unknown>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

const send = <T>(method: string, path: string, body?: unknown) =>
  request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

const human = (token: string) => ({ "Content-Type": "application/json", "cf-turnstile-response": token });

type MyMentor = Omit<MentorInput, "birthYear" | "situation"> & { situation: Mentor["situation"]; id: string; status: Mentor["status"]; photoUrl: string | null; featured: boolean } & MentorPrivate;
export type AdminMentor = MyMentor & { userId: string };

export const api = {
  account: () => request<Account>("/me/account"),
  saveAccount: (b: AccountInput) => send<Account>("PUT", "/me/account", b),
  uploadAvatar: (image: Blob) => request<Account>("/me/avatar", { method: "PUT", body: image, headers: { "Content-Type": "image/jpeg" } }),
  removeAvatar: () => send<Account>("DELETE", "/me/avatar"),

  profile: () => request<Profile>("/me/profile"),
  saveProfile: (b: ProfileInput) => send<Profile>("PUT", "/me/profile", b),
  route: () => request<{ items: RouteItem[] }>("/me/route"),
  confirmConsent: (token: string) => send<{ ok: true }>("POST", "/guardian/consent", { token }),

  preferences: () => request<{ emailOptIn: boolean }>("/me/preferences"),
  savePreferences: (emailOptIn: boolean) => send<{ emailOptIn: boolean }>("PUT", "/me/preferences", { emailOptIn }),
  announce: (id: string) => send<{ notified: number; emails: number }>("POST", `/admin/opportunities/${id}/announce`),
  follows: () => request<{ ids: string[] }>("/me/follows"),
  follow: (id: string) => send<{ ok: true }>("PUT", `/me/follows/${id}`),
  unfollow: (id: string) => send<{ ok: true }>("DELETE", `/me/follows/${id}`),
  notifications: () => request<{ items: Notification[] }>("/me/notifications"),
  markRead: (id: string) => send<{ ok: true }>("POST", `/me/notifications/${id}/read`),

  mentors: () => request<{ items: Mentor[]; total: number }>("/mentors"),
  mentor: (id: string) => request<Mentor>(`/mentors/${id}`),
  myMentor: () => request<{ mentor: MyMentor | null }>("/me/mentor"),
  saveMentor: (b: MentorInput) => send<{ mentor: MyMentor }>("PUT", "/me/mentor", b),
  pauseMentor: (paused: boolean) => send<{ mentor: MyMentor }>("PUT", "/me/mentor/paused", { paused }),
  report: (b: ReportInput) => send<{ ok: true }>("POST", "/reports", b),
  adminMentors: () => request<{ items: AdminMentor[]; reports: Report[] }>("/admin/mentors"),
  moderateMentor: ({ id, status, note }: { id: string; status: "aprobado" | "pendiente" | "suspendido"; note?: string }) =>
    send<{ ok: true }>("PUT", `/admin/mentors/${id}/status`, { status, note }),
  featureMentor: ({ id, featured }: { id: string; featured: boolean }) => send<{ ok: true }>("PUT", `/admin/mentors/${id}/featured`, { featured }),
  uploadDocument: async ({ file, kind, title, shared }: DocumentInput & { file: File }) => {
    // Las fotos se achican antes de subir; los PDF van tal cual.
    const body: Blob = file.type.startsWith("image/") ? await toFittedJpeg(file, 1800) : file;
    return request<{ mentor: MyMentor }>(`/me/mentor/documents${qs({ kind, title, shared })}`, {
      method: "POST", body, headers: { "Content-Type": body.type || "application/pdf" },
    });
  },
  shareDocument: ({ id, shared }: { id: string; shared: boolean }) => send<{ mentor: MyMentor }>("PUT", `/me/mentor/documents/${id}`, { shared }),
  removeDocument: (id: string) => send<{ mentor: MyMentor }>("DELETE", `/me/mentor/documents/${id}`),
  reviewDocument: ({ id, ...review }: DocumentReview & { id: string }) => send<{ ok: true }>("PUT", `/admin/mentor-documents/${id}`, review),
  gallery: () => request<{ items: GalleryItem[] }>("/gallery"),
  addGalleryFile: async (file: File) => {
    const body: Blob = file.type.startsWith("image/") ? await toFittedJpeg(file, 1600) : file;
    return request<{ items: GalleryItem[] }>("/admin/gallery", { method: "POST", body, headers: { "Content-Type": body.type || "application/octet-stream" } });
  },
  addGalleryLink: (b: { url: string; caption: string | null }) => send<{ items: GalleryItem[] }>("POST", "/admin/gallery/links", b),
  captionGallery: ({ id, caption }: { id: string; caption: string | null }) => send<{ items: GalleryItem[] }>("PUT", `/admin/gallery/${id}`, { caption }),
  orderGallery: (ids: string[]) => send<{ items: GalleryItem[] }>("PUT", "/admin/gallery-order", { ids }),
  removeGallery: (id: string) => send<void>("DELETE", `/admin/gallery/${id}`),

  courses: () => request<{ items: Course[]; total: number }>("/courses"),
  course: (id: string) => request<CourseDetail>(`/courses/${id}`),
  enroll: (id: string) => send<CourseDetail>("POST", `/courses/${id}/enroll`),
  leaveCourse: (id: string) => send<void>("DELETE", `/courses/${id}/enroll`),
  setDone: ({ id, done }: { id: string; done: boolean }) => send<{ ok: true }>("PUT", `/materials/${id}/done`, { done }),
  myCourses: () => request<{ items: MyCourse[] }>("/me/courses"),
  adminCourses: () => request<{ items: AdminCourse[] }>("/admin/courses"),
  saveCourse: ({ id, body }: { id: string | null; body: CourseInput }) =>
    id ? send<{ id: string }>("PUT", `/admin/courses/${id}`, body) : send<{ id: string }>("POST", "/admin/courses", body),
  removeCourse: (id: string) => send<void>("DELETE", `/admin/courses/${id}`),
  courseCover: async ({ id, file }: { id: string; file: File }) =>
    request<{ ok: true }>(`/admin/courses/${id}/cover`, { method: "PUT", body: await toFittedJpeg(file, 1400), headers: { "Content-Type": "image/jpeg" } }),
  addMaterialLink: ({ courseId, body }: { courseId: string; body: MaterialInput }) => send<{ ok: true }>("POST", `/admin/courses/${courseId}/materials`, body),
  addMaterialFile: ({ courseId, file, body }: { courseId: string; file: File; body: MaterialInput }) => {
    const { url: _url, ...info } = body;
    return request<{ ok: true }>(`/admin/courses/${courseId}/files${qs({ ...info, name: file.name })}`, {
      method: "POST", body: file, headers: { "Content-Type": file.type || "application/octet-stream" },
    });
  },
  updateMaterial: ({ id, body }: { id: string; body: MaterialInput }) => send<{ ok: true }>("PUT", `/admin/materials/${id}`, body),
  removeMaterial: (id: string) => send<void>("DELETE", `/admin/materials/${id}`),
  orderMaterials: ({ courseId, ids }: { courseId: string; ids: string[] }) => send<{ ok: true }>("PUT", `/admin/courses/${courseId}/order`, { ids }),
  enrollees: (courseId: string) => request<{ items: Enrollee[] }>(`/admin/courses/${courseId}/enrollments`),
  activateEnrollee: ({ courseId, userId }: { courseId: string; userId: string }) => send<{ ok: true }>("PUT", `/admin/courses/${courseId}/enrollments/${userId}`),
  removeEnrollee: ({ courseId, userId }: { courseId: string; userId: string }) => send<void>("DELETE", `/admin/courses/${courseId}/enrollments/${userId}`),

  library: () => request<{ items: LibraryItem[] }>("/library"),
  inbox: () => request<Inbox>("/me/inbox"),
  conversations: () => request<{ items: Conversation[] }>("/me/conversations"),
  conversation: (id: string) => request<ConversationDetail>(`/conversations/${id}`),
  startChat: ({ mentorId, body }: { mentorId: string; body: string }) => send<ConversationDetail>("POST", `/mentors/${mentorId}/messages`, { body }),
  sendMessage: ({ id, body }: { id: string; body: string }) => send<ConversationDetail>("POST", `/conversations/${id}/messages`, { body }),
  closeConversation: ({ id, closed }: { id: string; closed: boolean }) => send<ConversationDetail>("PUT", `/conversations/${id}/closed`, { closed }),
  reportConversation: ({ id, reason }: { id: string; reason: string }) => send<{ ok: true }>("POST", `/conversations/${id}/report`, { reason }),
  conversationReports: () => request<{ items: ConversationReport[] }>("/admin/conversation-reports"),
  resolveConversation: (id: string) => send<{ ok: true }>("POST", `/admin/conversations/${id}/resolve`),
  questions: ({ target, id }: { target: QuestionTarget; id: string }) => request<QuestionList>(`/questions/${target}/${id}`),
  ask: ({ target, id, body }: { target: QuestionTarget; id: string; body: string }) => send<QuestionList>("POST", `/questions/${target}/${id}`, { body }),
  answerQuestion: ({ id, answer }: { id: string; answer: string }) => send<{ ok: true }>("PUT", `/questions/${id}/answer`, { answer }),
  removeQuestion: (id: string) => send<void>("DELETE", `/questions/${id}`),
  pendingQuestions: () => request<{ items: Question[] }>("/me/pending-questions"),

  contactMentor: (id: string) => send<{ ok: true }>("POST", `/mentors/${id}/contact`),
  closeReport: (id: string) => send<{ ok: true }>("POST", `/admin/reports/${id}/close`),

  session: () => request<SessionResponse>("/auth/session"),
  authConfig: () => request<{ turnstileSiteKey: string | null }>("/auth/config"),
  requestOtp: (email: string, turnstile: string) =>
    request<{ ok: true }>("/auth/request-otp", { method: "POST", body: JSON.stringify({ email }), headers: human(turnstile) }),
  verifyOtp: (email: string, code: string) =>
    request<{ user: User }>("/auth/verify-otp", { method: "POST", body: JSON.stringify({ email, code }) }),
  login: (email: string, password: string, turnstile: string) =>
    request<{ user: User }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }), headers: human(turnstile) }),
  register: (b: RegisterInput) => send<{ user: User }>("POST", "/auth/register", b),
  logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),

  opportunities: (q: Partial<OpportunityQuery>) => request<{ items: Opportunity[]; total: number }>(`/opportunities${qs(q)}`),
  opportunity: (id: string) => request<Opportunity>(`/opportunities/${id}`),
  createOpportunity: (b: OpportunityInput) => request<Opportunity>("/admin/opportunities", { method: "POST", body: JSON.stringify(b) }),
  updateOpportunity: ({ id, body }: { id: string; body: OpportunityInput }) => send<Opportunity>("PUT", `/admin/opportunities/${id}`, body),
  deleteOpportunity: (id: string) => request<void>(`/admin/opportunities/${id}`, { method: "DELETE" }),

  uploadCover: (id: string, image: Blob) => request<Opportunity>(`/admin/opportunities/${id}/image`, { method: "PUT", body: image, headers: { "Content-Type": "image/jpeg" } }),
  removeCover: (id: string) => send<Opportunity>("DELETE", `/admin/opportunities/${id}/image`),
  activity: () => request<{ items: AuditEntry[] }>("/admin/activity"),

  institutions: () => request<{ items: Institution[]; total: number }>("/institutions"),
  createInstitution: (b: InstitutionInput) => send<Institution>("POST", "/admin/institutions", b),
  updateInstitution: ({ id, body }: { id: string; body: InstitutionInput }) => send<Institution>("PUT", `/admin/institutions/${id}`, body),
  deleteInstitution: (id: string) => send<void>("DELETE", `/admin/institutions/${id}`),
  stats: () => request<Stats>("/admin/stats"),
  setBlocked: ({ id, blocked }: { id: string; blocked: boolean }) => send<{ ok: true }>("PUT", `/admin/users/${id}/blocked`, { blocked }),
  sitePhotos: () => request<{ items: SitePhoto[] }>("/site/photos"),
  loginPhotos: () => request<{ items: SitePhoto[] }>("/site/photos?place=ingreso"),
  logoPhotos: () => request<{ items: SitePhoto[] }>("/site/photos?place=logo"),
  addSitePhoto: (image: Blob, caption: string, place: PhotoPlace = "portada") =>
    request<{ items: SitePhoto[] }>(`/admin/site/photos${qs({ caption, place })}`, { method: "POST", body: image, headers: { "Content-Type": "image/jpeg" } }),
  captionSitePhoto: ({ id, caption }: { id: string; caption: string | null }) => send<{ items: SitePhoto[] }>("PUT", `/admin/site/photos/${id}`, { caption }),
  orderSitePhotos: (ids: string[]) => send<{ items: SitePhoto[] }>("PUT", "/admin/site/order", { ids }),
  removeSitePhoto: (id: string) => send<void>("DELETE", `/admin/site/photos/${id}`),

  sitePosts: () => request<{ items: SitePost[] }>("/site/posts"),
  adminPosts: () => request<{ items: SitePost[] }>("/admin/site/posts"),
  savePost: ({ id, body }: { id: string | null; body: SitePostInput }) =>
    id ? send<SitePost>("PUT", `/admin/site/posts/${id}`, body) : send<SitePost>("POST", "/admin/site/posts", body),
  removePost: (id: string) => send<void>("DELETE", `/admin/site/posts/${id}`),

  users: () => request<{ items: AdminUser[] }>("/admin/users"),
  setRoles: (id: string, roles: string[]) => request<{ ok: true }>(`/admin/users/${id}/roles`, { method: "PUT", body: JSON.stringify({ roles }) }),

  chat: (message: string) => request<ChatResponse>("/chat", { method: "POST", body: JSON.stringify({ message }) }),
};
