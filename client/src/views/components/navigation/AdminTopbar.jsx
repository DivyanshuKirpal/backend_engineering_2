// AdminTopbar (section 5): the page's own title area on the left (pages render
// into the slot the layout keeps), ThemeToggle and the admin's name on the right.

import { Icon } from '../ui/Icon.jsx';

/** A callback ref: focus goes to the panel's first link or button when it opens. */
function focusFirstControl(el) {
  if (!el || el.__focused) return;
  el.__focused = true;
  el.querySelector('a, button')?.focus();
}

export function AdminTopbarTools({ vm, actions }) {
  return (
    <div className="admin-topbar-tools">
      <button className="icon-btn theme-btn" type="button" aria-label={vm.theme.label} title={vm.theme.label} onClick={actions.toggleTheme}>
        <Icon name="moon" size={16} />
      </button>
      {vm.user ? (
        <div className="popover-anchor">
          <button className="user-chip" type="button" aria-expanded={String(vm.user.open)} aria-haspopup="true" onClick={actions.toggleUserMenu}>
            <span className="avatar avatar-admin" aria-hidden="true">{vm.user.initials}</span>
            <span className="user-name">{vm.user.name}</span>
          </button>
          {vm.user.open ? (
            <>
              <button className="popover-backdrop" type="button" tabIndex={-1} aria-hidden="true" onClick={actions.close} />
              <div className="popover user-panel" ref={focusFirstControl} onKeyDown={(e) => e.key === 'Escape' && actions.close()}>
                <p className="user-panel-email">{vm.user.email}</p>
                <ul className="plain menu-list">
                  <li><a href="/markets">Back to the exchange</a></li>
                  <li><a href="/account/profile">Your account</a></li>
                  <li><button type="button" onClick={actions.logout}><Icon name="logout" size={16} />{'Log out'}</button></li>
                </ul>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
