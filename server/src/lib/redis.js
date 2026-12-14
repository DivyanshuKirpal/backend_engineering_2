// The one Redis client (F7), or none. With REDIS_URL set, connectRedis() makes
// an ioredis client at start-up; it connects in the background and, if the
// connection drops, keeps trying again (ioredis's retry strategy). Each change
// of state is logged once. Without REDIS_URL there is no client: the cache, the
// rate limits and the idempotency keys keep their data in this process instead.
//
// Commands fail at once while Redis is down (no offline queue), so a request
// never waits for it: the cache counts a failure as a miss, and the rate limits
// fall back to their in-memory insurance limiter.

import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let client = null;
let reported = null;

function report(state, detail = '') {
  if (state === reported) return;
  reported = state;
  const line = `Redis is ${state}${detail ? `: ${detail}` : ''}`;
  if (state === 'up') logger.info(line);
  else logger.warn(line);
}

export function connectRedis() {
  if (!env.REDIS_URL || client) return client;
  client = new Redis(env.REDIS_URL, {
    // Every key this server writes starts with REDIS_PREFIX ('' on Render and in Docker)
    keyPrefix: env.REDIS_PREFIX,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    // Try again after 0.5 s, 1 s, 1.5 s … up to every 5 s, for as long as it takes
    retryStrategy: (times) => Math.min(times * 500, 5000),
  });
  client.on('ready', () => report('up'));
  // The error's code only (ECONNREFUSED, ENOTFOUND): a message may name the host
  client.on('error', (err) => report('down', err.code ?? 'error'));
  client.on('end', () => report('down', 'connection closed'));
  return client;
}

/** Resolves once Redis is ready, or after `ms` if it isn't: start-up carries on either way. */
export function readyWithin(ms) {
  if (!client || client.status === 'ready') return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    client.once('ready', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** The client, or null without REDIS_URL. Check redisState() before counting on it. */
export const redis = () => client;

/** For /api/v1/health: up, down, or off when REDIS_URL isn't set. */
export function redisState() {
  if (!client) return 'off';
  return client.status === 'ready' ? 'up' : 'down';
}

/** For /health/ready: off without REDIS_URL, up when Redis answers PING within 2 s, down otherwise. */
export async function pingRedis() {
  if (!client) return 'off';
  if (client.status !== 'ready') return 'down';
  try {
    await Promise.race([
      client.ping(),
      new Promise((resolve, reject) => { setTimeout(() => reject(new Error('timeout')), 2000).unref(); }),
    ]);
    return 'up';
  } catch {
    return 'down';
  }
}

export async function disconnectRedis() {
  if (!client) return;
  try {
    await client.quit();
  } catch {
    client.disconnect();
  }
  client = null;
}
