// AdminSidebar (section 5; Components board AdminSidebar): ink panel, queue
// counts on KYC review and Withdrawals, a way back to the exchange.

import { Icon } from '../ui/Icon.jsx';
import { Brand } from './Brand.jsx';

export function AdminSidebar({ vm, actions }) {
  return (
    <aside className={vm.menuOpen ? 'admin-sidebar open' : 'admin-sidebar'}>
      <div className="admin-sidebar-head">
        <Brand href="/admin" label="Orichal admin home" tag="Admin" onInk />
        <button
          className="icon-btn admin-menu-btn"
          type="button"
          aria-label="Admin menu"
          aria-expanded={String(vm.menuOpen)}
          aria-controls="admin-nav"
          onClick={actions.toggleMenu}
        >
          <Icon name="menu" size={20} />
        </button>
      </div>
      <nav id="admin-nav" className="admin-nav" aria-label="Admin">
        <ul className="plain">
          {vm.adminNav.map((item) => (
            <li key={item.key}>
              <a href={item.href} aria-current={item.current ? 'page' : undefined}>
                <span>{item.label}</span>
                {item.badge
                  ? <span className="admin-badge"><span className="sr-only">{', waiting: '}</span>{String(item.badge)}</span>
                  : null}
              </a>
            </li>
          ))}
        </ul>
        <a className="admin-back" href="/markets"><Icon name="chevron-left" size={14} />{'Back to the exchange'}</a>
      </nav>
    </aside>
  );
}
