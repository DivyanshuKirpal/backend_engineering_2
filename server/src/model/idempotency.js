// Idempotency keys (F7; section 3: idem:{userId}:{key}, 24 h).
//
// A client sends an Idempotency-Key header with a request it may need to send
// again (an order, a deposit, a withdrawal): if the answer is lost on the way
// back, the retry carries the same key, and the server answers with the first
// response instead of doing the work twice.
//
//   claim(id)          'claimed' for the first request; then the first
//                      response ({ status, data }) once it is stored, or
//                      'running' while the first request is still being handled
//   complete(id, res)  stores the response for 24 h
//   release(id)        the request failed: forget the key, so a retry runs it
//
// With Redis, SET NX claims the key: of two requests with one key, however
// close together and on whichever instance, exactly one gets 'claimed'.
// Without REDIS_URL (or while Redis is down), a Map in this process does the same.
// The "running" mark lasts a minute, so a request cut off half way (a crash)
// doesn't block its key for a day.

import { redis, redisState } from '../lib/redis.js';

const STORED = 24 * 60 * 60; // seconds
const RUNNING_FOR = 60; // seconds
const RUNNING = '{"running":true}';
const memory = new Map(); // id -> { text, expires }

const parse = (text) => {
  const value = JSON.parse(text);
  return value.running ? 'running' : value;
};

function remember(id, text, seconds) {
  if (memory.size > 1000) {
    const now = Date.now();
    for (const [key, entry] of memory) if (entry.expires <= now) memory.delete(key);
  }
  memory.set(id, { text, expires: Date.now() + seconds * 1000 });
}

function claimInMemory(id) {
  const entry = memory.get(id);
  if (entry && entry.expires > Date.now()) return parse(entry.text);
  remember(id, RUNNING, RUNNING_FOR);
  return 'claimed';
}

export async function claim(id) {
  if (redisState() === 'up') {
    try {
      const won = await redis().set(id, RUNNING, 'EX', RUNNING_FOR, 'NX');
      if (won === 'OK') return 'claimed';
      const text = await redis().get(id);
      // Gone between the two commands (released or expired): claim it again
      return text === null ? claim(id) : parse(text);
    } catch {
      // Redis failed mid-way: this process keeps the key instead
    }
  }
  return claimInMemory(id);
}

export async function complete(id, response) {
  const text = JSON.stringify({ status: response.status ?? 200, data: response.data });
  if (redisState() === 'up') {
    try {
      await redis().set(id, text, 'EX', STORED);
      memory.delete(id);
      return;
    } catch {
      // Kept in this process instead
    }
  }
  remember(id, text, STORED);
}

export async function release(id) {
  memory.delete(id);
  if (redisState() !== 'up') return;
  try {
    await redis().del(id);
  } catch {
    // The running mark expires within a minute
  }
}
