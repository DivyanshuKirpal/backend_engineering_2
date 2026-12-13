# Orichal: standing rules (final phase)

Orichal is a simulated crypto exchange for a course project (Back End Engineering-II). CE-2 built the server: Express, Socket.IO and MongoDB, with the static client talking to it. This phase builds what the final evaluation needs: CI, deployment, Docker, a React client, Redis, structured logging, cloud storage and transactions.

## Sources of truth

- `docs/final-plan.md` is this phase's plan: scope, decisions, milestones with their checks, the CHO coverage, the departures, the checklist and the log. Work from it, milestone by milestone, in its order.
- `docs/server-plan.md` is CE-2's plan. F0 closes it; its decisions still hold unless the final plan changes them.
- `architecture_declaration/crypto-exchange-architecture-declaration (1).md`, revision 3, is the plan for the full build: section 1 gives the folders, the two environments and the variable names, section 3 the schemas and the Redis keyspace, section 4 the endpoints, envelope, error codes, token rules, rate limits and socket events, section 5 the components, section 6 the MVP rules. Where this phase does something else, the final plan's departures table says so, and each departure gets a row in the md's review log under "Final phase".
- The contract is what runs today: the DTOs in `server/src/presenter/mappers.js`, and what the client sends and expects. A response changes shape only if the plan says so. The React views keep the old views' markup.
- File names hold spaces and brackets: always quote the paths.

## Scope

- In, in the plan's order: CI with ESLint; Render with Atlas; Docker Compose with a MongoDB replica set, Redis and Nginx; Vite and React 19 with React Router 7, Zustand, an Auth Context and Axios; Redis caching, rate limits and idempotency keys; Winston logs, request ids and health probes; Vercel, CORS and Cloudinary; the remaining collections in MongoDB with transactions; the documents and the `final` tag.
- Stretch, only when the owner asks: the engine as a separate service, TOTP, Google sign-in, email and the pages that need it, Prometheus and Grafana with k6, Stripe test mode, the dark theme.
- Out: Tailwind, TypeScript, Kubernetes, anything on a paid plan.

## Server rules

- Node 22, ES modules (`"type": "module"` at the root). One `package.json` at the root for the client, the server and the checks.
- Express 5: errors from async handlers reach the error handler without wrappers; `req.query` is read-only, so validated input goes on `req.input`; `req.body` is `undefined` when nothing was parsed; a wildcard route needs a name (`/{*splat}`).
- Layers on the server, as section 6 maps them: `view/` (routes, the adapter, sockets: which URL, which middleware), `presenter/` (handlers that check input, call the model and map records to DTOs; validators; mappers), `model/` (schemas, services, the exchange core, the store, the cache, uploads). Routes never call Mongoose; handlers never build Express responses.
- One envelope: `{ success: true, data }` or `{ success: false, error: { code, message, details } }`, with section 4's status and error codes. Handlers throw `ApiError`; only `middleware/errorHandler.js` writes error responses. Another user's order, transaction or application answers 404, not 403.
- Money is a string in the API, BigInt through `client/src/models/domain/money.js` in code, and Decimal128 in MongoDB; never `Number` or `parseFloat` for an amount. Ids are 24-character hex strings in the API and the working set, ObjectIds in MongoDB.
- The engine and the simulator work on the store's in-memory working set; auth reads and writes MongoDB directly and then calls `store.remember()`; everything else reaches MongoDB through `store.flush()`, which `$set`s changed fields and never replaces a document. From F13 each flush runs in one transaction.
- Redis is optional. With `REDIS_URL` empty, the cache, the rate limits and the idempotency keys use process memory; with Redis down, a cache read counts as a miss and the limits fall back to their insurance limiter. `npm run dev` and `npm run checks` never need Docker or Redis.
- From F8 everything logs through `server/src/lib/logger.js`; no `console.*` in `server/src`. Never log passwords, tokens, cookies, 2FA codes, connection strings or request bodies.
- Secrets live in `server/.env` (git-ignored) and in Render's and Vercel's dashboards. `server/.env.example` lists every variable with a safe example. `render.yaml`, `vercel.json` and `docker-compose.yml` hold no secret.
- Demo-only routes (`/api/v1/demo/*`) mount only when `DEMO_CONTROLS=true`; the routes only the checks use need `TEST_ROUTES=true` as well.

## Client rules (React, from F5)

- MVP stays. Views are React function components in `.jsx` files that get `vm` and `actions` from a presenter through `usePresenter`. Presenters return `{ vm, actions }`, format through `formatters/` and import nothing from React. Models hold data, rules, API clients and stores. Views never import models and never format numbers or dates; only page and layout components call `usePresenter`; guards and layouts read the session through `useSession()`.
- Presenters and models stay as they are during the migration. The planned exceptions are `createStore.js` (F5), `socket.js` (F4, F12) and `http.js` (F9); any other change is a departure the log records with its reason.
- The markup stays the same: tags, classes, roles, `aria-*` attributes and text as the old view built them, so the CSS and the checks keep working. `npm run markup -- --compare` shows no difference, or the log explains each one.
- A page converts in one go with its components. A converted component is a `.jsx` file beside the old `.js`, which unconverted pages keep importing until F11 deletes the old view layer.
- State a presenter already holds stays there. View-only state that no presenter has (a "Copied" moment, an upload's progress) may live in `useState` or `useReducer` in the component.
- List keys come from ids or prices, never from array indexes. Hooks follow the rules the lint plugin checks.
- Styles stay in `client/public/styles` under their old URLs: no Tailwind, and inline `style` only for computed values such as a bar's width. A page lists its own sheets in `styles`.
- No `<StrictMode>` (plan, section 3).
- `import.meta.env.VITE_*` is read only in `models/api/http.js` and `models/realtime/socket.js`.
- Accessible: semantic HTML, real buttons and labels, visible focus, colour never the only signal; after a navigation, focus goes to the page's `h1`.

## Infrastructure rules

- The files the plan's section 4 names: `.github/workflows/ci.yml`, `eslint.config.js`, `render.yaml`, `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `vercel.json`, and `infra/` for the Mongo, Redis and Nginx configuration.
- One database per server (plan, section 5): the laptop's `npm run dev` uses Atlas `orichal`, Render uses Atlas `orichal-render`, Docker its own MongoDB, the checks an in-memory one. Never point a second server at a database another one uses.
- The owner works on Windows in PowerShell: give commands in PowerShell form, and keep paths in config files with forward slashes.

## Working

- Do the milestones in `docs/final-plan.md` in order, one at a time. Inside a milestone, build one file or group of related files at a time and run its check before moving on.
- A milestone is done when:
  - `npm run lint` (from F1), `npm run check:data`, `npm run checks` and `npm run test:api` pass, and from F4 to F11 `npm run markup -- --compare` shows no difference;
  - the plan's checklist is ticked and its log has a dated entry: what, which files, how, any departure, and the check totals;
  - `docs/final-guide.md` has a section on the new work, written for a teammate preparing the viva: what each new file does, why, and the likely questions with their answers;
  - the work is committed with the plan's message, files staged by name (never `git add .` or `git add -A`), and pushed with `git push origin main`;
  - the GitHub Actions run for that commit is green (with `gh run watch` if the GitHub CLI is installed; otherwise ask the owner to check the Actions tab) and, from F2, `GET /api/v1/health` on Render shows the new commit.
- When a milestone needs the owner (an account, a dashboard setting, a secret, an install), stop at that point and list the exact steps. Never ask for a secret in the chat, and never open, print or quote `server/.env`. Continue when the owner says it's done.
- Stop after each milestone with a short summary and wait for the owner's go-ahead. Ask during a milestone only when something is unclear or hard to undo.
- Never commit `claude_conversation.txt`, `server/.env`, `server/data/`, `client/dist/`, `client/.env`, a root `.env` or uploaded files.
- Never run `npm run seed` against Atlas, drop a database, or delete anything in Render, Vercel, Atlas or Cloudinary without asking first.

## Demo accounts

- `demo@orichal.app`, password `orichal-demo`, 2FA code `123456`.
- `admin@orichal.app` (Rohan Sethi), password `orichal-demo`, no 2FA.

## Commands

Keep this list in step with `package.json` as scripts change.

- `npm run dev`: the server with `--watch` on http://localhost:5173; from F4, Vite on 5173 with its proxy and the API on 4000 (`dev:web`, `dev:api` run one each)
- `npm start`: the server without `--watch`; from F4 it serves `client/dist`
- `npm run build`: the client into `client/dist` (from F4)
- `npm run lint`: ESLint over the repo (from F1)
- `npm run checks`, `npm run check:data`: behaviour and data checks; from F4 `checks` builds the client first (`-- --no-build` skips it)
- `npm run markup`, `npm run markup -- --compare`: record or compare the pages' DOM outlines (from F4)
- `npm run test:api`: the Postman collection through Newman, on a server and an in-memory MongoDB of its own
- `npm run seed`: resets the database in `MONGO_URI` from `client/src/models/data` (ask before running it against Atlas)
- `npm run db:check-ledger`, `npm run db:explain`: the ledger aggregation and the query plans
- `docker compose up --build`, `docker compose down` (`-v` to start from the seed): the local stack on http://localhost:8080 (from F3)
