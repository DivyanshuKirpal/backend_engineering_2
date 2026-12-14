// The server's one logger (F8): Winston. Everything in server/src logs through
// it; nothing calls console directly.
//
// Levels, most serious first: error, warn, info, http, verbose, debug. LOG_LEVEL
// keeps that level and the ones above it (http by default: one line per request).
//
// In production (Docker, Render), one JSON object per line, which a log service
// can search by field: {"timestamp":…,"level":"http","message":"GET /api/v1/markets 200 3 ms",
// "requestId":…,"method":"GET","path":…,"status":200,"ms":3}. In development, a
// short coloured line that is easy to read in a terminal.
//
// Never pass a password, a token, a cookie, a 2FA code, a connection string or
// a request body: the logs are read by more people than the database.

import winston from 'winston';
import { env } from '../config/env.js';

const { combine, colorize, errors, json, printf, timestamp } = winston.format;

// Development: "14:05:09 http  GET /api/v1/markets 200 3 ms  1f2e3d4c"
const readable = printf(({ timestamp: time, level, message, requestId, stack }) => {
  const id = requestId ? `  ${String(requestId).slice(0, 8)}` : '';
  return `${time} ${level} ${message}${id}${stack ? `\n${stack}` : ''}`;
});

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: env.NODE_ENV === 'production'
    ? combine(timestamp(), errors({ stack: true }), json())
    : combine(errors({ stack: true }), timestamp({ format: 'HH:mm:ss' }), colorize(), readable),
  transports: [new winston.transports.Console()],
});
