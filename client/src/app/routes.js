// Every route in section 2: 33 pages on 34 routes. Access is public (anyone),
// guest (logged-out only), user (logged in) or admin (role admin). Each page
// module loads with a dynamic import() when its route is first opened.
//
// import.meta.glob lists the page modules for Vite, which can't follow an
// import() whose path is built from a template string: each becomes a loader
// and, in the build, a chunk of its own. Every page is a React component in a
// .jsx file (F11); the admin pages' chunks only open the admin chunk, which
// the router loads for admins alone (router.jsx, vite.config.js).

const pages = import.meta.glob('/src/views/pages/**/*.jsx');
const page = (path) => {
  const load = pages[`/src/views/pages/${path}`];
  if (!load) throw new Error(`No page module at /src/views/pages/${path}`);
  return load;
};
const notBuilt = (name) => () => page('info/NotBuiltPage.jsx')().then((m) => m.forPage(name));

export const routes = [
  // Public
  { path: '/', title: 'Simulated spot exchange', layout: 'public', access: 'public', load: page('market/HomePage.jsx') },
  { path: '/markets', title: 'Markets', layout: 'public', access: 'public', load: page('market/MarketsPage.jsx') },
  { path: '/coins/:code', title: 'Coin', layout: 'public', access: 'public', load: notBuilt('Coin detail'), stretch: true },
  { path: '/trade/:symbol', title: 'Trade', layout: 'trade', access: 'public', load: page('trade/TradePage.jsx') },
  { path: '/fees', title: 'Fees', layout: 'public', access: 'public', load: page('info/FeesPage.jsx') },
  { path: '/legal/:slug', title: 'Legal', layout: 'public', access: 'public', load: page('info/LegalPage.jsx') },

  // Sign-in
  { path: '/login', title: 'Log in', layout: 'auth', access: 'guest', load: page('auth/LoginPage.jsx') },
  { path: '/register', title: 'Create a demo account', layout: 'auth', access: 'guest', load: page('auth/RegisterPage.jsx') },
  { path: '/forgot-password', title: 'Forgot password', layout: 'public', access: 'guest', load: notBuilt('Forgot password'), stretch: true },
  { path: '/reset-password', title: 'Reset password', layout: 'public', access: 'guest', load: notBuilt('Reset password'), stretch: true },
  { path: '/verify-email', title: 'Verify email', layout: 'public', access: 'public', load: notBuilt('Verify email'), stretch: true },
  { path: '/oauth/callback', title: 'Signing in with Google', layout: 'auth', access: 'public', load: page('auth/OAuthCallbackPage.jsx') },

  // Logged in
  { path: '/convert', title: 'Convert', layout: 'public', access: 'user', load: notBuilt('Convert'), stretch: true },
  { path: '/wallet', title: 'Wallet', layout: 'public', access: 'user', load: page('wallet/WalletPage.jsx') },
  { path: '/wallet/deposit', title: 'Deposit', layout: 'public', access: 'user', load: page('wallet/DepositPage.jsx') },
  { path: '/wallet/withdraw', title: 'Withdraw', layout: 'public', access: 'user', load: page('wallet/WithdrawPage.jsx') },
  { path: '/wallet/history', title: 'History', layout: 'public', access: 'user', load: page('wallet/TransactionsPage.jsx') },
  { path: '/orders', title: 'Orders', layout: 'public', access: 'user', load: page('orders/OrdersPage.jsx') },
  { path: '/alerts', title: 'Price alerts', layout: 'public', access: 'user', load: notBuilt('Price alerts'), stretch: true },
  { path: '/notifications', title: 'Notifications', layout: 'public', access: 'user', load: notBuilt('Notifications'), stretch: true },
  { path: '/account', redirect: '/account/profile', access: 'user' },
  { path: '/account/profile', title: 'Profile', layout: 'account', access: 'user', load: page('account/ProfilePage.jsx') },
  { path: '/account/security', title: 'Security', layout: 'account', access: 'user', load: page('account/SecurityPage.jsx') },
  { path: '/account/verification', title: 'Verification', layout: 'account', access: 'user', load: page('account/VerificationPage.jsx') },

  // Admin
  { path: '/admin', title: 'Admin · Dashboard', layout: 'admin', access: 'admin', load: page('admin/AdminDashboardPage.jsx') },
  { path: '/admin/users', title: 'Admin · Users', layout: 'admin', access: 'admin', load: page('admin/AdminUsersPage.jsx') },
  { path: '/admin/users/:id', title: 'Admin · User', layout: 'admin', access: 'admin', load: page('admin/AdminUserDetailPage.jsx') },
  { path: '/admin/kyc', title: 'Admin · KYC review', layout: 'admin', access: 'admin', load: page('admin/AdminKycPage.jsx') },
  { path: '/admin/withdrawals', title: 'Admin · Withdrawals', layout: 'admin', access: 'admin', load: page('admin/AdminWithdrawalsPage.jsx') },
  { path: '/admin/markets', title: 'Admin · Markets', layout: 'admin', access: 'admin', load: page('admin/AdminMarketsPage.jsx') },
  { path: '/admin/assets', title: 'Admin · Assets', layout: 'admin', access: 'admin', load: notBuilt('Admin assets'), stretch: true },
  { path: '/admin/audit-logs', title: 'Admin · Audit logs', layout: 'admin', access: 'admin', load: notBuilt('Admin audit logs'), stretch: true },
  { path: '/admin/system', title: 'Admin · System', layout: 'admin', access: 'admin', load: page('admin/AdminSystemPage.jsx') },

  // Anything else
  { path: '*', title: 'Page not found', layout: 'public', access: 'public', load: page('info/NotFoundPage.jsx') },
];

/** Finds the route for a pathname: `{ route, params }`. */
export function match(pathname) {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  for (const route of routes) {
    if (route.path === '*') continue;
    const names = [];
    const pattern = new RegExp(`^${route.path.replace(/:(\w+)/g, (_, n) => {
      names.push(n);
      return '([^/]+)';
    })}$`);
    const m = pattern.exec(clean);
    if (m) return { route, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
  }
  return { route: routes.find((r) => r.path === '*'), params: {} };
}
