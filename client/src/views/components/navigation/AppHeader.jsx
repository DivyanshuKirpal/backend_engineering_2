// The header (section 5, Navbar; Components board AppHeader): brand, the
// demo badge (it opens the demo controls), the main nav, ConnectionStatus,
// NotificationBell, ThemeToggle and UserMenu. Below 768 px the nav and the
// tools fold into a menu, as on the Trade · phone board.

import { Icon } from '../ui/Icon.jsx';
import { PopoverBackdrop as Backdrop, focusFirst } from '../ui/Popover.jsx';
import { Brand } from './Brand.jsx';
import { DemoControls } from './DemoControls.jsx';

const closeOnEscape = (actions) => (e) => e.key === 'Escape' && actions.close();

export function ConnectionStatus({ connection: c }) {
  if (!c) return null;
  if (c.state === 'reconnecting') {
    return <p className="conn conn-reconnecting" role="status"><Icon name="refresh" size={14} />{c.label}</p>;
  }
  return <p className={`conn conn-${c.state}`} role="status"><span className="conn-dot" aria-hidden="true" />{c.label}</p>;
}

function Bell({ bell, actions }) {
  return (
    <div className="popover-anchor">
      <button
        className="icon-btn bell-btn"
        type="button"
        aria-label={bell.label}
        aria-expanded={String(bell.open)}
        aria-haspopup="true"
        onClick={actions.toggleBell}
      >
        <Icon name="bell" size={16} />
        {bell.count ? <span className="bell-count" aria-hidden="true">{bell.count}</span> : null}
      </button>
      {bell.open ? (
        <>
          <Backdrop onClose={actions.close} />
          <div className="popover bell-panel" role="dialog" aria-label="Notifications" ref={focusFirst} onKeyDown={closeOnEscape(actions)}>
            <div className="popover-head">
              <h2 className="t-label">Notifications</h2>
              {bell.canMarkAll ? <button className="link" type="button" onClick={actions.markAllRead}>Mark all read</button> : null}
            </div>
            {bell.empty ? <p className="popover-empty">Nothing yet. Fills, deposits and account news show up here.</p> : null}
            <ul className="plain bell-list">
              {bell.items.map((n) => (
                <li key={n.id}>
                  <a href={n.href} className={n.unread ? 'bell-item unread' : 'bell-item'} onClick={() => actions.readNotification(n.id)}>
                    <span className="bell-item-title">{n.unread ? <span className="sr-only">{'Unread: '}</span> : null}{n.title}</span>
                    <span className="bell-item-body">{n.body}</span>
                    <span className="bell-item-time t-mono">{n.time}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="undesigned-note">Not drawn yet: a simple list until the Notifications page is designed.</p>
          </div>
        </>
      ) : null}
    </div>
  );
}

function UserMenu({ user, actions }) {
  return (
    <div className="popover-anchor">
      <button className="user-chip" type="button" aria-expanded={String(user.open)} aria-haspopup="true" onClick={actions.toggleUserMenu}>
        <span className={user.isAdmin ? 'avatar avatar-admin' : 'avatar'} aria-hidden="true">{user.initials}</span>
        <span className="user-name">{user.name}</span>
      </button>
      {user.open ? (
        <>
          <Backdrop onClose={actions.close} />
          <div className="popover user-panel" ref={focusFirst} onKeyDown={closeOnEscape(actions)}>
            <p className="user-panel-email">{user.email}</p>
            <ul className="plain menu-list">
              <li><a href="/account/profile">Profile</a></li>
              <li><a href="/account/security">Security</a></li>
              <li><a href="/account/verification">Verification</a></li>
              <li><a href="/wallet/history">History</a></li>
              {user.isAdmin ? <li><a href="/admin">Admin</a></li> : null}
              <li><button type="button" onClick={actions.logout}><Icon name="logout" size={16} />{'Log out'}</button></li>
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
}

function PhoneMenu({ vm, actions }) {
  return (
    <>
      <Backdrop onClose={actions.close} />
      <div className="popover phone-menu" id="phone-menu" ref={focusFirst} onKeyDown={closeOnEscape(actions)}>
        <nav aria-label="Main">
          <ul className="plain menu-list">
            {vm.nav.map((item) => (
              <li key={item.key}><a href={item.href} aria-current={item.current ? 'page' : undefined}>{item.label}</a></li>
            ))}
          </ul>
        </nav>
        {vm.user ? (
          <ul className="plain menu-list">
            <li><a href="/account/profile">Account</a></li>
            {vm.user.isAdmin ? <li><a href="/admin">Admin</a></li> : null}
            <li><button type="button" onClick={actions.logout}>Log out</button></li>
          </ul>
        ) : (
          <ul className="plain menu-list">
            <li><a href="/login">Log in</a></li>
            <li><a href="/register">Create account</a></li>
          </ul>
        )}
        <ConnectionStatus connection={vm.connection} />
      </div>
    </>
  );
}

/**
 * vm and actions: the navbar presenter's. `center` replaces the nav on a
 * phone: the trade layout passes the slot its page draws the market selector in.
 */
export function AppHeader({ vm, actions, center = null }) {
  return (
    <header className="app-header">
      <Brand href="/" label="Orichal home" />
      {center ? <div className="header-center">{center}</div> : null}
      <div className="popover-anchor demo-anchor">
        <button className="demo-badge" type="button" aria-expanded={String(vm.demoOpen)} onClick={actions.toggleDemo}>
          <span className="demo-badge-long">Simulator · demo funds</span>
          <span className="demo-badge-short">Demo</span>
        </button>
        {vm.demoOpen ? <><Backdrop onClose={actions.close} /><DemoControls actions={actions} /></> : null}
      </div>
      <nav className="header-nav" aria-label="Main">
        <ul className="plain">
          {vm.nav.map((item) => (
            <li key={item.key}><a className="nav-link" href={item.href} aria-current={item.current ? 'page' : undefined}>{item.label}</a></li>
          ))}
        </ul>
      </nav>
      <div className="header-tools">
        <ConnectionStatus connection={vm.connection} />
        {vm.bell ? <Bell bell={vm.bell} actions={actions} /> : null}
        <button className="icon-btn theme-btn" type="button" aria-label={vm.theme.label} title={vm.theme.label} onClick={actions.toggleTheme}>
          <Icon name="moon" size={16} />
        </button>
        {vm.user ? <UserMenu user={vm.user} actions={actions} /> : (
          <>
            <a className="btn btn-quiet-flat btn-sm header-login" href="/login">Log in</a>
            <a className="btn btn-primary btn-sm header-register" href="/register">Create account</a>
          </>
        )}
        <div className="popover-anchor menu-anchor">
          <button
            className="icon-btn menu-btn"
            type="button"
            aria-label="Menu"
            aria-expanded={String(vm.menuOpen)}
            aria-controls="phone-menu"
            onClick={actions.toggleMenu}
          >
            <Icon name="menu" size={20} />
          </button>
          {vm.menuOpen ? <PhoneMenu vm={vm} actions={actions} /> : null}
        </div>
      </div>
    </header>
  );
}
