import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { OPPORTUNITY_KINDS, type OpportunityKind } from "@chaski/contracts";
import { Layout } from "../shared/Layout";
import { NotFound } from "../shared/NotFound";
import { HomePage } from "../features/HomePage";
import { CatalogDetail, CatalogList } from "../features/catalog/CatalogPages";
import { LoginPage, type AccountKind, type LoginMode } from "../features/auth/LoginPage";
import { MentorDetail, MentorList } from "../features/mentors/MentorPages";
import { BecomeMentorPage } from "../features/mentors/BecomeMentorPage";
import { RoutePage } from "../features/profile/RoutePage";
import { ConsentPage } from "../features/profile/ConsentPage";
import { NotificationsPage } from "../features/notifications/NotificationsPage";
import { AdminPage } from "../features/admin/AdminPage";
import { AccountPage } from "../features/account/AccountPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { InstitutionsPage } from "../features/institutions/InstitutionsPage";
import { MessagesPage } from "../features/messages/MessagesPage";
import { CoursesPage } from "../features/courses/CoursesPage";
import { CourseDetailPage } from "../features/courses/CourseDetailPage";
import { ADMIN_TABS, type AdminTab } from "../features/admin/tabs";

const root = createRootRoute({ component: Layout });
const r = <P extends string>(path: P, component: () => React.JSX.Element) =>
  createRoute({ getParentRoute: () => root, path, component });

// Declaradas aparte para que TypeScript infiera bien sus parámetros.
const catalogRoute = createRoute({
  getParentRoute: () => root,
  path: "/convocatorias",
  component: CatalogList,
  validateSearch: (s: Record<string, unknown>): { tipo?: OpportunityKind } => {
    const tipo = OPPORTUNITY_KINDS.find((k) => k === s.tipo);
    return tipo ? { tipo } : {};
  },
});
const adminRoute = createRoute({
  getParentRoute: () => root,
  path: "/admin",
  component: AdminPage,
  validateSearch: (s: Record<string, unknown>): { seccion?: AdminTab; curso?: string } => {
    const seccion = ADMIN_TABS.find((t) => t === s.seccion);
    return { ...(seccion ? { seccion } : {}), ...(typeof s.curso === "string" ? { curso: s.curso } : {}) };
  },
});
const loginRoute = createRoute({
  getParentRoute: () => root,
  path: "/ingresar",
  component: LoginPage,
  validateSearch: (s: Record<string, unknown>): { modo?: LoginMode; como?: AccountKind } => ({
    ...(s.modo === "crear" || s.modo === "recuperar" ? { modo: s.modo } : {}),
    ...(s.como === "mentor" ? { como: s.como } : {}),
  }),
});

const coursesRoute = createRoute({
  getParentRoute: () => root,
  path: "/cursos",
  component: CoursesPage,
  validateSearch: (s: Record<string, unknown>): { ver?: "biblioteca" } => (s.ver === "biblioteca" ? { ver: "biblioteca" } : {}),
});
const messagesRoute = createRoute({
  getParentRoute: () => root,
  path: "/mensajes",
  component: MessagesPage,
  validateSearch: (s: Record<string, unknown>): { c?: string } => (typeof s.c === "string" ? { c: s.c } : {}),
});

const routeTree = root.addChildren([
  messagesRoute,
  r("/", HomePage),
  r("/inicio", DashboardPage),
  r("/perfil", AccountPage),
  catalogRoute,
  r("/convocatorias/$id", CatalogDetail),
  loginRoute,
  coursesRoute,
  r("/cursos/$id", CourseDetailPage),
  r("/mentores", MentorList),
  r("/mentores/$id", MentorDetail),
  r("/ser-mentor", BecomeMentorPage),
  r("/mi-ruta", RoutePage),
  r("/avisos", NotificationsPage),
  r("/autorizar", ConsentPage),
  adminRoute,
  r("/instituciones", InstitutionsPage),
]);

export const router = createRouter({ routeTree, defaultNotFoundComponent: NotFound, scrollRestoration: true });
declare module "@tanstack/react-router" {
  interface Register { router: typeof router }
}
