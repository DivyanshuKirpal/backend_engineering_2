// AdminLayout (section 5): AdminSidebar, AdminTopbar and the page. The
// topbar's left side is the page's own: the page gets that slot from the
// outlet context (useOutletContext) and renders its title, tabs and buttons
// into it through a portal (F11; the old pages drew into a topbar() slot).
// The router loads this layout lazily, after the admin guard: its code, the
// admin pages' and their presenters' make a chunk only admins download.

import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { usePresenter } from '../../presenters/shared/usePresenter.js';
import { createNavbarPresenter } from '../../presenters/shared/navbar.presenter.js';
import { AdminSidebar } from '../components/navigation/AdminSidebar.jsx';
import { AdminTopbarTools } from '../components/navigation/AdminTopbar.jsx';
import { LayoutContext, useRootClass } from './LayoutContext.js';

// The same object on every render, so usePresenter keeps one presenter
const ADMIN = { admin: true };

export default function AdminLayout() {
  const { vm, actions } = usePresenter(createNavbarPresenter, [ADMIN]);
  const location = useLocation();
  // The slots are React's elements, handed over through callback refs; the
  // page renders once they exist
  const [body, setBody] = useState(null);
  const [title, setTitle] = useState(null);
  // An admin page's h1 is in the top bar, so Root looks for it in the whole
  // body, top bar and <main> together
  const layout = useMemo(() => body && ({ outlet: body }), [body]);
  const context = useMemo(() => ({ topbar: title }), [title]);
  useRootClass('app-admin');

  useEffect(() => {
    actions.setPath(location.pathname);
  }, [actions, location]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="admin-layout">
        <div className="admin-side"><AdminSidebar vm={vm} actions={actions} /></div>
        <div className="admin-body" ref={setBody}>
          <header className="admin-topbar">
            {/* The page's title and tools come here, through a portal */}
            <div className="admin-topbar-title" ref={setTitle} />
            <div className="admin-topbar-right"><AdminTopbarTools vm={vm} actions={actions} /></div>
          </header>
          <main id="main" className="admin-main" tabIndex={-1}>
            {layout && title ? <LayoutContext value={layout}><Outlet context={context} /></LayoutContext> : null}
          </main>
        </div>
      </div>
    </>
  );
}
