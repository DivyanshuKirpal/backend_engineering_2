// AuthLayout (section 5): no presenter. An ink brand panel on the left and a
// centred card on the right. The page renders its card in the <Outlet /> and
// the panel's words into the aside, which it gets from the outlet context
// (useOutletContext) and fills through a portal.

import { useMemo, useState } from 'react';
import { Outlet } from 'react-router';
import { Brand } from '../components/navigation/Brand.jsx';
import { LayoutContext, useRootClass } from './LayoutContext.js';

export default function AuthLayout() {
  // The page draws into <main> (and the slots): it renders once React has
  // made those elements and handed them over through their callback refs
  const [main, setMain] = useState(null);
  const [aside, setAside] = useState(null);
  const layout = useMemo(() => main && ({ outlet: main, api: {} }), [main]);
  const context = useMemo(() => ({ aside }), [aside]);
  useRootClass('app-auth');

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="auth-layout">
        <aside className="auth-aside">
          <Brand href="/" onInk />
          <div className="auth-aside-body" ref={setAside} />
          <p className="auth-aside-foot">Simulated exchange. No real money and no blockchain.</p>
        </aside>
        <main id="main" className="auth-main" tabIndex={-1} ref={setMain}>
          {layout && aside ? <LayoutContext value={layout}><Outlet context={context} /></LayoutContext> : null}
        </main>
      </div>
    </>
  );
}
