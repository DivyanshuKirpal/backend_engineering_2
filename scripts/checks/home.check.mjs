// Drives Home: the pitch and its links, the live BTC/USDT ladder with the
// sample order marked as yours, the ticker strip, the last 24 hours' movers,
// how the exchange works, and the sign-up banner that only visitors see.
import { start } from './harness.mjs';

const { page, base, check, fail, finish, signIn } = await start();
const text = (sel) => page.locator(sel).first().innerText();
// The words as written, before CSS sets them in capitals
const words = async (sel) => (await page.locator(sel).first().textContent()).replace(/\s+/g, ' ').trim();
const hrefs = (sel) => page.locator(sel).evaluateAll((els) => els.map((e) => e.getAttribute('href')));
const MARKETS = ['/trade/BTC-USDT', '/trade/ETH-USDT', '/trade/SOL-USDT', '/trade/BNB-USDT'];

try {
  await signIn('guest');
  await page.goto(`${base}/`);
  await page.waitForSelector('.hero-card .ladder-row');
  check('title', (await page.title()) === 'Simulated spot exchange · Orichal', await page.title());
  check('the pitch', (await text('h1')) === 'Trade on an engine you can see into.' && (await words('.hero .eyebrow')) === 'Simulated spot exchange · demo funds');
  check('a visitor is asked to sign up', (await page.getAttribute('.hero-actions .btn-primary', 'href')) === '/register' && (await text('.hero-actions .btn-primary')) === 'Create a demo account');
  check('and can browse the markets', (await page.getAttribute('.hero-actions .btn-secondary', 'href')) === '/markets');
  check('no card and no real money', /No card and no real money/.test(await text('.hero-note')));

  // The live ladder: five levels a side, and the sample buy as the best bid, marked as yours
  check('the ladder card', (await words('.hero-card-head .panel-label')) === 'BTC/USDT · Price ladder');
  const asks = await page.locator('.hero-card .ladder-asks .ladder-row').count();
  const bids = await page.locator('.hero-card .ladder-bids .ladder-row').count();
  check('five asks and five bids', asks === 5 && bids === 5, `${asks} asks, ${bids} bids`);
  check('the sample order is the best bid, marked as yours', (await page.locator('.hero-card .ladder-mine').count()) === 1
    && await page.locator('.hero-card .ladder-bids .ladder-row').first().evaluate((r) => r.classList.contains('ladder-mine'))
    && (await text('.hero-card .ladder-mine .ladder-size-text')) === '0.02000'
    && (await text('.hero-card .ladder-mine .ladder-tag')) === 'You · 1st in queue');
  check('the last price and the spread between the sides', /Last/.test(await text('.hero-card .ladder-last-label')) && /Spread|No spread/.test(await text('.hero-card .ladder-spread')));
  const steps = await page.locator('.hero-timeline li').allInnerTexts();
  check('its timeline: placed, on the book, waiting to fill', steps.length === 3 && /^Placed/.test(steps[0]) && /^On the book/.test(steps[1]) && /Filled\s+waiting for a seller/.test(steps[2]), steps.join(' | '));
  check('and the ledger entry it writes', /^ledger · order_lock · USDT \S+ free, \S+ locked$/.test(await text('.hero-ledger')), await text('.hero-ledger'));

  // The ticker strip: every market, live, each a link to its trade page
  check('the ticker strip links each market to its trade page', JSON.stringify(await hrefs('.ticker-strip a.ticker-cell')) === JSON.stringify(MARKETS));
  const label = await page.getAttribute('.ticker-strip a.ticker-cell', 'aria-label');
  check('each cell says what it is to a screen reader', /^BTC\/USDT, Bitcoin, [\d,.]+, (up|down|unchanged)[^,]*\. Trade it\.$/.test(label), label);
  const before = await text('.ticker-strip') + await text('.hero-card');
  const moved = await page.waitForFunction((b) => document.querySelector('.ticker-strip').innerText + document.querySelector('.hero-card').innerText !== b, before, { timeout: 20000 }).then(() => true, () => false);
  check('prices and the ladder move live', moved);

  // The movers: gainers, losers and the most traded, each a link to its market
  const cards = await page.locator('.movers-card .movers-label').allTextContents();
  check('three movers cards', JSON.stringify(cards) === '["Gainers","Losers","Most traded"]', cards.join(', '));
  check('the most traded three, by volume in USDT', (await page.locator('#traded ~ .movers-list .movers-row, .movers-card:has(#traded) .movers-row').count()) === 3
    && /USDT$/.test(await text('.movers-card:has(#traded) .movers-row')));
  const moverLinks = await hrefs('.movers-row');
  check('every mover links to its trade page', moverLinks.length > 0 && moverLinks.every((h) => MARKETS.includes(h)), moverLinks.join(' '));
  check('a link to all markets', (await page.getAttribute('.movers .home-heading-row a', 'href')) === '/markets');

  // How it works, and the banner for visitors
  const features = await page.locator('.feature-number').allInnerTexts();
  check('six features, numbered', JSON.stringify(features) === '["01","02","03","04","05","06"]' && /Price first, then time/.test(await text('.feature-grid')));
  check('the banner asks a visitor to start', /Start with 10,000 demo USDT\./.test(await text('.cta')) && (await page.getAttribute('.cta a', 'href')) === '/register');

  // A ticker cell opens its market, without loading the document again
  await page.evaluate(() => { window.__stayed = true; });
  await page.click('.ticker-strip a[href="/trade/ETH-USDT"]');
  await page.waitForURL('**/trade/ETH-USDT');
  await page.waitForSelector('.trade-page');
  check('a ticker cell opens its trade page', (await page.title()).startsWith('ETH/USDT · Trade') && await page.evaluate(() => window.__stayed === true), await page.title());

  // Signed in: the pitch leads to the trade screen, and the visitor's extras go
  await signIn('demo', { fresh: false });
  await page.goto(`${base}/`);
  await page.waitForSelector('.hero-card .ladder-row');
  check('signed in, the main button opens the trade screen', (await page.getAttribute('.hero-actions .btn-primary', 'href')) === '/trade/BTC-USDT' && (await text('.hero-actions .btn-primary')) === 'Open the trade screen');
  check('no sign-up note and no banner', (await page.locator('.hero-note').count()) === 0 && (await page.locator('.cta').count()) === 0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  check('no sideways scroll on phones', await page.evaluate(() => document.documentElement.scrollWidth <= 390));
} catch (err) {
  fail(err);
} finally {
  await finish();
}
