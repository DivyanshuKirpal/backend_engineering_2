// Drives F7's three uses of Redis over the API, on a server with the rate
// limits on (the other checks run with RATE_LIMITS=false): the market and
// asset caches with X-Cache and their invalidation, each rate-limit rule with
// its 429 RATE_LIMITED and Retry-After, and the idempotency keys. Without
// REDIS_URL all of it runs in the server's memory; CI runs this file once more
// with a Redis service, so the Redis path is checked too.
import { start } from './harness.mjs';

const { base, check, fail, finish } = await start({ browser: false, settings: { RATE_LIMITS: 'true', DEMO_LATENCY: 'false' } });

/** One API call, with its headers: { status, headers, body }. */
const call = async (method, path, body, { token, headers = {} } = {}) => {
  const res = await fetch(`${base}/api/v1${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, headers: res.headers, body: res.status === 204 ? null : await res.json().catch(() => null) };
};
const limited = (r) => r.status === 429 && r.body?.error?.code === 'RATE_LIMITED' && /^\d+$/.test(r.headers.get('retry-after') ?? '');
const signIn = async (email, password = 'orichal-demo') => {
  const first = await call('POST', '/auth/login', { email, password });
  if (!first.body?.data?.requires2fa) return first.body?.data?.accessToken;
  return (await call('POST', '/auth/login/2fa', { loginTicket: first.body.data.loginTicket, code: '123456' })).body?.data?.accessToken;
};
const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

try {
  const health = await call('GET', '/health');
  check('the health route reports Redis', health.body.data.redis === (process.env.REDIS_URL ? 'up' : 'off'), health.body.data.redis);

  // The caches: a miss, then a hit; the live ticker is never cached
  const m1 = await call('GET', '/markets');
  const m2 = await call('GET', '/markets');
  check('GET /markets: MISS, then HIT', m1.headers.get('x-cache') === 'MISS' && m2.headers.get('x-cache') === 'HIT', `${m1.headers.get('x-cache')} ${m2.headers.get('x-cache')}`);
  const rules = (r) => JSON.stringify(r.body.data.markets.map(({ ticker, ...rest }) => (ticker ? rest : null)));
  check('the cached list has the same rules and status, and a ticker on every market', rules(m1) === rules(m2) && m2.body.data.markets.every((m) => m.ticker?.last));
  const a1 = await call('GET', '/assets');
  const a2 = await call('GET', '/assets');
  check('GET /assets: MISS, then HIT, the same list', a1.headers.get('x-cache') === 'MISS' && a2.headers.get('x-cache') === 'HIT' && JSON.stringify(a1.body) === JSON.stringify(a2.body));

  // An admin halts SOL: the next read is a miss with the new status
  const admin = await signIn('admin@orichal.app');
  const halt = await call('PATCH', '/admin/markets/SOL-USDT', { status: 'halted' }, { token: admin });
  const m3 = await call('GET', '/markets');
  check('after the admin halts SOL, a MISS with the new status', halt.status === 200 && m3.headers.get('x-cache') === 'MISS' && m3.body.data.markets.find((m) => m.symbol === 'SOL-USDT').status === 'halted');
  await call('PATCH', '/admin/markets/SOL-USDT', { status: 'active' }, { token: admin });
  const m4 = await call('GET', '/markets');
  check('and again when it resumes', m4.headers.get('x-cache') === 'MISS' && m4.body.data.markets.find((m) => m.symbol === 'SOL-USDT').status === 'active');

  // Log in: 5 a minute for one IP and email (an email with no account, so nothing locks)
  const tries = [];
  for (let i = 0; i < 6; i += 1) tries.push(await call('POST', '/auth/login', { email: 'nobody@orichal.app', password: `wrong-${i}` }));
  check('five wrong logins for one email are answered', tries.slice(0, 5).every((r) => r.status === 401), tries.map((r) => r.status).join(' '));
  check('the sixth is 429 RATE_LIMITED with Retry-After', limited(tries[5]) && Number(tries[5].headers.get('retry-after')) <= 60, `${tries[5].status} retry-after ${tries[5].headers.get('retry-after')}`);
  const other = await call('POST', '/auth/login', { email: 'someone-else@orichal.app', password: 'wrong' });
  check('another email from the same IP is still answered', other.status === 401, String(other.status));

  // 2FA codes: 5 a minute for one login ticket
  const ticket = (await call('POST', '/auth/login', { email: 'demo@orichal.app', password: 'orichal-demo' })).body.data.loginTicket;
  const codes = [];
  for (let i = 0; i < 6; i += 1) codes.push(await call('POST', '/auth/login/2fa', { loginTicket: ticket, code: '000000' }));
  check('the sixth code for one ticket is 429', codes.slice(0, 5).every((r) => r.status !== 429) && limited(codes[5]), codes.map((r) => r.status).join(' '));

  // Register: 10 an hour for one IP
  const signups = [];
  for (let i = 0; i < 11; i += 1) {
    signups.push(await call('POST', '/auth/register', { email: `limit-${i}-${Date.now()}@orichal.app`, password: 'Orichal-Demo-Pass-2026', displayName: `Limit ${i}`, acceptTerms: true }));
  }
  check('ten sign-ups from one IP, then 429', signups.slice(0, 10).every((r) => r.status === 201) && limited(signups[10]), signups.map((r) => r.status).join(' '));

  // Orders: 10 a second for one user, placing and cancelling together
  const trader = await signIn('demo@orichal.app');
  const bid = (n) => call('POST', '/orders', { market: 'BTC-USDT', side: 'buy', type: 'limit', price: '30000.00', quantity: '0.00100' }, { token: trader, headers: { 'Idempotency-Key': `burst-${n}-${Date.now()}` } });
  const burst = await Promise.all(Array.from({ length: 11 }, (_, n) => bid(n)));
  const placed = burst.filter((r) => r.status === 202).length;
  check('eleven orders at once: ten placed, one 429', placed === 10 && burst.filter(limited).length === 1, burst.map((r) => r.status).join(' '));
  await later(1100);
  const ids = burst.filter((r) => r.status === 202).map((r) => r.body.data.order.id);
  const mixed = await Promise.all([...ids.slice(0, 6).map((id) => call('DELETE', `/orders/${id}`, null, { token: trader })), ...Array.from({ length: 5 }, (_, n) => bid(100 + n))]);
  check('cancelling counts with placing: eleven at once, one 429', mixed.filter(limited).length === 1, mixed.map((r) => r.status).join(' '));
  await later(1100);
  await call('DELETE', '/orders', null, { token: trader });

  // Deposits: 5 a minute for one user
  const deposits = [];
  for (let i = 0; i < 6; i += 1) deposits.push(await call('POST', '/wallet/deposits', { asset: 'USDT', amount: '1' }, { token: trader }));
  check('five deposits a minute, then 429', deposits.slice(0, 5).every((r) => r.status === 201) && limited(deposits[5]), deposits.map((r) => r.status).join(' '));

  // Everything else: 120 a minute for one user
  const fresh = signups[0].body.data.accessToken;
  const reads = [];
  for (let i = 0; i < 121; i += 1) reads.push((await call('GET', '/users/me', null, { token: fresh })).status);
  check('120 requests a minute for a user, then 429', reads.slice(0, 120).every((s) => s === 200) && reads[120] === 429, `${reads.filter((s) => s === 200).length} answered`);

  // Idempotency: one order per key, and the same answer to a retry
  const key = `retry-${Date.now()}`;
  const order = { market: 'BTC-USDT', side: 'buy', type: 'limit', price: '30001.00', quantity: '0.00100' };
  const first = await call('POST', '/orders', order, { token: trader, headers: { 'Idempotency-Key': key } });
  const again = await call('POST', '/orders', order, { token: trader, headers: { 'Idempotency-Key': key } });
  check('a retry with the same key gets the first answer', first.status === 202 && again.status === 202 && JSON.stringify(first.body) === JSON.stringify(again.body));
  const mine = (await call('GET', '/orders?status=open&market=BTC-USDT', null, { token: trader })).body.data.items ?? [];
  check('and places one order', mine.filter((o) => o.clientOrderId === key || o.id === first.body.data.order.id).length === 1);
  const twin = `twin-${Date.now()}`;
  const pair = await Promise.all([0, 1].map(() => call('POST', '/orders', { ...order, price: '30002.00' }, { token: trader, headers: { 'Idempotency-Key': twin } })));
  const sameOrder = pair.every((r) => r.status === 202) && pair[0].body.data.order.id === pair[1].body.data.order.id;
  const oneRefused = pair.filter((r) => r.status === 409 && r.body.error.code === 'CONFLICT').length === 1 && pair.some((r) => r.status === 202);
  check('two at once with one key: one order, the other told to wait (409) or given the same answer', sameOrder || oneRefused, pair.map((r) => r.status).join(' '));
  // A user who hasn't deposited this minute (the trader has used up theirs)
  const depositor = signups[1].body.data.accessToken;
  const dKey = `deposit-${Date.now()}`;
  const d1 = await call('POST', '/wallet/deposits', { asset: 'USDT', amount: '2' }, { token: depositor, headers: { 'Idempotency-Key': dKey } });
  const d2 = await call('POST', '/wallet/deposits', { asset: 'USDT', amount: '2' }, { token: depositor, headers: { 'Idempotency-Key': dKey } });
  check('a deposit retried with its key is one deposit', d1.status === 201 && JSON.stringify(d1.body) === JSON.stringify(d2.body), `${d1.status} ${d2.status}`);

  // Anonymous calls: 600 a minute for one IP
  let answered = 0;
  let refusal = null;
  for (let i = 0; i < 700 && !refusal; i += 1) {
    const r = await call('GET', '/assets');
    if (r.status === 200) answered += 1;
    else refusal = r;
  }
  check('anonymous calls from one IP: 600 a minute, then 429', refusal && limited(refusal) && answered <= 600 && answered > 500, `${answered} answered`);
} catch (err) {
  fail(err);
} finally {
  await finish();
}
