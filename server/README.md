# server/

[![CI](https://github.com/DivyanshuKirpal/backend_engineering_2/actions/workflows/ci.yml/badge.svg)](https://github.com/DivyanshuKirpal/backend_engineering_2/actions/workflows/ci.yml)

The Orichal server: Express 5 serving the REST API (`/api/v1`), the live events (Socket.IO at `/socket.io`) and, once it is built, the client (`client/dist`) from one origin, on port 4000. It was built in the CE-2 phase, milestone by milestone, as [`docs/server-plan.md`](../docs/server-plan.md) set out, and [`docs/backend-guide.md`](../docs/backend-guide.md) explains the code. [`docs/final-plan.md`](../docs/final-plan.md) plans the final phase, which added Redis, Winston logs, health probes, Docker and the deployment on Render; the tag `final` marks the build for the final evaluation, after milestone F11.

## Run it

It runs in three places, each with a database of its own:

- **Online** at https://orichal.onrender.com, on Render's free plan, deployed from `main` once CI passes; `/api/v1/health` shows the commit it runs.
- **In Docker**, behind Nginx on http://localhost:8080, with its own MongoDB and Redis: `docker compose up --build` from the repository root (the root README says more).
- **On the laptop**, as below.

You need Node.js 22 or later. From the repository root, in PowerShell:

```powershell
npm install
npm run dev
```

Then open http://localhost:5173. `npm run dev` starts the server with `node --watch` on port 4000 (`dev:api`), which restarts it when a file it uses changes, and Vite on 5173 (`dev:web`), which serves the client and passes `/api`, `/health` and `/socket.io` on to the server. `npm run build` then `npm start` runs the server once, without watching, serving the built client too on http://localhost:4000. Ctrl+C stops it and saves the data first.

The server needs MongoDB and two signing secrets: copy the example settings, put your connection string in `MONGO_URI` (see MongoDB below), and a different random string in each of `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Every other variable has a default. `REDIS_URL` is one of them: empty, the caches, the rate limits and the idempotency keys live in the server's memory, so `npm run dev` and the checks need no Redis; Docker and Render set it.

```powershell
Copy-Item server/.env.example server/.env
```

`server/.env` is git-ignored; never commit real secrets. A bad value stops the server at start with a message naming the variable.

Check that the API answers (in PowerShell, plain `curl` is a different command, so use `curl.exe` or `Invoke-RestMethod`):

```powershell
curl.exe http://localhost:4000/api/v1/health
Invoke-RestMethod http://localhost:4000/api/v1/markets
```

## MongoDB

`MONGO_URI` in `server/.env` names the database: the team uses MongoDB Atlas. Put the SRV string there with the database name `/orichal`, and add each laptop's IP under Network Access in Atlas.

```powershell
npm run seed                 # fills the six collections and the JSON store
npm run seed -- --yes        # the same, when the Atlas database already holds data (it is wiped)
npm run db:check-ledger      # proves every wallet equals the sum of its ledger entries
npm run db:explain           # the query plans of the order, trade and ledger queries
```

Run the seed once before the first start: the server won't start on an empty database (unless `SEED_ON_START=true`). Stop the server before seeding: it keeps its own copy of the data in memory. MongoDB and `server/data/store.json` are seeded together and belong together, so seed on the laptop you run. Two servers must not share one database for the same reason; a teammate uses another database name at the end of `MONGO_URI` (`/orichal-name`).

## Scripts

The server's scripts, run from the repository root (the root README lists them all):

| Command | What it does |
| --- | --- |
| `npm run dev:api` | The server with `node --watch` on port 4000 (`npm run dev` adds Vite) |
| `npm start` | The server without watching; it also serves `client/dist` when `npm run build` has made it |
| `npm run seed` | Fills the database in `MONGO_URI` and the JSON store with the demo data (`-- --yes` to wipe one that holds data) |
| `npm run db:check-ledger` | Every wallet against the sum of its ledger entries, by aggregation |
| `npm run db:explain` | The query plans of the order, trade and ledger queries |
| `npm run checks` | The behaviour checks, each file against its own server and in-memory MongoDB |
| `npm run test:api` | The Postman collection with Newman, against a server and an in-memory MongoDB of its own |
| `npm run lint` | ESLint over the repository |

## The data

While the server runs, the data lives in memory as its working set. Users, sessions, wallets, ledger entries, orders and trades are saved in MongoDB, before each write request is answered; the other collections are saved in `server/data/store.json` (`STORE_FILE`, git-ignored), and the images people send for their identity check in `server/data/uploads/` beside it. A seed or a reset deletes the images too. To start again from the seed data, run `npm run seed -- --yes` or use **Reset demo data** in the header's Simulator menu, which resets the database for everyone.

### Not in this build yet

Planned as F12 and F13 in the final plan, and deferred for the final evaluation: the client on Vercel with CORS (`cors` and the socket's origin check), the identity images on Cloudinary instead of the disk, and the other collections in MongoDB, with each flush in one transaction. Until then, on Render, whose disk is wiped on every restart, what lives in `store.json` goes back to the seed and the uploaded images are lost; what is in MongoDB stays.

## Demo routes

With `DEMO_CONTROLS=true` (the default), `/api/v1/demo` serves the Simulator menu: `POST /demo/reset` and `POST /demo/fail-next` (the next API request from the same browser answers 503). With `TEST_ROUTES=true` as well, the routes only the checks use appear: `POST /demo/kyc-status`, `POST /demo/email-verified` and `GET /demo/db`, a read-only snapshot of the data.

## What is here

```text
server/
├── .env.example                 every variable, with a safe example value
├── data/                        git-ignored: store.json and uploads/ (identity images)
├── scripts/                     seed.js, check-ledger.js and explain.js (npm run seed, db:check-ledger, db:explain)
└── src/
    ├── server.js                connects Redis (with REDIS_URL), starts the exchange, then the HTTP
    │                            server and Socket.IO on PORT
    ├── app.js                   the middleware, in order: the request id, helmet, morgan (API lines,
    │                            through Winston), /health, JSON and cookie parsing, /api/v1, the API's
    │                            404, the client's build (dist), the index.html fallback, the error handler
    ├── config/
    │   ├── env.js               reads server/.env and checks every variable with Zod
    │   └── db.js                the Mongoose connection, its log lines and its state for /health
    ├── lib/
    │   ├── errors.js            ApiError and the helpers for section 4's error codes
    │   ├── decimal.js           decimal strings to Decimal128 and back
    │   ├── cursor.js            keyset cursors for "load more" lists
    │   ├── validation.js        how a Zod rule carries its code and sentence, and how they become an answer
    │   ├── util.js              list paging, token lifetimes
    │   ├── logger.js            Winston: JSON lines in production, short coloured lines in development (F8)
    │   └── redis.js             the one ioredis client with REDIS_URL, or none; up, down or off (F7)
    ├── middleware/
    │   ├── requestId.js         X-Request-Id: from the proxy or made here, on req.id and the response (F8)
    │   ├── authenticate.js      the access token: sets req.user and req.session
    │   ├── requireAuth.js       401 without a signed-in user
    │   ├── authorize.js         the role, read again from MongoDB: 403
    │   ├── validate.js          checks a request with its Zod schemas; parsed values on req.input
    │   ├── upload.js            Multer for the identity form: JPEG or PNG, 5 MB, real first bytes
    │   ├── notFound.js          an /api path with no route: 404 NOT_FOUND
    │   ├── failNext.js          the Simulator menu's "make the next request fail"
    │   ├── rateLimit.js         section 4's rate limits: 429 RATE_LIMITED with Retry-After (F7)
    │   └── errorHandler.js      the only writer of error responses
    ├── model/                   MODEL: the data and the exchange
    │   ├── store.js             the working set: loaded from MongoDB, flushed back with $set bulk writes
    │   ├── seed.js              how the demo data is made, and how it fills MongoDB
    │   ├── documents.js         records to MongoDB documents and back, field by field
    │   ├── uploads.js           the identity images on disk
    │   ├── cache.js             cache-aside for the market and asset lists, with invalidation (F7)
    │   ├── idempotency.js       Idempotency-Key: the first answer, kept 24 h for a retry (F7)
    │   ├── schemas/             the Mongoose models: User, Session, Wallet, LedgerEntry, Order, Trade
    │   ├── services/            auth.service.js: registering and signing in against MongoDB;
    │   │                        token.service.js: the two JWTs and the refresh rotation;
    │   │                        order.queries.js: the order and trade reads
    │   └── exchange/
    │       ├── engine.js        matching and settlement: pending, open, filled, cancelled
    │       ├── market.js        the market simulator: books, the bot's ladder and taker, tickers, candles
    │       ├── wallet.js        the only code that changes a balance; a ledger entry for every change
    │       ├── session.js       one session per login, the rt cookie, audit entries
    │       ├── bus.js           the in-process event bus the gateway taps
    │       ├── lifecycle.js     start-up and the demo reset
    │       └── text.js          the server's own number grouping for notification text
    ├── presenter/               PRESENTER: check input, call the model, shape the answer
    │   ├── validators/          the Zod schemas, and which route each one checks
    │   ├── handlers/            one table of [method, path, handler] per section 4 group, plus demo.js
    │   └── mappers.js           records to the DTOs of section 4
    └── view/                    VIEW: which URL, which middleware
        ├── http/respond.js      the envelope: ok, created, accepted, noContent, fail; and file, a stream
        ├── routes/index.js      the /api/v1 router and the adapter that mounts the handler tables
        ├── routes/health.js     /health/live and /health/ready, outside /api/v1 (F8)
        └── sockets/gateway.js   Socket.IO: the handshake, public and private rooms, the bus relay
```

The client reaches all of it through `client/src/models/api/http.js` (Axios, to `/api/v1`) and `client/src/models/realtime/socket.js` (the `socket.io-client` package, bundled by Vite). The mock backend that used to run inside the browser is gone; its code is what moved into `src/model` and `src/presenter`.
