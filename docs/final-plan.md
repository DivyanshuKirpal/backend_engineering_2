# Orichal final phase: plan, checklist and log

This phase takes Orichal from the CE-2 server to the build for the final evaluation of Back End Engineering-II (24CSE0315). The date isn't announced yet, so the milestones run in priority order: each one ends with a working app that is tested, pushed and deployed, and the work can stop after any of them and still be shown.

`CLAUDE.md` holds the standing rules. `docs/server-plan.md` is the CE-2 plan; F0 closes it and its log stays as history. The architecture declaration (revision 3) stays the plan for the full build; section 9 of this file lists where this phase departs from it.

## Contents

1. Starting point
2. Scope
3. Decisions
4. Folder layout
5. Environments, accounts and variables
6. Milestones
7. Stretch
8. CHO coverage
9. Departures from the architecture declaration
10. Viva ownership
11. The final evaluation
12. If the slot comes early
13. Checklist
14. Log

## 1. Starting point (13 Dec 2026)

- GitHub: `main` at `90e0a42` "Shorten the CE-2 study guide to 91 pages". No tags; `ce2` was never pushed. CE-2's M10 is unticked in `docs/server-plan.md`.
- Server: Express 5 and Socket.IO 4 serve the client and the API from one origin on port 5173: 61 routes under `/api/v1` plus `GET /api/v1/health`. MongoDB Atlas (M0, Mumbai) with Mongoose 9 holds users, sessions, wallets, ledger entries, orders and trades. Assets, markets, transactions, KYC applications, notifications, audit logs, deposit addresses, stats, health and idempotency keys are in `server/data/store.json`. bcryptjs, JWT with the rotating `rt` cookie, Zod, Multer to disk, morgan, Helmet.
- Client: the static phase's plain modules in MVP layers. 107 view files (4,916 lines) build the DOM with `h()` from `views/dom.js`; 45 presenters (6,369 lines); 28 model files; a History API router over 34 routes; `http.js` on `fetch`; the Socket.IO client and the QR encoder vendored in `client/assets/vendor`.
- Tests: 591 behaviour checks in 22 files (Playwright against the real server, each file on its own `mongodb-memory-server`); 3,947 data checks on 26 seed files; the Postman collection run by Newman (98 requests, 265 assertions). Home and Markets have no check file of their own.
- Not there yet: CI, linting, Docker, any deployment, React, Redis, structured logs, health probes, CORS, cloud storage, transactions.
- Docs: `docs/backend-guide.md` (M0 to M9), `docs/frontend-guide.md` (the static client), `study/Orichal_Study_Guide.pdf` (91 pages, the CE-2 viva guide).

## 2. Scope

Core, in the order of section 6:

- CI on GitHub Actions with ESLint
- The app online on Render with Atlas, deployed only after CI passes
- A Docker Compose stack on the laptop (MongoDB replica set, later Redis and Nginx) that runs without internet
- A React 19 client built by Vite: React Router 7, Zustand stores, an Auth Context, Axios; every page converted and the old view layer removed
- Redis: cache-aside for assets and markets, rate limits, idempotency keys
- Winston structured logs with request ids, liveness and readiness probes, Nginx as the local gateway
- Vercel for the client with the API rewrite, CORS for the cross-origin parts, Cloudinary for KYC images
- The remaining collections in MongoDB, with multi-document transactions
- Documents, the demo and the `final` tag

Stretch, only when the owner asks (section 7): the engine as a separate service, TOTP, Google sign-in, email and the pages that need it, Prometheus and Grafana with a k6 run, Stripe test-mode deposits, the dark theme.

Out: Tailwind, TypeScript, Kubernetes, anything on a paid plan.

## 3. Decisions

| Topic | Decision | Why |
| --- | --- | --- |
| Order | Safety nets first (CI, cloud, Docker), then Vite and the React shell, then one new course topic per milestone | The date isn't known: every milestone leaves a working, deployed app with one more thing to show |
| React migration | Strangler pattern: Vite builds the old client first (F4); React takes over the shell in F5 (router, layouts, navigation, guards, toasts, session); pages that aren't converted yet run unchanged inside `LegacyPage`; pages convert in groups (F6, F9, F10, F11) | The app works at every step, and the 591 checks test every step |
| Parity | The behaviour checks run unchanged against the React build. `npm run markup` records a normalised outline of every page's DOM from the static client before anything changes, and compares later builds with it. Home and Markets get check files before they're converted | The CSS and the checks depend on the markup, so the markup stays as it is |
| Presenters | Unchanged plain JavaScript (`createXPresenter` returning `{ vm, actions, subscribe, dispose }`); one custom hook, `usePresenter(create, deps)`, connects a presenter to a component | 6,369 lines of tested logic carry over, and they stay independent of React |
| Stores | `createStore.js` rebuilt on `zustand/vanilla` with the same `get`, `set` and `subscribe` | The declared state library for the price of one file |
| Session | `SessionContext` (the Auth Context) gives guards and layouts `status`, `user`, `isAdmin` and `logout`. The access token stays in memory and the refresh token in the httpOnly `rt` cookie, as in CE-2 | CHO unit 7: auth flow, JWT storage, auth context |
| Styles | The static phase's CSS moves to `client/public/styles` under the same URLs. The global sheets stay in `index.html`; each route loads its page's sheet before the page shows | No Tailwind (section 9); the design already matches the boards |
| StrictMode | Not used | A presenter starts loading and subscribing when it's created; StrictMode's double render and double effects in development would create each one twice |
| HTTP client | Axios from F9: interceptors add the token and run the shared refresh; `onUploadProgress` drives the KYC progress bar | CHO unit 6 (API integration with Axios) and unit 7 (progress bars) |
| Development | `npm run dev` starts Vite on 5173, which proxies `/api`, `/health` and `/socket.io` to the API on 4000 | CHO unit 7 proxy setup; one origin in the browser keeps `rt` first-party with no CORS |
| Serving the build | Express serves `client/dist` when it exists; Nginx serves it in Docker from F8; Vercel serves it in the cloud from F12 | Render alone stays a complete deployment; the others are the declared topology |
| Checks | `npm run checks` builds the client first and runs against `client/dist` | They test what gets deployed |
| CI | GitHub Actions: lint, data checks, behaviour checks, Newman, a Docker build. Render deploys a commit on `main` only after all of them pass (`autoDeployTrigger: checksPass`) | CHO unit 8 CI/CD; a broken commit never reaches the demo URL |
| Cloud | Render free web service in Singapore with its own Atlas database, `orichal-render`; Vercel's free plan from F12 | Free; Singapore is Render's nearest region to the Mumbai cluster |
| One database per server | The laptop's `npm run dev` uses Atlas `orichal`, Render uses Atlas `orichal-render`, Docker its own MongoDB, the checks an in-memory one | Each server keeps a working set and flushes it; two servers on one database would overwrite each other |
| Local stack | Docker Compose: `mongo` (single-node replica set `rs0`) and `api` (F3), then `redis` (F7) and `nginx` (F8), on http://localhost:8080 | CHO unit 8 Docker; runs offline once the images are pulled |
| Redis | `ioredis`, and optional: with `REDIS_URL` empty, the cache, the rate limits and the idempotency keys use process memory | `npm run dev` and the checks run on Windows without Docker |
| Rate limits | `rate-limiter-flexible` with the declaration's section 4 rules; 429 `RATE_LIMITED` with `Retry-After`. `RATE_LIMITS=false` in the existing checks and in Newman | Section 4 of the declaration |
| Logging | Winston: JSON lines in production, readable lines in development. morgan's access log goes through it, and every request carries an `X-Request-Id` | CHO unit 8 names Winston and Morgan |
| Health | `/health/live` and `/health/ready` (MongoDB, Redis) outside `/api/v1`, as the declaration's section 4 has them; `/api/v1/health` stays | Docker and Render probe readiness; Postman and the checks keep their route |
| Uploads | Cloudinary `authenticated` assets when `CLOUDINARY_URL` is set, streamed to admins through the API; the disk otherwise | CHO unit 4 cloud storage; Render's disk is wiped on every restart |
| Transactions | Each flush's bulk writes run inside one `session.withTransaction()`, and so does registration. The checks use `MongoMemoryReplSet` | A balance never reaches MongoDB without its ledger entry |
| Engine | Stays inside the API process, as in CE-2 | The separate engine service is stretch S1 |

## 4. Folder layout

New and changed paths only; everything else stays where CE-2 left it.

```text
.github/workflows/ci.yml              # lint, data checks, behaviour checks, Newman, Docker build (F1, F3)
eslint.config.js                      # ESLint flat config (F1; React rules from F5)
render.yaml                           # the Render web service as a Blueprint, autoDeployTrigger: checksPass (F2)
Dockerfile                            # F3 single stage; F4 multi-stage (build the client, run the server); F8 an Nginx stage
.dockerignore                         # (F3)
docker-compose.yml                    # mongo (rs0), api (F3); redis (F7); nginx (F8)
vercel.json                           # build, /api and /health rewritten to Render, SPA fallback, headers (F12)
infra/
├── mongo/init-replica.js             # rs.initiate for the healthcheck (F3)
├── redis/redis.conf                  # appendonly yes, maxmemory, volatile-lru (F7)
└── nginx/nginx.conf                  # the build; /api, /socket.io and /health to api:4000 (F8)
client/
├── index.html                        # Vite's entry: the same head, the script points at /src/main.jsx (F4)
├── vite.config.js                    # root client/, React plugin, dev proxy, build to dist/ (F4, F5)
├── .env.example                      # VITE_API_URL, VITE_WS_URL (F5)
├── public/                           # served as they are, at the same URLs (F4, git mv)
│   ├── assets/                       # favicon, fonts, icons
│   └── styles/                       # tokens.css, base.css, layouts.css, components/, pages/
└── src/
    ├── main.jsx                      # restores the session, then renders <App/> into #app (F4, F5)
    ├── app/
    │   ├── App.jsx                   # SessionProvider, RouterProvider, Toaster (F5)
    │   ├── router.jsx                # createBrowserRouter from routes.js: layouts, guards, lazy pages (F5)
    │   ├── Root.jsx                  # title, scroll, focus, link interception, app:navigate (F5)
    │   ├── SessionContext.jsx        # the Auth Context and useSession() (F5)
    │   ├── guards/                   # GuestRoute, ProtectedRoute, AdminRoute (F5)
    │   └── routes.js                 # the 34 routes as data (kept)
    ├── models/                       # unchanged, except stores/createStore.js (Zustand, F5),
    │                                 # realtime/socket.js (npm client, F4) and api/http.js (Axios, F9)
    ├── presenters/                   # unchanged, plus shared/usePresenter.js (F5)
    └── views/                        # .jsx components; LegacyPage.jsx until F11; dom.js and every .js view go in F11
server/src/
├── lib/logger.js                     # Winston (F8)
├── lib/redis.js                      # one ioredis client, or null (F7)
├── middleware/requestId.js           # X-Request-Id (F8)
├── middleware/rateLimit.js           # the declaration's rate limits (F7)
├── model/cache.js                    # cache-aside with TTL and invalidation (F7)
├── model/uploads.js                  # same interface; disk or Cloudinary (F12)
├── model/schemas/                    # + Asset, Market, Transaction, KycApplication, Notification, AuditLog, Meta (F13)
└── view/routes/health.js             # /health/live and /health/ready (F8)
scripts/
├── markup.mjs                        # a DOM outline per route: record the baseline, compare (F4)
├── data/markup-baseline/             # the static client's outlines (F4)
└── checks/                           # + home, markets (F6), rate-limits (F7), flush-atomicity (F13)
docs/
├── final-plan.md                     # this file
├── final-guide.md                    # this phase explained for the viva, one section per milestone
└── postman/                          # + a small rate-limit collection for the demo (F7)
```

## 5. Environments, accounts and variables

Four places the app runs:

|  | Laptop (`npm run dev`) | Checks and CI | Docker (http://localhost:8080) | Cloud |
| --- | --- | --- | --- | --- |
| Client | Vite dev server, port 5173 (from F4) | `client/dist` served by Express | Express (F3 to F7), Nginx (from F8) | Render (F2), Vercel (from F12) |
| API | Node, port 4000 (from F4) | One Node process per check file | `api` container | Render web service |
| MongoDB | Atlas `orichal` | In memory (a replica set from F13) | `mongo` container, replica set `rs0` | Atlas `orichal-render` |
| Redis | None: memory fallback | None, except one CI step | `redis` container (from F7) | Render Key Value, free (from F7) |
| KYC images | Disk | Disk | Docker volume | Cloudinary (from F12) |

Accounts and installs. Only the owner can do these; Claude Code stops at the step and lists the clicks.

| When | What |
| --- | --- |
| F2 | Render: sign in with GitHub and give Render's GitHub app access to `backend_engineering_2` |
| F3 | Docker Desktop for Windows with the WSL 2 engine; `docker version` and `docker compose version` answer in PowerShell |
| F4 | In `server/.env`, `PORT=5173` becomes `PORT=4000` |
| F7 | A free Render Key Value instance in Singapore |
| F12 | Vercel (sign in with GitHub) and Cloudinary, both free |

New variables (the CE-2 ones in section 5 of `docs/server-plan.md` stay):

| Variable | Example | Meaning |
| --- | --- | --- |
| `PORT` | `4000` | From F4 the API's own port; Vite has 5173 |
| `TRUST_PROXY` | `1` | Proxies in front of the API, for `req.ip` and `req.secure` (F2) |
| `HTTPS_ORIGIN` | `true` | The public origin is https: Helmet's `upgrade-insecure-requests` is on. Default `true` in production; Docker sets `false` (F2) |
| `SERVE_CLIENT` | `true` | Serve `client/dist`; Docker sets `false` once Nginx serves it (F4, F8) |
| `REDIS_URL` | `redis://redis:6379` | Empty: caches, limits and idempotency keys in memory (F7) |
| `REDIS_PREFIX` | empty | Put before every key; empty keeps the declaration's key names, and the checks give each file its own (F7) |
| `RATE_LIMITS` | `true` | `false` turns the limits off; the existing checks and Newman use it (F7) |
| `LOG_LEVEL` | `info` | Winston's level (F8) |
| `CLIENT_ORIGIN` | `https://orichal.vercel.app` | Origins allowed by CORS and the socket's origin check, comma-separated; empty means same origin only (F12) |
| `CLOUDINARY_URL` | `cloudinary://<key>:<secret>@<cloud>` | Empty: images on disk (F12) |
| `VITE_API_URL` | `/api/v1` | The client's API base path, the same origin everywhere (F5) |
| `VITE_WS_URL` | `https://<service>.onrender.com` | The socket's origin; empty means the page's own origin. Set on Vercel only (F12) |
| `STORE_FILE` | removed in F13 | Read once more in F13 to import the old store |

Secrets live only in `server/.env` on the laptop and in Render's and Vercel's dashboards. `render.yaml`, `vercel.json`, `docker-compose.yml` and the commits carry none: `render.yaml` marks them `sync: false`, and Compose reads the JWT secrets from `server/.env`. Claude Code never opens `server/.env` and never asks for a secret in the chat.

## 6. Milestones

Every milestone ends the same way (CLAUDE.md, Working): `npm run lint` (from F1), `npm run check:data`, `npm run checks` and `npm run test:api` pass, and from F4 to F11 `npm run markup -- --compare` shows no difference; the checklist below is ticked and the log has a dated entry; `docs/final-guide.md` gains a section on the new work; the files are staged by name, committed and pushed with `git push origin main`; the GitHub Actions run for that commit is green (from F1) and Render has deployed it (from F2); then stop for the owner's go-ahead.

Estimated work: about 58 hours.

### F0 · Close CE-2 and put this plan in the repo (1 h)

Goal: CE-2 is closed and tagged, and the repo carries this plan and the phase's rules.

Build:

- Check the starting point: `git status` is clean apart from the owner's copies of this file and `CLAUDE.md`; `git log origin/main..main` is empty; `main` is at `90e0a42`. Anything else: stop and ask.
- Close CE-2's M10. `docs/backend-guide.md` gets a short M10 section that points to where `study/Orichal_Study_Guide.pdf` covers M10's two traces, the file map, the CHO map and the glossary, with page numbers; whatever the PDF lacks is written briefly in the section itself. Check both READMEs and the architecture md's "Server, CE-2 phase" review log against the code and section 8 of `server-plan.md`, and fix what is out of date. Tick M10 in `server-plan.md` (the report and slides were made outside the repo for CE-2) and add a log entry there.
- `git tag -a ce2 90e0a42 -m "CE-2 evaluation build"` and `git push origin ce2`.
- This file as `docs/final-plan.md` and the new `CLAUDE.md`, as the owner wrote them; only this checklist and the log change.
- `.gitignore`, each with a comment: `client/dist/`, `client/.env`, `client/.env.local`, `.env` at the root, `.vercel/`.
- Architecture md: "## 10. Final build log (final phase)" after its section 9, two lines pointing to this file; "### Final phase" at the end of the review log with the rows of section 9 below.
- `docs/final-guide.md` started: how this phase works, where the rules live, why each new ignore rule exists, the departures in groups, how to check F0.

Check:

1. `git tag` lists `ce2`, and GitHub shows it on `90e0a42`.
2. `git check-ignore -v client/dist/index.html client/.env .vercel/project.json` names `.gitignore` for each.
3. `git status` is clean after the push.

Commit: "Close CE-2 and plan the final phase"

### F1 · CI on GitHub Actions, with ESLint (3 h)

Goal: every push runs lint and every test on GitHub and marks the commit green or red.

Build:

- ESLint with a flat config: `eslint`, `@eslint/js`, `globals`. `eslint.config.js`: the recommended rules; browser globals for `client/src`, Node globals for `server/` and `scripts/`; ignore `node_modules`, `client/assets/vendor` (vendored), `.screenshots`, `.boards`, `test-results`. `npm run lint` = `eslint .`.
- Fix what it reports without changing behaviour: unused imports and variables, unreachable code. Where a rule fires on something deliberate, turn it off for that line or file with a comment saying why; don't rewrite working code to please it. The log records the counts before and after.
- `.github/workflows/ci.yml`, on a push to any branch and on pull requests to `main`, Node 22 with the npm cache, `concurrency` cancelling an older run of the same branch:
  - `lint`: `npm ci`, `npm run lint`.
  - `test`: `npm ci`; cache `~/.cache/ms-playwright` and `~/.cache/mongodb-binaries`; `npx playwright install --with-deps chromium`; `npm run check:data`; `npm run checks`; `npm run test:api`.
- README: the CI badge and one line on what CI runs.

CHO: CI/CD basics, GitHub Actions (unit 8); ESLint, debugging Node apps (unit 3).

Check:

1. `npm run lint`: 0 errors.
2. The push shows both jobs green in the Actions tab; the log records how long `test` takes.
3. A throwaway branch with one check's expected text changed turns its run red. Delete the branch afterwards without merging it.

Viva: what CI is and why it runs on every push; workflow, job, step and runner; why the caches; why lint is its own job; what a red mark on a commit means for the team.

Commit: "Run lint and every check on GitHub Actions"

### F2 · Online on Render (2 h)

Goal: the CE-2 app runs at a public https URL, and Render deploys each commit on `main` once CI has passed.

Build:

- `config/env.js`: `TRUST_PROXY` (default 0) sets `app.set('trust proxy', n)`; `HTTPS_ORIGIN` (default `true` in production) decides Helmet's `upgrade-insecure-requests`, so a production run on plain http (Docker, F3) still loads its files.
- `GET /api/v1/health` adds `commit` from Render's `RENDER_GIT_COMMIT` when it is set, so anyone can see which commit is live.
- `render.yaml`: one free web service `orichal` in `singapore`; `runtime: node`; `buildCommand: npm ci`; `startCommand: npm start`; `healthCheckPath: /api/v1/health`; `autoDeployTrigger: checksPass`. Env: `NODE_ENV=production`, `NODE_VERSION=22`, `TRUST_PROXY=1`, `SEED_ON_START=true`, `DEMO_CONTROLS=true`, `MONGOMS_DISABLE_POSTINSTALL=1`; `MONGO_URI`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` with `sync: false`.
- README: the URL, the cold start, and what resets until F13.

Owner steps (Claude Code stops here and lists them):

1. Render: New, Blueprint, the repo, apply. Enter the three secrets: `MONGO_URI` is the Atlas SRV string with `/orichal-render` as the database (not `/orichal`); the two JWT secrets are new ones, made with the command in `server/.env.example`.
2. Atlas, Network Access: add the service's outbound IP ranges (on Render: the service, Connect, Outbound).
3. The first deploy's log shows the empty `orichal-render` database being seeded, then the server listening.

Check:

1. On `https://<service>.onrender.com`: Home, Markets, the demo sign-in with its code, a limit order; the admin, in a private window, sees it in the book.
2. A reload keeps the session; DevTools shows the `rt` cookie Secure and SameSite=Strict, and the socket on `wss://`.
3. `GET /api/v1/health` shows the pushed commit.
4. After 15 idle minutes the next visit shows Render's loading page for about a minute, then the app. Note it in the log.
5. The laptop's `npm run dev` still uses `orichal`; Compass shows the two databases side by side.

Known until F13: Render's disk is wiped on every restart, spin-down and deploy, so the collections still in `store.json` (deposits and withdrawals, KYC applications, notifications, audit entries) go back to the seed there; balances and orders stay, being in MongoDB. Until F12 the KYC images go too. Demo those flows on the laptop or in Docker until then.

CHO: deployment workflow, cloud platforms, environment configurations (unit 8).

Viva: what Render does with a commit (build, start, health check, switch over); why the cloud has its own database; `trust proxy` and `req.ip`; why the free service sleeps and what that does to the simulator; why no secret goes in `render.yaml`.

Commit: "Deploy to Render after CI passes"

### F3 · The local stack in Docker Compose (3 h)

Goal: `docker compose up --build` runs the whole app on the laptop with its own MongoDB replica set, with no internet once the images are pulled.

Build:

- `Dockerfile`: `node:22-alpine`; copy `package*.json` first, `npm ci --omit=dev`, then the rest; `server/data` created and owned by `node`; `USER node`; `ENV NODE_ENV=production PORT=4000`; `EXPOSE 4000`; `CMD ["node", "server/src/server.js"]`.
- `.dockerignore`: `node_modules`, `.git`, `server/.env`, `server/data`, `client/dist`, `test-results`, `.screenshots`, `.boards`, `study`, `ui_design`, `claude_conversation.txt`, logs.
- `infra/mongo/init-replica.js`: runs `rs.initiate` with the member `mongo:27017` when `rs.status()` fails, and prints whether the set is ready.
- `docker-compose.yml`:
  - `mongo`: `mongo:8.0`, command `--replSet rs0 --bind_ip_all`; healthcheck runs the init script with `mongosh`; volume `mongo-data`; port `127.0.0.1:27017:27017` (Compass: `mongodb://localhost:27017/?directConnection=true`).
  - `api`: built from `.`; `env_file: server/.env` for the JWT secrets, then `environment` overriding `MONGO_URI=mongodb://mongo:27017/orichal?replicaSet=rs0`, `NODE_ENV=production`, `HTTPS_ORIGIN=false`, `SEED_ON_START=true`, `DEMO_CONTROLS=true`, `PORT=4000`; `depends_on` mongo healthy; healthcheck `wget -qO- http://localhost:4000/api/v1/health`; volume `api-data` on `/app/server/data`; port `8080:4000`; `restart: unless-stopped`.
- CI: a `docker` job runs `docker build .` (nothing is pushed anywhere).
- README: "Run it in Docker": the commands, the Compass string, a fresh start with `docker compose down -v`, and that Safari refuses the Secure cookie on plain http, so use Chrome or Edge.

Owner step: Docker Desktop installed (section 5); the first `docker compose up --build` while online.

Check:

1. `docker compose up --build`: `mongo` healthy, then `api` healthy. On http://localhost:8080 in Chrome or Edge: sign in with the code, trade, the admin sees it; a reload keeps the session.
2. `docker compose down`, then `up`: the order and the balances are still there. `down -v` starts again from the seed.
3. Wi-Fi off: the same flow works.
4. Compass on `localhost:27017`: the `orichal` database; `rs.status()` in mongosh shows `rs0` with one primary.
5. CI's `docker` job is green.

CHO: Docker basics, Dockerfile, Docker Compose, environment configurations; service discovery, since the API reaches the database by the service name `mongo` (unit 8).

Viva: image and container; layers, and why `package*.json` is copied before the code; volumes; healthchecks and `depends_on`; why a one-node replica set (transactions in F13, and Atlas is one); how `api` finds `mongo`.

Commit: "Run the app and a MongoDB replica set in Docker Compose"

### F4 · Vite builds the client (2.5 h)

Goal: Vite serves the client in development and builds it for production, with the old code unchanged; the checks pass against the build, and a markup baseline exists for the React work.

Build:

- Before anything else, `scripts/markup.mjs` (`npm run markup`): through the harness, opens every route of `routes.js` at 1440 px on fresh demo data (a sample value for each parameter, such as `BTC-USDT`, the demo user's id and `terms`), signed in as the route needs, and writes a normalised outline per route to `scripts/data/markup-baseline/<route>.json`: the element tree with tag, classes, role, `aria-*`, `for`, input types and `href` paths; text with digits masked; runs of siblings with the same signature collapsed into one with a count marker, so list lengths don't matter. `--compare` prints the differences per route and exits 1 when there are any. Record the baseline from the CE-2 client and commit it on its own ("Record the markup baseline").
- Dependencies: `vite`, `@vitejs/plugin-react`, `concurrently` (dev); `socket.io-client` and `qrcode-generator` move to `dependencies`.
- `git mv client/assets client/public/assets` and `git mv client/styles client/public/styles`; the URLs stay the same. Delete `client/public/assets/vendor`: `models/realtime/socket.js` imports `socket.io-client`, `views/components/ui/QrCode.js` imports `qrcode-generator`, and `npm run vendor` copies only the fonts.
- `client/vite.config.js`: `root` the client folder, `publicDir` `public`, `build.outDir` `dist`, `build.assetsDir` `bundle`, `build.target` `es2022` (the start-up uses top-level await); `server.port` 5173 with `strictPort`, and a proxy for `/api`, `/health` and `/socket.io` (`ws: true`) to http://localhost:4000.
- `app/routes.js`: page loaders through `import.meta.glob('/src/views/pages/**/*.js')`, because Vite can't follow an `import()` built from a template string.
- `client/index.html`: the same head; the script points at `/src/main.jsx`, which for now only imports `./app/main.js`.
- Server: `PORT` defaults to 4000. Express serves `client/dist`, with the `index.html` fallback, when the folder exists and `SERVE_CLIENT` isn't `false`; files under `/bundle/` get `Cache-Control: public, max-age=31536000, immutable`, the rest `no-cache`. Without a build it serves the API only, and `/` answers with a line saying to run `npm run build`.
- Scripts: `dev` runs `dev:api` (`node --watch server/src/server.js`) and `dev:web` (`vite --config client/vite.config.js`) together with `concurrently`; `build`; `checks` builds first unless given `--no-build`; `shots`, `compare` and `markup` build when `client/dist` is missing.
- `Dockerfile` becomes multi-stage: a `build` stage (`npm ci`, `npm run build`) and the runtime stage from F3 plus `client/dist`. `render.yaml`: `buildCommand: npm ci --include=dev && npm run build`. Wherever the dev dependencies are installed only to build (the Docker build stage, Render, later Vercel), `MONGOMS_DISABLE_POSTINSTALL=1` and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` keep the install from fetching a database and browsers it won't use.
- `server/.env.example` and both READMEs: the two ports, the new scripts.

Owner step: in `server/.env`, change `PORT=5173` to `PORT=4000`.

Check:

1. `npm run build` with no errors (any warning explained in the log); `npm run checks`: 591 pass against `client/dist`; `npm run markup -- --compare`: no differences.
2. `npm run dev`: http://localhost:5173 works with live updates through the proxy; a CSS edit shows without a reload.
3. Docker and Render serve the built client.

CHO: React setup tooling (unit 6); proxy setup, environment variables (unit 7).

Viva: what Vite does in development (native ES modules, hot reload) and in a build (bundling, hashed names, code splitting); why the proxy keeps one origin; `public/` versus imported files; why the checks test the build and not the dev server.

Commits: "Record the markup baseline"; "Build the client with Vite"

### F5 · The React shell (6 h)

Goal: React renders the shell (router, layouts, navigation, guards, toasts and session) and every page that isn't converted yet runs unchanged inside it. The checks and the markup comparison show nothing changed.

Build:

- Dependencies: `react`, `react-dom`, `react-router`, `zustand`; `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh` (dev), with JSX linting for `client/**/*.jsx`.
- `main.jsx`: `await restoreSession()`, then `createRoot(document.getElementById('app')).render(<App />)`, without StrictMode (section 3).
- `presenters/shared/usePresenter.js`: creates the presenter once per `deps`, subscribes in `useEffect`, renders again on each `changed()`, and disposes on unmount or when `deps` change. Returns `{ vm, actions }`.
- `models/stores/createStore.js` on `zustand/vanilla` with the same `get`, `set` (an object merges, an updater function replaces) and `subscribe`.
- `app/SessionContext.jsx`: `SessionProvider` subscribes to the session store and provides `{ status, user, isAdmin, logout }`; `useSession()`.
- `app/router.jsx`: `createBrowserRouter` from `routes.js`: a root route (`Root.jsx`); one layout route per layout with an `<Outlet />`; guard routes (`GuestRoute`, `ProtectedRoute`, `AdminRoute`) that answer with `<Navigate replace />`, keep `next=`, and show the admin-only toast; pages through `lazy`, which loads the module and its `styles` before the page shows; an `errorElement` with `PageError` and Retry; the `/account` redirect; `*` for Not found.
- `app/Root.jsx` keeps what the old router did: same-origin `<a>` clicks navigate without a reload, `app:navigate` events navigate, `document.title` is `<title> · Orichal`, and after a navigation (not the first load) the page scrolls to the top and its `h1` takes focus.
- In JSX: the 5 layouts, the 8 navigation components, `Toaster` (rendered into `#toasts` through a portal), `PageStates` and the `ui/` components they use. A converted component is a `.jsx` file beside its `.js`, which the unconverted pages go on importing until F11. Tags, classes, roles and text as before. State a presenter holds stays in the presenter (the navbar's open menus, for one).
- `views/LegacyPage.jsx`: mounts an unconverted page module in an empty `div` (`mount(outlet, ctx, layoutApi)`), calls its `update(ctx)` when only the query changes, and unmounts it when the route changes. `layoutApi` gives what pages used from the old layouts: the admin pages' `topbar()`, the sign-in pages' `aside` and the trade page's `headerCenter()`.
- `client/.env.example`: `VITE_API_URL=/api/v1`, `VITE_WS_URL=` (empty: same origin). Only `http.js` and `socket.js` read `import.meta.env`.
- Delete `app/main.js` and the old `app/router.js` and `app/guards.js`; `routes.js` stays as data.

Check:

1. `npm run build`, then `npm run checks`: 591 pass; `npm run markup -- --compare`: no differences.
2. `npm run dev`, with React DevTools (owner): the tree shows App, the router, PublicLayout and LegacyPage; an edit to a layout's JSX hot-reloads without losing the session.
3. Deep links, back and forward; `/wallet` signed out goes to `/login?next=%2Fwallet`; `/admin` as the trader goes to `/markets` with the toast.
4. Docker and Render serve the React shell.

CHO: React setup, JSX, components, props, functional components, `useState`, `useEffect`, `useContext`, custom hooks, React Router, route params, nested routes, Context API, prop drilling, state management (unit 6); auth context, protected routes, role-based UI (unit 7).

Viva: JSX compiles to `jsx()` calls, as our views called `h()`; React's reconciliation next to our `render()` patcher; nested routes and `<Outlet />`; `useParams`; guards; Context against prop drilling; how `usePresenter` keeps MVP; why no StrictMode; the strangler migration and why it kept the app working.

Commit: "Render the shell with React"

### F6 · React pages: sign-in, home, markets and information (4 h)

Goal: the public and sign-in pages are React components, with controlled forms.

Build:

- First, against the old pages: `scripts/checks/home.check.mjs` and `markets.check.mjs` (what each page shows, the market search and sorting, the links to Trade). Commit them passing ("Check the home and markets pages").
- Convert Login, Register and OAuthCallback (with `components/auth/`), Home (`components/home/`), Markets (`components/market/`), Fees, Legal, NotBuilt and NotFound. Each page module has a default export, `styles` and `title`, and gets its presenter with `usePresenter(createXPresenter, [params])`.
- Forms: inputs controlled (`value` from `vm`, `onChange` calling the action); `onSubmit` with `preventDefault`; errors from `vm` beside their fields; the 2FA code step by conditional rendering. The sign-in pages fill AuthLayout's aside through the outlet context, which replaces `layoutApi.aside`.

Check:

1. `auth`, `oauth-callback`, `security`, `fees`, `legal`, `not-found`, `home` and `markets` pass, then the full run; markup comparison clean.
2. By hand: a wrong password shows its error under the field; the code step; the register form's checks.

CHO: event handling, forms, controlled components, conditional rendering, lists, keys (unit 6); authentication flow, login and logout, search, filters, form validation, error messages (unit 7).

Viva: controlled and uncontrolled inputs; why React's `onChange` fires on every key; keys, and what index keys break; signing in from the form to the token in memory and the cookie.

Commit: "Move sign-in and the public pages to React"

### F7 · Redis: cache, rate limits and idempotency keys (5 h)

Goal: Redis holds the market data cache, the rate-limit counters and the idempotency keys, as the declaration's keyspace has them; without Redis the same features run in memory.

Build:

- Dependencies: `ioredis`, `rate-limiter-flexible`.
- `lib/redis.js`: one client when `REDIS_URL` is set (connects at start, retries in the background, logs each change of state), `null` otherwise. `/api/v1/health` adds `redis: up | down | off`.
- `model/cache.js`: `cached(key, ttlSeconds, load)` is cache-aside: read the key; on a miss, load and store with an expiry; a Redis error counts as a miss. `invalidate(...keys)`. Without Redis, a `Map` with expiry times. The adapter sets `X-Cache: HIT` or `MISS` from what the cache reports, since handlers don't touch Express.
- `GET /assets` uses `cache:assets` (300 s). `GET /markets` uses `cache:markets` (30 s) for the markets' rules and status; the engine's live ticker is added on every request, so no price is ever old (section 9). An admin change to a market or an asset invalidates both keys.
- `middleware/rateLimit.js`: the rules in the declaration's section 4, on `RateLimiterRedis` (with a `RateLimiterMemory` insurance limiter for when Redis fails), or `RateLimiterMemory` without Redis. Login 5 a minute per IP and email; 2FA codes 5 a minute per ticket; register 10 an hour per IP; orders, placing and cancelling together, 10 a second per user; deposits 5 a minute per user; everything else 120 a minute per user, or 600 a minute per IP for anonymous calls. Over a limit: 429 `RATE_LIMITED` through `ApiError`, with `Retry-After`. `RATE_LIMITS=false` turns them off; the harness and `test:api` set it, except the new `rate-limits.check.mjs`.
- Idempotency keys move from the JSON store to `idem:{userId}:{key}` (24 h): the first request claims the key with `SET NX` and stores its response when done; a retry gets that response back; a retry while the first is still running gets 409 `CONFLICT`. Memory fallback. `idempotency` leaves `FILE_KEYS`.
- Docker: a `redis` service (`redis:7-alpine` with `infra/redis/redis.conf`: `appendonly yes`, `maxmemory 64mb`, `maxmemory-policy volatile-lru`), a volume, healthcheck `redis-cli ping`; `api` gets `REDIS_URL=redis://redis:6379` and waits for it.
- CI: one more step runs `rate-limits` and `api` with a Redis service container and `REDIS_URL` set, so the Redis path is tested too. The harness passes `REDIS_URL` through and gives each check file's server its own key prefix, so one file's cache and counters never reach the next.
- `docs/postman/rate-limits.postman_collection.json`: a small collection for the demo (the cache headers, a 429, an idempotent retry), outside `test:api`.

Owner step: Render, New, Key Value, free plan, Singapore; its internal URL goes into the web service's `REDIS_URL`.

Check:

1. Without `REDIS_URL` (the laptop) everything works, and `X-Cache` still appears.
2. Docker: `GET /api/v1/markets` twice gives `MISS`, then `HIT`. `docker compose exec redis redis-cli --scan` lists `cache:markets`; `TTL cache:markets` is at most 30. The admin halts a market: the next read is a `MISS` with the new status.
3. Against `npm run dev`: six logins with one email inside a minute, and the sixth is 429 `RATE_LIMITED` with `Retry-After`.
4. A `POST /orders` sent twice with one `Idempotency-Key` places one order and returns the same response; in Docker, `idem:<userId>:<key>` has a TTL close to 86,400.
5. `docker compose stop redis`: the app keeps working (misses, limits in memory) and the log says Redis is down; start it again.
6. `rate-limits` passes; the full run passes with limits off; CI's Redis step is green; on Render the second `GET /api/v1/markets` is a `HIT`.

CHO: caching, Redis, cache strategies (unit 8).

Viva: cache-aside next to write-through and write-behind; TTLs and invalidation, and why the ticker isn't cached; why counters belong in Redis once there are several API instances; fixed-window counters and the insurance limiter; idempotency keys and `SET NX`; what Valkey is, and what a free Key Value instance loses on a restart (nothing that matters here).

Commit: "Keep caches, rate limits and idempotency keys in Redis"

### F8 · Logging, health probes and the Nginx gateway (3 h)

Goal: structured logs that follow one request through the system, probes that say whether the API can serve, and Nginx in front of the local stack as the declared gateway.

Build:

- `winston`. `lib/logger.js`: JSON lines in production (`timestamp`, `level`, `message`, `requestId` and fields), short coloured lines in development, `LOG_LEVEL`. Every `console.*` in `server/src` goes through it.
- `middleware/requestId.js`: `X-Request-Id` from the proxy, or `crypto.randomUUID()`; on `req.id` and on the response. morgan writes through Winston at the `http` level with the method, path, status, time and request id. The error handler logs a 500 with its stack and request id; 4xx answers log at `info`. Never bodies, tokens, cookies, codes or connection strings.
- `view/routes/health.js`: `GET /health/live` (200 while the process runs) and `GET /health/ready` (MongoDB `ping` and, with `REDIS_URL`, Redis `PING`: 200, or 503 naming what failed), outside `/api/v1` as the declaration's section 4 has them. `/api/v1/health` stays.
- An `nginx` stage in the `Dockerfile` (Nginx with `client/dist`) and `infra/nginx/nginx.conf`: listens on 80, published as 8080. `/` serves the build with `try_files $uri /index.html`; `/api/`, `/socket.io/` (with the WebSocket upgrade headers) and `/health/` go to `api:4000`; `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Request-Id $request_id`; `client_max_body_size 6m`; gzip; long caching for `/bundle/`. The `api` service no longer publishes a port and runs with `SERVE_CLIENT=false` and `TRUST_PROXY=1`.
- Healthchecks: `api` on `/health/ready`; `nginx` waits for a healthy `api`. `render.yaml`: `healthCheckPath: /health/ready`.

Check:

1. `docker compose up --build`: four services healthy; http://localhost:8080 works with live updates, the WebSocket going through Nginx.
2. `docker compose logs api`: one JSON line per request; the `X-Request-Id` of a response in DevTools appears in that request's line.
3. `docker compose stop redis`: `/health/ready` answers 503 naming Redis while the app still serves; after `start`, 200.
4. `npm run dev` prints readable lines; a search finds no `console.` left in `server/src`.
5. Render's next deploy passes its new health check.

CHO: logging, Winston and Morgan, structured logging; API gateway, service discovery (unit 8).

Viva: why JSON logs; log levels; request ids; liveness and readiness, and who asks for each; what Nginx does as a reverse proxy and gateway; how it finds `api` (Docker's DNS); the upgrade headers a WebSocket needs; why there is one API replica (section 9).

Commit: "Log with Winston, add health probes and put Nginx in front"

### F9 · React pages: wallet, orders and account, with Axios (6 h)

Goal: the signed-in pages are React, requests go through Axios, and the KYC upload shows its progress.

Build:

- Convert Wallet, Deposit, Withdraw and Transactions (`components/wallet/`, `charts/AllocationBar`), Orders (`components/orders/`), Profile, Security and Verification (`components/account/`), and the `ui/` components they use.
- `models/api/http.js` on Axios: one instance (`baseURL` from `VITE_API_URL`, `withCredentials`); a request interceptor adds the access token; a response interceptor turns error envelopes into the same error objects as before and, on a 401 for an expired token, runs one shared refresh and repeats the request once. The exports stay the same, so the `*.api.js` files and the presenters don't change, and the checks' fail-next and latency behave as before.
- KYC: Axios `onUploadProgress` drives a progress bar (`<progress>` with a text label) on the Verification page; the upload's state (idle, chosen, uploading with a percentage, done, failed) is a `useReducer`. The file input stays uncontrolled.
- `CopyButton` (the deposit address, the 2FA setup key) did its "Copied" moment by editing its own DOM; in React it is `useState` with a timer that `useEffect` clears.

Check:

1. `wallet`, `deposit`, `withdraw`, `history`, `orders`, `profile`, `security` and `verification` pass, then the full run; markup comparison clean.
2. With a short `ACCESS_TOKEN_TTL` in a check: three requests that fail together cause one refresh, and all three succeed after it.
3. With `DEMO_LATENCY` on, the progress bar climbs to 100% and the application shows as pending; a 6 MB file is refused with 413.

CHO: API integration with Axios, `useReducer`, custom hooks (unit 6); JWT storage, CRUD full stack, file upload full stack, progress bars, filters, pagination, loading and error states (unit 7).

Viva: Axios next to `fetch`; interceptors; one refresh for many 401s; where the tokens live and why not `localStorage`; `useReducer` next to `useState`; why a file input is uncontrolled; "Load more" with cursors.

Commit: "Move the wallet, order and account pages to React, on Axios"

### F10 · React page: trade (5 h)

Goal: the trade page is React, with live updates as smooth as before.

Build:

- Convert TradePage with `components/trade/` (MarketHeader, MarketStatusBanner, OrderBook, RecentTrades, OrderForm, MyOrdersPanel) and `charts/PriceChart`.
- The chart draws through `useRef` and `useEffect` into an element React leaves empty; it redraws when its data or size changes and removes its listeners on unmount.
- The market selector goes into TradeLayout's header through the outlet context, which replaces `layoutApi.headerCenter()`.
- Fast lists: book levels keyed by price and trades by id; rows that didn't change don't render again (`React.memo`); the presenter's actions are stable across renders.

Check:

1. `trade` passes, then the full run; markup comparison clean.
2. Owner, with DevTools: book updates don't drop frames; React DevTools' highlighting shows only the changed rows rendering.
3. The chart draws, follows an interval change and survives a window resize; no console warnings under `npm run dev`.

CHO: `useEffect`, `useRef`, lists and keys, event handling, forms, controlled components (unit 6).

Viva: effects for drawing; dependency arrays and cleanup; `React.memo`, `useMemo` and `useCallback`; why keys matter in a list that changes several times a second; how a socket event reaches the screen (socket, store, presenter, `changed()`, `usePresenter`, render).

Commit: "Move the trade page to React"

### F11 · React pages: admin, and the old view layer removed (5 h)

Goal: every page is React, and `dom.js`, `mountView.js`, `LegacyPage` and the `.js` views are gone.

Build:

- Convert the seven admin pages with `components/admin/` and `charts/VolumeBarChart` (the dashboard's, drawn the way F10 draws the price chart). Their top bar content goes into AdminLayout through the outlet context, which replaces `layoutApi.topbar()`. The admin routes are lazy, so their code is a chunk that only admins download.
- Delete `views/dom.js`, `views/mountView.js`, `views/LegacyPage.jsx` and every `.js` view that has its `.jsx`; keep `views/loadStyle.js` if the routes still use it. `routes.js` loads `.jsx` pages only.
- `docs/frontend-guide.md` gets a note at the top: its views are now React, and `docs/final-guide.md` walks through them.

Check:

1. The seven admin check files, then the full run; markup comparison clean for every route.
2. `npm run build` shows the admin chunk on its own; signed in as the trader, the Network panel never loads it. The bundle sizes go in the log.
3. A search of `client/src` finds no import of `dom.js` and no `h(` view code; lint clean.

CHO: role-based UI, search, filters, pagination (unit 7); code splitting with lazy routes (unit 6).

Viva: lazy routes and chunks; why hiding admin links is not security (the server's `authorize` is); page numbers next to cursors; what the strangler migration bought.

Commit: "Move the admin pages to React and remove the old view layer"

### F12 · Vercel, CORS and Cloudinary (4 h)

Goal: the declared cloud: the client on Vercel, the API and the socket on Render, KYC images in Cloudinary.

Build:

- `cors` on `/api` and `/health` with the `CLIENT_ORIGIN` list, `credentials: true` and `exposedHeaders` `X-Request-Id`, `Retry-After`, `X-Cache`. Socket.IO's `cors.origin` uses the same list, and `allowRequest` checks the `Origin` of every connection, because CORS doesn't cover WebSockets. Same-origin setups behave as before.
- Authenticated responses send `Cache-Control: no-store` (section 4 of the declaration), so Vercel's CDN never keeps them.
- `vercel.json` at the root: install `npm ci`, build `npm run build`, output `client/dist`; rewrites of `/api/:path*` and `/health/:path*` to the Render service, then everything else to `/index.html`; headers: a CSP like Helmet's with `connect-src 'self' https://<render-host> wss://<render-host>`, and immutable caching for `/bundle/*`.
- `models/realtime/socket.js` connects to `VITE_WS_URL` when it is set, otherwise to the page's origin.
- Cloudinary (`cloudinary`): `model/uploads.js` keeps its interface and uses Cloudinary when `CLOUDINARY_URL` is set: `upload_stream` with `type: 'authenticated'` into `orichal/kyc/<userId>/`, the public id made from the application id and the image kind, stored on the application. `GET /admin/kyc/:id/document` streams the image through the API from a short-lived signed URL, so no public link exists. The laptop and the checks keep the disk.

Owner steps:

1. Cloudinary: a free account; its `CLOUDINARY_URL` into Render's environment (and into `server/.env` to try it on the laptop).
2. Vercel: sign in with GitHub, import the repo as a project with the repo root as its root (`vercel.json` sets the rest); environment `VITE_WS_URL=https://<render-host>`, `MONGOMS_DISABLE_POSTINSTALL=1` and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`; deploy.
3. Render: `CLIENT_ORIGIN=https://<project>.vercel.app`.

Check:

1. On the Vercel URL: sign in with the code, trade, live updates. DevTools: REST calls go to the Vercel origin and the WebSocket to Render; a reload keeps the session, because the rewrite keeps `rt` first-party.
2. From another site's console (for example https://example.com), a `fetch` to Render's `/api/v1/markets` fails on CORS, and a WebSocket to Render is refused; from the Vercel origin both work.
3. A KYC upload shows in Cloudinary's Media Library as authenticated; its plain URL is refused; the admin sees the image through the API, and it is still there after a Render restart.
4. The Render URL on its own still works.
5. All suites pass, on disk storage.

CHO: connecting React with Express, CORS, environment variables (unit 7); cloud storage introduction (unit 4); cloud platforms (unit 8).

Viva: what CORS protects and that the browser enforces it; preflight; credentials; why REST goes through the rewrite and the socket doesn't; why WebSockets need their own origin check; `VITE_*` values fixed at build time next to the server's run-time environment; why the images are authenticated and streamed.

Commit: "Serve the client from Vercel, allow its origin, and keep KYC images in Cloudinary"

### F13 · The remaining collections in MongoDB, with transactions (6 h)

Goal: everything lives in MongoDB, `store.json` is gone, and every flush is atomic.

Build:

- Schemas, with the fields of the declaration's section 3 that the API uses and the indexes the queries use: `Asset`, `Market`, `Transaction`, `KycApplication` (the partial unique index on `userId` where `isOpen`), `Notification`, `AuditLog`. Deposit addresses: embedded in users as `depositAddresses` if each user has at most one per asset, otherwise their own collection; decide from the seed data and log it. `meta`, `stats` and `health` become documents of one `Meta` collection keyed by `_id`.
- `documents.js` maps them; `store.open()` loads every collection; `flush()` covers them; `FILE_KEYS`, `STORE_FILE` and the file writing go. `server/data/` keeps only the laptop's uploads.
- First start after this milestone: when the new collections are empty and the database already has users, they are imported from the old JSON store if it exists (the laptop's live data), otherwise from the seed files, and the log says which. The old file is renamed `store.json.migrated`.
- Transactions: one flush's bulk writes run one after another inside one `session.withTransaction()` (a session takes no parallel operations). A failed transaction writes nothing, so the copies of the last written state stay as they are and the retry sends the same changes. Registration (the user, the USDT wallet, its ledger entry) is one transaction. Without a replica set (detected with `hello`) the flush runs without one and logs a warning once.
- The harness and `test:api` use `MongoMemoryReplSet` with one member.
- A test route (with `TEST_ROUTES`) makes the next flush fail after its first collection; `flush-atomicity.check.mjs` shows that MongoDB then holds none of that flush's changes, and all of them after the retry.
- `npm run seed` fills every collection; `db:check-ledger` and `db:explain` work as before.

Check:

1. The full run, the data checks and Newman; `db:check-ledger` on Atlas `orichal` after the owner has started `npm run dev` once.
2. `flush-atomicity` passes.
3. Render: a deposit is still there after a manual restart.
4. Compass: the new collections and their indexes in `orichal`; `server/data/store.json.migrated` on the laptop.

CHO: relationships, referencing and embedding, error handling (unit 5); multi-document transactions and replica sets go beyond the CHO and belong with the declaration's schema design.

Viva: ACID; why transactions need a replica set; what `withTransaction` retries and why the callback must be safe to repeat; write concern `majority`; why one flush is the right unit to make atomic here; why deposit addresses were embedded or not.

Commit: "Move the remaining collections to MongoDB and flush in transactions"

### F14 · Documents, the demo and the final tag (3 h)

Goal: everything written matches what runs, and the team has what the report, the slides and the viva need.

Build:

- `docs/final-guide.md` complete: a section per milestone; two traces through the React app (signing in; a limit buy from the form to its ledger entries and back over the socket); section 8's CHO map with links to the files; a glossary.
- `README.md`: running it three ways (dev, Docker, the cloud URLs), every script, the accounts, the CI badge, the departures in short. `server/README.md` to match.
- Architecture md: its section 10 pointer and the review log up to date.
- Inputs for the report and slides, recorded in the log: check totals, Newman's numbers, CI's time, the Docker image sizes, the client's bundle sizes; `npm run shots` of Home, Markets, Trade, Wallet, Verification and the admin pages at 1440 px. The owner adds screenshots of the Actions run, the Render and Vercel dashboards, `docker compose ps`, the Redis keys and a 429 in Postman.
- `git tag -a final -m "Final evaluation build"` and push the tag.

Check:

1. A teammate on another laptop clones the repo, runs `docker compose up --build`, signs in and trades within 10 minutes, with only the README.
2. Another opens the Vercel URL on a phone and signs in.
3. Every link in the docs resolves.

Commit: "Document the final build"

## 7. Stretch

Only when the owner asks, after F14, one at a time, each with the same ending as a milestone.

- **S1 · The engine as a separate service.** `engine.js` as the declaration's second entry point: commands over Redis Streams, events over Pub/Sub, the `engine:leader` lock, the Socket.IO Redis adapter, and two API replicas behind Nginx. Covers microservices, service discovery and horizontal scaling for real.
- **S2 · TOTP two-factor sign-in** with otplib: setup QR, encrypted secret, a code never accepted twice.
- **S3 · Google sign-in** with PKCE.
- **S4 · Email**: verification and password reset over SMTP, with the stretch pages that need them.
- **S5 · Metrics**: `/metrics`, Prometheus and Grafana in Compose, and the k6 run.
- **S6 · Card deposits** with Stripe test mode and its webhook.
- **S7 · The dark theme.**

## 8. CHO coverage

Where each topic of the units this phase builds shows up. Units 4 and 5 were CE-2's; their new parts are listed too.

| Unit | Topic | Where |
| --- | --- | --- |
| 3 | ESLint | `eslint.config.js`, the `lint` job (F1); React rules (F5) |
| 3 | Logging, debugging Node apps | Winston with request ids (F8); source maps in the build (F4) |
| 3 | Frontend testing | The behaviour checks against the built client and the markup comparison (F4 onward) |
| 4 | Cloud storage introduction | Cloudinary for KYC images, streamed to admins (F12) |
| 5 | Relationships, referencing and embedding | The remaining collections (F13) |
| 6 | React setup | Vite, `client/vite.config.js`, `main.jsx` (F4, F5) |
| 6 | JSX, components, props, functional components | Every `.jsx` view (F5 to F11) |
| 6 | State, `useState` | `usePresenter`'s render trigger (F5); `CopyButton`'s "Copied" moment (F9) |
| 6 | `useEffect` | `usePresenter`'s subscription and focus and title in `Root.jsx` (F5); `CopyButton`'s timer (F9); the charts (F10, F11) |
| 6 | `useContext`, Context API | `SessionContext` (F5); AuthLayout's outlet context (F6) |
| 6 | `useReducer` | The KYC upload's state (F9) |
| 6 | Custom hooks | `usePresenter`, `useSession` (F5) |
| 6 | Event handling, forms, controlled components | Sign-in and register (F6); deposit and withdraw (F9); the order form (F10) |
| 6 | Conditional rendering, lists, keys | Loading, error and ready states; the market, order, book and admin tables (F6 to F11) |
| 6 | React Router, route params, nested routes | `router.jsx`: layout routes with `<Outlet />`; `/trade/:symbol`, `/admin/users/:id`, `/legal/:slug` (F5) |
| 6 | API integration with Axios or fetch | `http.js` on Axios with interceptors (F9) |
| 6 | State management, prop drilling | Zustand stores and the presenters, instead of props passed down many levels (F5) |
| 6 | Styling in React, Tailwind and Bootstrap basics | `className` with the CSS design system; Tailwind not used (section 9) |
| 7 | Connecting React with Express | The Vite proxy, `http.js`, the socket (F4, F5) |
| 7 | CORS | `cors` and the socket's origin check (F12) |
| 7 | Environment variables | `VITE_*` in the build and the server's environment in each place it runs (F4, F5, F12) |
| 7 | Proxy setup | The Vite dev proxy (F4); Nginx (F8); Vercel's rewrite (F12) |
| 7 | Authentication flow, JWT storage, auth context | The access token in memory and `rt` in an httpOnly cookie; `SessionContext` (F5, F6) |
| 7 | Protected routes, login and logout, role-based UI | The guards (F5); the admin links and pages only for admins (F5, F11) |
| 7 | CRUD full stack | Orders, deposits and withdrawals, KYC, the admin's decisions (F9 to F11) |
| 7 | Loading states, error states | `PageLoading`, skeletons and `ErrorState` on every page (F5 to F11) |
| 7 | File upload full stack, progress bars | KYC with `onUploadProgress` (F9); Cloudinary (F12) |
| 7 | Search, filters, pagination | The markets search (F6); order filters and "Load more" (F9); the admin tables (F11) |
| 7 | Form validation, error messages | The client's rules and Zod on the server (F6, F9) |
| 7 | Integration testing | The behaviour checks against the real server and the built client; Newman (every milestone) |
| 7 | Bug fixing, polishing | Each milestone's log entry |
| 8 | Microservices basics, API gateway, service discovery | Nginx in front of the API (F8); Compose's DNS (F3); the engine service (S1) |
| 8 | Logging, Winston and Morgan, structured logging | F8 |
| 8 | Caching, Redis, cache strategies | F7 |
| 8 | Docker basics, Dockerfile, Docker Compose | F3, F4, F8 |
| 8 | CI/CD basics, GitHub Actions, deploy workflow | F1, F2 |
| 8 | Deployment, cloud platforms, environment configurations | Render (F2), Vercel (F12), Atlas; section 5 |

## 9. Departures from the architecture declaration

Copy these rows into the review log under "### Final phase" (F0), and add a row for anything else that changes during the build.

| Type | Section | What changed | Why |
| --- | --- | --- | --- |
| Change | Overview, 1 Folders | The engine stays inside the API process; `ENGINE_MODE=inline` is the only mode, so there is no engine container, no Redis Streams or Pub/Sub, and no leader lock | The engine works on the store's in-memory working set; the separate service is stretch S1 |
| Change | Overview (Two environments) | One `api` container behind Nginx locally, not two or more replicas | Two replicas would each run an engine on their own working set |
| Change | Overview (Two environments) | The local stack runs on plain http://localhost:8080 without an mkcert certificate; `HTTPS_ORIGIN=false` turns off `upgrade-insecure-requests` there | One less install on every laptop; Chrome, Edge and Firefox accept Secure cookies from localhost |
| Change | 1 Folders (client) | Presenters stay plain JavaScript factories (`createXPresenter`), and one hook, `usePresenter`, connects each to a component, instead of a `useXPresenter` file per presenter | The presenters and their checks carry over unchanged and stay free of React |
| Change | 1 Folders (client), Overview | No Tailwind: the static phase's CSS stays, in `client/public/styles`, and each route loads its page's sheet | The design already matches the boards, and the markup is kept so the CSS keeps working |
| Change | 1 Folders (client) | No `<StrictMode>` | A presenter starts loading and subscribing when it's created; StrictMode would create each one twice in development |
| Change | 3 Redis keyspace, 4 API | Tickers, books, recent trades and forming candles stay in the engine's memory, not in Redis. `cache:markets` holds the market list without the ticker, and the live ticker is added on every request | The inline engine already holds them; a price up to 30 seconds old on first load would contradict the live updates that follow |
| Change | 1 Folders | Winston for the application's logs, with morgan's access log written through it, instead of pino | Winston and Morgan are the course's loggers (CHO unit 8) |
| Change | 4 API (Health) | `/health/live` and `/health/ready` as section 4 has them, and `/api/v1/health` kept; no `/metrics` | Postman and the checks use the CE-2 route; metrics are stretch S5 |
| Addition | 4 API (Health) | `/health/ready` answers `503 NOT_READY` when MongoDB or Redis doesn't answer, with `details.checks` naming which; the code is new | Section 4 gives the probe's answer but no code for its failure, and `ENGINE_UNAVAILABLE` would name the wrong part; only the error handler writes errors, so the 503 needs a code |
| Addition | 1 Folders, 4 API | With `REDIS_URL` empty, caching, rate limits and idempotency keys use process memory | `npm run dev` and the checks run on Windows without Docker |
| Addition | 4 API | `RATE_LIMITS=false` turns the limits off; the existing checks and Newman run that way, and `rate-limits.check.mjs` tests them | Hundreds of sign-ins from one IP in a check run aren't an attack |
| Change | Overview (Two environments) | Render's free Key Value instance has no persistence, where the declaration asks for append-only persistence | Free plan; Redis holds only caches, counters and idempotency keys, which may be lost |
| Change | Overview (Two environments) | The free Render service spins down after 15 idle minutes, pausing the simulator, and takes about a minute to wake | Free plan; the declaration already says to demo from the local stack or wake the service first |
| Change | 1 Folders | One `package.json` at the root still holds the client, the server and the checks; Vite runs with `client/` as its root, and Vercel builds from the repo root | Continues the CE-2 decision: one install |

## 10. Viva ownership

Each of you owns one area: reviews its milestones, writes its part of `docs/final-guide.md`, and answers for it in the viva. Read the others' parts too; the panel will ask anyone anything.

| Area | Milestones | Owner |
| --- | --- | --- |
| React client: Vite, components, hooks, router, context, Zustand, the migration | F4, F5, F6, F10, F11 | |
| Full-stack integration: the auth flow and tokens, Axios, uploads with progress, CORS, Vercel, Cloudinary | F6, F9, F12 | |
| DevOps: CI and ESLint, Docker and Compose, Nginx, Render, health probes | F1, F2, F3, F8 | |
| Data and performance: Redis, rate limits, idempotency, logging, transactions | F7, F8, F13 | |

## 11. The final evaluation

From the notice (date to be announced): report at 8:50 AM and stay for the whole session. One spiral-bound project file per group is mandatory, in the university format shared by email on 13 November 2026 for BEE-II (the one CE-2's report used). The presentation is 10 minutes plus the project showcase, then 5 minutes of questions; plan for the showcase to fit inside the 10 minutes in case the panel counts it there. Every member presents and answers in the viva. A working project is compulsory. Marks: report file 10, presentation 10, execution of the project 10, viva 20.

The report and the slides are built outside the repo from the state at the `final` tag, as at CE-2; F14 collects what they need.

The showcase, about 4 minutes, with two Chrome windows (the trader, and the admin in a private window), Postman and a terminal open:

1. The Vercel URL: Home, Markets (search "sol"), Trade BTC-USDT with the book moving.
2. The trader signs in with the code and places a limit buy; the admin's book shows it; cancel it.
3. Verification: a KYC upload with the progress bar; the admin approves it and sees the image, streamed from Cloudinary.
4. The pipeline: the Actions run of the last commit, and Render's deploy that followed it.
5. The laptop: `docker compose ps` with nginx, api, mongo and redis; `redis-cli --scan` and a `TTL`; Postman's sixth sign-in answering 429 with `Retry-After`.
6. Code: one request from a React page through its presenter, Axios, the route, the middleware and the handler, to the model.

If the network fails, the same flow runs on http://localhost:8080 from Docker; then `npm run dev` on Atlas over the hotspot; then the screenshots in the slides.

Before the slot:

- The day before: `docker compose up --build` once while online, then the whole showcase with Wi-Fi off.
- Ten minutes before: open the Render URL to wake it (about a minute) and leave a tab on the app open, since the free service sleeps again after 15 minutes without traffic; then the Vercel URL. Reset the demo data from the Simulator menu, sign in both windows, select the Postman environment, set the browser zoom for the projector.
- The printed, spiral-bound report in hand.

## 12. If the slot comes early

| Done up to | Show live | Present as the plan, with this file as the evidence |
| --- | --- | --- |
| F3 | The CE-2 app online and in Docker, and CI on every push | React, Redis, logging, Vercel, Cloudinary, transactions |
| F6 | The React shell with its guards and Auth Context, and the sign-in and public pages in React | The other pages, Redis, logging, Vercel, Cloudinary, transactions |
| F8 | The same, plus Redis (cache and 429s), JSON logs, probes and Nginx | The remaining pages, Vercel, Cloudinary, transactions |
| F11 | Every page in React, Axios and the upload progress | Vercel, Cloudinary, transactions |
| F13 | Everything in the core | The stretch list |

Don't start a milestone that can't be finished and pushed before the slot: a working F8 is worth more than a half-built F9.

## 13. Checklist

F0 · Close CE-2 and put this plan in the repo

- [x] Starting point checked
- [x] CE-2's M10 closed: backend guide section, READMEs and review log checked, `server-plan.md` ticked
- [x] Tag `ce2` on `90e0a42` pushed
- [x] This plan and `CLAUDE.md` committed; `.gitignore` additions
- [x] Architecture md: section 10 pointer; review-log table "Final phase"
- [x] `docs/final-guide.md` started

F1 · CI with ESLint

- [x] `eslint.config.js`, `npm run lint`, findings fixed
- [x] `ci.yml` with the `lint` and `test` jobs and their caches
- [x] First green run, its time in the log; badge in the README

F2 · Online on Render

- [x] `TRUST_PROXY`, `HTTPS_ORIGIN`, `commit` on the health route
- [x] `render.yaml` with `checksPass`
- [x] Owner: Blueprint, secrets, `orichal-render`, Atlas outbound ranges
- [x] Cloud checks done; the URL in the README

F3 · Docker Compose

- [x] `Dockerfile`, `.dockerignore`
- [x] Compose: `mongo` with `rs0` and its healthcheck; `api` with its volume
- [x] CI's `docker` job
- [ ] The offline run done; README section

F4 · Vite builds the client

- [x] `npm run markup` and the baseline from the CE-2 client
- [x] `client/public/`; Socket.IO and QR from npm; `vite.config.js`; `import.meta.glob` routes
- [x] Ports 5173 and 4000; Express serves `client/dist`; the scripts
- [x] Multi-stage `Dockerfile`; Render's build command
- [x] 591 checks and the markup comparison on the build

F5 · The React shell

- [x] `main.jsx`, `usePresenter`, the Zustand store, `SessionContext`
- [x] `router.jsx`, `Root.jsx`, the guards
- [x] Layouts, navigation, `Toaster`, `PageStates` in JSX; `LegacyPage`
- [x] ESLint React rules; `client/.env.example`
- [x] Checks and markup clean; Docker and Render on React (Render: once the service exists, F2)

F6 · Sign-in, home, markets and information

- [x] `home` and `markets` checks, written against the old pages
- [x] Login, Register, OAuthCallback
- [x] Home, Markets, Fees, Legal, NotBuilt, NotFound

F7 · Redis

- [x] `redis.js`, `cache.js`; assets and markets cached and invalidated; `X-Cache`
- [x] Rate limits with fallback; `RATE_LIMITS`; `rate-limits` check
- [x] Idempotency keys in Redis
- [x] Compose `redis`; CI's Redis step; Render Key Value; demo collection

F8 · Logging, probes and Nginx

- [x] Winston, request ids, morgan through Winston; no `console.` left
- [x] `/health/live` and `/health/ready`
- [x] Nginx stage and config; `api` behind it; healthchecks; Render's health path

F9 · Wallet, orders and account

- [x] Wallet, Deposit, Withdraw, Transactions, Orders, Profile, Security, Verification in JSX
- [x] `http.js` on Axios with the shared refresh
- [x] KYC progress bar with `useReducer`

F10 · Trade

- [x] Trade page and components; charts with refs and effects
- [x] Book and trade rows memoised; checks and markup clean

F11 · Admin, and the old view layer removed

- [x] Seven admin pages in JSX; the admin chunk lazy
- [x] `dom.js`, `mountView.js`, `LegacyPage` and the `.js` views deleted
- [x] Note at the top of the frontend guide

F12 · Vercel, CORS and Cloudinary: deferred for the final evaluation (log, 15 Dec 2026)

- [ ] `cors` and the socket's origin check; `no-store` on authenticated answers
- [ ] `vercel.json`; `VITE_WS_URL`
- [ ] Cloudinary storage and the streamed document
- [ ] Owner: Cloudinary, Vercel, `CLIENT_ORIGIN`

F13 · The remaining collections, with transactions: deferred for the final evaluation (log, 15 Dec 2026)

- [ ] Schemas and mappings for the remaining collections
- [ ] `store.json` gone; the first-start import
- [ ] Transactional flush and registration; `MongoMemoryReplSet`
- [ ] `flush-atomicity` check

F14 · Documents and the final tag

- [x] READMEs: the three ways to run it, every script, the CI badge, what is not in this build
- [ ] `final-guide.md` and the architecture md: left as they are, at the owner's request
- [x] Report and slide inputs recorded
- [x] Tag `final` on the F14 commit, pushed once its CI run is green

## 14. Log

- **13 Dec 2026 · Plan.** Checked the starting point in the GitHub repo: `main` at `90e0a42`, no tags, CE-2's M10 unticked, no CI, Docker or deployment, and no Home or Markets check file. Read the CHO's units 6, 7 and 8 and the final evaluation notice. Scope agreed with the owner: the course-driven core (React and Vite, Redis cache and rate limits, the remaining collections in MongoDB with transactions, Docker, CI and deployment), in the cloud and on the laptop, with the stretch list only if time remains. The date isn't announced, so the milestones are in priority order and each one ends deployed. Wrote this plan and the phase's `CLAUDE.md`.

- **14 Dec 2026 · F0, CE-2 closed and this plan in the repo.** What: CE-2 finished and tagged, and this phase's rules and plan in the repository. Files and how:
  - Starting point as section 1 expects: `git status` showed only the owner's `CLAUDE.md` and this file; `git log origin/main..main` was empty; `main` and `origin/main` at `90e0a42`; no tags, locally or on GitHub.
  - CE-2's M10 closed: an M10 section in `docs/backend-guide.md` with the study guide's pages and the two traces; both READMEs brought up to date; the architecture md's "Server, CE-2 phase" table checked against the code (one row fixed, three added); M10 ticked in `docs/server-plan.md`, with a log entry there.
  - Tag `ce2`: `git tag -a ce2 90e0a42 -m "CE-2 evaluation build"`, then `git push origin ce2`.
  - `CLAUDE.md` and this file committed as the owner wrote them; only F0's checklist and this entry changed.
  - `.gitignore`: `client/dist/`, `client/.env`, `client/.env.local`, `/.env` (the root only) and `.vercel/`, each with a comment saying why.
  - The architecture md: "## 10. Final build log (final phase)" after section 9, two lines pointing to this file; the review log's introduction names the new last table; "### Final phase" with the 14 rows of section 9 and one for section 10.
  - `docs/final-guide.md` (new): how this phase works, where the rules live, the `ce2` tag, why each new ignore rule exists, the departures in four groups, how to check F0, and the likely questions.

  Checks:
  1. `git tag` lists `ce2`; `git ls-remote --tags origin` shows `refs/tags/ce2` and `ce2^{}` at `90e0a42`.
  2. `git check-ignore -v client/dist/index.html client/.env .vercel/project.json` names `.gitignore` (lines 22, 26 and 33) for each; `client/.env.example` and `server/.env.example` aren't ignored.
  3. `git status` clean after the push.
  4. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 591 in 22 files, 0 failures. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 15.5 s; the 63 wallets equal their 127 ledger entries. No lint and no Actions run yet: they start in F1.

  No departures.

- **14 Dec 2026 · F1, CI on GitHub Actions with ESLint.** What: ESLint over the repository, and a workflow that runs it and every test on each push. Files and how:
  - `package.json`: `eslint` 10.17, `@eslint/js` 10.0 and `globals` 17.15 as dev dependencies; `npm run lint` is `eslint .`.
  - `eslint.config.js` (new): a flat config with the recommended rules over every `.js` and `.mjs` file; browser globals for `client/`, Node globals for `server/`, `scripts/` and the config itself; ignored: `node_modules`, `client/assets/vendor`, `client/dist`, `.screenshots`, `.boards`, `test-results`. Two additions to section 6's list: the files that drive Playwright (`scripts/checks/`, `screenshots.mjs`, `compare.mjs`) get browser globals as well, because the functions they pass to `page.evaluate()` run in the page; and `study/` is ignored, since it holds the viva guide and, on one laptop, its local working scripts.
  - The first lint: 11 errors in 9 of the 280 files (9 `no-unused-vars`, 1 `no-useless-assignment`, 1 `preserve-caught-error`); after the fixes, 0. Fixed without changing behaviour: `let next = list` became `let next` in `order.store.js` (every path assigns it); the unused `RULES` in `admin/markets.presenter.js` and `COUNTRY` in `scripts/data/make-data.mjs` removed; the unused parameter of `order(a)` in `wallet/withdraw.presenter.js` removed with its two calls; `store.open()` rethrows the connection error with `{ cause: err }`, its message unchanged. Switched off with a comment on 5 lines, where a `...rest` destructuring drops a field on purpose (6 findings): `chart.presenter.js`, `recentTrades.presenter.js`, `engine.js` (`notify`) and twice in `seed.js`. Three presenters and a store change outside the migration's planned exceptions in `CLAUDE.md`; F1 calls for these fixes, and none changes what the code does.
  - The two messages, at the owner's request: `POST /wallet/deposits/card` answers 503 "Card deposits aren't part of this build." (was "Card deposits use Stripe test mode, which needs the backend."), and `POST /admin/markets` for a valid new pair answers 409 "Adding a market isn't part of this build." (was "A new market needs the matching engine on the server, which comes with the backend."). No check or Postman test matched the old sentences. The client's own sentences about the backend (the deposit page's card tab, the OAuth callback page, the System page's Grafana toast) are left as they are.
  - `.github/workflows/ci.yml` (new): on a push to any branch and on pull requests to `main`; `concurrency` per branch with `cancel-in-progress`; `permissions: contents: read`. Job `lint`: Node 22 with the npm cache, `npm ci` without the MongoDB and browser downloads, `npm run lint`. Job `test`: the same setup; caches for `~/.cache/ms-playwright` and `~/.cache/mongodb-binaries`, keyed on the lockfile; `npx playwright install --with-deps chromium`; `check:data`, `checks`, `test:api`. Its environment sets `MONGOMS_DOWNLOAD_DIR` to the cached folder (by default the binary lands in `node_modules/.cache`, which `npm ci` wipes) and `TZ: Asia/Kolkata` (the pages show local time, and the checks were written in Indian time). The actions are the current majors: `checkout@v7`, `setup-node@v7`, `cache@v6`.
  - Before the first push, two things that pass on Windows and could fail on Linux were looked for: all 1,089 import and URL paths in the code, and the 24 page paths in `routes.js`, match the file names' case exactly.
  - `README.md`: the CI badge, a line on what CI runs, and `npm run lint` in the scripts table. `docs/final-guide.md`: the F1 section.

  Checks, on the laptop: 1. `npm run lint`: 0 problems. 4. `npm run check:data`: 3,947 checks on 26 files; `npm run checks`: 591 in 22 files, 0 failures; `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 15.4 s; the 63 wallets equal their 127 ledger entries.

  Checks, on GitHub Actions:
  2. The push of `1485640` ran green the first time, with empty caches: `lint` 13 s, `test` 408 s (6 min 48 s). The README badge shows it.
  3. A throwaway branch, `ci-red-check`, whose fees check expected the title "Fee schedule · Orichal": `lint` green, `test` red at the step "Behaviour checks" after 364 s. GitHub serves job logs only to signed-in users, so the failing check was confirmed on the laptop on the same branch: "fees from the footer" failed, the other 10 passed. The branch was deleted on GitHub and on the laptop without being merged.

  No departures beyond those listed above.

- **14 Dec 2026 · Between F1 and F2: notices reworded, and `ignoreRestSiblings`.** At the owner's request, before F4 records the markup baseline. The client's sentences that still said a feature comes "with the backend" now say it isn't part of this build, like the two server messages: the deposit page's card tab, the OAuth callback page's message and its aside, the System page's Grafana toast, the Google toasts on the login and register pages, and the deposits history's empty note (seven; the owner's list named three, and a wider search found four more). The comment on `cardDeposit` in `wallet.api.js` is corrected too. Four presenters change outside the migration's planned exceptions, for this wording only. Checks updated: `auth`, `deposit`, `oauth-callback`, `admin-system`. `eslint.config.js` sets `ignoreRestSiblings: true` on `no-unused-vars`, and the five `eslint-disable` comments from F1 are gone.

  Checks: `npm run lint`: 0 problems. `npm run checks -- auth deposit oauth-callback admin-system history`: 91 in 5 files, 0 failures. CI runs the full suite on the push.

- **14 Dec 2026 · Between F1 and F2: the last two notices.** At the owner's request. In `admin/markets.presenter.js`, the new-market hint and the dialog that explains why no market can be added both said "Adding an asset comes with the Assets page" (the dialog added ", a later step"); both now say "Adding an asset isn't part of this build." In `auth/oauthCallback.presenter.js`, the line shown when Google asked for a two-factor code said "That step finishes on the server too." and now says "That step isn't part of this build either." Two more presenter changes outside the migration's planned exceptions, for wording only. No check matched the old sentences. The CI run of the previous commit, `f7996a9`, was green: `lint` 12 s, `test` 6 min 18 s.

  Checks: `npm run lint`: 0 problems. `npm run checks -- admin-markets oauth-callback`: 48 in 2 files, 0 failures.

- **14 Dec 2026 · F2, the app ready for Render (open: the service waits for the owner).** What: the settings, the health route and the Blueprint that put the CE-2 app on Render; the service itself is not created yet. Files and how:
  - `server/src/config/env.js`: `TRUST_PROXY` (0 to 5, default 0); `HTTPS_ORIGIN` (`true` or `false`; unset, it follows `NODE_ENV === 'production'`, worked out after the schema check because a Zod default can't depend on another field); `RENDER_GIT_COMMIT`, which Render sets. `server/src/app.js`: `app.set('trust proxy', env.TRUST_PROXY)`, and Helmet's `upgrade-insecure-requests` on `env.HTTPS_ORIGIN` instead of `NODE_ENV`. `view/routes/index.js`: `/api/v1/health` adds `commit` when `RENDER_GIT_COMMIT` is set. `server/.env.example`: the two new settings, and a note on the third.
  - `render.yaml` (new): the web service `orichal`, free, `singapore`, `runtime: node`, `npm ci`, `npm start`, `healthCheckPath: /api/v1/health`, `autoDeployTrigger: checksPass` (checked against Render's published schema); `NODE_ENV=production`, `NODE_VERSION=22`, `TRUST_PROXY=1`, `SEED_ON_START=true`, `DEMO_CONTROLS=true`, `MONGOMS_DISABLE_POSTINSTALL=1`; `MONGO_URI` and the two JWT secrets with `sync: false`. At the owner's request, also `TZ=Asia/Kolkata`: `lastFourteenDays()` in `presenter/handlers/admin.js` labels the dashboard's days with the server's calendar, so on a UTC server they would be one day off between midnight and 5:30 AM Indian time.
  - `docs/final-guide.md`: the F2 section.

  Checks: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files; `npm run checks`: 591 in 22 files, 0 failures; `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.7 s; the 63 wallets equal their 127 ledger entries. The settings resolve as intended (unset in development: `HTTPS_ORIGIN` false, `TRUST_PROXY` 0; `NODE_ENV=production`: `HTTPS_ORIGIN` true; a bad `TRUST_PROXY` stops the start with its name). Pushed as `0f4d5e3`; its CI run is green: `lint` 12 s, `test` 6 min 55 s.

  Waiting for the owner, who chose to create the service after F3, F4 and F5: the Blueprint and the three secrets (`MONGO_URI` with `/orichal-render`), Atlas's Network Access for Render's outbound ranges, and the first deploy; then the cloud checks 1 to 5, the dashboard's day labels on Render against the laptop's, and the URL in the README. Until the service exists, the "Render has deployed it" part of each milestone's ending is skipped, and those checks are caught up when F2 closes. No departures.

- **14 Dec 2026 · F3, the local stack in Docker Compose.** What: the server and its own MongoDB replica set on the laptop with one command, and the image built in CI. Files and how:
  - `Dockerfile` (new): `node:22-alpine`; `package.json` and `package-lock.json` first, `npm ci --omit=dev` with the npm cache cleaned, then the code; `server/data` made and owned by `node`; `USER node`; `NODE_ENV=production`, `PORT=4000`; `EXPOSE 4000`; `node server/src/server.js`. The image is 288 MB. `.dockerignore` (new): the plan's list, and `.claude` and `playwright-report` beside it.
  - `infra/mongo/init-replica.js` (new): the `mongo` healthcheck. When `rs.status()` throws it calls `rs.initiate` with the one member `mongo:27017`; it prints the state and exits 0 only once that member is PRIMARY. `eslint.config.js` lints it as a plain script with mongosh's globals (`rs`, `db`, `print`, `quit`).
  - `docker-compose.yml` (new), project `name: orichal`, so the containers and volumes are easy to tell from other projects' on a laptop. `mongo`: `mongo:8.0`, `--replSet rs0 --bind_ip_all`, the healthcheck above every 5 s, `127.0.0.1:27017`, volumes `mongo-data` on `/data/db` and `mongo-config` on `/data/configdb`. `api`: built from the repository, `env_file: server/.env` for the JWT secrets, then `MONGO_URI=mongodb://mongo:27017/orichal?replicaSet=rs0`, `NODE_ENV=production`, `HTTPS_ORIGIN=false`, `SEED_ON_START=true`, `DEMO_CONTROLS=true`, `PORT=4000` and, at the owner's request, `TZ=Asia/Kolkata`; waits for a healthy `mongo`; healthcheck `wget` on `/api/v1/health`; volume `api-data` on `/app/server/data`; `8080:4000`; `restart: unless-stopped`.
  - Two decisions. `mongo-config` is an addition to section 6's list: the `mongo` image declares `/data/configdb` as a volume, so without a name every new container got an unnamed volume that a plain `down` leaves behind; two such Orichal leftovers from the first runs were removed, and nothing else was touched. And `config/db.js` gained `where()`, used by its "connected" line and by `seed.js`: it named every non-local host "Atlas", so Docker's log said `database orichal, Atlas`; it now says `local`, `Atlas` (a `*.mongodb.net` host) or `on mongo`. The seed's safety rule (`isLocal()`) is unchanged.
  - `.github/workflows/ci.yml`: a third job, `docker`, runs `docker build --tag orichal:ci .`; nothing is pushed anywhere. `README.md`: "Run it in Docker". `docs/final-guide.md`: the F3 section.
  - Along the way: Docker Desktop had stopped during the first build (its engine's pipe was gone, and the first pull of `node:22-alpine` failed on a DNS lookup); it was started again, and the next pull and build worked.

  Checks, by script and Playwright against http://localhost:8080:
  1. `docker compose up --build --detach --wait`: `mongo` healthy, then `api` healthy, in 23 s from the pulled images. Chromium (the browser engine of Chrome and Edge): the demo trader signs in through the form with the code; a limit buy for 0.001 BTC just under the best bid, placed from the ticket, answers "Order placed"; a reload keeps the session; the `rt` cookie is `HttpOnly`, `Secure`, `SameSite=Strict` with the path `/api/v1/auth`; the admin, in a second browser context, sees the bid in the BTC/USDT book and the order on the trader's admin page. The Content-Security-Policy has no `upgrade-insecure-requests`. The log says `MongoDB connected: database orichal, on mongo`. The admin dashboard's 14 days (30 Nov to 13 Dec) match the laptop's calendar; at 1:00 AM IST on 15 Dec, the same calculation on UTC ends on 13 Dec and in the container on 14 Dec, which shows what `TZ` prevents. The container's clock reads GMT+0530, so Alpine's Node honours `TZ` through its own ICU data, without tzdata.
  2. `docker compose down`, then `up`: the order is still open and every balance is the same. `down -v`, then `up`: the order answers 404, and the database holds the seed's 25 orders, 56 users, 59 wallets and 105 ledger entries.
  4. `rs.status()` in mongosh: `rs0` with `mongo:27017 PRIMARY`; the databases are `admin`, `config`, `local` and `orichal`, which holds the six collections. The container runs as `node` (uid 1000).
  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 591 in 22 files, 0 failures. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.7 s; the 63 wallets equal their 127 ledger entries.

  Left for the owner: check 3, the same flow with Wi-Fi off (everything the page loads comes from its own origin, as the Content-Security-Policy `default-src 'self'` requires, and the server reaches only the `mongo` container), and Compass on `mongodb://localhost:27017/?directConnection=true` (check 4). The item "The offline run done" stays open until then; the README section is written. Check 5, CI's `docker` job, follows from the push. No departures.

- **14 Dec 2026 · F4, Vite builds the client.** What: Vite serves the client in development and builds it for production, with the client's code unchanged; the checks run against the build; a markup baseline exists for the React work. F3's CI run (`42271c7`) was green: `lint` 21 s, `docker` 13 s, `test` 6 min 14 s. Files and how:
  - `scripts/markup.mjs` (new), committed on its own with the baseline (`c5e5937`, "Record the markup baseline"; CI green: `lint` 23 s, `docker` 11 s, `test` 6 min 9 s). Through the harness, it opens every route of `routes.js` at 1440 px on fresh demo data, with `BTC-USDT`, `BTC`, `terms` and the demo user's id as samples. User routes are signed in as the demo trader, admin routes as the admin, the others signed out. It waits until nothing is loading, then writes an outline of `#app`:
    - each element's tag, classes, role, `for`, `aria-*`, input type and link path;
    - the text, with digits, ids, arrows and signs masked;
    - one row with a list marker for each run of siblings with the same signature;
    - the title.
    The classes that follow live prices (`up`, `down`, `flash`…) are left out. `--compare` prints up to 12 differences a route and exits 1 on any; `--only=` takes a route or a file name (Git Bash rewrites a leading `/`). The baseline is 34 files in `scripts/data/markup-baseline`, recorded from the CE-2 client. Three comparisons in a row found 0 differences. A class changed on purpose on the Fees page was caught, then put back.
  - Dependencies: `vite` 8.4.3, `@vitejs/plugin-react` 6.3.1 and `concurrently` 10.1.0 in `devDependencies`; `socket.io-client` and `qrcode-generator` moved to `dependencies`. The lock file carries Rolldown's and Lightning CSS's native builds for glibc and musl, so CI, Render and Alpine all install.
  - `git mv client/assets client/public/assets` and `git mv client/styles client/public/styles` (36 renames, history kept); `client/public/assets/vendor` deleted. `models/realtime/socket.js` imports `io` from `socket.io-client`, and `views/components/ui/QrCode.js` imports `qrcode` from `qrcode-generator` (import lines and comments only). `scripts/copy-vendor.mjs` copies only the fonts, into `client/public/assets/fonts`; run again, it changed no byte.
  - `client/vite.config.js` (new): `root` its own folder, `publicDir` `public`, `outDir` `dist`, `assetsDir` `bundle`, `target` `es2022`, port 5173 with `strictPort`, a proxy for `/api`, `/health` and `/socket.io` (`ws: true`) to http://localhost:4000, and the React plugin. `client/src/main.jsx` (new) imports `./app/main.js`. `client/index.html`'s script points at `/src/main.jsx`; the head is unchanged. `app/routes.js`: the loaders come from `import.meta.glob('/src/views/pages/**/*.js')`, `page()` throws on a path with no module, and `notBuilt()` goes through the same table.
  - Server: `PORT` defaults to 4000, and `SERVE_CLIENT` (default `true`) is new in `env.js`. `app.js` serves `client/dist` with the `index.html` fallback when `SERVE_CLIENT` is on and `client/dist/index.html` exists, checked once at start-up. Files under `/bundle/` get `public, max-age=31536000, immutable`, the rest `no-cache`. Without a build it serves the API only, and `/` answers with a line saying to run `npm run build` or `npm run dev`. `client/src` is no longer served.
  - Scripts: `dev` runs `dev:api` (`node --watch server/src/server.js`) and `dev:web` (`vite --config client/vite.config.js`) with `concurrently --kill-others-on-fail`; `build` is `vite build --config client/vite.config.js`. `harness.mjs` gains `buildClient()` and `ensureBuild()`: `run.mjs` builds first unless given `--no-build`, and `screenshots.mjs`, `compare.mjs` and `markup.mjs` build when `client/dist` is missing.
  - `Dockerfile`: a `build` stage (`npm ci`, `npm run build`, with `MONGOMS_DISABLE_POSTINSTALL=1` and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`), then F3's runtime stage plus `COPY --from=build /app/client/dist client/dist`. The image is 297 MB (288 in F3). `render.yaml`: `buildCommand: npm ci --include=dev && npm run build`, and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` beside `MONGOMS_DISABLE_POSTINSTALL`.
  - `server/.env.example`: `PORT=4000` with a note on the two ports, and `SERVE_CLIENT=true`. `README.md`: the run section (the two ports, `build` then `start`), the scripts table (`dev`, `build`, `start`, `checks` with `--no-build`, `markup`, `vendor`), the Docker section and the layout. `server/README.md`: the ports and the client's build. `eslint.config.js`: the vendor ignore is gone, `client/vite.config.js` gets Node's globals, and `.jsx` files are linted. `docs/final-guide.md`: the F4 section.

  Decisions:
  - The checks run against the build, as the plan asks, but 14 places in 10 check files imported client modules inside the page with ``import('/src/…')``: to sign out, read a balance or a setting, place an order or a withdrawal to set up a test, create a market, or change a role. A build has no `/src` paths. `harness.mjs` now gives each check `asPage(method, path, body, headers)`, which calls `/api/v1` from the page with an access token from the refresh cookie, and `signOutPage()`. The files are `admin-markets`, `admin-user-detail`, `auth`, `deposit`, `history`, `profile`, `trade`, `verification`, `wallet` and `withdraw`. Each assertion checks the same thing through the API. The order and the withdrawal send an `Idempotency-Key` and fail unless they get 202 and 201. The count stays 591. Before the switch to Vite, the ten files passed with the same counts on the CE-2 client.
  - A CSS edit in development did nothing, neither a hot update nor a reload: Vite updates only files in its module graph, and the sheets in `public/` aren't in it (seen with Playwright). Check 2 asks for the edit to show without a reload, so `vite.config.js` has a small plugin that runs only in the dev server (`apply: 'serve'`). It sends the page the URL of a `.css` file in `public/` when the file changes. `main.jsx` listens for it through `import.meta.hot`, which a build doesn't have, so the build leaves the listener out. The listener adds a fresh `<link>` beside the old one and removes the old one once the new one has loaded. Importing the sheets into the bundle would give Vite's own CSS updates, but it would change the sheets' URLs and the way each page lists its own, which `CLAUDE.md` keeps.
  - No source maps in the build: the plan doesn't ask for them, they would double the file count, and one line (`build.sourcemap`) turns them on.
  - Warnings: the build prints none. The dev server prints four lines, `Failed to resolve dependency: react…` (`react`, `react-dom`, `react/jsx-runtime`, `react/jsx-dev-runtime`), because the React plugin pre-bundles React, which F5 installs. They do no harm until then.

  Checks:
  1. `npm run build`: 218 modules into 86 files under `/bundle/`, in 0.2 s, with no warnings; `dist` is 890 KB. `npm run checks`: 591 in 22 files against `client/dist`, 0 failures. `npm run markup -- --compare`: 34 routes, 0 with differences.
  2. `npm run dev`, by script and Playwright on http://localhost:5173:
     - the health route answers through the proxy;
     - the trade page renders from Vite;
     - the socket connects to `ws://localhost:5173/socket.io/` through the proxy;
     - the order book moves within seconds;
     - a rule added to `styles/pages/trade.css` shows on the open page without a reload, and the file was restored.

     With the harness's own servers:
     - with `SERVE_CLIENT=false`, `/` says to run `npm run build`, a page path is a 404 and the API answers;
     - with the build, `/` is the built `index.html` with `no-cache`, and a deep link falls back to it;
     - a `/bundle/` file is `immutable` for a year;
     - `/styles/tokens.css` and a font keep their URLs;
     - `/src/app/main.js` is only the fallback page;
     - an unknown API path is still the JSON 404.
  3. Docker: `docker compose up --build --detach --wait` was healthy in 20 s, and the image built the client in its first stage. `/` serves the build, and the entry chunk is `immutable`. F3's flow passed again on the build:
     - sign-in with the code;
     - a limit buy from the ticket ("Order placed");
     - a reload keeps the session;
     - the cookie's flags;
     - the admin sees the bid in the book and the order on the trader's page.

     Render waits for the service (F2).

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 591 in 22 files, 0 failures. `npm run markup -- --compare`: 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.8 s; the 63 wallets equal their 127 ledger entries.

  The owner step, `PORT=4000` in `server/.env`, was done before F3. Left for the owner: the same look in a browser on http://localhost:5173, in DevTools' Network tab. No departures.

- **14 Dec 2026 · F5, the React shell.** What: React 19 renders the shell (router, layouts, navigation, guards, toasts and session), and the 33 pages run unchanged inside it through `LegacyPage`; the checks and the markup comparison show nothing changed. F4's CI run (`ef5e7ba`) was green: `lint` 12 s, `docker` 18 s, `test` 6 min 35 s. Files and how:
  - Dependencies: `react` and `react-dom` 19.3.1, `react-router` 7.18.7 and `zustand` 5.1.0; `eslint-plugin-react-hooks` 7.1.1 and `eslint-plugin-react-refresh` 0.5.8 (dev). npm's latest React Router is 8.5.4; the plan and `CLAUDE.md` say 7, so the range is `^7.18.7`.
  - `models/stores/createStore.js` on `zustand/vanilla`: the same `get`, `set` (an object merges; an updater's result replaces, through `setState(fn, true)`) and `subscribe`. A script checked the four behaviours.
  - `presenters/shared/usePresenter.js` (new): `useMemo` makes the presenter once per `deps`. `useEffect` subscribes, a `useState` counter re-renders on each `changed()`, and the cleanup disposes. `track()` subscribes from creation and redraws once if a change came before the effect, which runs after paint. One line disables `react-hooks/exhaustive-deps` and `react-hooks/use-memo`, with its reason: the hook passes its caller's `deps` on, and those rules want a list written out where `useMemo` is called.
  - `app/`:
    - `SessionContext.jsx` (`useSyncExternalStore` on the session store; `{ status, user, isAdmin, logout }`, with `logout` the session presenter's `endUser`);
    - `guards/` (`GuestRoute`, `ProtectedRoute`, `AdminRoute`, and `useArrival.js`);
    - `router.jsx`: `Root`, the `/account` redirect, a layout route per layout, a guard route per kind of access, and the pages through `lazy()`, which loads the module and its `styles` first. Paths are `caseSensitive` as before, and each page route and the root has `errorElement`;
    - `Root.jsx`, `RouteError.jsx`, and `App.jsx` (`SessionProvider`, `RouterProvider` with `useTransitions={false}`, the toasts in `#toasts` through a portal).

    `main.jsx` waits for `restoreSession()` and the router's first load, then calls `createRoot(#app).render(<App />)`, without StrictMode; F4's stylesheet listener stays. `app/main.js`, `app/router.js` and `app/guards.js` are deleted; `routes.js` is unchanged.
  - `views/`:
    - `LegacyPage.jsx`, `ShellContext.js` and `layouts/LayoutContext.js` (the layout's `<main>` and slots, and `useRootClass()` for `app-trade`, `app-auth` and `app-admin`);
    - the 5 layouts, the 8 navigation components, and `ui/` `Icon`, `Popover`, `PageStates` and `Toaster` as `.jsx`, beside the `.js` files the pages still import until F11.
  - `eslint.config.js`: a React block for `client/**/*.jsx`, the `.js` files in `app/` and the three hook modules. It parses JSX, applies `react-hooks`' recommended rules (the rules of hooks and the React Compiler's checks), and sets `react-refresh/only-export-components` with `focusFirst`, `useSession` and `router` allowed. ESLint 10 counts a component used in JSX as a use of its import, so no `varsIgnorePattern` is needed.
  - `client/.env.example` (new): `VITE_API_URL=/api/v1` and an empty `VITE_WS_URL`. `README.md`: the client's layout and the MVP notes. `docs/final-guide.md`: the F5 section.

  Decisions:
  - `LegacyPage` mounts the page into the layout's `<main>` itself, not into an empty `div` as the plan's wording has it. A `div` between `<main>` and the page shows in the markup comparison, and it breaks CSS that needs the page as `<main>`'s child: `.layout-trade` is a flex column, and `.trade-page` has `flex: 1`. React renders nothing else in that `<main>`, so React and the old page never share children.
  - The layouts keep `<main>` and their slots in state through callback refs (`ref={setMain}`), and render the page once these exist. React sets a parent's ref after its children's layout effects have run. The first comparison failed on all 34 routes ("Cannot read properties of null"), because `LegacyPage` found `main.current` still `null`.
  - The guards decide on arrival, with the session as it was when the address was entered (`useArrival`). Guards that reacted to every session change broke the order of events in two places:
    - after a login, `GuestRoute` would have sent the user to `/markets` ahead of the login presenter's `?next=`;
    - after a logout from the header on `/wallet`, `ProtectedRoute`'s `<Navigate>` would have run after the navbar's `navigate('/')` and won.

    `router.jsx` instead closes a page that needs a user inside the session store's change, as the old router did, so the navbar's move home still comes last. The same listener handles a logout in another tab.
  - `useTransitions={false}`: the router renders its updates at once, as the old router did. React can otherwise abandon a half-done render, and a presenter made in an abandoned render would never reach the effect that disposes it.
  - `RouteError` handles two kinds of error. For a module that didn't load, "Try again" reloads the document: React Router keeps a failed `lazy()` for the session, and a reload also brings the current `index.html` after a deploy. For a page that threw, it opens the address again.
  - `main.jsx` also waits for the first page's module. `index.html`'s loading screen then stays until React can draw the whole page: no empty `#app`, and no `HydrateFallback`.
  - Title, scroll and focus: a page calls `pageShown()` (`ShellContext`) once it has drawn, and a `useEffect` in `Root` acts on it. So a `?tab=` change that a page handles with `update()` keeps the focus on the tab, as before.
  - The toasts are in `App`, as the plan's tree places them, and read the toast list with `useSyncExternalStore`.

  Checks:
  1. `npm run build`: 247 modules into 77 files, no warnings. `npm run checks -- --no-build`: 591 in 22 files against that build, 0 failures. `npm run markup -- --compare`: 34 routes, 0 differences.
  2. Vite on 5173 with the API on 4000, which had its own in-memory MongoDB so that Atlas wasn't touched. With Chromium:
     - React's tree from `#app`: App, SessionProvider, RouterProvider, Root, PublicLayout, ProtectedRoute, Page(/wallet), LegacyPage;
     - an edit to `PublicLayout.jsx` showed without a document load, the demo trader still signed in, and putting it back hot-reloaded too;
     - a CSS edit still shows without a reload;
     - no page errors. Vite printed no warning: F4's four React lines are gone now that React is installed.
  3. Against the build, by script with Chromium:
     - Deep links: `/trade/ETH-USDT` and `/legal/privacy`. The first load leaves focus alone.
     - Guards: `/wallet` signed out goes to `/login?next=%2Fwallet`, and the login page's `h1` then has focus, as before. `/account` goes to `/login?next=%2Faccount%2Fprofile`. `/Markets` and an unknown path are the not-found page.
     - Navigation: a footer link navigates without a document load, then focus is on the `h1` and the title is "Fees · Orichal". Back and Forward work.
     - Logins and logouts:
       - a login from `/login?next=%2Fwallet` lands on `/wallet`;
       - the header's Log out on `/wallet` ends on `/` with "Logged out";
       - the demo trader at `/admin` goes to `/markets` with "That page is for admins only.";
       - a logout in a second tab sends `/orders?tab=history` here to `/login?next=%2Forders%3Ftab%3Dhistory`, and the second tab goes home.
     - `?tab=history` on Orders keeps the same `h1` element, with focus on the tab.
     - No page errors.
  4. Docker: `docker compose up --build --detach --wait` was healthy in 23 s, and the image is 312 MB (297 in F4; React and its router are production dependencies). React renders `#app` on :8080, `/wallet` redirects to the login, and F3's flow passed again: sign-in with the code, an order from the ticket, a reload, the cookie's flags, the admin's book and order page. Render waits for the service (F2).

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 591 in 22 files, 0 failures. `npm run markup -- --compare`: 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.8 s; the 63 wallets equal their 127 ledger entries.

  Left for the owner: the same tree in React DevTools (check 2, read here from React's own fiber), and Render. No departures from the architecture declaration; the one change to the plan's wording, `LegacyPage`'s mount point, is explained above.

- **14 Dec 2026 · F2 closed: the app on Render, and the checks F3, F4 and F5 left for it.** What: the owner made the service from the Blueprint, entered the three secrets (`MONGO_URI` with `/orichal-render`), added Render's outbound ranges to Atlas's Network Access, and made a free Key Value instance, `orichal-redis` in Singapore, whose internal URL is the service's `REDIS_URL` (for F7). The app runs at https://orichal.onrender.com. F5's CI run (`ec47848`) was green: `lint` 19 s, `docker` 20 s, `test` 7 min 1 s. Render then deployed it: `/api/v1/health` showed `ec47848`.

  The cloud checks, by script and Chromium against the live site. None resets the demo data or reaches the database other than through the app.
  1. Home, with React rendering `#app` and live prices on the ticker strip. Markets: four markets, and focus on the `h1` after the navigation. Then the demo trader signed in through the form with the code, placed a limit buy from the ticket ("Order placed"), and the admin, in a second browser context, saw the bid in the BTC/USDT book and the order on the trader's admin page.

     The first run bid 0.37 under the best bid, and the bot taker filled the order before the admin looked (`filled`, not in the book). The check now bids half a percent lower, and the second run passed. Its order was then cancelled through the API, so the demo trader is as before.
  2. A reload keeps the session. The `rt` cookie is `HttpOnly`, `Secure`, `SameSite=Strict`, path `/api/v1/auth`. The socket is on `wss://orichal.onrender.com/socket.io/`.
  3. `/api/v1/health`: `ok`, `mongo: up`, commit `ec47848`.
  4. After 16 idle minutes, the first visit got Render's loading page ("Render - Application loading", a 503 page reading "SERVICE WAKING UP") after 6 s. The app followed at 33 s, with its header drawn at 37 s. The health route then said the process had been up 22 s, so the service had slept and started again.
  5. The laptop's `npm run dev` on `orichal`, beside `orichal-render`, in Compass: left for the owner, so as not to touch Atlas from here.

  The Render parts the earlier milestones skipped:
  - **F3:** the admin dashboard's 14 days on Render (30 Nov to 13 Dec) match the laptop's calendar (`TZ=Asia/Kolkata`).
  - **F4:** `/` is the built `index.html` with `no-cache`, the bundle `public, max-age=31536000, immutable`; a deep link falls back to `index.html`; `/src` isn't served; the styles and fonts keep their URLs; HTTPS adds `upgrade-insecure-requests` and HSTS.
  - **F5:** React renders `#app`; `/wallet` signed out goes to `/login?next=%2Fwallet`; the trader at `/admin` goes to `/markets` with the toast; no page errors.

  Files and how:
  - `client/vite.config.js`: `build.sourcemap: true`, at the owner's request. The CHO table's unit 3 names source maps, the repository is public so they expose nothing new, and they let DevTools on the live site open the original files. This reverses F4's decision. The build has 77 `.map` files beside its 77 bundle files (`dist`: 4.2 MB, 890 KB without them).
  - `render.yaml`: `REDIS_URL` with `sync: false` and no value, like the secrets. The Key Value instance isn't declared there: the owner made it in the dashboard.
  - `scripts/markup.mjs`: the comparison lets the price chart's time-axis labels match whether they read as a date ("# Dec") or an hour ("#:#"). The chart labels the candle that crosses midnight with its date and the others with an hour, so the first label depends on when the page is drawn: the evening run differed from the baseline on that one text and nothing else. Any other change there still counts.
  - `README.md`: the live URL, and the free plan's sleep. `docs/final-guide.md`: what the live checks showed (F2), and `build.sourcemap` (F4).
  - The checklist: F2's owner step and its cloud checks are ticked.

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 591 in 22 files, 0 failures. `npm run markup -- --compare`: 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.8 s; the 63 wallets equal their 127 ledger entries. Left for the owner: check 5 (Compass). No departures.

- **14 Dec 2026 · F6, sign-in and the public pages in React.** What: Log in, Create an account, the Google callback, Home, Markets, Fees, Legal, the not-built page and Not found are React components on their unchanged presenters, with controlled forms. Two earlier commits:
  - F2's closure (`7a336db`): CI green (`lint` 13 s, `docker` 15 s, `test` 6 min 43 s); Render then ran `7a336db` and served the bundle's source map.
  - "Check the home and markets pages" (`7cfe022`): CI green (`lint` 12 s, `docker` 22 s, `test` 7 min 32 s); Render ran `7cfe022`.

  Files and how:
  - `scripts/checks/home.check.mjs` (24 checks) and `markets.check.mjs` (29), new and written against the old pages. Committed passing, before any page changed.
    - **Home:** the pitch and its links; the live ladder with the sample bid as the best bid, its "You · 1st in queue" tag, its timeline and its ledger line; the ticker strip's links and labels; prices moving; the movers; the six features; the visitor's banner; a ticker cell opening its market without a reload; the signed-in variant; no sideways scroll at 390 px.
    - **Markets:** the four rows, their links and the halted BNB; live prices; the tab counts; Gainers and Losers; a visitor's watchlist; the search by code, name, pair and letter, and its empty state; sorting descending, ascending and back; a visitor's star leading to the login; the demo trader's watchlist changed and kept after a reload; Trade opening the market; no sideways scroll.

    Two fixes made them reliable. Text that CSS sets in capitals is read with `textContent`. The markets check waits for the asset names, which load beside the markets: one run in three otherwise saw "BTC" for a moment.
  - The pages, each a `.jsx` beside its `.js`, with a default export, `styles` and `title`:
    - `auth/LoginPage`, `RegisterPage` and `OAuthCallbackPage`, with `components/auth/` (`AuthParts`, `LoginForm`, `RegisterForm`, `TwoFactorPrompt`);
    - `market/HomePage`, with `components/home/` (`HeroSection`, `TickerStrip`, `TopMoversCard`, `FeatureGrid`, `CtaBanner`);
    - `market/MarketsPage`, with `components/market/` (`AssetIcon`, `PriceChange`, `MarketTable`);
    - `info/FeesPage`, `LegalPage`, `NotBuiltPage` and `NotFoundPage`.

    They use the React versions of `ui/EmptyState` (`EmptyState`, `Skeleton`, `ErrorState`), `ui/Field` (`Field`, `SearchInput`, `Checkbox`; `NumberField`, `Select` and `RadioCards` come with their pages), `ui/OtpInput`, `ui/Tabs` and `ui/StatusMarker`. Also `components/trade/OrderBook.jsx`, which Home's hero ladder needs now and the trade page will use in F10.
  - Forms: inputs controlled (`value` from the vm, `onChange` to the action); `onSubmit` calls `preventDefault`, then the presenter. Each field's error from the vm is under it, tied with `aria-describedby` and `aria-invalid`. The code step is conditional rendering on `vm.step`: an effect puts the caret in the code when it appears, and "Use a different account" sends it back to the password.
  - `views/ReactPage.jsx` (new): runs a React page in its layout's `<main>`, keyed by the path, and calls `pageShown()` on its first render, on a path change and on a link to the same address; a change of query alone is the page's. `app/router.jsx` runs a module with a default export in `ReactPage` and the others in `LegacyPage`. `app/routes.js` names the `.jsx` pages, and its glob takes `*.{js,jsx}`.
  - AuthLayout gives the page its aside through React Router's outlet context (`<Outlet context={{ aside }} />`), which replaces `layoutApi.aside`; the sign-in pages fill it with `createPortal`. The three guards pass the outlet context on (`<Outlet context={useOutletContext()} />`).
  - `views/cx.js` (new): the class-name helper for the React views, so nothing new depends on `dom.js`. `eslint.config.js`: `styles`, `title` and `forPage` join the names a component file may export.

  Decisions:
  - A presenter that takes an options object gets a module-level adapter, such as `loginFor(next)`, so `usePresenter`'s `deps` are plain values. An options object written inline is new on every render, and would make a new presenter on every render.
  - Following a link to the address already open no longer mounts a React page again: the old router did, and reloaded its data. Root still scrolls and moves focus to the `h1`. A new path or a new parameter does mount it again.
  - Keys come from ids, symbols, prices or text. Fixed slots (the six code boxes, the four strength bars, the skeleton's lines) get names rather than indexes.

  Checks:
  1. `auth` 33, `oauth-callback` 15, `security` 27, `fees` 11, `legal` 12, `not-found` 12, `home` 24 and `markets` 29 pass on the React pages, then the full run. `npm run markup -- --compare`: 34 routes, 0 differences.
  2. By script on the build (13 checks):
     - **Log in:** an empty form puts each error under its field, tied to it, and typing clears it. A wrong password shows the server's "That email and password don't match an account." on the form and empties the password.
     - **The code step:** it replaces the form with the caret in the code; letters typed into the code are dropped; the sixth digit sends the code, and a wrong one shows its error under the field; "Use a different account" brings back the form with the caret in the password.
     - **Register:** each field and the tick box shows its error; the strength meter goes from "Too weak" to "Strong"; the tick box is controlled. The aside's "10,000" is drawn by the page through the outlet context. No page errors.

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 644 in 24 files, 0 failures. `npm run markup -- --compare`: 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.7 s; the 63 wallets equal their 127 ledger entries. No departures.

- **14 Dec 2026 · F7, Redis for the caches, the rate limits and the idempotency keys.** What: Redis holds the market and asset caches, the rate-limit counters and the idempotency keys, under the keyspace of the declaration's section 3. Without `REDIS_URL`, the same three run in the server's memory. F6's CI run (`b52bba7`) was green (`lint` 14 s, `docker` 19 s, `test` 6 min 52 s), and Render ran `b52bba7`. Files and how:
  - Dependencies: `ioredis` 6.2.0, `rate-limiter-flexible` 11.7.1.
  - `lib/redis.js` (new): one ioredis client when `REDIS_URL` is set, with:
    - the key prefix `REDIS_PREFIX`;
    - no offline queue and one retry per command, so a command fails at once while Redis is down;
    - reconnection every 0.5 s to 5 s, for as long as it takes.

    It logs each change of state once, with only an error's code ("Redis is down: EAI_AGAIN", "Redis is up"), since a message may name the host. `server.js` connects it first and waits up to 3 s, then starts with Redis or without it; a stop quits it. `config/env.js`: `REDIS_URL` (`redis://` or `rediss://`), `REDIS_PREFIX`, and `RATE_LIMITS` (default `true`). `/api/v1/health` adds `redis: up | down | off`.
  - `model/cache.js` (new): `cached(key, ttl, load)` is cache-aside, and a Redis error counts as a miss. Without Redis, a `Map` holds JSON copies with the same expiry. `invalidate(...keys)` deletes keys.

    `handlers/markets.js`: `GET /assets` reads through `cache:assets` (300 s), and `GET /markets` through `cache:markets` (30 s), which holds each market's rules and status; the live ticker is added to every answer. Handlers return `cache: 'HIT' | 'MISS'`, and the adapter sets `X-Cache`. Both keys are deleted by `PATCH /admin/markets/:symbol` (`handlers/admin.js`), the demo reset and every start-up (`lifecycle.js`). No admin route edits an asset in this build.
  - `middleware/rateLimit.js` (new): the plan's rules. Each request counts against one rule, its route's own or the global one:
    - login, 5 a minute for each IP and email;
    - 2FA codes, 5 a minute for each ticket;
    - register, 10 an hour for each IP;
    - placing and cancelling orders, 10 a second for each user;
    - deposits, 5 a minute for each user;
    - everything else, 120 a minute for each user, or 600 a minute for each IP when nobody is signed in.

    The keys are `rl:{rule}:{id}`. `RateLimiterRedis` runs with `rejectIfRedisNotReady` and a `RateLimiterMemory` insurance limiter; without Redis, `RateLimiterMemory` alone. Over a limit, `lib/errors.js`'s `rateLimited(seconds)` gives `429 RATE_LIMITED` with `details.retryAfter`, and `errorHandler.js` sends `Retry-After`. The middleware is mounted after `authenticate` unless `RATE_LIMITS=false`.
  - `model/idempotency.js` (new):
    - `claim` takes `idem:{userId}:{key}` with `SET … EX 60 NX` (a "running" mark);
    - `complete` stores `{ status, data }` for 24 h;
    - `release` forgets the key after a failure;
    - without Redis, or while it is down, a `Map` in this process does the same.

    The adapter in `view/routes/index.js` runs `POST /orders`, `POST /wallet/deposits` and `POST /wallet/withdrawals` once per key and user: a retry gets the stored answer, and a retry while the first runs gets `409 CONFLICT`. `engine.place` and the two wallet handlers lost their JSON-store lookups, and `idempotency` left `FILE_KEYS` and the seed. An order's `clientOrderId` is still its key.
  - `scripts/checks/harness.mjs`: the servers run with `RATE_LIMITS=false` and a `REDIS_PREFIX` of their own (`check:<file>:<random>:`); `start({ settings })` passes settings to the server. `scripts/checks/rate-limits.check.mjs` (new, 20 checks) runs with the limits on: the caches and their invalidation, every rule's 429 with `Retry-After`, and the idempotency keys.
  - `docker-compose.yml`: a `redis` service (`redis:7-alpine`, `infra/redis/redis.conf`: `appendonly yes`, `maxmemory 64mb`, `volatile-lru`, `bind 0.0.0.0` and `protected-mode no` inside Docker's network). It has the `redis-data` volume, a `redis-cli ping` healthcheck, and the port on `127.0.0.1:6379`. `api` gets `REDIS_URL=redis://redis:6379` and waits for a healthy `redis`.
  - `.github/workflows/ci.yml`: the test job gets a `redis:7-alpine` service, and one more step runs `rate-limits` and `api` with `REDIS_URL` set.
  - `docs/postman/rate-limits.postman_collection.json` (new), outside `test:api`: `X-Cache` on the second read, a login refused on the sixth try, and an order sent twice with one key.
  - `server/.env.example`: `REDIS_URL`, `REDIS_PREFIX` and `RATE_LIMITS`. `README.md`: the `redis` service. `server/README.md`: the new files. `docs/final-guide.md`: the F7 section. `render.yaml` has listed `REDIS_URL` since F2 closed, and the owner set it.

  Decisions:
  - **The rules are the plan's list as written.** The declaration also has forgot-password (not built) and verification emails (3 an hour per user), which here fall under the global 120 a minute.
  - **The "running" mark lasts 60 s, a stored answer 24 h.** A request cut off by a crash then doesn't block its key for a day. A request that fails gives its key back.
  - **A retry now gets the first answer word for word,** as the plan says. Before, it got the order's current state. The API check and the Postman collection look at the status and the order's id, which are the same either way.
  - **Redis's port is published on `127.0.0.1`,** as Mongo's is, for `redis-cli` and for running the checks with Redis from the laptop.
  - **Check 3 ran on the harness's server and Docker, not `npm run dev`.** `npm run dev` would have signed in against Atlas (`orichal`), and the owner asked that Atlas be left alone. The harness's server has its own in-memory database.

  Checks:
  1. **Without `REDIS_URL`:** `rate-limits` passes in memory, with `X-Cache` on both lists; the full run passes with the limits off.
  2. **Docker, with `docker compose up --build`:**
     - `GET /api/v1/markets` twice gives `MISS`, then `HIT`;
     - `redis-cli --scan` lists `cache:markets`, with a TTL of 29;
     - the admin halts ETH, and the next read is a `MISS` with `halted`; ETH then resumed.
  3. **Six logins with one email inside a minute:** the sixth is `429 RATE_LIMITED` with `Retry-After`, on the harness's server and in Docker.
  4. **`POST /orders` twice with one `Idempotency-Key`:** the same response and one order; `idem:<userId>:<key>` has a TTL of 86,400.
  5. **`docker compose stop redis`:**
     - health says `redis: down`;
     - the markets load, each read a `MISS`;
     - the login limit holds in memory (five 401s, then 429);
     - an order goes through;
     - the log says "Redis is down: EAI_AGAIN".

     After `start`: "Redis is up", health `up`, and the cache hits again.
  6. **With Redis on the laptop** (`REDIS_URL=redis://localhost:6379`), `rate-limits` (20) and `api` (148) pass. Their keys were in Redis under each file's prefix, then deleted. Newman on the demo collection: 15 requests, 13 assertions, 0 failed. CI's Redis step and Render's `HIT` follow from the push.

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 664 in 25 files, 0 failures. `npm run markup -- --compare`: 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.9 s; the 63 wallets equal their 127 ledger entries. No departures.

- **14 Dec 2026 · F8, logs, health probes and the Nginx gateway.** What:
  - structured logs through Winston, with one request id from Nginx to every log line;
  - liveness and readiness probes;
  - Nginx in front of the local stack as the declared gateway.

  F7's CI run (`7ef2378`) was green: `lint` 20 s, `docker` 17 s, `test` 8 min 59 s, of which the new Redis step took 84 s. Render then ran `7ef2378` with `redis: up` on its Key Value instance, and two reads of `/api/v1/markets` gave `MISS`, then `HIT`, which was F7's sixth check. Files and how:
  - `winston` 3.19.0. `lib/logger.js` (new): JSON lines in production (`timestamp`, `level`, `message` and the fields), and short coloured lines in development (`21:41:26 http GET /api/v1/markets 200 2 ms  a10f6a1c`). `LOG_LEVEL` (`http` by default) is new in `config/env.js`.

    Every `console` call in `server/src` now goes through it: `config/db.js`, `lib/redis.js`, `model/exchange/bus.js`, `model/store.js` (four), `server.js` (four) and the error handler. Two exceptions in `env.js`, which runs before the logger exists: its message about a bad setting goes straight to `stderr`, and its hint for making a secret became `node -p "…"`. A search of `server/src` finds no `console.` at all.
  - `middleware/requestId.js` (new): `X-Request-Id` from the proxy (an id that looks like one: 8 to 128 safe characters) or `crypto.randomUUID()`, on `req.id` and the response. In `app.js`:
    - it runs first;
    - morgan writes each API request through Winston at `http`, with `method`, `path` (without the query string), `status`, `ms` and `requestId`; the probes and the client's files are left out.

    The error handler logs a 500 at `error` with its stack and request id, and each 4xx at `info` with its code; never a body.
  - `view/routes/health.js` (new), mounted at `/health` in `app.js`:
    - `GET /health/live` answers `200 { status: 'ok' }`;
    - `GET /health/ready` pings MongoDB (`config/db.js`, `pingMongo`) and, with `REDIS_URL`, Redis (`lib/redis.js`, `pingRedis`), each within 2 s. It answers `200 { status: 'ok', checks: { mongo, redis } }`, or `503 NOT_READY` naming what failed, with `details.checks`.

    `/api/v1/health` stays.
  - `Dockerfile`: three stages, `build`, `nginx` (`nginx:1.27-alpine` with `infra/nginx/nginx.conf`, `security-headers.conf` and the client's build) and `api`, which comes last so a plain `docker build .` still makes the API.

    `infra/nginx/nginx.conf` (new): port 80, published as 8080.
    - The build is served with `try_files $uri /index.html`, the same security headers Helmet sends (except HSTS, on plain http) and `no-cache`; `/bundle/` gets a year-long `immutable` cache.
    - `/api/`, `/health/` and `/socket.io/` go to `api:4000`, the socket with HTTP/1.1, `Upgrade` and `Connection`, and a 1 h read timeout.
    - Every request carries `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Request-Id $request_id`.
    - `client_max_body_size 6m` and gzip.
  - `docker-compose.yml`:
    - `api` (target `api`) publishes no port, runs with `SERVE_CLIENT=false` and `TRUST_PROXY=1`, and its healthcheck is `/health/ready`;
    - a new `nginx` service (target `nginx`) is on `8080:80`, waits for a healthy `api`, and its healthcheck asks `/health/live` through it.

    `render.yaml`: `healthCheckPath: /health/ready`. CI's `docker` job builds both images (`--target api`, `--target nginx`).
  - `server/.env.example`: `LOG_LEVEL`. `lib/errors.js`: `NOT_READY` in the list of codes. `README.md`: the four services. `server/README.md`: the new files. `docs/final-guide.md`: the F8 section.

  Decisions and a departure:
  - **Departure:** `/health/ready` answers `503 NOT_READY`. That code is new: section 4 gives the probe's answer but no code for its failure, `ENGINE_UNAVAILABLE` would name the wrong part, and the 503 goes through the error handler like every other error. Rows added to section 9 and to the declaration's review log.
  - **Nginx asks Docker's DNS (`127.0.0.11`, every 10 s) for `api` on each request,** rather than once in an `upstream` block, so an `api` container that `docker compose up` re-creates is found at its new address.
  - **The `nginx` healthcheck asks `127.0.0.1`, not `localhost`.** The first run went unhealthy: in the container `localhost` is `::1` first, and Nginx listens on IPv4.
  - **The access log leaves out the probes,** which Docker asks every 10 s, and the client's files, as before.
  - **The `api` image still carries the client's build,** so it can serve it on its own (`docker run` without Nginx); Compose runs it with `SERVE_CLIENT=false`.

  Checks, by script and Chromium against http://localhost:8080:
  1. `docker compose up --build`: four services healthy. The images are 324 MB (`api`) and 79 MB (`nginx`).
     - `/` is the build from Nginx (`server: nginx`), `no-cache`, with the security headers;
     - the bundle is `immutable` and gzipped;
     - a page's address falls back to `index.html`;
     - `/api/` answers with a 32-hex `X-Request-Id` from Nginx;
     - both probes answer through Nginx;
     - a 7 MB body stops at Nginx with 413;
     - live prices arrive over `ws://localhost:8080/socket.io/` through Nginx.

     F3's flow passes through Nginx: sign-in with the code, an order from the ticket, a reload, the `rt` cookie `HttpOnly`, `Secure`, `SameSite=Strict`, and the admin's book and order page.
  2. `docker compose logs api` is all JSON lines. A response's `X-Request-Id` is on its `http` line (`GET /api/v1/markets/BTC-USDT/orderbook 200 3 ms`), without the query string; a 401 has its access line and an `info` line with `UNAUTHENTICATED`.
  3. `docker compose stop redis`: `/health/ready` answers `503 NOT_READY`, "Not ready: Redis is down.", with `checks: { mongo: up, redis: down }`, while `/health/live` and the markets still answer. After `start`, 200.
  4. The dev server's lines (the API as `npm run dev` starts it, on an in-memory database) are readable: "MongoDB connected", "Orichal is listening", one `http` line per request with the id's first 8 characters, and an `info` line for a 401. No `console.` is left in `server/src`.
  5. Render's next deploy, which must pass `/health/ready`, follows from the push.

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 664 in 25 files, 0 failures. `npm run markup -- --compare`: 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.8 s; the 63 wallets equal their 127 ledger entries.

- **14 Dec 2026 · F9, the signed-in pages in React, on Axios.** What: Wallet, Deposit, Withdraw, History, Orders, Profile, Security and Verification are React components on their unchanged presenters; every request goes through Axios; the KYC upload shows its progress. Only the trade page (F10) and the admin pages (F11) still run in `LegacyPage`.

  F8's CI run (`f7df439`) was green: `lint` 19 s, `docker` 25 s, `test` 20 min 43 s. Of the test job, 12 min 17 s went on installing Chromium's system libraries, the runner's apt being slow; the checks took 6 min 24 s, the Redis step 1 min 23 s and Newman 9 s, as in F7. Render ran `f7df439` after its deploy passed the new health check, `/health/ready`, with `redis: up`.

  Files and how:
  - `client/src/models/api/http.js`, the planned exception, on Axios:
    - one instance, `axios.create({ baseURL: VITE_API_URL or '/api/v1', withCredentials: true })`;
    - a request interceptor adds `Authorization: Bearer` with the access token, which stays in memory;
    - a response interceptor turns a missing answer into `ApiError(0, NETWORK)` and an error envelope into `ApiError(status, error)`, as before. On a 401 outside the auth routes it runs one refresh, shared through `refreshing ??=`, and sends the request once more (`config.repeated`);
    - `…/document` answers come as a `blob`;
    - a `FormData` body announces `app:upload-progress { path, loaded, total }` (from `onUploadProgress`) and `app:upload-end { path, ok }` on `window`.

    The exports are the same, so the `*.api.js` files, the presenters and the checks' fail-next and latency don't change. The unused `fetchTransport` is gone. `package.json`: `axios` 1.22.0.
  - Eight pages, each a `.jsx` beside its old `.js` until F11:
    - `pages/wallet/`: `WalletPage`, `DepositPage`, `WithdrawPage`, `TransactionsPage`;
    - `pages/orders/OrdersPage`;
    - `pages/account/`: `ProfilePage`, `SecurityPage`, `VerificationPage`.

    `app/routes.js` loads them.
  - Their components, as `.jsx`:
    - `components/wallet/`: `BalanceOverviewCard`, `AssetBalanceTable`, `KycRequiredNotice`, `FundsParts` (AssetSelect, DepositAddressCard, SimulateDepositForm, RecentTransactions, LimitsTable, FeesTable), `LedgerTable` and `LedgerHistoryTable`, `TransactionTable` and `AccountTransactionTable`, `WithdrawForm` and `WithdrawalSummary`;
    - `components/charts/AllocationBar`;
    - `components/orders/`: `OrderFilters`, `OrderTables`, `OrderTimeline`, `OrderDetailDrawer`;
    - `components/account/`: `ActivityTable`, `ChangePasswordForm`, `KycForm` and `KycApplication`, `KycStatusCard` and `KycStatusPanel`, `PreferencesForm`, `ProfileForm`, `SessionList`, `TwoFactorCard`, `TwoFactorSetupModal`;
    - `components/ui/`: `Panel`, `CopyButton` (`useState` and a `useEffect` timer), `QrCode`, `Overlay` (Drawer, Modal, ConfirmDialog; focus in and back with `useLayoutEffect`), `FileDrop` (the input uncontrolled). `Field` gains `NumberField`, `Select` and `RadioCards`.
  - `views/useQueryChange.js` (new): passes a query value to a presenter's action when it changes after the first render. It replaces the old pages' `update(ctx)`: Deposit and Withdraw follow `?asset=`, History `?tab=`, Orders its whole query.
  - `views/useUpload.js` (new): the upload's `useReducer` (idle, chosen, uploading with a percentage, done, failed), moved by `choose` from the form and by the two upload events. `KycForm` shows its `<progress>` with a `<label>`; `styles/pages/account.css` draws it.
  - `infra/nginx/nginx.conf`: `client_max_body_size 11m` (below).
  - `eslint.config.js`: `client/src/views/use*.js` joins the React block.
  - Checks:
    - `scripts/checks/refresh.check.mjs` (new, 5 checks): with 5-second access tokens, the withdraw page's four requests fail together with 401, one refresh follows, and each is answered; with a fresh token, no refresh;
    - `scripts/checks/upload.check.mjs` (new, 17 checks): below;
    - `verification.check.mjs` waits for the PDF's error (below).
  - Docs: the guide's F9 section, and its F8 line on Nginx's body limit.

  Decisions and a change to the plan:
  - **Nginx's `client_max_body_size` is `11m`, not F8's `6m`.** The declaration allows two images of 5 MB each (section 4, `POST /kyc`). With `6m`, a form with both images near the limit would have got Nginx's own HTML 413, and the client would have said "Something went wrong". Now Nginx stops only a body no form could make, and a single image over 5 MB still gets the API's JSON 413. The declaration doesn't name Nginx's limit, so this corrects the plan's F8 text, not the declaration.
  - **The upload's end comes from `http.js`** (`app:upload-end`), rather than being guessed from the presenter's `busy`. Every move of the reducer then comes from an event, and the view imports no model.
  - **The bar shows from `chosen` on, empty ("Not uploaded yet"),** so the form doesn't jump when the upload starts. With no file chosen, it goes.
  - **A page gives its first query value to the presenter when it makes it,** kept in `useState` so the presenter isn't made again, and later values through the presenter's own `sync` actions.
  - **React draws a presenter's change in its scheduler's next task,** where the old views drew in the same microtask. A check that reads the page straight after an action can still see the old text. `verification`'s PDF step now waits for the new error, as its next step already waited for the chosen file.
  - **Chromium reports an upload's last bytes together with the answer,** so "Uploading… 100%" and "Uploaded" may come in one draw. The `upload` check asks for the climb and the 100%, not for that one label.

  Checks:
  1. `wallet` 13, `deposit` 17, `withdraw` 19, `history` 14, `orders` 36, `profile` 14, `security` 27 and `verification` 20 pass; the markup comparison shows no difference on their routes.
  2. `refresh` (5 checks): four requests fail together with 401, one refresh answers 200, and each request is sent again and answered.
  3. `upload` (17 checks), with `DEMO_LATENCY` on and the upload throttled to 1 MB/s:
     - a 6 MB image sent straight to the API answers `413 PAYLOAD_TOO_LARGE` ("Images are at most 5 MB each.") and makes no application;
     - the form refuses it without sending anything;
     - the bar appears empty, named by its words, and goes when the file is removed;
     - a file the server turns down shows "The upload failed";
     - a 4 MB document climbs through 2, 10, 17 … 90 and 100% to "Uploaded", never backwards, and the status says Pending review.
  4. Docker, through Nginx, on the rebuilt stack:
     - a form with two images of 4.6 MB (9.2 MB) is accepted (201, pending);
     - a 6 MB image gets the API's JSON 413;
     - a 12 MB body stops at Nginx with its own 413.

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 686 in 27 files, 0 failures. `npm run markup -- --compare`: 34 routes, 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.9 s; the 63 wallets of 56 people equal their 127 ledger entries.

  Under Vite's dev server, as `npm run dev` runs it, the eight pages at 13 addresses (with the order drawer, the 2FA dialog and the copy button used) print no React warning or error.

- **14 Dec 2026 · F10, the trade page in React.** What: the trade page, desk and phone, is React on its unchanged presenters. The chart draws itself through effects, the book's and the tape's rows are memoised, and the phone's market switcher reaches the header through the outlet context. Only the admin pages (F11) still run in `LegacyPage`.

  F9's CI run (`546483b`) was green: `lint` 20 s, `docker` 24 s, `test` 9 min 34 s. Render ran `546483b`.

  Files and how:
  - `pages/trade/TradePage.jsx`, beside the old `.js` until F11:
    - the desk layout and the phone layout, chosen by `useMediaQuery('(max-width: 767px)')`;
    - the ticket in a sheet on the phone;
    - on the phone, the market switcher rendered with `createPortal` into the header slot it gets from `useOutletContext()`.

    `app/routes.js` loads it.
  - `components/trade/`, as `.jsx`:
    - `MarketHeader` (MarketHeader, HeaderMarketSwitch), `MarketStatusBanner`, `MyOrdersPanel`;
    - `OrderForm` (OrderForm, PercentButtons, OrderSummary, LoginToTradeCTA);
    - `RecentTrades`, with its rows memoised and keyed by the trade's id;
    - `OrderBook` (F6): its rows are now memoised, keyed by side and price.
  - `components/charts/PriceChart.jsx` (PriceChart, ChartToolbar). React renders the box and its loading or error line:
    - a `useEffect` with a ResizeObserver reports the box's room to the presenter and disconnects in its cleanup;
    - a `useLayoutEffect` builds the SVG with `document.createElementNS` when the plot's JSON text changes, and its cleanup removes it.
  - `views/useMediaQuery.js` (new): `useSyncExternalStore` over `matchMedia`. `views/sameFields.js` (new): the rows' comparison.
  - `layouts/TradeLayout.jsx`: the header's middle goes to the page as `{ headerCenter }` through `<Outlet context>`, which replaces `layoutApi.headerCenter()`. `layouts/LayoutContext.js`: its comment says which slots come through the outlet context.
  - Checks:
    - `scripts/checks/chart.check.mjs` (new, 9 checks);
    - `trade.check.mjs` gains 4 steps for the phone's header switcher, which it didn't test before: in the header, opens with the search focused, closes on Escape, leaves the header on a wide screen.

  Decisions:
  - **The chart is drawn imperatively, as the plan says,** into the box React renders. The drawing depends on the plot's JSON text, not on the object: the presenter builds a new plot on every change of the page, a book tick included, and comparing objects would redraw on every tick.
  - **`useLayoutEffect` for the drawing,** so the old chart never shows for a frame beside the next interval's loading line. Plain `useEffect` for the ResizeObserver.
  - **Rows compare their values (`sameFields`),** because the presenters build new row objects on every change. `onPick` stays the same function: the presenter's actions are made once, and the phone's extra step is a `useCallback`.
  - **`TradeLayout` gives no `api` slots any more;** only `AdminLayout`'s `topbar()` is left for F11.

  Checks:
  1. `trade` 52 (48 and the 4 new) and `chart` 9 pass, three times in a row for `chart`, which runs beside live trading. The markup comparison shows no difference on the 34 routes.
  2. Measured over 15 s at `/trade/BTC-USDT` under the dev server, with a minimal React DevTools hook that sees each commit:
     - desk (13 commits): the book's 364 row-commits were 16 renders (a level whose size changed), 123 mounts (new price levels as the market maker requotes) and 225 skipped by the memo; the tape's 141 were 1 mount (the new print) and 140 skipped;
     - phone, Book tab (19 commits): 13 renders, 145 mounts, 374 skipped.

     In 15 s the production build drew 902 frames, none over 33 ms (the longest 17 ms), while the book changed 7 times. The owner's look in React DevTools and the Performance panel is still on the list.
  3. The `chart` check covers:
     - the chart is drawn, with its parts and its label;
     - hovering moves the readout and never draws the same chart twice;
     - an interval change and a resize redraw it, at the size of its box;
     - another market draws its own.

     Under the dev server, `/trade/BTC-USDT` and `/trade/ETH-USDT` print no React warning or error through an interval change, a resize, a ladder pick, the phone's sheet and its header switcher.

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 699 in 28 files, 0 failures. `npm run markup -- --compare`: 34 routes, 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures; the 63 wallets of 56 people equal their 127 ledger entries.

- **15 Dec 2026 · F11, the admin pages in React, and the old view layer removed.** What: the seven admin pages are React components on their unchanged presenters, and their code is a chunk that only an admin's browser downloads. `dom.js`, `mountView.js`, `LegacyPage.jsx` and the old `.js` views are gone. Every page of the app is React.

  F10's CI run (`0f2169d`) was green: `lint` 17 s, `docker` 26 s, `test` 9 min 45 s. Render ran `0f2169d`.

  Files and how:
  - `pages/admin/`, as `.jsx`: AdminDashboardPage, AdminUsersPage, AdminUserDetailPage, AdminKycPage, AdminWithdrawalsPage, AdminMarketsPage and AdminSystemPage. Each renders its top bar with `createPortal` into the slot it gets from `useOutletContext()`. The user page sets the window's title from the loaded name, in an effect.
  - `components/admin/`, as `.jsx`: StatCard, QueueCard, UserTable (UserFilters), UserDetail (UserProfileCard, UserActionsPanel, UserBalancesTable), KycReview (KycQueueTable, KycReviewPanel), RejectReasonModal, WithdrawalQueueTable, MarketAdmin (MarketAdminTable, MarketFormModal) and SystemHealth (HealthGrid, EngineStatusCard). Fixed slots and code pieces have keys from values, never from indexes.
  - `components/charts/VolumeBarChart.jsx`: the bars drawn in a layout effect through a ref, as F10 draws the price chart. `components/ui/Pagination.jsx`.
  - `layouts/AdminLayout.jsx`:
    - the top bar's slot goes to the page as `{ topbar }` through `<Outlet context>`, which replaces `layoutApi.topbar()`;
    - the layout context's `outlet` is the body holding the top bar and `<main>`, so Root finds the page's `h1`.

    The other layouts lose their empty `api` slots, and `LayoutContext.js` says what is left.
  - `app/router.jsx`:
    - the admin routes put `AdminRoute` first, then `AdminShell` with the pages;
    - each admin page's element is `<AdminPage key={row.path} row={row} />`;
    - every page now runs in `ReactPage`.

    `app/AdminPages.jsx` (new): `AdminShell` and `AdminPage` fetch the layout's and the page's module in an effect, render once they have arrived, and keep them for the next visit. `app/pageModule.js` (new): loads a page's module and style sheets, for both kinds of route. `app/routes.js` globs `.jsx` pages only.
  - `client/vite.config.js`: `build.rolldownOptions.output.codeSplitting.groups`, one group, `admin`, which takes the admin pages, components, presenters, layout and navigation, with `includeDependenciesRecursively: false`.
  - Deleted, 107 files:
    - `views/dom.js`, `views/mountView.js`, `views/LegacyPage.jsx`;
    - the 103 `.js` views that have their `.jsx`: pages, components and the old layouts;
    - `components/ui/Table.js`, which nothing imported and which imported `dom.js`.

    The comments that named them are reworded.
  - `scripts/checks/admin-chunk.check.mjs` (new, 8 checks). `docs/frontend-guide.md`: a note at the top. `README.md`: the views are React, and the admin chunk.
  - `scripts/checks/harness.mjs`: a check's server counts as started only once it has said it listens on its own port (its output is now read, to the end), and a start whose port another server took is tried again on another port, up to three times.
  - `scripts/markup.mjs`: a day and its month ("# Nov", masked) compare as "# Mon" on both sides.

  Decisions:
  - **The guard comes before the admin code.** With the router's own `lazy()`, the first version of `admin-chunk` failed: a trader at `/admin` downloaded the layout and the admin chunk, because React Router fetches a matched route's code before any component renders. Now `AdminRoute` renders first, and only for an admin does it render the components that fetch the code.
  - **The admin code loads in an effect, not with `Suspense`.** With `React.lazy` and `use()`, `admin-kyc` failed once in three runs under load: the KYC document was fetched, and audited, twice. When a suspended component's code arrives, React renders it in a retry, which it may throw away and restart, and a page makes its presenter while it renders. In an effect, the module arrives, state is set, and the page renders once, in an ordinary update. Three runs of the eight admin files together then passed.
  - **The admin chunk holds only admin modules:** `includeDependenciesRecursively: false`. With the default, the group also took in the shared components the admin pages import, and the main bundle imported the admin chunk for everyone. `models/api/admin.api.js` stays out of the group, since the navbar presenter uses it.
  - **Focus reaches the admin pages' `h1`,** which never happened with the old admin pages: Root looked for it in `<main>`, and their heading is in the top bar.
  - **The checks' servers start on a port that is theirs.** The first full run failed `rate-limits`: its login, sign-up and anonymous limits never answered 429, while the file passed alone. `freePort()` frees the port it finds before the server binds it, so two check files can be handed the same one. The second server then fails to start, and its health check is answered by the first, whose limits are off. This was there from CE-2 and showed once in about ten full runs. Now a start waits for its own server's "listening on" line and retries on another port if the server stops.
  - **Markup compares dates as "# Mon".** The baseline was recorded on 14 Dec, when the dashboard's fourteen days began on 30 Nov. On 15 Dec they begin on 1 Dec, and the first full run showed "# Nov" against "# Dec" on `/admin`. As with the chart's clock labels in F2, the dates are data, not markup.
  - **Each admin route's element has its own key,** so leaving a page unmounts it at once, even while the next page's code is on its way. Without it, `admin-kyc`'s "leaving the page lets the image go" failed: React kept the KYC page while the Users page loaded.

  Checks:
  1. The seven admin files (152 checks) and `admin-chunk` (8) pass, three times together under load. The markup comparison shows no difference on the 34 routes.
  2. `npm run build`: 85 JS files, 806.6 kB (276.1 kB gzipped), against 139 files and 912.2 kB (329.6 kB) in F10.
     - The main bundle is 240.81 kB (74.45 kB), down from 249.12 kB (76.32 kB): the admin layout and navigation left it.
     - `admin-[hash].js` is 72.41 kB (20.64 kB), with exactly the 27 admin modules, by its source map, plus eight entry files of 0.04 to 1.69 kB.

     The `admin-chunk` check: a guest and a trader never request the admin code, browsing or at `/admin`, which still sends the trader to the markets with the toast; an admin requests the chunk once; after a navigation, focus is on the admin page's `h1`.
  3. A search of `client/src` finds no import of `dom.js`, no `LegacyPage` or `mountView`, and no `h(` or `s(` view code. Lint is clean. Under Vite's dev server, as the admin, the seven pages and a user's page print no React warning or error.

  The suites, on the second full run: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 707 in 29 files, 0 failures. `npm run markup -- --compare`: 34 routes, 0 differences. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 14 s; the 63 wallets of 56 people equal their 127 ledger entries.

- **15 Dec 2026 · F14, the final build recorded; F12 and F13 deferred.** What: the build for the final evaluation stops after F11, as section 12's F11 row foresees. F12 and F13 are deferred, the READMEs describe what is on `main` and live, and the tag `final` marks this commit. F11's CI run (`5c8a937`) was green (`lint` 16 s, `docker` 22 s, `test` 9 min 49 s; 9 min 53 s in all), and Render ran `5c8a937`.

  Why F12 and F13 are deferred: the owner's decision for this evaluation. F12 needs accounts and settings only the owner can make (Vercel, Cloudinary, `CLIENT_ORIGIN` in Render's dashboard). F13 moves seven collections into MongoDB, with a first-start import and a transactional flush: a change to the data on Render's database. Section 12 says not to start a milestone that can't be finished, deployed and checked before the slot, and the F11 build is complete and live. The report, the slides and both READMEs list the two as work not in this build.

  Files and how:
  - This file: F12 and F13 marked deferred in the checklist; F14's items ticked where done; this entry.
  - `README.md`:
    - the CI line names the three jobs;
    - the final phase is described as built, with the `final` tag;
    - "Run it" opens with the three ways (online, Docker, the laptop) and the database each one uses;
    - rows for `dev:api` and `dev:web`, so the scripts table has every script in `package.json`;
    - `infra/`, the `Dockerfile`, `docker-compose.yml`, `render.yaml` and the workflow in the tree;
    - "Not built yet" became "Not in this build yet": F12's and F13's three items first, with what Render's wiped disk means until they come, then the stretch work.
  - `server/README.md`: the CI badge; the three places the server runs; `REDIS_URL` empty by default; a table of the server's scripts; the same "Not in this build yet", where it touches the data.
  - Report and slide inputs. Both were built outside the repository from this state, as section 11 says, and no tracked file changed for them. The inputs:
    - the check totals below, and Newman's numbers;
    - the CI times of F1 to F11, from this log;
    - the images, from `docker images`: `orichal-api` 328 MB, `orichal-nginx` 79.8 MB;
    - F11's bundle sizes;
    - `npm run shots`, on its own in-memory database: Home, Markets, Trade, Wallet, History, Orders, Verification, Security and the admin pages at 1440 px, and Trade and Wallet at 390 px;
    - the public page of F11's Actions run;
    - on the local stack, `docker compose ps` and the Redis keys with a `TTL`.

  Departures:
  - F14's build list asks for `docs/final-guide.md` complete and the architecture md's review log up to date; at the owner's request both stay as they are.
  - The commit message is the owner's, "Record the final build", not "Document the final build".
  - F14's checks 1 and 2 aren't run: a teammate's clone in Docker needs a teammate, and the Vercel URL needs F12. Check 3, for the READMEs: every relative link in them resolves.

  The suites: `npm run lint`: 0 problems. `npm run check:data`: 3,947 checks on 26 files. `npm run checks`: 707 in 29 files, 0 failures. `npm run test:api`: 98 requests, 265 assertions, 0 failures, in 13.8 s; the 63 wallets of 56 people equal their 127 ledger entries.
