// The /api/v1 router and the adapter that mounts the handler tables on it.
//
// Each handler file (presenter/handlers/) exports rows of [method, path,
// handler], as the mock had them. A handler takes a context and returns
// { status, data } (or { file }, for an image); it never touches Express. The
// adapter registers each row with router.get/post/patch/put/delete, puts the
// route's upload and validation middleware in front of it, builds the context
// from Express's req and res, calls the handler, and answers through respond.js.
// A thrown ApiError goes to middleware/errorHandler.js by itself (Express 5).
//
// In front of every route: wait for the exchange (a demo reset may be under
// way), plus the mock's simulated network delay when DEMO_LATENCY is on; with
// DEMO_CONTROLS, the fail-next switch; then authenticate, which finds out who is
// asking, and the rate limits (F7). The private groups need a signed-in user,
// and /admin an admin. Orders, deposits and withdrawals run once per
// Idempotency-Key; the market and asset lists say X-Cache: HIT or MISS.

import { Router } from 'express';
import { mongoState } from '../../config/db.js';
import { env } from '../../config/env.js';
import { conflict } from '../../lib/errors.js';
import { redisState } from '../../lib/redis.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/authorize.js';
import { failNext } from '../../middleware/failNext.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { kycImages } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import { whenReady } from '../../model/exchange/lifecycle.js';
import * as idempotency from '../../model/idempotency.js';
import { flush, flushState } from '../../model/store.js';
import admin from '../../presenter/handlers/admin.js';
import auth from '../../presenter/handlers/auth.js';
import { demoRoutes, testRoutes } from '../../presenter/handlers/demo.js';
import kyc from '../../presenter/handlers/kyc.js';
import markets from '../../presenter/handlers/markets.js';
import notifications from '../../presenter/handlers/notifications.js';
import orders from '../../presenter/handlers/orders.js';
import users from '../../presenter/handlers/users.js';
import wallet from '../../presenter/handlers/wallet.js';
import { VALIDATORS } from '../../presenter/validators/index.js';
import { accepted, created, file, noContent, ok } from '../http/respond.js';

export const ROUTES = [...auth, ...users, ...markets, ...orders, ...wallet, ...kyc, ...notifications, ...admin];

const ANSWER = { 200: ok, 201: created, 202: accepted, 204: noContent };

// The routes that take a FormData body (multipart/form-data) instead of JSON
const UPLOADS = { 'POST /kyc': kycImages };

// The routes that take an Idempotency-Key (section 4): a retry with the same key
// gets the first answer back instead of a second order, deposit or withdrawal
const IDEMPOTENT = new Set(['POST /orders', 'POST /wallet/deposits', 'POST /wallet/withdrawals']);

const LATENCY = { GET: [140, 380], WRITE: [220, 520] };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function exchangeReady(req, res, next) {
  await whenReady();
  if (env.DEMO_LATENCY) {
    const [lo, hi] = req.method === 'GET' ? LATENCY.GET : LATENCY.WRITE;
    await sleep(lo + Math.random() * (hi - lo));
    await whenReady();
  }
  next();
}

/**
 * The context a handler gets: what the mock built from a request, now from
 * Express's req and res. Where validate() checked the body or the query, the
 * handler gets its parsed values instead of what was sent.
 */
function context(req, res) {
  const sent = req.input?.body ?? req.body;
  const body = sent || req.files ? { ...sent } : null;
  // Each uploaded file in the shape the handlers read from a browser File, with its bytes
  for (const [field, [upload]] of Object.entries(req.files ?? {})) {
    body[field] = { name: upload.originalname, type: upload.mimetype, size: upload.size, buffer: upload.buffer };
  }
  return {
    method: req.method,
    path: req.path,
    params: req.params,
    query: { ...(req.input?.query ?? req.query) },
    body,
    headers: req.headers,
    cookies: {
      get: (name) => req.cookies?.[name],
      set: (name, value, options) => res.cookie(name, value, options),
      clear: (name, options) => res.clearCookie(name, options),
    },
    userAgent: req.get('user-agent') ?? '',
    ip: (req.ip ?? '').replace(/^::ffff:/, ''), // an IPv4 address, not IPv6's mapped form
    user: req.user,
    session: req.session,
  };
}

/**
 * Runs a request at most once per Idempotency-Key and user (model/idempotency.js):
 * the first claims the key, a retry gets the stored answer, and a retry while
 * the first is still running is refused with 409. A request that fails gives
 * the key back, so a retry runs it again.
 */
async function once(req, run) {
  const key = req.get('idempotency-key');
  if (!key || !req.user) return run();
  const id = `idem:${req.user.id}:${key}`;
  const claimed = await idempotency.claim(id);
  if (claimed === 'running') throw conflict('A request with this Idempotency-Key is still being handled. Try again in a moment.');
  if (claimed !== 'claimed') return claimed;
  try {
    const result = await run();
    await idempotency.complete(id, result);
    return result;
  } catch (err) {
    await idempotency.release(id);
    throw err;
  }
}

function adapt(handler, { idempotent = false } = {}) {
  return async (req, res) => {
    const run = async () => {
      try {
        return await handler(context(req, res));
      } finally {
        // What a write changed is in MongoDB before it is answered. A refused one
        // may have changed something too, such as a count of failed logins.
        if (req.method !== 'GET') await flush();
      }
    };
    const result = idempotent ? await once(req, run) : await run();
    if (result.file) return file(res, result.file);
    // A handler that read through the cache says whether it was a hit
    if (result.cache) res.set('X-Cache', result.cache);
    const { status = 200, data } = result;
    const answer = ANSWER[status];
    if (!answer) throw new Error(`A handler returned status ${status}, which respond.js has no answer for`);
    return answer(res, data);
  };
}

function mount(router, table) {
  for (const [method, path, handler] of table) {
    const route = `${method} ${path}`;
    // An upload is read first: it fills req.body, which the schema then checks
    const before = [...(UPLOADS[route] ?? []), ...(VALIDATORS[route] ? [validate(VALIDATORS[route])] : [])];
    router[method.toLowerCase()](path, ...before, adapt(handler, { idempotent: IDEMPOTENT.has(route) }));
  }
}

export const apiRouter = Router();

// GET /api/v1/health answers at once, even during a reset: the process is up,
// whether its MongoDB connection is, and whether the last flush got through.
apiRouter.get('/health', (req, res) => {
  ok(res, {
    status: 'ok',
    mongo: mongoState(),
    redis: redisState(),
    flush: flushState(),
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
    // On Render: the commit that is live, so anyone can see what is deployed
    ...(env.RENDER_GIT_COMMIT ? { commit: env.RENDER_GIT_COMMIT } : {}),
  });
});

const PRIVATE = ['/users', '/orders', '/trades', '/wallet', '/kyc', '/notifications'];

apiRouter.use(exchangeReady);
if (env.DEMO_CONTROLS) apiRouter.use(failNext);
apiRouter.use(authenticate);
// After authenticate, so a signed-in user's requests count as theirs
if (env.RATE_LIMITS) apiRouter.use(rateLimit);
apiRouter.use(PRIVATE, requireAuth);
apiRouter.use('/admin', requireAuth, requireAdmin);
if (env.DEMO_CONTROLS) {
  mount(apiRouter, demoRoutes);
  if (env.TEST_ROUTES) mount(apiRouter, testRoutes);
}
mount(apiRouter, ROUTES);
