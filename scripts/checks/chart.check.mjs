// Drives the trade page's price chart (F10): React renders the box, and the
// chart is drawn into it by an effect, through a ref. It draws once measured,
// redraws when its data or its size changes, and leaves the drawing alone
// when the rest of the page renders (the readout, the book); there is never
// more than one SVG in the box.
import { start } from './harness.mjs';

const { page, base, check, fail, finish } = await start();
const svgs = () => page.locator('#trade-chart .chart > svg.chart-svg').count();
const svgWidth = () => page.locator('#trade-chart .chart > svg.chart-svg').getAttribute('width');
/** Marks the SVG that's there now, to tell later whether it's still the same element. */
const mark = () => page.evaluate(() => {
  const el = document.querySelector('#trade-chart .chart > svg.chart-svg');
  if (el) el.dataset.seen = 'yes';
  return Boolean(el);
});
const same = () => page.evaluate(() => document.querySelector('#trade-chart .chart > svg.chart-svg')?.dataset.seen === 'yes');

try {
  await page.goto(`${base}/trade/BTC-USDT`);
  await page.waitForSelector('#trade-chart .chart > svg.chart-svg g.chart-candles > g');
  check('the chart is drawn', (await svgs()) === 1 && Number(await svgWidth()) > 400);
  check('with its candles, grid, axis and times', await page.evaluate(() => {
    const svg = document.querySelector('#trade-chart svg.chart-svg');
    return ['g.chart-grid', 'g.chart-volume', 'line.chart-last-line', 'g.chart-candles', 'g.chart-axis', 'g.chart-last-tag', 'g.chart-times'].every((sel) => svg.querySelector(`:scope > ${sel}`));
  }));
  check('it names itself for screen readers', /BTC\/USDT price chart/.test(await page.locator('#trade-chart svg.chart-svg').getAttribute('aria-label')));

  // Hovering changes the readout above it, so the page renders again. The
  // simulator keeps trading, and a new print may redraw the chart; what must
  // never happen is a redraw with nothing changed: the same SVG drawn again.
  await page.evaluate(() => {
    const box = document.querySelector('#trade-chart .chart');
    const seen = { redraws: 0, needless: 0, readouts: 0, last: box.querySelector('svg.chart-svg').outerHTML };
    window.chartSeen = seen;
    new MutationObserver((records) => {
      for (const r of records) {
        for (const n of r.addedNodes) {
          if (n.nodeName.toLowerCase() !== 'svg') continue;
          seen.redraws += 1;
          if (n.outerHTML === seen.last) seen.needless += 1;
          seen.last = n.outerHTML;
        }
      }
    }).observe(box, { childList: true });
    new MutationObserver(() => { seen.readouts += 1; }).observe(document.querySelector('#trade-chart .chart-head'), { childList: true, subtree: true, characterData: true });
  });
  const box = await page.locator('#trade-chart .chart').boundingBox();
  for (let i = 0; i < 8; i += 1) {
    await page.mouse.move(box.x + 30 + i * 45, box.y + box.height / 3);
    await page.waitForTimeout(150);
  }
  const seen = await page.evaluate(() => { const { last, ...rest } = window.chartSeen; return rest; });
  check('hovering moves the readout', seen.readouts >= 3, JSON.stringify(seen));
  check('and never draws the same chart twice', seen.needless === 0 && (await svgs()) === 1, JSON.stringify(seen));
  await page.mouse.move(5, 5);

  // A new interval: candles load again, and a new drawing replaces the old
  await mark();
  await page.click('.interval-btn:has-text("1h")');
  await page.waitForFunction(() => {
    const el = document.querySelector('#trade-chart .chart > svg.chart-svg');
    return el && el.dataset.seen !== 'yes';
  }, null, { timeout: 15000 }).catch(() => {});
  check('an interval change redraws it', !(await same()) && (await svgs()) === 1);

  // Another window size: the box is measured again and a drawing that fits it
  // replaces the old one (below 1200 px the grid moves a column, so the chart
  // grows here)
  const wide = Number(await svgWidth());
  await mark();
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.waitForFunction((w) => Number(document.querySelector('#trade-chart .chart > svg.chart-svg')?.getAttribute('width')) !== w, wide, { timeout: 5000 }).catch(() => {});
  const resized = Number(await svgWidth());
  check('a resize redraws it at the new size', resized !== wide && !(await same()) && (await svgs()) === 1, `${wide} → ${resized}`);
  const fits = await page.evaluate(() => {
    const box = document.querySelector('#trade-chart .chart');
    const svg = box.querySelector('svg.chart-svg');
    return Math.abs(Number(svg.getAttribute('width')) - Math.floor(box.clientWidth)) <= 1;
  });
  check('and it fills the box', fits);

  // Another market: the page mounts afresh, with one drawing
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('app:navigate', { detail: { to: '/trade/ETH-USDT' } })));
  await page.waitForFunction(() => /ETH\/USDT price chart/.test(document.querySelector('#trade-chart svg.chart-svg')?.getAttribute('aria-label') ?? ''), null, { timeout: 15000 }).catch(() => {});
  check('another market draws its own chart', (await svgs()) === 1 && /ETH\/USDT/.test(await page.locator('#trade-chart svg.chart-svg').getAttribute('aria-label')));
} catch (err) {
  fail(err);
} finally {
  await finish();
}
