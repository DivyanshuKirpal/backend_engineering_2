// AdminShell and AdminPage (F11): the admin layout and pages, whose code is
// fetched only when they render. They render inside AdminRoute, so only once
// the guard has let an admin in: a trader who opens /admin is sent on to the
// markets before any admin code is fetched. (The router's own lazy() would
// fetch a route's code as soon as the address matched, before the guard
// could decide.) Their code is the admin chunk (vite.config.js).
//
// The code loads in an effect, and the component renders nothing until it has
// arrived, then the layout or the page, in an ordinary update. (A component
// that suspends is rendered again when its code arrives in a render React may
// throw away and start over, and a page makes its presenter while it renders:
// it could make two, and fetch everything twice.) A module that has arrived
// is kept, so the next visit shows at once.

import { useCallback, useEffect, useState } from 'react';
import { ReactPage } from '../views/ReactPage.jsx';
import { pageModule } from './pageModule.js';

const arrived = new Map();

/** The module `load` gives, once it has arrived (null until then). A failure goes to the route's error page. */
function useModule(key, load) {
  const [state, setState] = useState(() => arrived.get(key) ?? null);
  useEffect(() => {
    if (state) return undefined;
    let current = true;
    load().then(
      (module) => {
        arrived.set(key, { module });
        if (current) setState({ module });
      },
      (error) => {
        if (current) setState({ error });
      },
    );
    return () => {
      current = false;
    };
  }, [key, load, state]);
  if (state?.error) throw state.error;
  return state?.module ?? null;
}

const loadLayout = () => import('../views/layouts/AdminLayout.jsx');

export function AdminShell() {
  const layout = useModule('layout', loadLayout);
  if (!layout) return null;
  const { default: AdminLayout } = layout;
  return <AdminLayout />;
}

/** row: the route's row from routes.js. */
export function AdminPage({ row }) {
  const load = useCallback(() => pageModule(row), [row]);
  const page = useModule(row.path, load);
  return page ? <ReactPage page={page} route={row} /> : null;
}
