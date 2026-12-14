// Drives Markets: the four markets with live prices, the tabs and their
// counts, the search by name or code, sorting by a column, the links to Trade,
// and the watchlist stars, for a visitor and for the demo trader.
import { start } from './harness.mjs';

const { page, base, check, fail, finish, signIn, asPage } = await start();
const text = (sel) => page.locator(sel).first().innerText();
const rows = () => page.locator('.market-table tbody tr');
const pairs = () => page.locator('.market-table tbody .market-pair').allTextContents();
const count = async (tab) => Number(await page.locator(`.markets-tabs .tab:has-text("${tab}") .tab-count`).textContent());
const numbers = (sel) => page.locator(sel).allTextContents().then((all) => all.map((s) => Number(s.replace(/[^\d.]/g, ''))));
const changes = () => page.locator('.market-table tbody .col-change [aria-hidden="true"]:not(.change-arrow)').allTextContents()
  .then((all) => all.map((s) => Number(s.replace('−', '-').replace(/[^\d.+-]/g, ''))));
const ordered = (list, dir) => list.every((v, i) => i === 0 || (dir === 'desc' ? list[i - 1] >= v : list[i - 1] <= v));
const search = async (q) => {
  await page.fill('#market-search', q);
  await page.waitForTimeout(150);
};

try {
  await signIn('guest');
  await page.goto(`${base}/`);
  await page.click('.header-nav a[href="/markets"]');
  await page.waitForSelector('.market-table tbody tr');
  check('markets from the header', new URL(page.url()).pathname === '/markets' && (await page.title()) === 'Markets · Orichal', await page.title());
  // The names come with the assets, which load beside the markets
  await page.waitForFunction(() => document.querySelector('.market-table tbody .market-name')?.textContent === 'Bitcoin');
  check('four markets, BTC first', JSON.stringify(await pairs()) === '["BTC/USDT","ETH/USDT","SOL/USDT","BNB/USDT"]', (await pairs()).join(', '));
  check('each with its name, live price, change, range, volume and status',
    (await text('.market-table tbody tr .market-pair')) === 'BTC/USDT' && (await text('.market-table tbody tr .market-name')) === 'Bitcoin'
    && (await numbers('.market-table tbody .col-last')).every((n) => n > 0)
    && /USDT/.test(await text('.market-table tbody .volume-quote')) && /BTC/.test(await text('.market-table tbody .volume-base')));

  // Links to Trade; the halted market says View
  const links = await page.locator('.market-table tbody tr').evaluateAll((trs) => trs.map((tr) => [tr.querySelector('.market-link').getAttribute('href'), tr.querySelector('.col-action a').getAttribute('href'), tr.querySelector('.col-action a').textContent]));
  check('every market links to its trade page, twice', links.every(([a, b], i) => a === b && a === ['/trade/BTC-USDT', '/trade/ETH-USDT', '/trade/SOL-USDT', '/trade/BNB-USDT'][i]), JSON.stringify(links));
  check('the open ones say Trade, the halted one View', JSON.stringify(links.map((l) => l[2])) === '["Trade","Trade","Trade","View"]');
  check('BNB is halted, and the note under the table says so', /halted/.test(await page.locator('.market-table tbody tr').nth(3).getAttribute('class')) && /BNB\/USDT/.test(await text('.markets-note')), await text('.markets-note'));
  check('a trade button names its market', (await page.getAttribute('.market-table tbody tr .col-action a', 'aria-label')) === 'Trade BTC/USDT');
  const before = (await page.locator('.market-table tbody .col-last').allTextContents()).join();
  const moved = await page.waitForFunction((b) => [...document.querySelectorAll('.market-table tbody .col-last')].map((e) => e.textContent).join() !== b, before, { timeout: 20000 }).then(() => true, () => false);
  check('prices update live', moved);

  // Tabs and their counts
  const gainers = await count('Gainers');
  const losers = await count('Losers');
  check('tab counts: all four, no watchlist for a visitor', (await count('All')) === 4 && (await count('Watchlist')) === 0 && gainers + losers <= 4, `${gainers} up, ${losers} down`);
  await page.click('.markets-tabs .tab:has-text("Gainers")');
  await page.waitForTimeout(150);
  check('Gainers shows the markets that are up', (await rows().count()) === gainers && (gainers === 0 || (await changes()).every((c) => c > 0)) && (await page.getAttribute('.markets-tabs .tab:has-text("Gainers")', 'aria-selected')) === 'true');
  await page.click('.markets-tabs .tab:has-text("Losers")');
  await page.waitForTimeout(150);
  check('Losers shows the markets that are down', (await rows().count()) === losers && (losers === 0 || (await changes()).every((c) => c < 0)));
  await page.click('.markets-tabs .tab:has-text("Watchlist")');
  await page.waitForSelector('.markets-panel .empty-state');
  check('a visitor\'s watchlist asks them to log in', /Your watchlist lives on your account/.test(await text('.markets-panel .empty-state')) && (await page.getAttribute('.markets-panel .empty-state a', 'href')) === '/login?next=%2Fmarkets');
  await page.click('.markets-tabs .tab:has-text("All")');
  await page.waitForTimeout(150);

  // Search by code, name or pair
  await search('sol');
  check('search by code', JSON.stringify(await pairs()) === '["SOL/USDT"]', (await pairs()).join(', '));
  await search('Bitcoin');
  check('search by name', JSON.stringify(await pairs()) === '["BTC/USDT"]');
  await search('eth/usdt');
  check('search by pair', JSON.stringify(await pairs()) === '["ETH/USDT"]');
  await search('b');
  check('a letter finds every match', JSON.stringify(await pairs()) === '["BTC/USDT","BNB/USDT"]', (await pairs()).join(', '));
  await search('xyz');
  await page.waitForSelector('.markets-panel .empty-state');
  check('no match says so, with the words searched', /No markets match that/.test(await text('.markets-panel .empty-state')) && /Nothing is called "xyz"/.test(await text('.markets-panel .empty-state')));
  await search('');
  check('clearing the search shows all four again', (await rows().count()) === 4);

  // Sorting: descending, ascending, then back to the list's order
  const lastSort = page.locator('.market-table th.col-last');
  await page.click('.market-table th.col-last .sort-btn');
  await page.waitForTimeout(150);
  check('sort by last price, highest first', (await lastSort.getAttribute('aria-sort')) === 'descending' && ordered(await numbers('.market-table tbody .col-last'), 'desc') && /▼/.test(await lastSort.innerText()));
  await page.click('.market-table th.col-last .sort-btn');
  await page.waitForTimeout(150);
  check('again: lowest first', (await lastSort.getAttribute('aria-sort')) === 'ascending' && ordered(await numbers('.market-table tbody .col-last'), 'asc'));
  await page.click('.market-table th.col-last .sort-btn');
  await page.waitForTimeout(150);
  check('again: the list\'s own order', (await lastSort.getAttribute('aria-sort')) === 'none' && JSON.stringify(await pairs()) === '["BTC/USDT","ETH/USDT","SOL/USDT","BNB/USDT"]');
  await page.click('.market-table th.col-change .sort-btn');
  await page.waitForTimeout(150);
  check('sort by 24h change, biggest rise first', ordered(await changes(), 'desc') && (await page.getAttribute('.market-table th.col-last', 'aria-sort')) === 'none', (await changes()).join(' '));
  await page.click('.market-table th.col-change .sort-btn');
  await page.click('.market-table th.col-change .sort-btn');
  await page.waitForTimeout(150);

  // A visitor's star leads to the login, which comes back here
  await page.click('.market-table tbody tr:first-child .star-btn');
  await page.waitForURL('**/login?next=%2Fmarkets');
  check('a visitor\'s star asks them to log in', /Log in to keep a watchlist/.test(await text('#toasts')));

  // The demo trader's watchlist: BTC and ETH; a star changes it, and it stays
  await signIn('demo', { fresh: false });
  await page.goto(`${base}/markets`);
  await page.waitForSelector('.market-table tbody tr');
  await page.waitForFunction(() => document.querySelectorAll('.star-btn[aria-pressed="true"]').length === 2);
  check('the trader\'s watchlist: BTC and ETH', (await count('Watchlist')) === 2
    && (await page.getAttribute('.market-table tbody tr:nth-child(1) .star-btn', 'aria-label')) === 'Remove BTC/USDT from your watchlist');
  await page.click('.market-table tbody tr:nth-child(3) .star-btn');
  await page.waitForFunction(() => document.querySelector('.market-table tbody tr:nth-child(3) .star-btn')?.getAttribute('aria-pressed') === 'true');
  await page.click('.market-table tbody tr:nth-child(2) .star-btn');
  await page.waitForFunction(() => document.querySelector('.market-table tbody tr:nth-child(2) .star-btn')?.getAttribute('aria-pressed') === 'false');
  await page.waitForTimeout(300);
  const saved = await asPage('GET', '/users/me/watchlist');
  check('starring SOL and unstarring ETH reach the account', JSON.stringify([...saved.data.watchlist].sort()) === '["BTC-USDT","SOL-USDT"]', JSON.stringify(saved.data));
  await page.click('.markets-tabs .tab:has-text("Watchlist")');
  await page.waitForTimeout(150);
  check('the Watchlist tab shows them', JSON.stringify(await pairs()) === '["BTC/USDT","SOL/USDT"]', (await pairs()).join(', '));
  await page.reload();
  await page.waitForSelector('.market-table tbody tr');
  await page.waitForFunction(() => document.querySelectorAll('.star-btn[aria-pressed="true"]').length === 2);
  check('and after a reload', (await count('Watchlist')) === 2);

  // A market's Trade button opens it
  await page.click('.market-table tbody tr:nth-child(2) .col-action a');
  await page.waitForURL('**/trade/ETH-USDT');
  await page.waitForSelector('.trade-page');
  check('Trade opens the market', (await page.title()).startsWith('ETH/USDT · Trade'), await page.title());

  await page.goto(`${base}/markets`);
  await page.waitForSelector('.market-table tbody tr');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  check('no sideways scroll on phones', await page.evaluate(() => document.documentElement.scrollWidth <= 390));
} catch (err) {
  fail(err);
} finally {
  await finish();
}
