import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { Layout } from "../shared/Layout";
import { HomePage } from "../features/HomePage";
import { CatalogDetail, CatalogList } from "../features/catalog/CatalogPages";
import { LoginPage } from "../features/auth/LoginPage";
import { MentorDetail, MentorList } from "../features/mentors/MentorPages";
import { BecomeMentorPage } from "../features/mentors/BecomeMentorPage";
import { RoutePage } from "../features/profile/RoutePage";
import { ConsentPage } from "../features/profile/ConsentPage";
import { NotificationsPage } from "../features/notifications/NotificationsPage";
import { AdminPage } from "../features/admin/AdminPage";
import { AccountPage } from "../features/account/AccountPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";

const root = createRootRoute({ component: Layout });
const r = <P extends string>(path: P, component: () => React.JSX.Element) =>
  createRoute({ getParentRoute: () => root, path, component });

const routeTree = root.addChildren([
  r("/", HomePage),
  r("/inicio", DashboardPage),
  r("/perfil", AccountPage),
  r("/convocatorias", CatalogList),
  r("/convocatorias/$id", CatalogDetail),
  r("/ingresar", LoginPage),
  r("/mentores", MentorList),
  r("/mentores/$id", MentorDetail),
  r("/ser-mentor", BecomeMentorPage),
  r("/mi-ruta", RoutePage),
  r("/avisos", NotificationsPage),
  r("/autorizar", ConsentPage),
  r("/admin", AdminPage),
]);

export const router = createRouter({ routeTree });
declare module "@tanstack/react-router" {
  interface Register { router: typeof router }
}
