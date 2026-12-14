// TradeLayout (section 5): Navbar, VerifyEmailBanner and the page at full
// height, with no footer. On a phone the header's middle holds the page's
// market selector: the page gets that slot from the outlet context
// (useOutletContext) and renders the selector into it through a portal (F10;
// the old page drew into a headerCenter() slot).

import { useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { usePresenter } from '../../presenters/shared/usePresenter.js';
import { createNavbarPresenter } from '../../presenters/shared/navbar.presenter.js';
import { AppHeader } from '../components/navigation/AppHeader.jsx';
import { VerifyEmailBanner } from '../components/navigation/VerifyEmailBanner.jsx';
import { LayoutContext, useRootClass } from './LayoutContext.js';

export default function TradeLayout() {
  const { vm, actions } = usePresenter(createNavbarPresenter);
  const location = useLocation();
  // The page draws into <main> (and the slots): it renders once React has
  // made those elements and handed them over through their callback refs
  const [main, setMain] = useState(null);
  const [center, setCenter] = useState(null);
  const layout = useMemo(() => main && ({ outlet: main, api: {} }), [main]);
  const context = useMemo(() => ({ headerCenter: center }), [center]);
  useRootClass('app-trade');

  useEffect(() => {
    actions.setPath(location.pathname);
  }, [actions, location]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="layout-top">
        {/* The slot's children come from the page, through a portal */}
        <AppHeader vm={vm} actions={actions} center={<div className="header-market" ref={setCenter} />} />
        <VerifyEmailBanner banner={vm.verifyBanner} actions={actions} />
      </div>
      <main id="main" className="layout-main layout-trade" tabIndex={-1} ref={setMain}>
        {layout && center ? <LayoutContext value={layout}><Outlet context={context} /></LayoutContext> : null}
      </main>
    </>
  );
}
