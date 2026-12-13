# The Orichal server: a guide for the viva

This guide explains the server built in the CE-2 phase, for a teammate getting ready for the viva. It grows by one section per milestone, written when that milestone is finished and pushed, so every section describes code that exists and runs. The plan behind the work is [`docs/server-plan.md`](server-plan.md); the browser side is explained in [`docs/frontend-guide.md`](frontend-guide.md). M10 closes it: the last section points to where the CE-2 study guide covers the file-by-file list, the course-topic map and the glossary, and writes out two traces through the code.

## Contents

1. [M0. The plan in the repo](#m0-the-plan-in-the-repo)
2. [M1. The Express skeleton](#m1-the-express-skeleton)
3. [M2. The API on the server](#m2-the-api-on-the-server)
4. [M3. MongoDB, the models and the seed](#m3-mongodb-the-models-and-the-seed)
5. [M4. The store on MongoDB](#m4-the-store-on-mongodb)
6. [M5. Sign-in on MongoDB with bcrypt](#m5-sign-in-on-mongodb-with-bcrypt)
7. [M6. Tokens and protected routes](#m6-tokens-and-protected-routes)
8. [M7. Orders and trades from MongoDB](#m7-orders-and-trades-from-mongodb)
9. [M8. Validation, uploads and errors](#m8-validation-uploads-and-errors)
10. [M9. Testing the API with Postman](#m9-testing-the-api-with-postman)
11. [M10. Closing CE-2](#m10-closing-ce-2)

## M0. The plan in the repo

M0 writes no server code. It puts the phase's rules and plan into the repository, keeps secrets and run-time files out of Git, records where the server will differ from the architecture declaration, and brings GitHub up to date (the frontend guide commit, then the plan commit).

### Where the rules live

| File | What it holds | Read it when |
| --- | --- | --- |
| [`CLAUDE.md`](../CLAUDE.md) | The standing rules: what is in and out of scope, the server's three layers, how money and ids are handled, where secrets live, and what "done" means for a milestone | Before changing anything |
| [`docs/server-plan.md`](server-plan.md) | The plan: decisions with their reasons, the folder layout, the environment variables, milestones M0 to M10 with their checks, the course-topic (CHO) coverage, the departures, the checklist and the dated log | Before starting a milestone, and to see what is done |
| [The architecture declaration](../architecture_declaration/crypto-exchange-architecture-declaration%20(1).md) | The plan for the *full* build, revision 3: section 1 the server folders and variable names, 3 the database schemas, 4 the endpoints and error codes, 6 the MVP layers. Section 9 points to the server plan, and the review log's "Server, CE-2 phase" table lists the departures | When a milestone builds a schema, an endpoint or a layer |
| `docs/backend-guide.md` | This file | Before the viva |

**Why a separate plan instead of rewriting the architecture declaration?** The declaration describes the finished system: Redis, a separate engine process, Docker, Nginx, React. CE-2 builds only a slice of it. Rewriting sections 1 to 7 would lose the target design, so the declaration stays the target and every place this phase does less, or does something differently, is one row in a *departures* table with its reason. If an examiner asks "why no Redis?", the answer is a row in that table.

### Keeping secrets and run-time files out of Git

[`.gitignore`](../.gitignore) is a list of path patterns that Git leaves untracked: `git status` doesn't offer them and `git add .` skips them. M0 adds three entries, each with a comment in the file saying why.

| Entry | What it keeps out | Why |
| --- | --- | --- |
| `server/.env` | The real secrets: the JWT signing keys and the MongoDB connection string with its password | Anyone holding the JWT secret can sign a token for any user, the admin included, and anyone holding the connection string can read or wipe the database. Git history is permanent and GitHub copies it to every clone, so a secret pushed once must be treated as leaked and replaced, even after a later commit deletes it |
| `server/data/` | What the server writes while it runs: the JSON store (`store.json`) and uploaded KYC images | It is generated (`npm run seed` rebuilds it from M3), it changes on almost every request, and the images are identity documents, which don't belong in a repository |
| `claude_conversation.txt` | The local record of the AI-assisted build conversation | It was ignored only through `.git/info/exclude`, which sits inside `.git/` and is never pushed, so a fresh clone wouldn't ignore it. `.gitignore` is committed, so every clone gets the rule |

Two details of the patterns:

- `server/.env` matches that one file and nothing else, so `server/.env.example` (added in M1) is still committed. That file lists every variable with a safe example value. A teammate copies it to `server/.env` and fills in their own secrets, so the code knows which variables exist without the repository ever holding a real one.
- `server/data/` ends in a slash, so it matches the folder and everything inside it, however deep (`server/data/uploads/kyc/<userId>/…`).

`.gitignore` only affects files Git isn't tracking yet. A file that was committed before stays tracked until `git rm --cached` removes it from the index. None of these three paths was ever committed (`git log --all -- claude_conversation.txt server/.env server/data` prints nothing), so the new rules are enough.

To see which rule ignores a path, ask Git (`-v` prints the file and the line of the matching rule):

```powershell
git check-ignore -v claude_conversation.txt server/.env server/data/store.json
# .gitignore:22:claude_conversation.txt   claude_conversation.txt
# .gitignore:16:server/.env                server/.env
# .gitignore:19:server/data/               server/data/store.json
git check-ignore -v server/.env.example
# prints nothing: this file must be committed
```

### Where the server departs from the architecture declaration

The departures fall into three groups. The full list, one row each with its reason, is section 8 of the plan and the review log's "Server, CE-2 phase" table in the architecture declaration.

1. **Fewer moving parts for CE-2.** The matching engine and the market simulator run inside the API process and talk over an in-process event bus, instead of a separate engine process fed by Redis Streams with a leader lock. There are no rate limits yet (they need Redis), morgan writes the request logs instead of pino, KYC images go to a folder on disk instead of Cloudinary, and two-factor sign-in keeps the demo's fixed code, stored as a bcrypt hash, instead of TOTP.
2. **Reuse instead of rewrite.** The browser's mock backend already answers all 61 endpoints in the right shapes and has a tested engine. So the mock's handlers and engine move into `server/src` (M2) instead of being rewritten, and the server imports the client's money and order rules, so both sides share one implementation. That is why the server is written as ES modules, like the client, with one `package.json` at the root. Express serves both the client and the API from one origin on port 5173, so there is no CORS and the refresh cookie stays first-party.
3. **A smaller database.** Six collections live in MongoDB (users, sessions, wallets, ledger entries, orders and trades); the rest stay in a JSON file until the final evaluation. The engine works on an in-memory copy, and its changes reach MongoDB in bulk writes before the request that made them is answered. There are no multi-document transactions yet, and a trade is stored as one document per side of a fill.

### How to check M0

```powershell
git status                                  # "nothing to commit, working tree clean"
git check-ignore -v claude_conversation.txt # names .gitignore, not .git/info/exclude
git log origin/main --oneline -2            # the plan commit, then the frontend guide commit
```

On GitHub, the `main` branch shows the same two commits at the top.

### Be ready to answer

- **Why is `server/.env` ignored when `server/.env.example` is committed?** The first holds real secrets; the second only names the variables, with harmless values, so a new teammate knows what to fill in.
- **What if a secret is pushed by mistake?** Deleting it in a new commit isn't enough, because it stays in the history and in every clone. Replace it: a new JWT secret (which signs everyone out), a new database password.
- **What is the difference between `.gitignore` and `.git/info/exclude`?** Both hold ignore patterns. `.gitignore` is committed and shared with every clone; `.git/info/exclude` is local to one copy of the repository.
- **Why does the server differ from the architecture declaration?** CE-2 builds a slice of the full design. Each difference is a row in the departures table with its reason, and the declaration stays the target for the final evaluation.
- **Why does every milestone end with a commit and a push?** Each push is a working state on GitHub. If time runs out, the last pushed milestone still runs; section 11 of the plan says where to stop.

## M1. The Express skeleton

Until M1, `npm run dev` started `serve`, a ready-made tool that only hands out the files in `client/`. M1 replaces it with our own server, built on **Express**, the most widely used web framework for Node.js. The server hands out the same files in the same way, and adds the first API route (`GET /api/v1/health`), the API's response envelope and its error handling. The client still answers its API calls with the mock backend inside the browser, so every page works as before; M2 moves the mock's code onto this server.

The packages M1 adds (`npm install` puts them in `node_modules/`, and `package.json` lists them under `dependencies`):

| Package | What it does here |
| --- | --- |
| `express` 5 | The web framework: routing, middleware, request and response helpers |
| `helmet` | Sets security headers on every response |
| `morgan` | Writes one log line per API request (since M2; in M1 it logged every file too) |
| `cookie-parser` | Turns the `Cookie` header into `req.cookies` (the refresh cookie needs it from M2) |
| `zod` | Checks data against a schema; here, the settings in `server/.env` |

### Middleware and why its order matters

A **middleware** is a function `(req, res, next)`. `req` is the request (method, path, headers, body), `res` is the response being built, and `next()` hands the request to the next middleware. Express runs the middleware in the order `app.js` registers them. Each one either *answers* (`res.json(...)`, `res.sendFile(...)`), which ends the walk, or *passes it on* with `next()`. Calling `next(err)`, or throwing, skips every ordinary middleware and jumps to the **error-handling middleware**, which Express recognises by its four parameters `(err, req, res, next)`.

[`server/src/app.js`](../server/src/app.js) registers nine steps. Here is what each one does with three requests:

| Step | `GET /api/v1/health` | `GET /trade/BTC-USDT` | `POST /api/v1/health` with the body `{bad` |
| --- | --- | --- | --- |
| 1. `helmet()` | adds the security headers, `next()` | same | same |
| 2. `morgan('dev')` | notes the start time; writes the log line once the response is sent | skipped: not an `/api` path (since M2) | same as the first |
| 3. `express.json({ limit: '100kb' })` | no body: `next()` | no body: `next()` | can't parse it: `next(err)`, straight to step 9 |
| 4. `cookieParser()` | fills `req.cookies`, `next()` | same | (skipped) |
| 5. `/api/v1` router | `GET /health` **answers 200** | not under `/api/v1`: skipped | (skipped) |
| 6. `/api` → `notFound` | | not under `/api`: skipped | (skipped) |
| 7. `express.static('client')` | | no file called `trade/BTC-USDT`: `next()` | (skipped) |
| 8. `GET /{*splat}` fallback | | **sends `index.html`**; the client's router draws the Trade page | (skipped) |
| 9. `errorHandler` | | | **answers 400 `VALIDATION_ERROR`** |

Four choices in that order are worth being able to explain:

- **The parsers come before the router**, so the route sees `req.body` and `req.cookies` already filled in.
- **`notFound` on `/api` comes before the static files and the fallback.** A mistyped API path such as `/api/v1/nope` gets a JSON 404 that the client's `http.js` understands, not the HTML page with a 200.
- **The fallback comes after the static files.** A real file (`/src/app/main.js`) is sent as it is, and only a path with no file (`/trade/BTC-USDT`) gets `index.html`. That is how a single-page application lets you open any page directly.
- **`errorHandler` is last**, because an error only travels *forward* through the list: a handler registered first would never see errors raised after it.

### The files

**[`server/src/server.js`](../server/src/server.js)** starts everything: it imports the settings and the app, creates a server with Node's own `http.createServer(app)` and listens on `PORT`. Express on its own is only a function that answers a request; the HTTP module owns the port. The server is created explicitly instead of with `app.listen()` because Socket.IO (M2) attaches to this same server, so pages, API and live events share one port. If the port is taken, it exits with a message saying so.

**[`server/src/app.js`](../server/src/app.js)** is the middleware list above, with a comment at the top numbering the steps. Two settings in it:

- `express.static` sends `Cache-Control: no-cache` with every file, as `client/serve.json` did. The browser may keep a copy but must ask before using it. The server compares the file's `ETag` (a fingerprint of its size and modification time) and answers `304 Not Modified`, with no body, when nothing changed.
- `redirect: false` stops `express.static` from turning a folder path such as `/styles` into `/styles/`, so the path falls through to `index.html` as it did with `serve`.

**[`server/src/config/env.js`](../server/src/config/env.js)** reads the settings once, at start-up:

1. `process.loadEnvFile()` loads `server/.env`, if there is one, into `process.env`. A variable already set in the real environment wins over the file, so the checks can pass their own `PORT`.
2. A **Zod schema** describes each variable: its type, its allowed values and its default. For example, `PORT` must be a whole number from 1 to 65535 (5173 if unset), and `DEMO_CREDIT_USDT` must look like a decimal amount and stays a string, since money is never a JavaScript number.
3. `safeParse` checks everything at once. If anything is wrong, the server prints each bad variable's name and rule (never its value, which may be a secret) and exits with code 1.

Every other file imports the checked, frozen `env` object instead of reading `process.env`. A typo then fails loudly at start-up, not halfway through a request. The two JWT secrets have no default and must be set (since M6).

**[`server/.env.example`](../server/.env.example)** lists every variable with a safe value and a comment; see [M0](#keeping-secrets-and-run-time-files-out-of-git) for why the real `.env` is never committed.

**[`server/src/lib/errors.js`](../server/src/lib/errors.js)** defines `ApiError(status, code, message, details)`, an `Error` that also carries the HTTP status and one of section 4's error codes, and helpers for the common ones: `badRequest` (400 `VALIDATION_ERROR`), `unauthenticated` (401), `forbidden` (403), `notFound` (404) and `conflict` (409). A handler that refuses a request simply throws, e.g. `throw notFound()`, and never builds a response itself.

**[`server/src/view/http/respond.js`](../server/src/view/http/respond.js)** holds the **envelope**, the one shape every answer has:

- success: `{ "success": true, "data": … }` from `ok` (200), `created` (201) or `accepted` (202), or no body at all from `noContent` (204);
- error: `{ "success": false, "error": { "code", "message", "details" } }`, from `fail`, which only the error handler calls.

The client's `http.js` unwraps exactly this shape, so keeping it in one file keeps both sides in step.

**[`server/src/middleware/notFound.js`](../server/src/middleware/notFound.js)** is mounted on `/api` after the router, so it only sees API requests no route answered. It doesn't write the 404 itself: it calls `next(notFound(...))`, so the error handler writes it like every other error.

**[`server/src/middleware/errorHandler.js`](../server/src/middleware/errorHandler.js)** is the only place that writes an error response. In order, it maps (more kinds of error since [M8](#every-error-in-one-place)):

| The error | The answer |
| --- | --- |
| An `ApiError` | its own status and code |
| `express.json()` couldn't parse the body (`err.type === 'entity.parse.failed'`) | 400 `VALIDATION_ERROR` |
| The body is over 100 kb (`'entity.too.large'`) | 413 `PAYLOAD_TOO_LARGE` |
| Another error that Express's libraries mark with a 4xx `status`, such as a broken `%`-escape in the URL | 400 `VALIDATION_ERROR` |
| Anything else | 500 `INTERNAL`, with the stack written to the server's log next to the request line, and never sent to the client. In production the response doesn't even carry the error's message |

In **Express 5**, a promise rejected inside an `async` handler is passed to the error handler automatically. In Express 4 nothing caught it unless every handler wrapped its body in `try/catch` or a helper: the request never got an answer, and since Node 15 an unhandled rejection stops the whole process. That is why the handlers in this project have no `try/catch`. If the response has already started (`res.headersSent`), the handler passes the error on to Express's default handler, which can only close the connection.

**[`server/src/view/routes/index.js`](../server/src/view/routes/index.js)** creates the `/api/v1` router with one route: `GET /health` answers `{ status: "ok", uptimeSeconds, time }`. It lets Postman, a teammate or a monitoring tool ask "is the server up?" without signing in. M2 turns this file into the adapter that mounts the 61 routes moved from the mock, and M3 adds whether MongoDB is reachable.

**`package.json`** gains two scripts: `npm run dev` (`node --watch server/src/server.js`, which restarts the server when a file it imports changes) and `npm start` (the same without watching). `engines` now asks for Node 22 or later.

### Security headers from Helmet

| Header | What it tells the browser |
| --- | --- |
| `Content-Security-Policy` | Load scripts, styles, images and fonts only from this origin; no inline scripts, no plugins. If an attacker managed to inject a `<script>` pointing elsewhere, the browser would refuse to run it |
| `X-Content-Type-Options: nosniff` | Trust the `Content-Type` the server sends; never guess. A file sent as text can't be run as a script |
| `X-Frame-Options: SAMEORIGIN` | Don't show this site inside another site's frame (stops *clickjacking*) |
| `Referrer-Policy: no-referrer` | Don't tell other sites which Orichal page a link was clicked on |
| `Strict-Transport-Security` | Use HTTPS from now on. Browsers ignore it over plain `http://localhost` |
| (no `X-Powered-By`) | Express normally announces itself; Helmet removes the header, so the server's software isn't advertised |

Helmet's default policy also includes `upgrade-insecure-requests`, which asks the browser to fetch everything over HTTPS. Over plain `http://localhost`, Safari would then fail to load the page, so `app.js` keeps that directive for production only. A browser run through Home, Markets, the sign-in and a limit order recorded no policy violations.

### Status codes so far

| Code | Meaning | Example |
| --- | --- | --- |
| 200 OK | It worked; here is the answer | `GET /api/v1/health` |
| 201 Created | A new resource was made | (from M2: registering, a deposit) |
| 202 Accepted | Taken for processing, finished later | (from M2: an order the engine will match) |
| 204 No Content | Done; nothing to send back | (from M2: logging out) |
| 304 Not Modified | Your copy is still current | a second load of `/src/app/main.js` |
| 400 Bad Request | The request is malformed | the body `{bad` |
| 404 Not Found | Nothing is at that address | `GET /api/v1/nope` |
| 413 Payload Too Large | The body is over the limit | a 150 kb JSON body |
| 500 Internal Server Error | The server failed; not the client's fault | an unexpected exception |

The 4xx codes mean the client should change its request; the 5xx codes mean the server failed, and the same request might work later.

### How to check M1

```powershell
npm run dev
# in a second terminal:
curl.exe http://localhost:5173/api/v1/health      # 200 {"success":true,"data":{"status":"ok",...}}
curl.exe http://localhost:5173/api/v1/nope        # 404 NOT_FOUND, as JSON
curl.exe -X POST http://localhost:5173/api/v1/health -H "Content-Type: application/json" -d "{bad"   # 400 VALIDATION_ERROR
curl.exe -I http://localhost:5173/trade/BTC-USDT  # 200 text/html: the deep link gets index.html
```

Then open http://localhost:5173: Home, Markets, the demo sign-in with its code and a limit buy on the Trade page all work as before, and the terminal shows morgan's line for every API request.

### Be ready to answer

- **What is middleware, and why does the order matter?** A function that sees the request before the route does and either answers or calls `next()`. Order decides who sees the request first: the parsers before the routes, the API's 404 before the HTML fallback, the error handler last.
- **How does Express know `errorHandler` is an error handler?** It has four parameters. `next(err)` or a throw skips every ordinary middleware and goes to it.
- **What changed in Express 5 for async code?** A rejected promise from an `async` handler reaches the error handler on its own. Express 4 needed a `try/catch` or a wrapper in every handler; without one the request hung, and Node could stop the process.
- **Why `http.createServer(app)` and not `app.listen()`?** Both create a Node HTTP server; doing it ourselves keeps a handle on it, so Socket.IO can share the same server and port in M2.
- **Why check the settings with Zod at start-up?** A bad setting stops the server immediately, with the variable's name, instead of causing a confusing failure inside a request later. Secret values are never printed.
- **Why does an unknown API path get JSON while an unknown page gets `index.html`?** The client's `http.js` expects the envelope from `/api`, while page addresses belong to the client's router, which draws its own Not Found page.

## M2. The API on the server

In the static phase a **mock backend** ran inside the browser tab: JavaScript that answered all 61 API requests, ran the matching engine and the market simulator, and pushed live events through a fake socket. M2 moves that code onto the Express server. Every request the client makes now travels over HTTP to `/api/v1`, the live events arrive over a real WebSocket, and the data lives in one place for every browser. The client hardly changed: its two transports (`http.js` and `socket.js`) were built for this switch.

### What moved where

`git mv` moved each file, so `git log --follow` shows its history from the static phase.

| From `client/src/models/api/mock/` | To `server/src/` | What changed |
| --- | --- | --- |
| `db.js` | `model/store.js` | Reads the seed files with `fs` instead of `fetch`, and saves to `STORE_FILE` instead of `localStorage` |
| `engine.js`, `market.js`, `wallet.js`, `bus.js`, `text.js` | `model/exchange/` | Import paths. The bus feeds *taps* (the gateway), and the simulator keeps one timer per loop instead of piling them up |
| `session.js` | `model/exchange/session.js` | A real `rt` cookie; the device and IP come from the request |
| `routes/*.js` | `presenter/handlers/*.js` | Import paths; the session calls pass the request context |
| `mappers.js`, `util.js` | `presenter/mappers.js`, `lib/util.js` | None (plus `durationMs` in `util.js`) |
| `errors.js` | merged into `lib/errors.js` | `MockError` is `ApiError` |
| `server.js` | `view/routes/index.js` (the adapter), `view/sockets/gateway.js`, `presenter/handlers/demo.js`, `model/exchange/lifecycle.js` | Split by job |

The client's domain rules (`money.js`, `order.rules.js`, `market.rules.js`, `password.rules.js`, `withdrawal.rules.js`) did not move: the server imports them from `client/src/models/domain/`, so both sides check orders and money with one implementation.

### How one request travels: placing a limit buy

1. **Presenter.** The order form's presenter checks the order with `order.rules` and calls `order.api.place()`, which calls `request('POST', '/orders', …)` in [`http.js`](../client/src/models/api/http.js) with an `Idempotency-Key` header.
2. **Client transport.** `request()` adds `Authorization: Bearer <access token>` and sends it with `fetch('/api/v1/orders')` as JSON.
3. **Express.** In [`app.js`](../server/src/app.js): Helmet's headers, morgan's log line, `express.json()` turns the body into `req.body`, `cookie-parser` fills `req.cookies`, and the request enters the `/api/v1` router.
4. **Router.** In [`view/routes/index.js`](../server/src/view/routes/index.js): `exchangeReady` waits if a demo reset is under way, `failNext` lets it through, and the route `POST /orders` matches.
5. **Adapter.** It builds the context: who is asking (`session.fromHeader` finds the user behind the token), the params, the body, the cookies, the device and the IP. Then it calls the handler.
6. **Handler.** In [`presenter/handlers/orders.js`](../server/src/presenter/handlers/orders.js): `requireUser(ctx)`, then `engine.place()`.
7. **Model.** The engine checks the market rules again (the server never trusts the client's check), and the wallet locks the USDT. That writes a ledger entry and publishes `balance.update` on the bus. The engine saves the order as `pending`, the store saves the file 200 ms later, and the engine schedules the match.
8. **Response.** The handler returns `{ status: 202, data: { order } }`; the adapter answers through `respond.accepted()`: `202 { "success": true, "data": { "order": … } }`. `http.js` unwraps `data`, and the page shows the toast.
9. **Live update.** About half a second later the engine applies the order. It publishes `order.update` to `user:<id>` and an `orderbook` delta to `market:BTC-USDT`. The gateway sends each to the Socket.IO room of that name: the trader's page updates their order, and every page watching BTC/USDT, the admin's included, shows the new bid.

### The adapter

Each handler file exports a table of rows, `[method, path, handler]`, as the mock had them. A handler is a plain function: it receives a **context** and returns `{ status, data }`. It never sees Express's `req` or `res`, which is why the handlers moved almost unchanged and why "handlers never build Express responses" holds. The adapter does the Express part:

| Context field | Built from | Used for |
| --- | --- | --- |
| `params`, `query`, `body` | `req.params`, `req.query`, `req.body` (and Multer's files); since M8 the validated values on `req.input` | The request's input |
| `headers` | `req.headers` | `Idempotency-Key`, the bearer token |
| `cookies.get / set / clear` | `req.cookies`, `res.cookie()`, `res.clearCookie()` | The `rt` cookie and the fail-next switch |
| `userAgent`, `ip` | the `User-Agent` header, `req.ip` | Device names and audit entries |
| `user`, `session` | `session.fromHeader()` | Who is asking; `requireUser` and `requireAdmin` read it |

It registers each row with `router.get`, `router.post` and the rest, so this file is also where all 61 routes appear: a good place to show **routing**, **route parameters** (`/orders/:id`) and **query parameters** (`?state=open&market=BTC-USDT`) in the viva.

### The store

[`model/store.js`](../server/src/model/store.js) keeps the demo data in memory as one **working set**: an object of arrays (users, balances, ledger, orders, fills, …), which the engine and the simulator change directly. On the first start it reads the 17 seed files in `client/src/models/data`, moves every timestamp so the newest lands just before now, and saves. Later starts load the saved `server/data/store.json`.

- `persist()` saves 200 ms after the last change, so a burst of changes (an order's lock, fill, fee and unlock) is written once.
- A save writes `store.json.tmp` and then **renames** it over `store.json`. A rename is atomic on the disk, so a crash mid-save never leaves half a file.
- Ctrl+C (`SIGINT`) saves at once before the process exits.

In M4 six of these collections move to MongoDB, and the store loads them from there.

### Sessions and the real refresh cookie

The mock kept its stand-in for the refresh cookie in one `localStorage` key. Moved to a server unchanged, that one stand-in would be shared by every visitor, and everyone would be signed in as whoever logged in last. So the cookie had to become real in M2, before the JWTs of M6.

- At sign-in the server makes a random 32-byte token and sends it as the **`rt` cookie**:

  | Attribute | Effect |
  | --- | --- |
  | `HttpOnly` | The page's JavaScript can't read it, so a script injected into the page can't steal it |
  | `SameSite=Strict` | The browser never sends it with a request another site started (no cross-site request forgery) |
  | `Path=/api/v1/auth` | Sent only to the auth routes that read it, not with every request |
  | `Max-Age` 7 days | Renewed on every refresh |
  | `Secure` in production | Only over HTTPS once deployed |

- The store keeps only the token's **SHA-256 hash**, mapped to the session, so a copy of `store.json` can't sign anyone in. That map lives in the JSON store, so a server restart doesn't sign everyone out.
- The **access token** is a random string kept in server memory and in the page's memory, never in storage; the page sends it as `Authorization: Bearer`. After a restart the server has forgotten it, the next request gets 401, and `http.js` gets a new one from `POST /auth/refresh` with the cookie, then retries.
- `POST /auth/logout` revokes the session and forgets its tokens; the cookie is cleared.
- In M2 a sign-in still revived the user's first session, as the mock did. Since M5 every login has a session of its own; see [M5](#m5-sign-in-on-mongodb-with-bcrypt).

[M6](#m6-tokens-and-protected-routes) replaced both tokens with JWTs: a signed access token `{ sub, role, sid }` and a rotating refresh token `{ sid, ver }`.

### Live events with Socket.IO

HTTP is request and answer: the server can't speak first. A **WebSocket** is one connection that stays open, so the server can push a new price or an order update the moment it happens. **Socket.IO** adds events with names, automatic reconnection and rooms on top. The server only allows the WebSocket transport, not Socket.IO's HTTP long-polling fallback.

- **Rooms.** A room is a named group of sockets; `io.to('market:BTC-USDT').emit('orderbook', delta)` reaches every socket in it.
  - **Public rooms.** A client joins `tickers`, `market:{symbol}` or `candles:{symbol}:{interval}` by sending `subscribe` with `{ channel }`. Any other name is refused.
  - **The private room.** `user:{id}` is joined only from a valid access token in the handshake (`auth.token`), so nobody can join another user's room by name.
- **The relay.** The engine, the simulator and the wallet publish to the in-process bus. [`gateway.js`](../server/src/view/sockets/gateway.js) taps the bus and sends every event to the room with the channel's name.
- **The client.** [`socket.js`](../client/src/models/realtime/socket.js) wraps the vendored Socket.IO client and keeps the interface the presenters already used.
  - **Rejoining.** Rooms don't survive a reconnection, so it subscribes to all of its rooms again on every connect.
  - **After a drop.** It dispatches `reconnect`, and the presenters reload the book, orders and balances. Events published while it was away are gone (delivery is at most once), so reloading is the only safe recovery.
  - **After a refresh.** When `http.js` gets a new access token, the socket reconnects with it, so the server puts it back in the user's room.

### Uploads with Multer

The Verification page sends its form as `multipart/form-data`: text fields and image files in one body, which `express.json()` can't read. Multer, on `POST /kyc` only, reads it into memory: the text fields into `req.body`, the files into `req.files`. The adapter hands each file to the handler as `{ name, type, size }`, the shape the handler used to read from a browser `File`, so the handler's checks (JPEG or PNG, 5 MB) stayed as they were. [M8](#safe-uploads) adds Multer's own limits and saves the files to disk.

### Demo and test routes

The Simulator menu used to call the mock directly; now it calls routes under `/api/v1/demo`, which exist only when the server runs with `DEMO_CONTROLS=true`:

- **`POST /demo/reset`** reseeds the data. On a server that is everyone's data, so a reset signs every browser out.
- **`POST /demo/fail-next`** sets a short-lived `fail_next` cookie. The next API request from *that browser* answers 503, and the cookie goes. A cookie rather than a switch on the server, so the admin's background refresh in a second window can't use the failure up.

With `TEST_ROUTES=true` as well, three routes exist only for the checks: `kyc-status` and `email-verified` set a user's state, and `GET /demo/db` returns a read-only copy of the data, without the cookie hashes.

### The checks against the real server

[`harness.mjs`](../scripts/checks/harness.mjs) starts the server for each check file on a spare port, with a temporary `STORE_FILE`, so every file begins from the seed data. It switches on the demo routes, the test routes and the simulated network delay (`DEMO_LATENCY`), because some checks look for loading states.

- **Signing in.** `signIn()` resets and logs in with `fetch` inside the page, so the browser stores the `rt` cookie and the next page load restores the session, as it would for a person.
- **Looking at the data.** Checks that used to read the mock's database read `GET /demo/db` with `snapshot()` instead.
- **The browser's network log.** It lists every 4xx answer, such as a wrong password's 401, as "Failed to load resource". The harness doesn't count those as page errors; a 500 still is one.
- **`api.check.mjs`** (formerly `mock.check.mjs`) calls the API from Node with `fetch`, as Postman will in M9. It has a small cookie jar that sends `rt` only under its path, as a browser would.
- **`screenshots.mjs` and `compare.mjs`** start the same server with the same sign-in.

### How to check M2

```powershell
npm run dev
```

1. Open http://localhost:5173 in one browser and a private window of another (or two browser profiles). Sign in as the demo trader in one and the admin in the other; each sees their own name. Both open Trade · BTC/USDT; the trader places a limit buy just under the best bid, and the bid appears in the admin's order book within a second, without a reload.
2. DevTools → Network: the API calls go to `/api/v1/…`, and under **WS** one connection is open to `/socket.io/?EIO=4&transport=websocket`; its **Messages** tab shows the events arriving.
3. Stop the server with Ctrl+C and start it again. After a reload you are still signed in, and the order is still on the Orders page: it came back from `server/data/store.json`.
4. `npm run checks` passes in every file, and `npm run check:data` passes.
5. A search of `client/` for `api/mock` finds nothing.

### Be ready to answer

- **How does one request travel?** `request()` in `http.js` → `fetch` → Express middleware (Helmet, morgan, `express.json`, cookie-parser) → the `/api/v1` router → the adapter builds the context → the handler → the engine, the wallet and the store → `{ status, data }` → `respond.js` writes the envelope → `http.js` unwraps `data`. The live part comes back over the WebSocket.
- **How do Socket.IO rooms work, and why can't I join another user's room?** A room is a named group of sockets the server can emit to at once. Public rooms are joined by name and checked against a pattern; the user room is joined only from a valid token in the handshake, and a request to join it by name is refused.
- **Why did the refresh cookie have to become real now?** The mock's one stand-in, moved to a server, would be shared by every visitor, so everyone would become whoever logged in last. A cookie lives in each browser, so each browser carries its own session.
- **Why httpOnly, SameSite=Strict and a path?** Scripts in the page can't read it, other sites can't make the browser send it, and it travels only to the routes that need it.
- **What happens when the WebSocket drops?** The client shows Reconnecting, Socket.IO reconnects, the socket rejoins its rooms, and the presenters reload, because the events published in between are gone.
- **Why write a temporary file and rename it?** A rename replaces the old file in one step, so a crash halfway through a save never leaves a broken store.

## M3. MongoDB, the models and the seed

M3 gives Orichal a MongoDB database on **Atlas** (MongoDB's cloud service), six **Mongoose** models, a seed script that fills them and a script that proves the money adds up. The app itself still runs on the JSON store; M4 moves it over.

MongoDB stores **documents** (JSON-like objects) in **collections**. Mongoose is the library between it and our code. A **schema** describes the shape of a document: its fields, types, rules, indexes. A **model** is a schema connected to a collection: the thing you call `find`, `create` and `aggregate` on.

### The connection

[`config/db.js`](../server/src/config/db.js) opens one connection at start-up with `mongoose.connect(MONGO_URI)`. Mongoose keeps a pool of sockets behind it, shares it between every query and reconnects by itself. The file logs *connected*, *disconnected* and errors, and turns a failure into a sentence saying what to check. It never prints the connection string, which holds the password. `GET /api/v1/health` reports `"mongo": "up"` or `"down"`.

### The six models

| Collection | One document per | Referenced or embedded, and why | Indexes, and the query each serves |
| --- | --- | --- | --- |
| `users` | person | Embeds preferences, two-factor settings and the watchlist (at most 50): small, bounded, always read with the user | `{ email }` unique: sign-in, and no two accounts with one email |
| `sessions` | signed-in device | References its user: sessions come and go on their own | `{ userId }`: the Security page's list. `{ expiresAt }` **TTL**: MongoDB deletes a session by itself once that time has passed |
| `wallets` | user and asset | References its user | `{ userId, asset }` unique: one wallet per asset |
| `ledgerEntries` | balance change | References its user: grows without limit, so it can't be embedded | `{ userId, asset, time: -1 }`: one asset's history, newest first. `{ refType, refId }`: the entries an order or a trade wrote |
| `orders` | order | References its user | `{ userId, status, createdAt: -1, _id: -1 }`: my open orders and my history ([M7](#m7-orders-and-trades-from-mongodb) says why `_id`). `{ market, status, createdAt }`: a market's open orders. `{ userId, clientOrderId }` unique: a retried request can't make a second order |
| `trades` | side of a fill | References its order and user | `{ userId, time: -1, _id: -1 }`: my trades. `{ orderId }`: an order's fills. `{ tradeId, orderId }` unique |

A **compound index** covers several fields in order. `{ userId, status, createdAt: -1, _id: -1 }` is sorted by user, then status, then newest first, so "my open orders, newest first" reads one short stretch of it and needs no sorting.

**Embedding or referencing?** Embed what is small, has a limit and is always read with its parent. Reference what grows without limit or is queried on its own. A user's ledger can have thousands of entries; inside the user document it would be loaded with every sign-in and would one day pass MongoDB's 16 MB limit per document.

### Types, and the Decimal128 trap

- **Money is `Decimal128`**, an exact decimal type. A JavaScript number is a binary float: `0.1 + 0.2` gives `0.30000000000000004`. The fields have a *getter*, so code reading a document sees a string such as `"1616.000800"`.
- Decimal128 prints small amounts with an exponent: `0.00000000` becomes `0E-8`. [`lib/decimal.js`](../server/src/lib/decimal.js) writes those out again, so a string goes in and comes out unchanged.
- **Ids are ObjectIds** and **times are Dates** in MongoDB, hex strings and ISO strings in the API. References must be ObjectIds: populate compares types, and a string never equals an ObjectId.

[`model/documents.js`](../server/src/model/documents.js) converts between the two shapes, the *records* the engine and the API use and the *documents* MongoDB stores, with one table row per field. Its paths are dotted (`'twoFactor.enabled'`), so an update can set one nested field without wiping its neighbours.

### Validation

Mongoose checks a document before it is written: `required`, `enum` (a side is `buy` or `sell`), `match` (an email looks like one), lengths, and our own validators (a balance can't be negative, a quantity must be above zero, `filledQuantity` can't pass `quantity`). What an order needs depends on it: a limit order needs a price, a market buy needs the amount to spend. A bad document gives a `ValidationError` naming every wrong path:

```text
new Order({ quantity: '-0.01', side: 'hold', … }).validate()
  quantity: quantity must be above zero
  side: `hold` is not a valid enum value for path `side`.
```

### Virtuals and statics

- A **virtual** is a property worked out on reading, not stored: `Wallet.total` (available + locked), `Order.remainingQuantity`, `Order.isOpen`, `User.isLocked`. Storing a total would risk it disagreeing with its parts.
- `Order.fills` is a **virtual populate**: Mongoose fills it with the trades whose `orderId` is this order's `_id`, through a second query. The order stores no list.
- A **static** is a method on the model: `User.findByEmail(email)`, `Order.findOpen(userId, market)`, and `LedgerEntry.balanceFor(userId, asset)`, which is an aggregation.
- `passwordHash` and `twoFactor.codeHash` are `select: false`: a query leaves them out unless it asks with `.select('+passwordHash')`.

### The seed

`npm run seed` ([`server/scripts/seed.js`](../server/scripts/seed.js), with the work in [`model/seed.js`](../server/src/model/seed.js)) reads the seed JSON, shifts its times to now, empties the six collections (`deleteMany`) and fills them through the models (`insertMany`), so validation runs on every document. The demo passwords and the 2FA code go in only as bcrypt hashes (M5 explains them). It refuses to wipe a database that isn't on this machine and holds data, unless it gets `--yes`.

Ledger entries written at the same instant (a fill's debit, credit and fee) get ids that ascend in writing order, and new ids are real ObjectIds, which ascend too. So sorting by `(time, _id)` always gives the ledger as it was written.

### The ledger check

`npm run db:check-ledger` ([`check-ledger.js`](../server/scripts/check-ledger.js)) proves that every wallet equals the sum of its ledger entries. MongoDB does the adding, in an **aggregation**: a pipeline whose stages each pass their result on.

```js
LedgerEntry.aggregate([
  { $match: { userId: { $in: peopleIds } } },            // keep people's entries
  { $group: {                                            // one result per user and asset
      _id: { userId: '$userId', asset: '$asset' },
      available: { $sum: '$deltaAvailable' },            // exact: Decimal128 stays Decimal128
      locked: { $sum: '$deltaLocked' },
  } },
]);
```

It compares each sum with the wallet and exits with code 1 on any difference.

### How to check M3

```powershell
npm run seed                 # add: -- --yes   to reseed Atlas
npm run db:check-ledger      # All 59 wallets of 54 people equal the sums of their 105 ledger entries.
curl.exe http://localhost:5173/api/v1/health    # while npm run dev runs: "mongo":"up"
```

In Atlas: **Browse Collections** → `orichal`. Open `users`, find `{ "email": "demo@orichal.app" }`: `passwordHash` starts with `$2b$12$`, and there is no password field. The **Indexes** tab of each collection lists the indexes above.

### Be ready to answer

- **What is the difference between a schema and a model?** The schema is the description; the model is that description bound to a collection, with the query methods.
- **Why Decimal128?** Floats can't hold most decimal fractions exactly, and money must be exact.
- **Which index serves which query?** The table above; read a compound index left to right.
- **What is a virtual?** A property worked out when read, such as `Wallet.total`. Nothing is stored, so nothing can disagree.
- **Embedding or referencing?** Preferences are embedded; the ledger is referenced, because it grows without limit and is queried on its own.
- **What does the aggregation do?** `$match` keeps the entries, `$group` adds them up per user and asset, and the script compares the sums with the wallets.

## M4. The store on MongoDB

In M4 the six collections live in MongoDB. The server loads them when it starts, and every change is in MongoDB before the request that made it is answered.

### Why the engine keeps a working copy in memory

The matching engine and the wallet are ordinary synchronous code over arrays: find the order, walk the book, move the balances. Exchanges work this way too, because matching must handle one order at a time and can't wait on a network call in the middle. So [`model/store.js`](../server/src/model/store.js) keeps a **working set** in memory and makes each change permanent.

| Where | What |
| --- | --- |
| MongoDB | users, sessions, wallets, ledger entries, orders, trades |
| `server/data/store.json` | transactions, KYC, notifications, audit logs, deposit addresses, markets and assets config, stats, idempotency keys (these move for the final evaluation) |

Because each server holds its own working set, **only one server may use a database at a time**. Two would overwrite each other.

### Starting: `open()`

1. Connect to MongoDB. If it can't be reached, the server prints what to check and exits.
2. Build the indexes (`Model.init()`), so the unique ones exist before the first write.
3. If the database is empty: seed it when `SEED_ON_START=true` (the checks do), otherwise say to run `npm run seed` and exit.
4. Load each collection with `find().sort(…).lean()` and turn every document into a record. **`lean()`** returns plain objects instead of Mongoose documents, which is much faster when nothing needs `save()`.

### Saving: `flush()`

A **flush** writes what changed since the last one:

1. For each collection, compare every record with the copy that was last written.
2. For each record that differs, build one `updateOne` that **`$set`s only the fields that changed**. A new record is an *upsert*: update it, or insert it if it isn't there.
3. Send one `bulkWrite` per collection: one round trip to Atlas however many records changed.
4. Remember the new copies, and save the JSON file if it changed.

When does it run? The adapter awaits a flush before answering any request that isn't a GET, so a `202` for an order means the order is already in MongoDB. Changes nobody is waiting for (the engine filling an order half a second later) call `persist()`, which flushes within 200 ms. Flushes run one at a time, through a queue of promises.

If a flush fails, because Atlas is away, nothing is lost: what wasn't written still differs from its last copy, so the next flush sends it again. The server retries every 5 seconds, and `GET /health` shows `"flush": "failing: …"`.

**Why `$set` and never a replace?** A replace writes the whole document. The working set doesn't hold `passwordHash`, so replacing a user would delete their password. For the same reason the paths are dotted: `$set: { 'twoFactor.enabled': true }` leaves `twoFactor.codeHash` alone.

**What about transactions?** An order's lock is three writes (order, wallet, ledger entry) in three collections. Without a multi-document transaction a crash between them could leave them out of step; `npm run db:check-ledger` would show it. Transactions come with the service rewrite for the final evaluation (a departures row says so).

### `remember()`

Sign-in (M5) writes to MongoDB directly, so the working set has to be told. `remember(collection, record)` copies over only the fields that changed in MongoDB since the last flush. A change the working set hasn't flushed yet is therefore not undone, and nothing is written twice.

### The checks on an in-memory MongoDB

Each check file gets its own throwaway MongoDB from **mongodb-memory-server**, a dev dependency that runs a real `mongod` on a temporary folder and deletes it afterwards. The harness always sets `MONGO_URI`, so the checks can never reach the database in `server/.env`. The first run downloads `mongod`.

### How to check M4

```powershell
npm run dev          # "MongoDB connected: database orichal, Atlas"
npm run checks
npm run db:check-ledger
```

1. Place an order in the browser. In Atlas, **Browse Collections** → `orders` (sort by `{ createdAt: -1 }`): it is there. In `ledgerEntries`, filter `{ refId: ObjectId("the order's id") }`: its `order_lock` entry.
2. Stop the server, start it again and reload: the order and the balances are back.
3. `curl.exe http://localhost:5173/api/v1/health` shows `"mongo":"up","flush":"ok"`.

### Be ready to answer

- **Why a working copy in memory?** The engine is synchronous and handles one order at a time; it can't wait on the network in the middle of a match.
- **What happens between the engine's change and MongoDB?** The record changes in memory; a flush compares it with the last written copy and sends a `bulkWrite` with the changed fields, before the request is answered or within 200 ms.
- **Why `$set` and not a replace?** A replace would wipe fields the working set doesn't hold, such as `passwordHash`.
- **What is a bulk write, and an upsert?** Many operations in one round trip; an update that inserts when nothing matches.
- **What does `lean()` do?** Returns plain objects, skipping Mongoose's document wrappers.
- **What if Atlas goes away?** Reads still work from memory, changes wait, the server retries, and `/health` says so.

## M5. Sign-in on MongoDB with bcrypt

In M5 registering, logging in, changing the password and switching two-factor run as Mongoose queries on the user documents, and a password exists only as a **bcrypt hash**. The plain demo passwords left the JSON store.

### bcrypt

A **hash function** turns text into a fixed string that can't be turned back. So the server never decrypts a password: it hashes the guess the same way and **compares**. A fast hash such as SHA-256 would let a thief with the database try billions of guesses a second; bcrypt is slow on purpose.

```text
$2b$12$N9qo8uLOickgx2ZMRZoMye IjZAgcfl7p92ldGxad68LJZdL17lhWy
 │   │  │                      └ the hash
 │   │  └ the salt: 16 random bytes, different for every password
 │   └ the cost: 2^12 = 4,096 rounds; one more doubles the work
 └ the version of bcrypt
```

- The **salt** means two people with the same password have different hashes, so a precomputed table of hashes is useless. It isn't secret; it is stored in the hash, which is how `compare` knows it.
- The **cost** is `BCRYPT_ROUNDS`: 12 in use (about a quarter of a second), 4 in the checks so they run fast.
- bcrypt reads at most 72 bytes, so longer passwords are refused rather than cut off silently.
- `bcryptjs` is bcrypt in plain JavaScript: nothing to compile on Windows.

### Where Mongoose middleware runs

[`model/schemas/User.js`](../server/src/model/schemas/User.js) does the hashing, so no code path can forget it.

| Piece | What it does |
| --- | --- |
| `password` **virtual** (setter) | `user.password = '…'` keeps the plain text in `$locals`, which is never saved |
| **`pre('save')`** middleware | Runs inside every `save()`, after validation and before the write: hashes it into `passwordHash` and forgets it |
| **error-handling** `post('save')` middleware | Runs when the save failed: MongoDB's E11000 (duplicate key) on the email becomes `ApiError` 409 `CONFLICT` |
| `comparePassword()`, `compareCode()` **instance methods** | Methods on one document; the statics of M3 (`findByEmail`) are on the model |

`insertMany` runs no save middleware, so the seed hashes by itself.

**How a duplicate email becomes a 409.** The code doesn't look first and insert after: two requests at the same moment could both look, both find nothing and both insert. It inserts, and the **unique index** lets exactly one through. The checks send three at once: one 201, two 409s.

### Signing in, step by step

[`model/services/auth.service.js`](../server/src/model/services/auth.service.js) does the work; [`handlers/auth.js`](../server/src/presenter/handlers/auth.js) checks the input and shapes the answer.

1. `User.findByEmail(email).select('+passwordHash')`: the hash is `select: false`, so it must be asked for.
2. `isLocked`? Then 423 `ACCOUNT_LOCKED` with `lockUntil`, before the password is even looked at.
3. `comparePassword()`. A wrong one adds 1 to `failedLoginCount` with **`$inc`**, which adds inside the database, so guesses sent at the same moment are all counted. The fifth in a row sets `lockUntil` 15 minutes ahead.
4. An unknown email gets the same 401 and message as a wrong password.
5. With two-factor on: a one-time ticket, then the code, compared with `twoFactor.codeHash`. Five tries per ticket, each counted *before* the comparison.
6. The session: `Session.create()`, **one for every login**, with the device from `User-Agent`, the IP and an `expiresAt` 7 days ahead. A browser holds one `rt` cookie, so a session it already had ends.
7. `store.remember()` tells the working set, so the handlers and the engine see the change at once.

One session per login is what M6 needs: the refresh token will name its session and version, and replaying an old one can then end that device's session and no other.

### Files

| File | What changed |
| --- | --- |
| `model/schemas/User.js` | The virtual, the two hooks, the two instance methods |
| `model/services/auth.service.js` | New: `register`, `checkPassword`, `passwordMatches`, `setPassword`, `codeMatches`, `setTwoFactor` |
| `presenter/handlers/auth.js`, `users.js`, `wallet.js` | Call the service. Register and change share the new-password rule (a Zod rule since M8) |
| `model/exchange/session.js` | `startSession` creates a session document; `revoke`, `revokeOthers`, `isLive` |
| `model/seed.js` | No passwords in the working set; `credentials` and `lockouts` are gone |

### How to check M5

In Postman (or with `curl.exe`):

1. `POST /api/v1/auth/register` with `{ "email", "password", "displayName" }`: 201. The same email again: 409 `CONFLICT`.
2. Five logins with a wrong password: 401 four times, then 423 with `lockUntil`.
3. The demo login: `requires2fa`; then `/auth/login/2fa` with the ticket and `123456`: 200 and a token.

In Atlas, **Browse Collections** → `users`, filter `{ email: "the new email" }`: a `passwordHash` starting `$2b$12$`, and no password field. In `sessions`, filter `{ userId: ObjectId("…") }`: one document per login. On the Security page, change the password, log out and log in with the new one.

### Be ready to answer

- **What do the salt and the cost do?** The salt makes equal passwords hash differently; the cost makes each guess slow.
- **Why is a hash compared and never decrypted?** It can't be decrypted. The guess is hashed with the same salt and cost, and the two are compared.
- **Where does Mongoose middleware run?** `pre('save')` inside `save()`, after validation and before the write. Not in `updateOne` or `insertMany`.
- **How does a duplicate email become a 409?** The unique index refuses it with E11000, and the error-handling middleware turns that into an `ApiError`.
- **Why `$inc` for the count?** Reading, adding and saving loses counts when guesses arrive together.
- **Why one session per login?** So a device can be signed out alone, and so M6 can tell a stolen refresh token from a second device.

## M6. Tokens and protected routes

M6 replaces the random tokens of M2 with **JWTs**, rotates the refresh cookie on every use, and guards the routes with Express middleware.

### What a JWT is

A **JWT** (JSON Web Token) is three parts joined by dots: a header, a **payload** and a **signature**.

```text
eyJhbGciOiJIUzI1NiJ9 . eyJyb2xlIjoidXNlciIsInNpZCI6Ii4uLiJ9 . 3mJ0c…
   { alg: "HS256" }        { sub, role, sid, iat, exp }          HMAC-SHA256 of the first two, with the secret
```

Anyone who holds the token can **read** the payload: it is base64, not encryption. Nobody without the secret can **make or change** one, because the signature wouldn't match. So nothing secret goes into it, and the server can trust what it says without keeping a list of tokens.

| | Access token | Refresh token |
| --- | --- | --- |
| Payload | `{ sub: user id, role, sid: session id }` | `{ sid, ver }` |
| Lives | 15 minutes (`ACCESS_TOKEN_TTL`) | 7 days (`REFRESH_TOKEN_TTL`) |
| Kept | in the page's memory, sent as `Authorization: Bearer` | in the httpOnly `rt` cookie |
| Signed with | `JWT_ACCESS_SECRET` | `JWT_REFRESH_SECRET`, so one can't pass for the other |

Why two? The access token goes with every request, so it lives a short time and JavaScript must be able to send it; a script injected into the page could steal it, but only for minutes. The refresh token is worth a week, so it stays where no script can read it. Reading a token fixes the algorithm (`algorithms: ['HS256']`), because a token that names its own algorithm could name `none`.

A JWT can't be taken back before it expires, so each one also names its session: [`exchange/session.js`](../server/src/model/exchange/session.js) refuses it once that session has ended.

### Rotation and reuse detection

Every `POST /auth/refresh` gives a **new** refresh token and raises the session's `tokenVersion` ([`token.service.js`](../server/src/model/services/token.service.js)).

| The cookie's `ver` is | What happens |
| --- | --- |
| the session's `tokenVersion` | It rotates: `tokenVersion + 1`, `rotatedAt` now, new cookie |
| one behind, and the rotation was under 30 s ago | Another tab has just rotated: the current token, without rotating again |
| anything older | Somebody kept a copy. The session is **revoked**, an audit entry is written, 401 |

Why end the session? After a theft both the thief and the owner hold tokens, and the server can't tell them apart. Whichever comes second shows an old one, and then both are out; the owner logs in again.

The rotation is **one conditional update**, so two refreshes at the same moment can't both rotate:

```js
Session.findOneAndUpdate(
  { _id: sid, tokenVersion: ver, revokedAt: null, expiresAt: { $gt: now } },   // only if it is still that version
  { $inc: { tokenVersion: 1 }, $set: { rotatedAt: now, … } },
)
```

### The middleware

In [`view/routes/index.js`](../server/src/view/routes/index.js), in this order:

| Middleware | On | What it does |
| --- | --- | --- |
| [`authenticate`](../server/src/middleware/authenticate.js) | every request | A valid token sets `req.user` and `req.session`. Refuses nobody: on `/markets` a bad token just means a guest. Private answers get `Cache-Control: no-store` |
| [`requireAuth`](../server/src/middleware/requireAuth.js) | `/users`, `/orders`, `/trades`, `/wallet`, `/kyc`, `/notifications`, `/admin` | 401 without a user. `http.js` then refreshes once and retries |
| [`authorize('admin')`](../server/src/middleware/authorize.js) | `/admin` | Reads the role and status **again from MongoDB**; 403 if not an active admin |

**401 or 403?** 401 means "I don't know who you are": sign in and try again. 403 means "I know you, and you may not".

**Why read the role again when the token has it?** The token's role can be 15 minutes old. A demoted admin must lose access now, so `authorize` asks MongoDB. The checks promote and demote the trader and use the *same* token each time.

### Live events

The Socket.IO handshake checks the same access JWT. A socket outlives its token, so the private room is tied to it: 30 seconds before expiry the server sends `token.expiring`, the page refreshes and reconnects with the new token, and at expiry the socket leaves the room. When a session ends, its sockets leave the private rooms at once and go on as a guest's.

### Login takes the same time for an unknown email

If an unknown email were refused instantly, the time would tell which emails have accounts. Comparing a **dummy hash** costs the same bcrypt work; but a wrong password also makes one more round trip (its count) and writes an audit entry, so the unknown-email path does that much too. Measured on Atlas, 22 tries each: 305 ms and 310 ms.

### How to check M6

In Postman, with `ACCESS_TOKEN_TTL=1m` in `server/.env` for the third:

1. `GET /users/me`: 401 without a token, 200 with the trader's. `GET /admin/stats`: 403 with the trader's, 200 with the admin's.
2. Paste an access token into a JWT decoder: the payload is readable. Change one character and send it: 401.
3. After a minute `GET /users/me` gets 401; `POST /auth/refresh` with the cookie gives a new token.
4. Refresh twice quickly: both 200. Send the first cookie again after 30 seconds: 401, and in Atlas the session has `revokedAt`.
5. While the trader is signed in, change their `role` to `admin` in Atlas's Browse Collections: their existing token reaches `/admin/stats`. Change it back: 403.

### Be ready to answer

- **What does a JWT hold, and who can read it?** A payload anyone can read and a signature only the server can make. No secrets in it.
- **Why the access token in memory and the refresh token in an httpOnly cookie?** The short-lived one must be readable by the page's code; the long-lived one must not be.
- **What is rotation, and what is reuse detection?** Each refresh token works once. An old one means a copy exists, so the session ends.
- **Why a 30-second grace?** Two tabs can send the same token at once; that isn't theft.
- **401 or 403?** Not signed in, or signed in and not allowed.
- **How can you log someone out if a JWT can't be taken back?** The token names its session, and the session is checked on every request.

## M7. Orders and trades from MongoDB

Until M7 the lists on the Orders page were arrays filtered in memory. Now `GET /orders`, `GET /orders/:id` and `GET /trades` are Mongoose queries ([`model/services/order.queries.js`](../server/src/model/services/order.queries.js)) that use the compound indexes. Placing and cancelling stay in the engine. The handlers flush the store first, so a list is never older than the engine's last change.

### The list query

```js
Order.find({ userId, status: { $in: ['pending', 'open', 'partially_filled'] }, …after(cursor) })
  .sort({ createdAt: -1, _id: -1 })
  .limit(limit + 1)      // one extra, only to know whether there is a next page
  .lean();               // plain objects: these rows are shown, never saved
```

Every query names the user, so nobody can read another user's rows.

### Why a keyset cursor beats an offset

An **offset** says "skip 20, give me 20". It has two faults:

- A new order on top pushes everything down by one, so a row you have already seen comes again (and after a deletion, one is missed).
- MongoDB still walks every row it skips: page 100 costs 100 times page 1.

A **keyset cursor** says "the 20 after *this* row". It holds the row's sort key, `createdAt` and `_id`, and the next page starts exactly there ([`lib/cursor.js`](../server/src/lib/cursor.js)):

```js
{ createdAt: { $lte: t }, $or: [{ createdAt: { $lt: t } }, { _id: { $lt: id } }] }
```

`_id` breaks ties between two orders of the same millisecond. To the client it is opaque text (base64url): it only sends it back. The checks page through 30 orders by 7 while new ones arrive, and see every order once.

### populate

```js
Order.findOne({ _id: id, userId }).populate('fills').lean()
```

An order document has no list of its fills. `fills` is the **virtual** from M3 (`Trade.orderId` = this `_id`), and **populate** fills it with a *second query*, `Trade.find({ orderId: { $in: [id] } })`. It isn't a join inside MongoDB; `$lookup` in an aggregation would be.

A malformed id, an unknown one and another user's order all answer **404**. Answering 403 for somebody else's order would tell that it exists.

### Reading an explain plan

`npm run db:explain` ([`scripts/explain.js`](../server/scripts/explain.js)) asks MongoDB how it runs each query:

| Word | Meaning |
| --- | --- |
| `IXSCAN` | Walks an index |
| `FETCH` | Reads the documents the index pointed at |
| `COLLSCAN` | Reads the whole collection: no index helps |
| `SORT_MERGE` | Merges several index walks that are already in order (one per status) |
| `SORT` | Sorts in memory, after reading everything |
| keys / documents examined, returned | The work, against the result. Equal is as good as it gets |

```text
GET /orders   LIMIT < FETCH < SORT_MERGE < IXSCAN < IXSCAN < IXSCAN   documents examined 11, returned 11
no index      SORT < COLLSCAN                                         documents examined 30, returned 11
```

With 30 orders nobody notices. With a million, the second line reads a million.

**Why the index ends in `_id`.** The sort is `{ createdAt: -1, _id: -1 }`. If `_id` weren't in the index, the index would give only half the order and MongoDB would have to `SORT`, reading every order of the user however small the page. Index order: the fields compared for equality first (`userId`, `status`), then the sort.

A second page examines one document more than it returns: the row the cursor points at, read and then left out.

### How to check M7

1. `npm run db:explain`: the compound index for all three queries, documents examined equal to returned.
2. Postman: `GET /orders?state=history&limit=2`, then the same with `&cursor=` and the `nextCursor` it returned.
3. `GET /orders/abc` and another user's order id: 404 both.
4. The Orders page: Open, History and Trades, "Load more", and the order drawer with its fills and ledger lines.

### Be ready to answer

- **How does the cursor work, and why not an offset?** It holds the last row's sort key. An offset repeats or skips rows when the list changes, and walks what it skips.
- **What does populate do?** A second query with `$in`, whose results Mongoose puts into the first.
- **Read this plan.** Right to left: `IXSCAN` finds, `FETCH` reads, `LIMIT` stops. Compare documents examined with returned.
- **Why does the order of fields in an index matter?** It is sorted by the first, then the second, and so on: equality first, then the sort.
- **Why 404 and not 403 for somebody else's order?** 403 would confirm that it exists.
- **Why flush before reading?** The engine works in memory; the flush brings MongoDB up to date first.

## M8. Validation, uploads and errors

Before M8 each handler checked its own input by hand, and uploaded images were looked at and thrown away. Now three things happen in front of a handler, or after it fails:

```text
request → authenticate → requireAuth → (upload) → validate → handler → answer
                                           any error ─────────────────→ errorHandler
```

### Validation with Zod

A **schema** describes what a request may hold. The schemas are in [`presenter/validators/`](../server/src/presenter/validators/index.js), one file per group, and `VALIDATORS` says which schema checks which part of which route:

```js
'POST /orders': { body: order.place },
'GET /orders':  { query: order.list },
```

The adapter puts [`validate(schemas)`](../server/src/middleware/validate.js) in front of each of those routes. It parses `req.body` or `req.query` with the schema and puts the **parsed** values on `req.input`, which the handler gets. It can't write them back to `req.query`: in Express 5 that is read-only.

Parsing also **sanitises**: texts are trimmed, emails lower-cased, `?limit=20` becomes the number 20, and unknown keys are dropped. A sign-up that sends `role: "admin"` is an ordinary sign-up.

**One detail per field.** Each rule's message holds a code and a sentence (`rule('positive', 'The amount must be above zero.')`, [`lib/validation.js`](../server/src/lib/validation.js)). The answer names every wrong field with its code, and `message` is the sentence of the first:

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "That market doesn't exist.",
  "details": { "market": "unknown", "quantity": "positive", "price": "required" } } }
```

The client shows `message` beside the first field in `details`, so both follow the schema's order. Zod normally checks cross-field rules (a limit order needs a price) only once every field is right; the `when` option makes them run anyway, so one answer names everything.

**400 or 422?** A 400 means the request is badly made: no price, a negative amount. A 422 means it is well made but the market refuses it: a price off the tick size, not enough balance. Those rules need the market and the wallet, so they stay in the engine.

Four details to know:

- **Amounts must be strings.** A JSON number has already been a float, so `0.1` is already wrong. It is refused with the code `type`.
- **A text's length is checked first, and stops the rest** (`abort`), so no regular expression ever runs over 90 KB of input. Some expressions take quadratic time on a hostile text, which would stall the one thread for everybody.
- **No query operators.** `{ "email": { "$ne": null } }` could match every user if it reached `findOne`. A schema that wants a string refuses an object.
- **The password rules are the client's own** (`password.rules.js`), imported by the server.

### Why the server validates when the client already did

The client's checks are for the person: they answer at once, next to the field. They protect nothing, because anyone can send a request without the page (Postman, `curl`, a script). The server trusts nothing it receives.

### Safe uploads

A form with files is sent as `multipart/form-data`: one body in parts, separated by a **boundary** line, each part with its own headers (its field name, and for a file its name and type). `express.json()` can't read that. **Multer** reads the parts as they arrive: texts go to `req.body`, files to `req.files` ([`middleware/upload.js`](../server/src/middleware/upload.js)).

What keeps an upload safe:

| Danger | Answer |
| --- | --- |
| A huge file | `limits.fileSize`, 5 MB: Multer stops and throws `LIMIT_FILE_SIZE`, a 413 |
| Too many files or fields | `limits.files` and the named `fields()`: 400 |
| Not an image | `fileFilter` refuses by the stated type, before reading it |
| A lie about the type | The type is only a label the client writes. The file's first bytes (its **signature**: `FF D8 FF` for a JPEG) must agree |
| A name like `../../evil.js` | The browser's file name is never used: the server makes the name from ids |
| Strangers | `requireAuth` runs first, so a guest's file isn't even read |
| A half-sent form | 400, and nothing is saved |

Memory storage means nothing is on the disk until every check has passed. Then [`model/uploads.js`](../server/src/model/uploads.js) writes `server/data/uploads/kyc/<userId>/<applicationId>-document.jpg`. No route serves that folder: the only way to an image is `GET /admin/kyc/:id/document`, for admins, and every view is written to the audit log.

### Streams

The admin's image is sent with a **stream**: `fs.createReadStream` reads the file in 64 KB pieces, and `pipeline(stream, res)` passes each piece on as the network takes it ([`view/http/respond.js`](../server/src/view/http/respond.js)). `readFile` would hold all 5 MB in memory for each viewer. `pipeline` also waits when the client is slow (**backpressure**) and closes the file if the client leaves.

This is the one success answer without the envelope: the bytes themselves, as `image/jpeg`. `http.js` hands them to the caller as a Blob. The seeded applications never had images, so they answer `{ placeholder: true }`.

**On the admin's page.** An `<img>` tag can't send the `Authorization` header, so `<img src="/api/v1/admin/kyc/…">` would get a 401. The presenter fetches the image like any other answer, gets a Blob, and makes an **object URL** for it (`blob:http://…`), which the view puts in the frame. An object URL keeps its image in memory until it is revoked, so the presenter revokes it when another application is opened or the page is left. Helmet's content security policy allows images from the own origin and `data:` only, so `app.js` adds `blob:` to `img-src`. A file that only begins like a JPEG passes the signature check but can't be drawn; the page then says "The image didn't load."

### Every error, in one place

[`errorHandler`](../server/src/middleware/errorHandler.js) turns each kind of error into the right answer:

| Error | Answer | Because |
| --- | --- | --- |
| `ApiError` | Its own status | A handler refused on purpose |
| `ZodError` | 400, one detail per field | The request doesn't fit |
| Mongoose `ValidationError` | 400 with its paths | A document broke its schema |
| Mongoose `CastError` | 404 | `"abc"` can't be an ObjectId, so nothing has that id |
| `E11000` duplicate key | 409 | The request is fine, but it conflicts with what exists |
| Multer `LIMIT_FILE_SIZE`, a body over 100 kb | 413 | Too large |
| Another Multer limit, invalid JSON | 400 | A badly made request |
| Anything else | 500 | Our fault: the stack goes to the log, never to the client |

### How to check M8

1. Postman, `POST /orders` with `{ "market": "DOGE-INR", "side": "buy", "type": "limit", "quantity": "-1" }`: 400 with three details. With price `61000.005`: 422.
2. Postman, `POST /kyc`, Body → form-data, `documentImage` as a File: a 6 MB image 413, a PDF 400, a JPEG 201. Look in `server/data/uploads/kyc/`.
3. As the admin, `GET /admin/kyc/<id>/document`: Postman shows the picture.
4. `GET /orders?limit=500`: 400.

### Be ready to answer

- **Why validate on the server too?** The client can be bypassed; its checks are only for convenience.
- **What does Multer do?** It reads a multipart body part by part, texts to `req.body` and files to `req.files`, within its limits.
- **Why check the first bytes?** The stated type and the file name come from the client and can be anything.
- **Why is a duplicate key a 409 and a bad id a 404?** The first conflicts with existing data; the second names nothing.
- **Why a stream?** Constant memory whatever the file's size, and it keeps the client's pace.
- **What is sanitising?** Bringing input into the form we expect: trimmed, lower-cased, unknown keys dropped.

## M9. Testing the API with Postman

The API has two kinds of test. `npm run checks` drives the pages in a browser and calls the API from code. The **Postman collection** ([`docs/postman/`](postman/crypto-exchange.postman_collection.json)) tests the API alone, the way another program would use it. Postman runs it by hand; **Newman**, Postman's command-line runner, runs the same file with `npm run test:api`.

### The pieces

| Piece | What it is |
| --- | --- |
| **Collection** | 93 requests in eight folders, run top to bottom: Health, Auth, Markets, Orders, Wallet, KYC, Admin, Errors |
| **Environment** | Named values (`baseUrl`, `userToken`, `orderId`, …) written as `{{name}}` in a request. The committed file holds only the demo accounts and empty names: tokens exist only during a run |
| **Test script** | JavaScript that runs *after* the answer and asserts something about it |
| **Pre-request script** | JavaScript that runs *before* the request: makes a fresh email, waits for the engine, sends the first four wrong passwords |

### What a test asserts

The collection has one script of its own that runs after **every** request. It checks the envelope: `success` agrees with the status, and an answer holds exactly `data` or `error`. Each request then adds its status and the fields that matter:

```js
pm.test('201', () => pm.response.to.have.status(201));
pm.test('a new user with a JWT', () => {
  pm.expect(data.user.role).to.equal('user');
  pm.expect(data.accessToken.split('.')).to.have.lengthOf(3);
});
```

`pm.test` names the test, and `pm.expect` is the Chai library's. A test that throws has failed.

### How a token travels from one request to the next

```text
Admin (POST /auth/login) ── script: pm.environment.set('adminToken', data.accessToken)
                                        │
                                   environment
                                        │
Stats (GET /admin/stats) ── Authorization: Bearer {{adminToken}}
```

The folder sets the authorization once, and its requests inherit it. Ids travel the same way: *Place a limit order* saves `orderId`, *One order* asks for `/orders/{{orderId}}`.

The refresh token isn't saved by any script: it is a cookie, and Postman keeps cookies in its **cookie jar**. The jar is shared, like one browser. A login ends the same browser's earlier session (M5), so the admin logging in would end the user's. The trader's and the admin's logins therefore have **Disable cookie jar** on in their settings: each acts as a browser of its own.

### A server of its own

[`scripts/test-api.mjs`](../scripts/test-api.mjs) (`npm run test:api`) starts a server on a free port with a throwaway MongoDB in memory, exactly as the checks do, and replaces `baseUrl` with its address. So it never touches Atlas, a dev server may keep running, and each run begins from the seed data. The demo and test routes are switched off there: the collection may use only the real API. Afterwards `check-ledger` adds up that database's ledger, and the script confirms that no request went anywhere else.

### The errors folder, and the two that come from Mongoose

It has one of each status in section 4: 400, 401, 403, 404, 409, 413, 422, 423. Two of them start inside the database layer:

| Request | What happens |
| --- | --- |
| `GET /orders/not-an-id` | Mongoose can't turn the text into an ObjectId and throws a **`CastError`** before any query. `errorHandler` answers **404**: nothing has that id |
| `POST /auth/register` with a used email | MongoDB's unique index refuses the insert with **E11000**. The `post('save')` error middleware in `schemas/User.js` turns it into a **409** that names the field, so the sign-up form can show it there. Any other duplicate key gets its 409 from `errorHandler` |

### How to check M9

1. `npm run test:api`: 0 failures.
2. In Postman: **Import** both files of `docs/postman`, choose the environment **Orichal local**, and set **Settings → General → Working directory** to the `docs/postman` folder (for the sample images). Start the server on freshly seeded data, then **Run collection**. This one does write to your database: it registers users, trades, and halts SOL/USDT for a moment.

### Be ready to answer

- **What does a Postman test assert?** The status, the envelope's shape, and the fields that matter, with `pm.test` and `pm.expect`.
- **How does the token get from the login to the next request?** The login's script saves it in the environment; the next request reads `{{token}}`.
- **What is Newman?** Postman's runner for the command line. It exits with an error code when a test fails, so a build server can stop there.
- **Why its own database?** A test needs a known start, and must not change anybody's data.
- **Why are pre-request scripts waiting?** Placing an order answers 202, accepted: the engine applies it a moment later.
- **What is an Idempotency-Key for?** A client that lost the answer can ask again; the collection checks that the same key gives the same order.

## M10. Closing CE-2

M10 asked this guide for four things: two traces through the code, every server file with its main functions, the course-topic map, and a glossary. The CE-2 viva guide, [`study/Orichal_Study_Guide.pdf`](../study/Orichal_Study_Guide.pdf) (91 pages), already has three of them, so this section points to it; the page numbers are the PDF's own. The PDF explains the steps of both traces, but in several places and never as one request from start to end, so the traces are written out below.

| M10 asked for | Where the study guide has it | Pages |
| --- | --- | --- |
| Every server file and its main functions | Part 4, "The server, file by file": a section for each folder of `server/src`, then `server/scripts` | 24–36 |
| The folders at a glance | 2.3, "What each folder holds" | 14 |
| The course-topic map | Part 7, "The course handout, topic by topic": each unit's topics, used or not, and where. [`server-plan.md`](server-plan.md) section 7 keeps the server's own table | 55–59 |
| A glossary | Part 10, "Glossary from A to Z" | 82–90 |
| The pieces of the two traces | Signing in: 3.7 (p. 22), 4.9 (p. 30), 6.22 to 6.24 (p. 52). The order: 2.1 (p. 13), 4.10 (pp. 31–33), 6.9 (p. 48), 6.15 (p. 50), and slide 7 in 8.6 (p. 62) | |

The CE-2 report and slide deck were made outside the repo, from the build the tag `ce2` marks.

### Trace 1: signing in with the 2FA code

1. **The page.** The login form's presenter, [`login.presenter.js`](../client/src/presenters/auth/login.presenter.js), calls `authApi.login({ email, password })`, and `http.js` sends `POST /api/v1/auth/login` as JSON.
2. **Express.** Helmet, morgan, `express.json` and `cookie-parser`, then the `/api/v1` router: `exchangeReady`, `failNext`, and `authenticate`, which finds no token and sets `req.user` to `null`. The route's `validate` checks the body with the `login` schema and puts the cleaned values on `req.input`.
3. **The password.** [`handlers/auth.js`](../server/src/presenter/handlers/auth.js) calls `authService.checkPassword()`: `User.findByEmail(email).select('+passwordHash')`; a locked account answers 423; bcrypt compares. A wrong password adds one with `$inc` and may set the lock; an unknown email does the same work and gets the same 401.
4. **The ticket.** The demo account has 2FA on, so the answer is `200 { requires2fa: true, loginTicket }`: a ticket in memory, good for five tries and five minutes.
5. **The code.** The presenter shows the code step and sends `POST /auth/login/2fa` with the ticket and `123456`. The handler counts the try first, then compares the code with `twoFactor.codeHash`; a right code uses the ticket up.
6. **The session.** [`session.startSession()`](../server/src/model/exchange/session.js) ends this browser's earlier session, creates a `Session` document (version 0, seven days) and tells the working set, writes the `auth.login` audit entry, sets the `rt` cookie (httpOnly, SameSite=Strict, path `/api/v1/auth`) and signs a 15-minute access token.
7. **The answer.** The adapter flushes, then answers `200 { user, accessToken }`. In the browser, `startUser()` keeps the token in memory only, connects the socket with it (the gateway joins `user:<id>` and `session:<id>`), and loads the balances and notifications.

### Trace 2: a limit buy, through to its ledger entries

1. **The page.** On `/trade/BTC-USDT`, [`orderForm.presenter.js`](../client/src/presenters/trade/orderForm.presenter.js) checks the order with `order.rules.js`, the file the server checks with too, and calls `orderApi.place()`, which makes one `Idempotency-Key`. `http.js` sends `POST /api/v1/orders` with `Authorization: Bearer <access token>`.
2. **The middleware.** `authenticate` finds the user and session behind the token, `requireAuth` lets a signed-in user through, and `validate` checks the body with the `place` schema of `order.validator.js`.
3. **The handler.** [`handlers/orders.js`](../server/src/presenter/handlers/orders.js) calls `engine.place(user.id, body, key)`.
4. **Before the answer.** [`engine.place()`](../server/src/model/exchange/engine.js) refuses a frozen account (403) and a halted market (409), gives back the earlier order for a key it has seen, and checks the market's rules again (400 or 422). `wallet.lock()` moves price × quantity of USDT from available to locked: the first ledger entry, `order_lock`, and a `balance.update` on the bus. The order is added as `pending`, `order.update` goes out, and `apply()` is set to run 280 to 720 ms later.
5. **Saved, then answered.** The adapter waits for `flush()`: one `bulkWrite` per collection, with `$set` for what changed and an upsert for what is new: the order, the wallet and the ledger entry. Then `202 { order }`.
6. **Matching.** `apply()` calls `market.take()`, which walks the asks from the best price, leaves the trader's own orders out, and fills at the resting price. For each fill, `settle()` writes `trade_debit` (USDT out of locked), `trade_credit` (BTC in) and `trade_fee` (BTC, rounded up), and `order_unlock` when the fill was cheaper than the limit; a person on the other side gets entries of their own. What is left rests in the book, `open` or `partially_filled`.
7. **Live, then saved.** `market.print()` records the trade, the ticker and the candle. The bus carries `order.update`, `balance.update` and `notification` to `user:<id>`, and `orderbook` and `trade` to `market:BTC-USDT`; the gateway relays each to the room of the same name. `persist()` saves it all within 200 ms.
8. **Back on the page.** The stores take in the news, the presenters call `changed()`, and the views draw again. Opening the order sends `GET /orders/:id`, which reads it with `populate('fills')` and its ledger lines: `order_lock`, `trade_debit`, `trade_credit`, `trade_fee`.
