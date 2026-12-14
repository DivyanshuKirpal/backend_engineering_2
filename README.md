# Orichal

[![CI](https://github.com/DivyanshuKirpal/backend_engineering_2/actions/workflows/ci.yml/badge.svg)](https://github.com/DivyanshuKirpal/backend_engineering_2/actions/workflows/ci.yml)

Every push runs [CI](.github/workflows/ci.yml) on GitHub Actions, in three jobs side by side: `lint` (ESLint), `test` (the data checks, the behaviour checks, the rate-limit and API checks a second time with a real Redis service, and the Postman collection) and `docker` (both images built).

A simulated spot crypto exchange for a course project: trade BTC, ETH, SOL and BNB against USDT with demo funds, on a matching engine you can see into. No real money and no blockchain.

**Live:** https://orichal.onrender.com, on Render's free plan with its own Atlas database (`orichal-render`). Render deploys a commit on `main` once CI has passed for it, and `/api/v1/health` shows which commit is running. After 15 minutes without a visit the service sleeps: the next visit shows Render's loading page while the service starts, about half a minute (33 s when measured).

The plan is in [`architecture_declaration/crypto-exchange-architecture-declaration (1).md`](architecture_declaration/crypto-exchange-architecture-declaration%20(1).md) and the screens in [`ui_design/`](ui_design). The **static frontend phase** built the client in plain HTML, CSS and JavaScript, running on demo data in the browser; section 8 of the architecture doc logs it. The **server phase** for CE-2 built the real server, milestone by milestone as [`docs/server-plan.md`](docs/server-plan.md) set out: the client talks to Express over HTTP and Socket.IO, and a MongoDB database on Atlas holds the main data (`server/README.md` says how to set it up). The tag `ce2` marks that build. The **final phase**, planned in [`docs/final-plan.md`](docs/final-plan.md), built on it: CI, deployment on Render, Docker, a React client, Redis, structured logs and health probes. The tag `final` marks the build for the final evaluation, which stops after milestone F11; what the plan has after that is listed under [Not in this build yet](#not-in-this-build-yet).

New to the code? [`docs/frontend-guide.md`](docs/frontend-guide.md) is a beginner's guide to the frontend, [`docs/backend-guide.md`](docs/backend-guide.md) explains the server, and [`study/Orichal_Study_Guide.pdf`](study/Orichal_Study_Guide.pdf) is the CE-2 viva guide. [`docs/final-guide.md`](docs/final-guide.md) explains the final phase, one section per milestone.

## Run it

Three ways, from the quickest:

| Where | How | Database |
| --- | --- | --- |
| Online | Open https://orichal.onrender.com (wait about half a minute if it was asleep) | Atlas `orichal-render` |
| Docker | `docker compose up --build`, then http://localhost:8080 ([below](#run-it-in-docker)) | Its own MongoDB and Redis, in containers |
| On the laptop | `npm run dev`, then http://localhost:5173 (below) | Your Atlas database, in `server/.env` |

### On the laptop

Needs Node 22 or later and a MongoDB database (the team uses Atlas): copy `server/.env.example` to `server/.env`, put the connection string in `MONGO_URI` and make the two JWT secrets as the file says.

```powershell
npm install
npm run seed
npm run dev
```

Then open http://localhost:5173. `npm run dev` starts two things side by side: Vite, which serves the client on 5173 and reloads what you change, and the API on port 4000 (`PORT` in `server/.env`). Vite passes `/api`, `/health` and the socket on to the API, so the browser sees one origin. Any page can be opened directly, for example http://localhost:5173/trade/BTC-USDT.

To run it as in production, build the client, then start the server: it serves the build and the API together on http://localhost:4000.

```powershell
npm run build
npm start
```

## Run it in Docker

The whole app on this laptop, with its own MongoDB, and no internet needed once the images are downloaded. You need Docker Desktop (on Windows with the WSL 2 engine) and `server/.env` with the two JWT secrets, made as above; its `MONGO_URI` isn't used here. From the repository root, in PowerShell:

```powershell
docker compose up --build     # the first time while online: it downloads the images
docker compose ps             # mongo, redis, api, then nginx, show (healthy)
```

Then open http://localhost:8080 in Chrome or Edge. Safari refuses the sign-in cookie, which is `Secure`, on plain http.

| Command | What it does |
| --- | --- |
| `docker compose up --build -d` | Builds the images and starts the stack in the background |
| `docker compose logs -f api` | Follows the server's log: one JSON line per request, with its `X-Request-Id` |
| `curl.exe http://localhost:8080/health/ready` | Whether the API is ready: MongoDB and Redis answer (503 naming what doesn't) |
| `docker compose down` | Stops the stack; the data stays in its volumes |
| `docker compose down -v` | Also deletes the volumes, so the next start is seeded afresh |

- `mongo` is MongoDB 8.0 as a one-member replica set, `rs0`. Compass reaches it at `mongodb://localhost:27017/?directConnection=true`; the database is `orichal`.
- `redis` is Redis 7 for the market and asset caches, the rate-limit counters and the idempotency keys, with its append-only file in a volume. `docker compose exec redis redis-cli --scan` lists its keys. Without `REDIS_URL` (`npm run dev`, the checks) the server keeps all three in its own memory.
- `api` is the server, built from [`Dockerfile`](Dockerfile). It finds the database and Redis by their service names, `mongo` and `redis`, and seeds the database with the demo data on the first start. Nothing in it touches Atlas. It publishes no port: only Nginx reaches it.
- `nginx` is the gateway on http://localhost:8080 ([`infra/nginx/nginx.conf`](infra/nginx/nginx.conf)): it serves the client's build, which a first stage of the `Dockerfile` makes with Vite, and passes `/api/`, `/socket.io/` (the WebSocket included) and `/health/` on to `api:4000`.

## Demo accounts

The accounts below are in the seed data; in MongoDB their passwords and code exist only as bcrypt hashes.

| Account | Email | Password | 2FA code |
| --- | --- | --- | --- |
| Demo trader | `demo@orichal.app` | `orichal-demo` | `123456` |
| Admin (Rohan Sethi) | `admin@orichal.app` | `orichal-demo` | none |

You can also create an account; it starts with 10,000 demo USDT.

The **Simulator · demo funds** badge in the header opens the demo controls: reset the demo data (on the server, so for every browser), drop the live connection for a few seconds (to see the reconnecting state), or make this browser's next request fail (to see error states).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts `dev:api` and `dev:web` together, each line of output marked `api` or `web` |
| `npm run dev:api` | The API alone: `server/` on port 4000, restarted when a file changes |
| `npm run dev:web` | Vite alone: the client on port 5173, with its proxy to the API for `/api`, `/health` and the socket |
| `npm run build` | Builds the client with Vite into `client/dist`: the bundle under `/bundle/` with hashed names, and `client/public` copied as it is |
| `npm start` | Starts the server without restarting: the API, and the client's build when there is one (any path without a file falls back to `index.html`, so links straight to a page work) |
| `npm run lint` | Runs ESLint over the repository with the rules in `eslint.config.js`; CI runs it on every push |
| `npm run seed` | Fills the MongoDB database in `MONGO_URI` and the JSON store with a fresh copy of the demo data; `npm run seed -- --yes` when that wipes an Atlas database |
| `npm run db:check-ledger` | Adds up every ledger entry in MongoDB and compares the sums with the wallets |
| `npm run db:explain` | Shows how MongoDB runs the order, trade and ledger queries: which index, and how many documents it examined |
| `npm run check:data` | Checks the demo data in `client/src/models/data`: every balance equals the sum of its ledger entries, ids are unique, locks match open orders and pending withdrawals, amounts fit their decimals |
| `npm run boards` | Cuts each design board out of the PDFs as a JPEG plus its text layer, into `.boards/` (git-ignored) |
| `npm run shots -- --as=demo /wallet` | Screenshots pages at 1440 and 390 px into `.screenshots/` (git-ignored), with Playwright; `--fresh` resets the demo data first, `--verified` confirms the email so the verify banner doesn't show, `--kyc=none` puts the identity check back to Not started |
| `npm run compare -- /markets screens-p03-markets` | Compares a page's text positions and sizes with a board's text layer (from `npm run boards`) and flags anything more than a few px off; takes `--as`, `--fresh`, `--verified`, `--kyc`, `--width`, `--height` and `--dx`, and `--fill`, `--click` and `--wait-for` steps to reach a state such as the code step |
| `npm run checks` | Builds the client, then runs the Playwright behaviour checks in `scripts/checks/` against the build, one file per page plus `api` for the API alone, each against its own server and in-memory MongoDB with a fresh copy of the demo data; `npm run checks -- trade` runs one, and `--no-build` tests the build already there. Each file prints its failures and its count; `--shots` also saves the few screenshots some checks take |
| `npm run markup` | Records an outline of every route's DOM in `scripts/data/markup-baseline` (the CE-2 client's, before the React work); `npm run markup -- --compare` compares the client as it is now with it and lists each difference |
| `npm run test:api` | Runs the Postman collection in `docs/postman` with Newman, against a server and an in-memory MongoDB of its own (never the one in `MONGO_URI`), then checks that database's ledger |
| `npm run vendor` | Copies the fonts out of `node_modules` into `client/public/assets/fonts` (the copies are committed) |

## How it fits together

```text
client/
├── index.html           the one page shell, and Vite's entry
├── vite.config.js       the dev server, its proxy to the API, and the build into dist/
├── public/              served as they are: assets/ (fonts, favicon, icons), styles/ (tokens.css
│                        (section 7), base.css, components/, pages/)
└── src/
    ├── main.jsx         restores the session, then React renders <App /> into #app
    ├── app/             App, the router (React Router, from routes.js), Root, SessionContext
    │                    (the Auth Context), guards/ (GuestRoute, ProtectedRoute, AdminRoute),
    │                    AdminPages.jsx (the admin code, fetched only for an admin)
    ├── models/          api/ (one client per API group, over Axios), data/ (seed JSON),
    │                    realtime/ (the Socket.IO socket), domain/ (money and rules), stores/ (Zustand)
    ├── presenters/      one per page or widget: calls models, formats, returns { vm, actions };
    │                    shared/usePresenter.js connects one to a React component
    └── views/           layouts/, components/ and pages/ as React components (.jsx)
server/                  the Express server, built in the CE-2 phase (server/README.md, docs/server-plan.md)
infra/                   mongo/ (the replica set's start), redis/ (redis.conf), nginx/ (the gateway)
Dockerfile               three stages: build (the client, with Vite), api, nginx
docker-compose.yml       mongo, redis, api and nginx, each with a health check
render.yaml              the Render Blueprint: build, start, health path, variables (secrets without values)
.github/workflows/ci.yml lint, test and docker on every push
scripts/                 tooling: data check, board extraction, screenshots, fonts, markup outlines,
                         checks/ (behaviour checks), data/ (how the demo data was generated, and
                         the markup baseline)
```

- **Model, View, Presenter.** Views never import models and never format numbers or dates; only page and layout components call presenters, through `usePresenter`, and the guards and layouts read the session through `useSession()`. Money stays a decimal string and is calculated only in `models/domain/money.js`, with BigInt.
- **React, step by step.** React 19 renders everything: the router, the layouts, the navigation, the guards, the toasts and every page. The pages moved over milestone by milestone (F6, F9, F10, F11), running inside the React shell until they did, and the markup comparison (`npm run markup -- --compare`) shows that every page builds the same DOM as before. The admin pages' code is a chunk of its own, which only an admin's browser downloads.
- **The server** (`server/`) answers section 4's endpoints with the `{ success, data }` envelope, and pushes the live events over Socket.IO. It holds a market simulator (a market-maker ladder, a bot taker, tickers and candles), a matching engine (pending, then open or filled, with ledger entries for every lock, fill, fee and unlock) and the Socket.IO gateway. In the static phase the same code ran inside the browser as a mock backend.
- **Demo data** is seeded from the JSON in `client/src/models/data`, shaped like the API's DTOs. On the first start (or a reset) every timestamp moves forward so the newest lands just before now, and the result is saved in MongoDB and `server/data/store.json`, so the accounts age like live ones. Prices restart from the boards' values each time the server starts.

## Not in this build yet

Planned in [`docs/final-plan.md`](docs/final-plan.md) as F12 and F13, and deferred for the final evaluation:

- **The Vercel split, with CORS.** The client on Vercel and the API on Render, with `cors` and the socket's origin check allowing only the client's origin. Today the API serves the client from its own origin, on Render as everywhere else.
- **Cloudinary for KYC images.** Identity images are kept on the server's disk. Render's disk is wiped on every restart, sleep and deploy, so the images uploaded there don't last.
- **The remaining collections in MongoDB, with transactions.** Transactions, KYC applications, notifications, audit logs, deposit addresses, markets and assets are still in `server/data/store.json`, and a flush isn't one MongoDB transaction. On Render they go back to the seed on every restart; balances and orders, which are in MongoDB, stay.

Stretch work, in the final plan's section 7:

- Stretch pages (coin detail, convert, alerts, notifications, password reset, email verification page, admin assets and audit logs) show a "not built yet" page.
- Google sign-in and card deposits are stretch work in the final plan. The OAuth callback page shows Google's error, if any, and says so; `POST /wallet/deposits/card` answers 503.
- The dark theme isn't designed; the theme toggle stays, and the tokens are ready for a dark set.
