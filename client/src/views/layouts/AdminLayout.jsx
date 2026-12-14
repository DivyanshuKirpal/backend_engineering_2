// AdminLayout (section 5): AdminSidebar, AdminTopbar and the page. The
// topbar's left side is the page's own: `topbar()` is the slot it draws into.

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
  // The page draws into <main> (and the slots): it renders once React has
  // made those elements and handed them over through their callback refs
  const [main, setMain] = useState(null);
  const [title, setTitle] = useState(null);
  const layout = useMemo(() => main && title && ({ outlet: main, api: { topbar: () => title } }), [main, title]);
  useRootClass('app-admin');

  useEffect(() => {
    actions.setPath(location.pathname);
  }, [actions, location]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="admin-layout">
        <div className="admin-side"><AdminSidebar vm={vm} actions={actions} /></div>
        <div className="admin-body">
          <header className="admin-topbar">
            <div className="admin-topbar-title" ref={setTitle} />
            <div className="admin-topbar-right"><AdminTopbarTools vm={vm} actions={actions} /></div>
          </header>
          <main id="main" className="admin-main" tabIndex={-1} ref={setMain}>
            {layout ? <LayoutContext value={layout}><Outlet /></LayoutContext> : null}
          </main>
        </div>
      </div>
    </>
  );
}
