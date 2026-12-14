// Drives the client's API layer (models/api/http.js, on Axios since F9) after
// its access token has expired: requests that fail together with 401 share one
// refresh, and each is sent again once, with the new token. The access tokens
// last 5 s on this file's server, and the socket is kept from connecting, since
// its own warning before the expiry would refresh the token first.
import { start } from './harness.mjs';

const { page, base, check, fail, finish, signIn } = await start({ settings: { ACCESS_TOKEN_TTL: '5s', DEMO_LATENCY: 'false' } });
const navigate = (to) => page.evaluate((path) => window.dispatchEvent(new CustomEvent('app:navigate', { detail: { to: path } })), to);

try {
  await page.routeWebSocket(/socket\.io/, () => {});
  await signIn('demo');
  await page.goto(`${base}/markets`);
  await page.waitForSelector('.market-table tbody tr');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(6000);

  // The token has expired: the withdraw page asks for four things at once
  const answers = [];
  page.on('response', (r) => {
    if (r.url().includes('/api/v1/')) answers.push({ path: new URL(r.url()).pathname, status: r.status() });
  });
  await navigate('/wallet/withdraw');
  await page.waitForSelector('#withdraw-address, .kyc-required, .withdraw-page h1');
  await page.waitForLoadState('networkidle');
  const refreshes = answers.filter((a) => a.path === '/api/v1/auth/refresh');
  const refused = answers.filter((a) => a.status === 401 && a.path !== '/api/v1/auth/refresh');
  const after = answers.slice(answers.findIndex((a) => a.path === '/api/v1/auth/refresh') + 1);
  check('three or more requests failed together with 401', refused.length >= 3, refused.map((a) => a.path).join(' '));
  check('one refresh for all of them', refreshes.length === 1 && refreshes[0].status === 200, `${refreshes.length} refreshes`);
  check('each was sent again and answered', refused.every((r) => after.some((a) => a.path === r.path && a.status === 200)), after.map((a) => `${a.path} ${a.status}`).join(', '));
  check('and the page shows what they brought', (await page.title()) === 'Withdraw · Orichal' && (await page.locator('.error-state').count()) === 0);

  // A token that is still fresh: no refresh at all
  answers.length = 0;
  await navigate('/wallet');
  await page.waitForSelector('.wallet-page h1, .balance-overview');
  await page.waitForLoadState('networkidle');
  check('with a fresh token, no refresh', answers.length > 0 && !answers.some((a) => a.path === '/api/v1/auth/refresh' || a.status === 401), answers.map((a) => `${a.path} ${a.status}`).join(', '));
} catch (err) {
  fail(err);
} finally {
  await finish();
}
