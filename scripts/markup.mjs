// npm run markup                 records the baseline: a normalised outline of every route's DOM
// npm run markup -- --compare    compares the client as it is now with the baseline; exit 1 on any difference
// npm run markup -- --only=wallet,trade-symbol    just those routes, by file name or path (either mode)
//
// The React migration (F5 to F11) must keep the markup the CE-2 client built:
// the CSS and the behaviour checks depend on it. This script opens every route
// of client/src/app/routes.js at 1440 px on freshly reset demo data, signed in
// as the route needs, and writes one outline per route to
// scripts/data/markup-baseline/<route>.json: the element tree under #app with
// each element's tag, classes, role, aria-* attributes, `for`, an input's type
// and a link's path, and its own text with digits masked. A run of siblings with
// the same signature collapses into its first, marked as a list, so a list's
// length doesn't matter. Prices tick and the simulator trades while a page is
// open, so a few things that change on their own are normalised too (see below).

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { ensureBuild, root, signInPage, startServer } from './checks/harness.mjs';

const args = process.argv.slice(2);
const compare = args.includes('--compare');
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const dir = join(root, 'scripts', 'data', 'markup-baseline');

// The server serves the client's build: make one if there is none
ensureBuild();

// The routes, read as text: after F4 routes.js uses import.meta.glob, which only Vite understands
const routes = [...readFileSync(join(root, 'client', 'src', 'app', 'routes.js'), 'utf8')
  .matchAll(/\{ path: '([^']+)',[^\n]*?access: '(\w+)'/g)]
  .map(([, path, access]) => ({ path, access }));

// A sample value for each route parameter; the demo user's id comes from the seed data
const demoId = JSON.parse(readFileSync(join(root, 'client', 'src', 'models', 'data', 'users.json'), 'utf8'))
  .data.items.find((u) => u.email === 'demo@orichal.app').id;
const SAMPLES = { ':symbol': 'BTC-USDT', ':code': 'BTC', ':slug': 'terms', ':id': demoId };
const urlOf = (path) => (path === '*' ? '/no-such-page' : path.replace(/:\w+/g, (p) => SAMPLES[p]));
const fileOf = (path) => (path === '*' ? 'not-found' : path === '/' ? 'home' : path.slice(1).replace(/[/:]+/g, '-'));
const roleOf = (access) => (access === 'user' ? 'demo' : access === 'admin' ? 'admin' : undefined);

/** Runs in the page: the outline of #app, and the title. */
function outline() {
  // Classes that follow the market's last move, the age of a status, or a focus ring, not the markup
  const VOLATILE = /^(up|down|flat|tone-up|tone-down|tone-flat|is-up|is-down|flash|flash-up|flash-down|pulse|is-stale|is-fresh)$/;
  const mask = (s) => s
    .replace(/[0-9a-f]{24}/g, ':id') // ids made at run time
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\d+/g, '#') // numbers, times and counts
    .replace(/[▲▼]/g, '△') // which way the price last moved
    .replace(/[+−-](?=#)/g, '±'); // and its sign
  const signature = (o) => `${o.tag}.${o.class ?? ''}[${o.role ?? ''}]`;
  const walk = (el) => {
    const o = { tag: el.tagName.toLowerCase() };
    const cls = [...el.classList].filter((c) => !VOLATILE.test(c)).sort();
    if (cls.length) o.class = cls.join(' ');
    for (const name of el.getAttributeNames().sort()) {
      const value = el.getAttribute(name);
      if (name === 'role' || name === 'for' || name.startsWith('aria-')) o[name] = mask(value);
      else if (name === 'type' && el.tagName === 'INPUT') o.type = value;
      else if (name === 'href') o.href = mask(new URL(value, location.href).pathname);
    }
    const text = mask([...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(' '));
    if (text) o.text = text;
    const kids = [];
    for (const child of el.children) {
      if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(child.tagName)) continue;
      const k = walk(child);
      const last = kids[kids.length - 1];
      if (last && signature(last) === signature(k)) last.list = true; // a run of the same element
      else kids.push(k);
    }
    if (kids.length) o.children = kids;
    return o;
  };
  return { title: document.title, app: walk(document.getElementById('app')) };
}

// Text that follows the clock: the price chart's time axis labels the candle
// that crosses midnight with its date ("14 Dec") and the others with an hour
// ("08:00"), so which comes first depends on when the page is drawn. Masked,
// they are "# Mon" or "#:#": either one matches.
const CLOCK_TEXT = [/ > g\.chart-times > text$/];
const clockLabel = (s) => typeof s === 'string' && /^(# [A-Z][a-z]{2}|#:#)$/.test(s);

// Dates follow the calendar too: masked, "30 Nov" is "# Nov", and the
// dashboard's fourteen days start in another month as the days go by. A day
// and its month compare as "# Mon" on both sides, so only the markup counts.
const DATE = /# (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g;
const undated = (v) => JSON.stringify(v)?.replace(DATE, '# Mon');

/** The differences between two outlines, as readable lines. */
function differences(a, b, at = 'app', out = []) {
  const label = (o) => `${o.tag}${o.class ? `.${o.class.replace(/ /g, '.')}` : ''}`;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'children') continue;
    if (key === 'text' && CLOCK_TEXT.some((p) => p.test(at)) && clockLabel(a.text) && clockLabel(b.text)) continue;
    if (undated(a[key]) !== undated(b[key])) out.push(`${at}: ${key} ${JSON.stringify(a[key])} → ${JSON.stringify(b[key])}`);
  }
  const ka = a.children ?? [];
  const kb = b.children ?? [];
  if (ka.length !== kb.length) out.push(`${at}: ${ka.length} children → ${kb.length} (${ka.map(label).join(', ')} → ${kb.map(label).join(', ')})`);
  for (let i = 0; i < Math.min(ka.length, kb.length); i += 1) differences(ka[i], kb[i], `${at} > ${label(kb[i])}`, out);
  return out;
}

const server = await startServer({ DEMO_LATENCY: 'false' });
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

let changed = 0;
let checked = 0;
try {
  if (!compare) mkdirSync(dir, { recursive: true });
  for (const route of routes) {
    if (only && !only.includes(route.path) && !only.includes(fileOf(route.path))) continue;
    // Fresh demo data for every route, signed in as the route needs
    await signInPage(page, server.base, roleOf(route.access), { fresh: true });
    await page.goto(`${server.base}${urlOf(route.path)}`);
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => !document.querySelector('.boot, .spinner, .skeleton, .skeleton-line, [aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(800);
    const now = await page.evaluate(outline);
    const file = join(dir, `${fileOf(route.path)}.json`);
    checked += 1;
    if (!compare) {
      writeFileSync(file, `${JSON.stringify({ route: route.path, url: urlOf(route.path), access: route.access, ...now }, null, 2)}\n`);
      console.log(`recorded ${route.path}`);
      continue;
    }
    if (!existsSync(file)) {
      changed += 1;
      console.log(`${route.path}: no baseline`);
      continue;
    }
    const base = JSON.parse(readFileSync(file, 'utf8'));
    const diff = differences(base.app, now.app);
    if (base.title !== now.title) diff.unshift(`title ${JSON.stringify(base.title)} → ${JSON.stringify(now.title)}`);
    if (diff.length) {
      changed += 1;
      console.log(`${route.path}: ${diff.length} difference${diff.length === 1 ? '' : 's'}`);
      for (const line of diff.slice(0, 12)) console.log(`  ${line}`);
      if (diff.length > 12) console.log(`  … and ${diff.length - 12} more`);
    } else console.log(`${route.path}: same`);
  }
  if (compare && !only) {
    const known = new Set(routes.map((r) => `${fileOf(r.path)}.json`));
    for (const f of readdirSync(dir)) if (!known.has(f)) console.log(`${f}: a baseline without a route`);
  }
} finally {
  await browser.close();
  await server.stop();
}

if (errors.length) console.log(`page errors: ${[...new Set(errors)].slice(0, 5).join(' | ')}`);
console.log(compare ? `${checked} routes compared, ${changed} with differences` : `${checked} routes recorded in ${dir}`);
process.exitCode = compare && changed ? 1 : 0;
