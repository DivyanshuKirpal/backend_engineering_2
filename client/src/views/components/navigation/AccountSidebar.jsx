// AccountSidebar (section 5): Profile, Security, Verification.

const LINKS = [['Profile', '/account/profile'], ['Security', '/account/security'], ['Verification', '/account/verification']];

export function AccountSidebar({ path }) {
  return (
    <nav className="account-nav" aria-label="Account">
      <ul className="plain">
        {LINKS.map(([label, href]) => (
          <li key={href}><a href={href} aria-current={path === href ? 'page' : undefined}>{label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
