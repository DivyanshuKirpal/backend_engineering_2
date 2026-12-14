// For Stretch pages (section 2): the route exists and the links work, but the
// page waits until the Core pages are done. Not drawn in the design file.
// routes.js asks forPage(name) for a page module: a component that names the
// page, and its title.

import { Icon } from '../../components/ui/Icon.jsx';

export function forPage(name) {
  function NotBuiltPage() {
    return (
      <div className="container page">
        <section className="empty-state empty-state-page">
          <Icon name="list" size={22} className="empty-state-icon" />
          <h1 className="empty-state-title">{`${name} isn't built yet`}</h1>
          <p>It is a Stretch page in the plan, so it comes after every Core page works end to end.</p>
          <div className="empty-state-actions">
            <a className="btn btn-primary" href="/markets">Go to markets</a>
            <a className="btn btn-secondary" href="/">Home</a>
          </div>
          <p className="undesigned-note">Not drawn yet: placeholder for a Stretch page.</p>
        </section>
      </div>
    );
  }
  return { default: NotBuiltPage, title: () => name };
}
