// The cache (F7; section 3's keyspace: cache:markets 30 s, cache:assets 300 s).
//
// Cache-aside: cached(key, ttl, load) reads the key first. On a hit it returns
// what was stored; on a miss it calls load(), stores the result with an expiry
// of ttl seconds, and returns it. invalidate(...keys) deletes keys after a
// change, so the next read loads fresh data. The cache never writes to the
// source of truth: it only keeps a copy of what was read.
//
// With Redis, the copy lives there, so every API instance shares it; a Redis
// error counts as a miss, so a request never fails because of the cache.
// Without REDIS_URL, a Map in this process holds the copies, with the same
// expiry. Values are stored as JSON either way, so a caller can't change the
// cached copy by changing what it got back.

import { redis } from '../lib/redis.js';

const memory = new Map(); // key -> { text, expires }

/** -> { value, hit }: hit is true when the value came from the cache. */
export async function cached(key, ttlSeconds, load) {
  const client = redis();
  if (client) {
    try {
      const text = await client.get(key);
      if (text !== null) return { value: JSON.parse(text), hit: true };
    } catch {
      // Redis is down or slow to answer: a miss
    }
    const value = await load();
    try {
      await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      // Not stored this time; the next read loads again
    }
    return { value, hit: false };
  }
  const entry = memory.get(key);
  if (entry && entry.expires > Date.now()) return { value: JSON.parse(entry.text), hit: true };
  const value = await load();
  memory.set(key, { text: JSON.stringify(value), expires: Date.now() + ttlSeconds * 1000 });
  return { value, hit: false };
}

/** Deletes the keys, in Redis and in memory, so the next read is a miss. */
export async function invalidate(...keys) {
  for (const key of keys) memory.delete(key);
  const client = redis();
  if (!client) return;
  try {
    await client.del(...keys);
  } catch {
    // Redis is down: the keys expire on their own (at most 30 s and 300 s)
  }
}

/** The market list and the asset list: an admin change to either deletes both. */
export const MARKET_KEYS = ['cache:markets', 'cache:assets'];
