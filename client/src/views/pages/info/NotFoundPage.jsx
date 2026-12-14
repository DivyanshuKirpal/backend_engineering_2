// NotFoundPage (section 5): no presenter, an EmptyState with ways back.
// Not drawn in the design file; built from the UI kit's EmptyState.

import { useLocation } from 'react-router';
import { Icon } from '../../components/ui/Icon.jsx';

export const title = () => 'Page not found';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <div className="container page">
      <section className="empty-state empty-state-page">
        <Icon name="list" size={22} className="empty-state-icon" />
        <p className="t-label t-faint">404</p>
        <h1 className="empty-state-title">This page doesn&apos;t exist</h1>
        <p><span>{'Nothing lives at '}</span><code className="t-mono">{pathname}</code><span>{'. The link may be old, or the address mistyped.'}</span></p>
        <div className="empty-state-actions">
          <a className="btn btn-primary" href="/markets">Go to markets</a>
          <a className="btn btn-secondary" href="/">Home</a>
        </div>
        <p className="undesigned-note">Not drawn yet: built from the UI kit&apos;s empty state.</p>
      </section>
    </div>
  );
}
