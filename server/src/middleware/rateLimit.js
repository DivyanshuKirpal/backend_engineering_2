// The rate limits (F7; section 4). Each request counts against one rule:
//   POST /auth/login              5 a minute for each IP and email together
//   POST /auth/login/2fa          5 a minute for each login ticket
//   POST /auth/register           10 an hour for each IP
//   POST /orders, DELETE /orders  10 a second for each user, placing and cancelling together
//   POST /wallet/deposits         5 a minute for each user
//   anything else                 120 a minute for each user, or 600 a minute
//                                 for each IP when nobody is signed in
// Over a rule's limit, the request is refused with 429 RATE_LIMITED and a
// Retry-After header (lib/errors.js, middleware/errorHandler.js).
//
// rate-limiter-flexible counts with fixed windows: the first request starts a
// window as long as the rule's period, and the count resets when it ends. With
// Redis, the counters are keys rl:{rule}:{id} that expire with their window,
// so every API instance counts together. If Redis fails, each rule's insurance
// limiter counts in this process until it is back. Without REDIS_URL, the
// counters live in this process. RATE_LIMITS=false turns them all off (the
// checks and Newman do, except the rate-limits check).

import { RateLimiterMemory, RateLimiterRedis } from 'rate-limiter-flexible';
import { rateLimited } from '../lib/errors.js';
import { redis } from '../lib/redis.js';

const RULES = {
  login: { points: 5, duration: 60 },
  twoFactor: { points: 5, duration: 60 },
  register: { points: 10, duration: 60 * 60 },
  orders: { points: 10, duration: 1 },
  deposits: { points: 5, duration: 60 },
  user: { points: 120, duration: 60 },
  ip: { points: 600, duration: 60 },
};

function limiterFor(name, { points, duration }) {
  const keyPrefix = `rl:${name}`;
  const memory = new RateLimiterMemory({ keyPrefix, points, duration });
  const client = redis();
  if (!client) return memory;
  // Refuse at once while Redis isn't ready, so the insurance limiter counts instead
  return new RateLimiterRedis({ storeClient: client, keyPrefix, points, duration, rejectIfRedisNotReady: true, insuranceLimiter: memory });
}

// Made at the first request, once server.js has connected Redis (or not)
let limiters = null;
const limiter = (name) => {
  limiters ??= Object.fromEntries(Object.entries(RULES).map(([rule, limits]) => [rule, limiterFor(rule, limits)]));
  return limiters[name];
};

/** The rule a request counts against, and whose count it is. */
function ruleFor(req) {
  const ip = (req.ip ?? '').replace(/^::ffff:/, '');
  const user = req.user?.id;
  const route = `${req.method} ${req.path}`;
  if (route === 'POST /auth/login') return ['login', `${ip}:${String(req.body?.email ?? '').trim().toLowerCase()}`];
  if (route === 'POST /auth/login/2fa') return ['twoFactor', String(req.body?.loginTicket ?? ip)];
  if (route === 'POST /auth/register') return ['register', ip];
  if (user && (route === 'POST /orders' || route === 'DELETE /orders' || /^DELETE \/orders\/[^/]+$/.test(route))) return ['orders', user];
  if (user && route === 'POST /wallet/deposits') return ['deposits', user];
  return user ? ['user', user] : ['ip', ip];
}

export async function rateLimit(req, res, next) {
  const [name, key] = ruleFor(req);
  try {
    await limiter(name).consume(key);
  } catch (refused) {
    // An Error is a store failure, which the insurance limiter takes care of; it can't reach here
    if (refused instanceof Error) throw refused;
    throw rateLimited(Math.ceil(refused.msBeforeNext / 1000) || 1);
  }
  next();
}
