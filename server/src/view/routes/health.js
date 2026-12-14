// The health probes (F8; section 4, Health), outside /api/v1, so a proxy or a
// platform can ask without knowing the API:
//   GET /health/live   liveness: 200 { status: 'ok' } while the process answers.
//                      A failure means the process is stuck; restarting it helps.
//   GET /health/ready  readiness: MongoDB answers a ping and, with REDIS_URL,
//                      Redis answers PING: 200 { status: 'ok', checks: { mongo, redis } }.
//                      Otherwise 503 NOT_READY, naming what failed: this instance
//                      shouldn't get traffic now, but restarting it won't help.
// Docker's healthcheck and Render's health check ask /health/ready.
// GET /api/v1/health stays as CE-2 had it, for Postman and the checks.

import { Router } from 'express';
import { pingMongo } from '../../config/db.js';
import { ApiError } from '../../lib/errors.js';
import { pingRedis } from '../../lib/redis.js';
import { ok } from '../http/respond.js';

export const healthRouter = Router();

healthRouter.get('/live', (req, res) => ok(res, { status: 'ok' }));

healthRouter.get('/ready', async (req, res) => {
  const [mongo, redis] = await Promise.all([pingMongo(), pingRedis()]);
  const checks = { mongo, redis };
  const down = Object.keys(checks).filter((name) => checks[name] === 'down');
  if (down.length) {
    const names = down.map((name) => (name === 'mongo' ? 'MongoDB' : 'Redis')).join(' and ');
    throw new ApiError(503, 'NOT_READY', `Not ready: ${names} ${down.length > 1 ? 'are' : 'is'} down.`, { status: 'unavailable', checks });
  }
  ok(res, { status: 'ok', checks });
});
