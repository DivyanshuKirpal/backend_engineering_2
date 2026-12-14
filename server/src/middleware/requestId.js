// X-Request-Id (F8): one id for one request. It comes from the proxy in front
// (Nginx sends its $request_id) or is made here, and goes on req.id, on the
// response's X-Request-Id header and on every log line about the request. A
// response's id in the browser's DevTools then finds its line in the log.

import { randomUUID } from 'node:crypto';

// An id from outside is used only if it looks like one: it ends up in the logs
const SAFE = /^[\w.:-]{8,128}$/;

export function requestId(req, res, next) {
  const given = req.get('x-request-id');
  req.id = given && SAFE.test(given) ? given : randomUUID();
  res.set('X-Request-Id', req.id);
  next();
}
