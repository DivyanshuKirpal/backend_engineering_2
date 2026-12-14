// AccountLayout (section 5): Navbar, VerifyEmailBanner, AccountSidebar
// (Profile, Security, Verification), the page and Footer.

import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { usePresenter } from '../../presenters/shared/usePresenter.js';
import { createNavbarPresenter } from '../../presenters/shared/navbar.presenter.js';
import { AppHeader } from '../components/navigation/AppHeader.jsx';
import { AppFooter } from '../components/navigation/AppFooter.jsx';
import { VerifyEmailBanner } from '../components/navigation/VerifyEmailBanner.jsx';
import { AccountSidebar } from '../components/navigation/AccountSidebar.jsx';
import { LayoutContext } from './LayoutContext.js';

export default function AccountLayout() {
  const { vm, actions } = usePresenter(createNavbarPresenter);
  const location = useLocation();
  // The page draws into <main> (and the slots): it renders once React has
  // made those elements and handed them over through their callback refs
  const [main, setMain] = useState(null);
  const layout = useMemo(() => main && ({ outlet: main, api: {} }), [main]);

  useEffect(() => {
    actions.setPath(location.pathname);
  }, [actions, location]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="layout-top">
        <AppHeader vm={vm} actions={actions} />
        <VerifyEmailBanner banner={vm.verifyBanner} actions={actions} />
      </div>
      <div className="layout-main">
        <div className="container account-layout">
          <div className="account-side"><AccountSidebar path={vm.path} /></div>
          <main id="main" className="account-main" tabIndex={-1} ref={setMain}>
            {layout ? <LayoutContext value={layout}><Outlet /></LayoutContext> : null}
          </main>
        </div>
      </div>
      <div className="layout-bottom"><AppFooter /></div>
    </>
  );
}
