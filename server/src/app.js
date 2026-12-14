// The Express application: which middleware runs, and in which order.
// server.js hands it to an HTTP server. Each request walks down this list
// until something answers it, so the order is the design:
//   1. helmet          security headers on every response
//   2. morgan          one log line per API request
//   3. express.json    a JSON body (up to 100 kb) becomes req.body
//   4. cookie-parser   the Cookie header becomes req.cookies
//   5. /api/v1         the API
//   6. /api            any other API path: a JSON 404, never the HTML page
//   7. static files    client/dist, the client's build: index.html, the bundle,
//                      styles, fonts (when it exists and SERVE_CLIENT isn't false)
//   8. fallback        any other GET gets index.html; the client's router
//                      reads the address and draws the page
//   9. errorHandler    last, so it catches errors from everything above

import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { apiRouter } from './view/routes/index.js';

// The client's build (npm run build). Without one, the server answers the API only.
const distDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'dist');
const serveClient = env.SERVE_CLIENT && existsSync(join(distDir, 'index.html'));

// The browser may keep a copy of each file but must ask the server whether it
// changed before using it (a 304 answer if it didn't).
const NO_CACHE = 'no-cache';
// The bundle's file names carry a hash of their content, so a name never gets
// new content: the browser may keep those for a year without asking.
const IMMUTABLE = 'public, max-age=31536000, immutable';

export const app = express();

// How many proxies stand in front (TRUST_PROXY): their X-Forwarded-For and
// X-Forwarded-Proto headers then give req.ip and req.secure. 0 trusts none.
app.set('trust proxy', env.TRUST_PROXY);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      // Helmet's default asks the browser to fetch everything over https. Only
      // when the public origin is https (HTTPS_ORIGIN): over plain http, such as
      // http://localhost or Docker, the browser would then fail to load anything.
      upgradeInsecureRequests: env.HTTPS_ORIGIN ? [] : null,
      // Helmet's default, plus blob: for the admin's identity images. They need
      // the access token, so the page fetches them and draws its own copy.
      imgSrc: ["'self'", 'data:', 'blob:'],
    },
  },
}));
// Only API requests: the client's files would add a few hundred lines per page load.
app.use(morgan('dev', { skip: (req) => !req.originalUrl.startsWith('/api') }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api/v1', apiRouter);
app.use('/api', notFound);

if (serveClient) {
  app.use(express.static(distDir, {
    cacheControl: false,
    setHeaders: (res, path) => res.setHeader('Cache-Control', /[\\/]bundle[\\/]/.test(path) ? IMMUTABLE : NO_CACHE),
    // A folder name such as /styles falls through to index.html instead of
    // redirecting to /styles/.
    redirect: false,
  }));

  // Express 5 writes "any path" as a named wildcard; {} makes it optional, so
  // it matches / too.
  app.get('/{*splat}', (req, res) => {
    res.sendFile('index.html', { root: distDir, headers: { 'Cache-Control': NO_CACHE } });
  });
} else {
  app.get('/', (req, res) => {
    res.type('text/plain').send('The Orichal API is running. The client isn\'t built: run npm run build, or npm run dev for the dev server on http://localhost:5173.\n');
  });
}

app.use(errorHandler);
