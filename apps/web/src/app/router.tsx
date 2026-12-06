import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { Layout } from "../shared/Layout";
import { HomePage } from "../features/HomePage";
import { CatalogDetail, CatalogList } from "../features/catalog/CatalogPages";
import { LoginPage } from "../features/auth/LoginPage";
import { MentorsPage } from "../features/mentors/MentorsPage";
import { AdminPage } from "../features/admin/AdminPage";

const root = createRootRoute({ component: Layout });
const r = <P extends string>(path: P, component: () => React.JSX.Element) =>
  createRoute({ getParentRoute: () => root, path, component });

const routeTree = root.addChildren([
  r("/", HomePage),
  r("/convocatorias", CatalogList),
  r("/convocatorias/$id", CatalogDetail),
  r("/ingresar", LoginPage),
  r("/mentores", MentorsPage),
  r("/admin", AdminPage),
]);

export const router = createRouter({ routeTree });
declare module "@tanstack/react-router" {
  interface Register { router: typeof router }
}
