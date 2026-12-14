// The admin code as a chunk of its own (F11): the build puts the admin layout,
// pages, components and presenters in admin-[hash].js, and the router loads it
// only after the admin guard has let the visitor in. A guest and a trader never
// download it, even at /admin; an admin does. After a navigation between admin
// pages, focus goes to the page's h1, which sits in the top bar.
import { start } from './harness.mjs';

const { page, base, check, fail, finish, signIn } = await start();
const navigate = (to) => page.evaluate((path) => window.dispatchEvent(new CustomEvent('app:navigate', { detail: { to: path } })), to);
const ADMIN_CODE = /\/bundle\/(admin-[\w-]+|Admin\w+-[\w-]+)\.js$/;
const loaded = [];
page.on('request', (r) => {
  if (ADMIN_CODE.test(new URL(r.url()).pathname)) loaded.push(new URL(r.url()).pathname);
});

/** Visits the pages in turn, client-side after the first, and waits for each. */
async function browse(paths) {
  for (const path of paths) {
    await navigate(path);
    await page.waitForFunction((p) => location.pathname === p, path, { timeout: 10000 }).catch(() => {});
    await page.waitForLoadState('networkidle').catch(() => {});
  }
}

try {
  // A guest
  await page.goto(`${base}/`);
  await page.waitForSelector('.app-header');
  await browse(['/markets', '/trade/BTC-USDT', '/fees']);
  check('a guest loads no admin code', loaded.length === 0, loaded.join(' '));

  // A trader, everywhere they can go, and at /admin
  await signIn('demo');
  await page.goto(`${base}/markets`);
  await page.waitForSelector('.app-header .user-chip');
  await browse(['/trade/BTC-USDT', '/wallet', '/wallet/history', '/orders', '/account/profile', '/account/security']);
  check('a trader loads no admin code', loaded.length === 0, loaded.join(' '));
  await navigate('/admin');
  await page.waitForFunction(() => location.pathname === '/markets', null, { timeout: 10000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  check('a trader at /admin goes to the markets', new URL(page.url()).pathname === '/markets' && /admins only/.test(await page.locator('.toast').first().innerText().catch(() => '')));
  check('and still loads no admin code', loaded.length === 0, loaded.join(' '));

  // An admin
  await signIn('admin');
  await page.goto(`${base}/admin`);
  await page.waitForSelector('.admin-topbar h1');
  check('an admin loads the admin chunk', loaded.some((p) => /\/admin-[\w-]+\.js$/.test(p)), loaded.join(' '));
  check('once', loaded.filter((p) => /\/admin-[\w-]+\.js$/.test(p)).length === 1);
  await navigate('/admin/users');
  await page.waitForFunction(() => document.querySelector('.admin-topbar h1')?.textContent === 'Users', null, { timeout: 10000 });
  await page.waitForFunction(() => document.activeElement?.matches('.admin-topbar h1'), null, { timeout: 5000 }).catch(() => {});
  check('after a navigation, focus is on the page\'s h1 in the top bar', await page.evaluate(() => document.activeElement?.matches('.admin-topbar h1') && document.activeElement.textContent === 'Users'));
  check('the page\'s title comes with it', (await page.title()) === 'Users · Orichal', await page.title());
} catch (err) {
  fail(err);
} finally {
  await finish();
}
