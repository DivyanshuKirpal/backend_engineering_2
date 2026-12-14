// The router (F5): React Router's createBrowserRouter, built from the rows of
// routes.js, which stays plain data. The tree, nested routes all the way down:
//
//   Root                         title, focus, links, app:navigate
//   ├── /account                 redirects to /account/profile
//   ├── a layout route each      PublicLayout, TradeLayout, AccountLayout,
//   │   │                        AuthLayout: <Outlet /> in <main>
//   │   ├── public pages
//   │   └── a guard route        GuestRoute or ProtectedRoute
//   │       └── its pages        loaded with lazy() when first opened
//   └── AdminRoute               the admin guard comes first (F11); only for an
//       └── AdminLayout          admin does it render the layout and the page,
//           └── its pages        which React.lazy loads then: the admin chunk
//                                (vite.config.js), which only admins download
//
// A layout stays mounted while the pages under it change, whatever their guard.
// Each page loads its module and its style sheets before it shows, and runs in
// ReactPage.

import { Navigate, createBrowserRouter } from 'react-router';
import { onSessionChange, sessionState } from '../presenters/shared/session.presenter.js';
import { ReactPage } from '../views/ReactPage.jsx';
import AccountLayout from '../views/layouts/AccountLayout.jsx';
import AuthLayout from '../views/layouts/AuthLayout.jsx';
import PublicLayout from '../views/layouts/PublicLayout.jsx';
import TradeLayout from '../views/layouts/TradeLayout.jsx';
import { AdminPage, AdminShell } from './AdminPages.jsx';
import { AdminRoute } from './guards/AdminRoute.jsx';
import { GuestRoute } from './guards/GuestRoute.jsx';
import { ProtectedRoute } from './guards/ProtectedRoute.jsx';
import { loginFor } from './guards/useArrival.js';
import { pageModule } from './pageModule.js';
import Root from './Root.jsx';
import RouteError from './RouteError.jsx';
import { routes } from './routes.js';

const LAYOUTS = { public: PublicLayout, trade: TradeLayout, account: AccountLayout, auth: AuthLayout };
const GUARDS = { guest: GuestRoute, user: ProtectedRoute };

function pageRoute(row) {
  return {
    path: row.path,
    // /Markets isn't /markets, as before
    caseSensitive: true,
    errorElement: <RouteError />,
    async lazy() {
      const page = await pageModule(row);
      // One component per route: another route is another component, so
      // React unmounts the page that was there
      const Page = () => <ReactPage page={page} route={row} />;
      Page.displayName = `Page(${row.path})`;
      return { Component: Page };
    },
  };
}

function layoutRoute(name) {
  const rows = routes.filter((r) => r.layout === name);
  const children = rows.filter((r) => r.access === 'public').map(pageRoute);
  for (const access of ['guest', 'user']) {
    const pages = rows.filter((r) => r.access === access).map(pageRoute);
    if (pages.length) children.push({ id: `${name}-${access}`, Component: GUARDS[access], handle: { access }, children: pages });
  }
  return { id: name, Component: LAYOUTS[name], children };
}

// The admin pages: the guard first, then the layout and the page, whose code
// loads once they render, so only for an admin (AdminPages.jsx). Each route's
// element has its own key, so leaving a page unmounts it at once, its
// presenter with it, even while the next page's code is still on its way.
function adminPageRoute(row) {
  return { path: row.path, caseSensitive: true, errorElement: <RouteError />, element: <AdminPage key={row.path} row={row} /> };
}

function adminRoute() {
  return {
    id: 'admin-admin',
    Component: AdminRoute,
    handle: { access: 'admin' },
    children: [{ id: 'admin', Component: AdminShell, children: routes.filter((r) => r.layout === 'admin').map(adminPageRoute) }],
  };
}

export const router = createBrowserRouter([
  {
    id: 'root',
    Component: Root,
    errorElement: <RouteError />,
    children: [
      ...routes.filter((r) => r.redirect).map((r) => ({ path: r.path, caseSensitive: true, element: <Navigate to={r.redirect} replace /> })),
      ...Object.keys(LAYOUTS).map(layoutRoute),
      adminRoute(),
    ],
  },
]);

// A logout, here or in another tab, closes a page that needs a user at once,
// inside the store's change: the old router did the same. The code that logged
// out runs after it, so the navbar's own move (home) still has the last word.
let status = sessionState().status;
onSessionChange((s) => {
  const was = status;
  status = s.status;
  if (was !== 'user' || status !== 'guest') return;
  const { location, matches } = router.state;
  if (matches.some((m) => m.route.handle?.access === 'user' || m.route.handle?.access === 'admin')) {
    router.navigate(loginFor(location), { replace: true });
  }
});
