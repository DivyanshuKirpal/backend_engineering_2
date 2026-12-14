// The router (F5): React Router's createBrowserRouter, built from the rows of
// routes.js, which stays plain data. The tree, nested routes all the way down:
//
//   Root                         title, focus, links, app:navigate
//   ├── /account                 redirects to /account/profile
//   └── a layout route each      PublicLayout, TradeLayout, AccountLayout,
//       │                        AdminLayout, AuthLayout: <Outlet /> in <main>
//       ├── public pages
//       └── a guard route        GuestRoute, ProtectedRoute or AdminRoute
//           └── its pages        loaded with lazy() when first opened
//
// A layout stays mounted while the pages under it change, whatever their guard.
// Each page loads its module and its style sheets before it shows. A React
// page runs in ReactPage; a page not yet converted runs in LegacyPage.

import { Navigate, createBrowserRouter } from 'react-router';
import { onSessionChange, sessionState } from '../presenters/shared/session.presenter.js';
import { LegacyPage } from '../views/LegacyPage.jsx';
import { ReactPage } from '../views/ReactPage.jsx';
import { loadStyle } from '../views/loadStyle.js';
import AccountLayout from '../views/layouts/AccountLayout.jsx';
import AdminLayout from '../views/layouts/AdminLayout.jsx';
import AuthLayout from '../views/layouts/AuthLayout.jsx';
import PublicLayout from '../views/layouts/PublicLayout.jsx';
import TradeLayout from '../views/layouts/TradeLayout.jsx';
import { AdminRoute } from './guards/AdminRoute.jsx';
import { GuestRoute } from './guards/GuestRoute.jsx';
import { ProtectedRoute } from './guards/ProtectedRoute.jsx';
import { loginFor } from './guards/useArrival.js';
import Root from './Root.jsx';
import RouteError from './RouteError.jsx';
import { routes } from './routes.js';

const LAYOUTS = { public: PublicLayout, trade: TradeLayout, account: AccountLayout, admin: AdminLayout, auth: AuthLayout };
const GUARDS = { guest: GuestRoute, user: ProtectedRoute, admin: AdminRoute };

function pageRoute(row) {
  return {
    path: row.path,
    // /Markets isn't /markets, as before
    caseSensitive: true,
    errorElement: <RouteError />,
    async lazy() {
      let page;
      try {
        page = await row.load();
        // The page's own style sheets load first, so it never shows unstyled
        if (page.styles) await Promise.all(page.styles.map(loadStyle));
      } catch (cause) {
        throw Object.assign(new Error('This page didn\'t load'), { pageLoad: true, cause });
      }
      // One component per route: another route is another component, so
      // React unmounts the page that was there. A module with a default
      // export is a React page; the others are the old pages
      const Page = page.default ? () => <ReactPage page={page} route={row} /> : () => <LegacyPage page={page} route={row} />;
      Page.displayName = `Page(${row.path})`;
      return { Component: Page };
    },
  };
}

function layoutRoute(name) {
  const rows = routes.filter((r) => r.layout === name);
  const children = rows.filter((r) => r.access === 'public').map(pageRoute);
  for (const access of ['guest', 'user', 'admin']) {
    const pages = rows.filter((r) => r.access === access).map(pageRoute);
    if (pages.length) children.push({ id: `${name}-${access}`, Component: GUARDS[access], handle: { access }, children: pages });
  }
  return { id: name, Component: LAYOUTS[name], children };
}

export const router = createBrowserRouter([
  {
    id: 'root',
    Component: Root,
    errorElement: <RouteError />,
    children: [
      ...routes.filter((r) => r.redirect).map((r) => ({ path: r.path, caseSensitive: true, element: <Navigate to={r.redirect} replace /> })),
      ...Object.keys(LAYOUTS).map(layoutRoute),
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
