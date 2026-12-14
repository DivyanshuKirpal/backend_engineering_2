# The Orichal final phase: a guide for the viva

This guide explains the final phase, for a teammate getting ready for the final evaluation's viva. It grows by one section per milestone, written when that milestone is finished and pushed, so every section describes work that exists and runs. The plan behind the work is [`docs/final-plan.md`](final-plan.md). The CE-2 server it builds on is explained in [`docs/backend-guide.md`](backend-guide.md) and in the CE-2 viva guide, [`study/Orichal_Study_Guide.pdf`](../study/Orichal_Study_Guide.pdf).

## Contents

1. [F0. Close CE-2 and put the plan in the repo](#f0-close-ce-2-and-put-the-plan-in-the-repo)
2. [F1. CI on GitHub Actions, with ESLint](#f1-ci-on-github-actions-with-eslint)
3. [F2. Online on Render](#f2-online-on-render)
4. [F3. The local stack in Docker Compose](#f3-the-local-stack-in-docker-compose)
5. [F4. Vite builds the client](#f4-vite-builds-the-client)
6. [F5. The React shell](#f5-the-react-shell)
7. [F6. React pages: sign-in, home, markets and information](#f6-react-pages-sign-in-home-markets-and-information)
8. [F7. Redis: cache, rate limits and idempotency keys](#f7-redis-cache-rate-limits-and-idempotency-keys)
9. [F8. Logging, health probes and the Nginx gateway](#f8-logging-health-probes-and-the-nginx-gateway)
10. [F9. The signed-in pages in React, on Axios](#f9-the-signed-in-pages-in-react-on-axios)
11. [F10. The trade page in React](#f10-the-trade-page-in-react)
12. [F11. The admin pages in React, and the old view layer gone](#f11-the-admin-pages-in-react-and-the-old-view-layer-gone)

## F0. Close CE-2 and put the plan in the repo

F0 writes no app code. It closes CE-2: its last milestone's documents are finished and its build is tagged `ce2`. It puts this phase's rules and plan into the repository, keeps the new phase's generated files and local settings out of Git, and records where this phase departs from the architecture declaration.

### How this phase works

- **Priority order.** The date of the final evaluation isn't announced, so the milestones (F0 to F14) come in the order that matters most: safety nets first (CI, the cloud, Docker), then Vite and the React shell, then one new course topic per milestone. Each one ends with a working app that is tested, pushed and, from F2, deployed. The work can stop after any milestone and still be shown; section 12 of the plan says what to show from each stopping point.
- **The same ending every time.** A milestone is done when lint (from F1), the data checks, the behaviour checks and the Postman run pass, and from F4 to F11 the markup comparison shows no difference. Its checklist is ticked and its log has a dated entry, and this guide gains a section. Its files are staged by name, committed with the plan's message and pushed. From F1 the GitHub Actions run for the commit must be green, and from F2 Render's health route must show the commit. Then the work stops until the owner says go.
- **Owner steps.** Some steps need a person with the accounts: signing in to Render, Vercel or Cloudinary, a dashboard setting, a secret, an install. The work stops there with the exact clicks, and goes on when they're done. Secrets are never typed into the chat.

### Where the rules live

| File | What it holds | Read it when |
| --- | --- | --- |
| [`CLAUDE.md`](../CLAUDE.md) | The standing rules: what is in scope, stretch and out; the server's layers, money, Redis and logging rules; the React client's rules; the infrastructure files; what "done" means; the commands | Before changing anything |
| [`docs/final-plan.md`](final-plan.md) | The plan: the starting point, decisions with their reasons, the folder layout, the four places the app runs and their variables, milestones F0 to F14 with their checks, the stretch list, the course-topic (CHO) coverage, the departures, viva ownership, the evaluation day, the checklist and the dated log | Before starting a milestone, and to see what is done |
| [`docs/server-plan.md`](server-plan.md) | CE-2's plan, now closed. Its decisions still hold unless the final plan changes them, and its log stays as history | To see why the server is built the way it is |
| [The architecture declaration](../architecture_declaration/crypto-exchange-architecture-declaration%20(1).md) | The plan for the full build, revision 3. Section 10 points to the final plan, and the review log's "Final phase" table lists where this phase departs from it | When a milestone builds a schema, an endpoint, a Redis key or a container |
| `docs/final-guide.md` | This file | Before the viva |

**Why does the declaration stay as it is?** It describes the finished system, and each phase builds part of it. Every place a phase does something else is one row in a departures table, with its reason. So the target design survives, and "why isn't it as the declaration says?" always has a written answer.

### The tag `ce2`

A **tag** is a fixed name for one commit. A branch moves with every new commit; a tag never moves. An **annotated** tag (`-a`) is stored as an object of its own, with a message, an author and a date.

```powershell
git tag -a ce2 90e0a42 -m "CE-2 evaluation build"
git push origin ce2           # a plain git push doesn't send tags
```

`90e0a42` is CE-2's last commit: the server as M9 left it, plus the viva study guide. The report and slides describe that build, and anyone can go back to it with `git switch --detach ce2`. At the end of this phase, the tag `final` marks the final build the same way.

### Keeping the new phase's files out of Git

[`.gitignore`](../.gitignore) lists the paths Git leaves untracked. F0 adds five rules, each with a comment in the file saying why. They come before the files exist, so none of these files can be committed by accident.

| Rule | What it keeps out | Why |
| --- | --- | --- |
| `client/dist/` | The client's production build, which `npm run build` makes from F4 | It is generated from the source and changes with every build, because the file names carry a hash of their content. Render, Vercel and the Docker image each build their own copy |
| `client/.env`, `client/.env.local` | The client's settings for one laptop, which Vite reads at build time (from F5) | They belong to one machine. `client/.env.example` lists the names instead, as `server/.env.example` does for the server |
| `/.env` | A `.env` file at the root of the repository | The server's settings live in `server/.env`. Docker Compose reads a `.env` in the project folder for its own variables, and other tools write one there, so a root `.env` could only be a stray copy of secrets. The leading slash means the root only |
| `.vercel/` | The Vercel command line's link between this folder and the Vercel project (from F12) | It names one person's project and team, and is no use in anyone else's clone |

One fact about the client's settings matters for the viva. Vite copies the value of every `VITE_*` variable into the JavaScript it builds, and that JavaScript is public. So no `VITE_*` variable may ever hold a secret. The client's two variables are an API path and the socket's address.

To see which rule ignores a path:

```powershell
git check-ignore -v client/dist/index.html client/.env .vercel/project.json
# .gitignore:22:client/dist/   client/dist/index.html
# .gitignore:26:client/.env    client/.env
# .gitignore:33:.vercel/       .vercel/project.json
git check-ignore -v client/.env.example server/.env.example
# prints nothing: both are committed
```

### Where this phase departs from the architecture declaration

The departures fall into four groups. The full list, one row each with its reason, is section 9 of the plan and the review log's "Final phase" table in the declaration.

1. **One process, as in CE-2.** The matching engine stays inside the API process, so there is one `api` container behind Nginx, not two or more replicas, and no Redis Streams, Pub/Sub or leader lock (the separate engine is stretch S1). The tickers, books, recent trades and forming candles stay in the engine's memory. The cached market list leaves the ticker out and adds the live one on every request, so a page never starts with a price 30 seconds old. There is no `/metrics` route (stretch S5). The probes `/health/live` and `/health/ready` come in F8, and `/api/v1/health` stays for Postman and the checks.
2. **The course's tools, and what we already have.** Winston writes the logs, with morgan's access lines through it, instead of pino: Winston and Morgan are the course's loggers. Tailwind isn't used, because the static phase's CSS already matches the designs. The presenters stay plain JavaScript, joined to React by one hook, `usePresenter`, so their tested logic carries over unchanged. There is no `<StrictMode>`, because it would create every presenter twice in development.
3. **Free plans and no extra installs.** The Docker stack runs on plain http://localhost:8080 with no certificate (`HTTPS_ORIGIN=false`). Without `REDIS_URL`, caching, rate limits and idempotency keys use process memory, so `npm run dev` and the checks run on Windows without Docker. `RATE_LIMITS=false` turns the limits off for the checks and Newman. Render's free Key Value instance keeps nothing on disk, and its free web service sleeps after 15 idle minutes.
4. **One install.** One `package.json` at the root still holds the client, the server and the checks. Vite runs with `client/` as its root, and Vercel builds from the repository root.

### How to check F0

```powershell
git tag                              # ce2
git ls-remote --tags origin          # refs/tags/ce2, and refs/tags/ce2^{} at 90e0a42…
git check-ignore -v client/dist/index.html client/.env .vercel/project.json
git status                           # "nothing to commit, working tree clean"
```

`ce2^{}` is the commit an annotated tag points at, so its line shows `90e0a42…`. On GitHub, the tag appears under **Tags** on that commit.

### Be ready to answer

- **What is a Git tag, and how is it different from a branch?** A fixed name for one commit. A branch moves forward with every commit; a tag stays where it was put.
- **Why tag the CE-2 build?** So the build that was evaluated can always be found and run again, whatever the final phase changes.
- **Why ignore `client/dist/` when Render and Vercel serve it?** They build it themselves from the source. A committed build would go stale and fill the history with generated files.
- **Can a `VITE_*` variable hold an API key?** No. Vite writes its value into the public JavaScript, where anyone can read it. Secrets stay on the server.
- **Why plan in priority order?** The date isn't known. Each milestone ends with something that works and can be shown, so stopping early still leaves a complete app.
- **Why keep the declaration and add departure rows instead of rewriting it?** The declaration is the target design. The rows say where, and why, the build differs from it.

## F1. CI on GitHub Actions, with ESLint

F1 makes GitHub test every push. Each commit gets a green tick or a red cross before anyone builds on it, and from F2 Render deploys only commits that are green.

### The words

| Word | Meaning here |
| --- | --- |
| **CI** (continuous integration) | Every change is checked automatically as soon as it is pushed, so a broken one is found within minutes, by the machine, not by a teammate days later |
| **Workflow** | One YAML file in `.github/workflows/`: when it runs and what it does. Ours is [`ci.yml`](../.github/workflows/ci.yml) |
| **Job** | A group of steps that runs on one fresh machine. Jobs run in parallel unless one needs another |
| **Step** | One command (`run:`) or one ready-made action (`uses:`), in order; if a step fails, the job stops there and turns red |
| **Runner** | The machine a job runs on. `ubuntu-latest` is a fresh Linux virtual machine from GitHub, thrown away after the job |
| **Action** | A reusable step: `actions/checkout` fetches the commit, `actions/setup-node` installs Node 22, `actions/cache` keeps folders between runs |

### What the workflow does

```text
push to any branch, or pull request to main
        │
        ├── lint   npm ci → npm run lint                                    (about 1 minute)
        │
        └── test   npm ci → Chromium → check:data → checks → test:api       (the long one)
```

- **When.** `on: push` for every branch, and `pull_request` into `main`. A push of a tag doesn't run it.
- **`concurrency`.** Runs are grouped by branch, and a new push cancels the run still going for the same branch: only the newest commit matters.
- **`permissions: contents: read`.** The workflow can read the code and nothing else.
- **`npm ci`**, not `npm install`. It installs exactly what `package-lock.json` says and fails if `package.json` disagrees with it, so CI tests the same versions every laptop has.
- **`npx playwright install --with-deps chromium`.** The browser the checks drive, and the Linux libraries it needs.
- **Two settings for the `test` job.** `MONGOMS_DOWNLOAD_DIR` puts the MongoDB binary the tests start into a folder the cache keeps (on the laptop it sits in `node_modules/.cache`, which `npm ci` wipes). `TZ: Asia/Kolkata` gives the runner Indian time, because the pages show times in local time and the checks were written here.
- The tests need no secret: each check file and the Postman run start their own server with fresh secrets and a MongoDB in memory, as on the laptop (`scripts/checks/harness.mjs`). Nothing in CI reaches Atlas.

### Why the caches

Every run starts on an empty machine. Without help, each run would download Chromium and a MongoDB binary, several hundred megabytes together. `actions/cache` saves those folders at the end of a green run and restores them at the start of the next, under a **key** made from the hash of `package-lock.json`. When a dependency changes, the key changes and they're downloaded once more. `setup-node`'s `cache: npm` does the same for npm's download cache.

### Why lint is its own job

It finishes in about a minute, so a style mistake shows red long before the ten-minute test job ends. It needs no browser and no database, so it skips both downloads (`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD`, `MONGOMS_DISABLE_POSTINSTALL`). And the two jobs run side by side, on two runners.

### ESLint

**ESLint** reads JavaScript without running it and reports likely mistakes: a variable nobody uses, code that can never run, a name that isn't defined anywhere. [`eslint.config.js`](../eslint.config.js) is a **flat config**: a list of objects, applied in order, each to the files it names.

| Part | What it says |
| --- | --- |
| `ignores` | Not our source: `node_modules`, the vendored client libraries, the build (from F4), screenshots, board images, test output, and `study/` |
| `js.configs.recommended` | ESLint's recommended rules |
| `client/**/*.js` | Browser globals: `window`, `document`, `fetch` |
| `server/`, `scripts/` | Node globals: `process`, `Buffer` |
| The checks, `screenshots.mjs`, `compare.mjs` | Both: they run in Node, but the functions they pass to `page.evaluate()` run in the browser |

**Globals** are names that exist without an import. Telling ESLint which ones exist where is how it can say "`documnet` is not defined".

The first run linted 280 files and found 11 problems in 9 of them. None changed what the app does:

| Found | What we did |
| --- | --- |
| 6 × a name taken out of an object and never used: `const { symbol: _s, ...trade } = t` | Deliberate: it drops a field and keeps the rest. `eslint.config.js` sets `ignoreRestSiblings: true` on `no-unused-vars`, which allows exactly this |
| 3 × an unused name: the constant `RULES` in the admin markets presenter, the table `COUNTRY` in the data maker, the parameter of `order(a)` in the withdraw presenter | Removed |
| 1 × `let next = list` in the order store, overwritten on every path | `let next;` |
| 1 × an error thrown inside `catch` without the error it caught (`preserve-caught-error`) | `new Error(message, { cause: err })` in `store.open()`. The message is the same; the original error now travels with it |

`npm run lint` now reports 0 problems, and the CI job keeps it that way.

### Two messages that told the CE-2 story

Two routes answered with sentences written while the server didn't exist yet: card deposits "need the backend", and adding a market "comes with the backend". They now say what is true:

| Route | Status | Message now |
| --- | --- | --- |
| `POST /wallet/deposits/card` | 503 | Card deposits aren't part of this build. |
| `POST /admin/markets` (a valid new pair) | 409 | Adding a market isn't part of this build. |

No check or Postman test matched the old sentences, so none changed.

### How to check F1

```powershell
npm run lint                         # 0 problems
git push                             # then open the Actions tab on GitHub
```

- The **Actions** tab shows a run for the commit with two jobs, `lint` and `test`, both green. The commit on the repository page gets a green tick, and the README's badge turns green.
- A throwaway branch with one check's expected text changed gets a red run: the failing step is "Behaviour checks", and its log names the check. The branch is then deleted, never merged.

### Be ready to answer

- **What is CI, and why on every push?** Every change is built and tested automatically. Mistakes show within minutes, on the commit that made them, before anyone builds on top.
- **Workflow, job, step, runner?** The file; a group of steps on one machine; one command; the machine.
- **Why `npm ci` and not `npm install`?** It installs exactly the lockfile's versions, from scratch, and fails if the lockfile and `package.json` disagree.
- **Why cache?** Each runner starts empty; the cache saves downloading Chromium and MongoDB on every run. The key changes with the lockfile.
- **Why is lint a separate job?** It is fast and needs nothing else, so it reports in a minute and runs beside the tests.
- **What does a red mark mean for the team?** That commit broke something. Nobody builds on it until it's fixed, and from F2 Render won't deploy it.
- **What does ESLint catch that tests miss?** Code that never runs, so no test reaches it: an unused variable, a typo in a name that only matters on a rare path.
- **Why switch a rule off instead of changing the code?** When the code is deliberate and correct, rewriting it to please a tool only risks a bug. The comment records why.
- **Where do the tests get a database in CI?** From `mongodb-memory-server`: a real MongoDB in memory, started for each check file, thrown away afterwards. CI never touches Atlas.

## F2. Online on Render

F2 prepares the app for **Render**, a cloud platform that runs it at a public https address. The code part is done and pushed. The service itself is created by the owner in Render's dashboard after F5, so the cloud checks at the end of this section are still to come.

### What Render does with a commit

```text
push to main → GitHub Actions: lint, test (and docker, from F3) → all green
      → Render: clone the commit → build: npm ci → start: npm start
      → health check: GET /api/v1/health answers 200 → traffic switches to the new copy
```

The old copy keeps serving until the new one passes its health check, so a deploy doesn't take the site down. A commit whose CI run is red is never deployed: that is `autoDeployTrigger: checksPass`.

### `render.yaml`: the service as a Blueprint

A **Blueprint** is the service described in a file in the repository instead of clicked together in a dashboard (*infrastructure as code*). Render reads [`render.yaml`](../render.yaml) when the owner chooses New, Blueprint.

| Field | Value | Why |
| --- | --- | --- |
| `type`, `runtime`, `plan` | web, node, free | A Node web service on the free plan |
| `region` | singapore | Render's nearest region to the Atlas cluster in Mumbai |
| `buildCommand`, `startCommand` | `npm ci`, `npm start` | Install exactly the lockfile, then start the server without `--watch` |
| `healthCheckPath` | `/api/v1/health` | Render waits for this to answer before sending traffic |
| `autoDeployTrigger` | `checksPass` | Deploy a commit on `main` only after CI passed for it |
| `NODE_ENV=production` | | Error details hidden, the `rt` cookie `Secure`; npm skips the dev dependencies |
| `TRUST_PROXY=1` | | One proxy, Render's load balancer, stands in front |
| `SEED_ON_START=true` | | An empty database is filled with the demo data at start |
| `TZ=Asia/Kolkata` | | The server's calendar is Indian time (see below) |
| `MONGO_URI`, the two JWT secrets | `sync: false` | Typed into the dashboard once; never in the repository |

**Why its own database, `orichal-render`?** The server keeps the data in memory and writes its changes back. Two servers on one database would each overwrite the other's changes, so the laptop keeps `orichal` and Render gets `orichal-render`.

### Behind a proxy: `TRUST_PROXY`

On Render, the browser talks to Render's **load balancer**, which passes the request on. The server then sees the load balancer as the caller, and plain http, because the https ends at the balancer. The balancer says who really asked in two headers: `X-Forwarded-For` (the client's address) and `X-Forwarded-Proto` (`https`).

`app.set('trust proxy', 1)` tells Express to believe exactly one proxy's headers: `req.ip` becomes the client's address (for the session list and the audit log) and `req.secure` becomes true. Trusting more hops than really exist would let anyone fake their address with their own `X-Forwarded-For`, so the laptop keeps `0`.

### `HTTPS_ORIGIN`, and the commit on the health route

- Helmet's `upgrade-insecure-requests` tells the browser to fetch every file over https. That is right on Render and wrong on plain http, such as Docker on http://localhost:8080, where nothing would load. `HTTPS_ORIGIN` decides: unset, it is on in production; Docker sets `false` (F3).
- Render puts the deployed commit in `RENDER_GIT_COMMIT`. `GET /api/v1/health` then shows it as `commit`, so anyone can check which commit is live.

### Why `TZ=Asia/Kolkata`

The admin dashboard's volume chart labels its last 14 days with `lastFourteenDays()` in `handlers/admin.js`, which uses the server's own calendar. Render's servers run on UTC, 5 hours 30 minutes behind India. Between midnight and 5:30 AM Indian time, a UTC server would still be on the previous date, and every label would be one day off. `TZ` sets the time zone the Node process uses, so the server's dates match the laptops'.

### Limits of the free plan

- After 15 minutes without a request the service **spins down**. The next visit shows Render's loading page for about a minute while it starts again, and the market simulator is paused meanwhile.
- The service's disk starts empty after every deploy, restart and spin-down. The data in MongoDB stays: users, balances, orders. Until F13 the collections still in `store.json` (deposits and withdrawals, identity checks, notifications, audit entries) go back to the demo data, and until F12 so do uploaded images.

### How to check F2 (after the owner's steps)

1. On the Render URL: Home, Markets, the demo sign-in with its code, a limit order; the admin, in a private window, sees it in the book.
2. A reload keeps the session; DevTools shows the `rt` cookie `Secure` and `SameSite=Strict`, and the socket on `wss://`.
3. `GET /api/v1/health` shows the pushed commit.
4. The admin dashboard's day labels match the laptop's.
5. After 15 idle minutes the next visit shows Render's loading page, then the app.

What the live site showed when F2 closed:
- Every check passed, the Render parts of F3, F4 and F5 included: the dashboard's days, the build's cache headers, the React shell and its guards.
- After 16 idle minutes, Render's loading page (a 503 reading "SERVICE WAKING UP") showed within 6 s. The app followed at 33 s; the server had started again, as its uptime showed.
- The `rt` cookie came back `Secure` and `SameSite=Strict`, and the socket ran on `wss://`.

### Be ready to answer

- **What does Render do with a commit?** Waits for CI, builds it, starts it, checks its health, then switches traffic to it.
- **Why does the cloud have its own database?** Each server holds the data in memory and writes it back; two on one database would overwrite each other.
- **What is `trust proxy`, and why only 1?** Express believes the forwarding headers of that many proxies. More than really exist, and a client could fake its own address.
- **Why does the free service sleep, and what does that do to the simulator?** Free services stop after 15 idle minutes; the simulator stops with them and starts again on the next visit.
- **Why is no secret in `render.yaml`?** The file is public in the repository. The secrets are marked `sync: false` and typed into Render's dashboard.
- **Why set the time zone?** The dashboard's dates come from the server's calendar; on UTC they'd be a day behind for five and a half hours every night.

## F3. The local stack in Docker Compose

F3 runs the whole app on the laptop in **Docker**: the server and its own MongoDB, started with one command. It needs no Node, no Atlas and, once the images are downloaded, no internet. It is the fallback for the evaluation day if the network fails.

### The words

| Word | Meaning here |
| --- | --- |
| **Image** | A packed, read-only file system with everything a program needs: an operating system's files, Node, our code, `node_modules`. Built from a `Dockerfile` |
| **Container** | An image running: a process with its own file system and network, started from an image and thrown away when removed |
| **Layer** | Each `Dockerfile` instruction adds one layer on top of the last. Docker reuses a layer from its cache while nothing it depends on changed |
| **Volume** | Storage outside the container, kept when the container is removed. The database's files live in one |
| **Compose** | Describes several containers, their volumes and their network in one file, [`docker-compose.yml`](../docker-compose.yml), and starts them together |
| **Healthcheck** | A command Docker runs inside a container every few seconds: success means healthy |

### The image: [`Dockerfile`](../Dockerfile)

```dockerfile
FROM node:22-alpine                      # Node 22 on Alpine Linux, a small base
WORKDIR /app
COPY package.json package-lock.json ./   # the dependencies first ...
RUN npm ci --omit=dev && npm cache clean --force
COPY . .                                 # ... then the code
RUN mkdir -p server/data && chown node:node server/data
USER node                                # not root
ENV NODE_ENV=production PORT=4000
EXPOSE 4000
CMD ["node", "server/src/server.js"]
```

- **Why copy `package*.json` before the code?** The `npm ci` layer depends only on those two files. Change a line of code, and Docker reuses the installed `node_modules` from its cache instead of installing everything again.
- **`npm ci --omit=dev`:** only what the server needs to run. Playwright, Newman, ESLint and the test MongoDB stay out.
- **`USER node`:** the container runs as an ordinary user, so a bug in the app can't change the image's system files. `server/data` belongs to that user, because the server writes `store.json` and the uploaded images there.
- [`.dockerignore`](../.dockerignore) keeps things out of the build: `node_modules` (installed inside, for Linux), `.git`, **`server/.env`** (secrets never go into an image), `server/data`, test output, `study`, `ui_design`.

The image is 288 MB. F4 adds a first stage that builds the client: see [F4](#docker-and-render-build-the-client-too).

### The stack: [`docker-compose.yml`](../docker-compose.yml)

```text
http://localhost:8080 ──▶ api (port 4000) ──▶ mongo:27017 (replica set rs0)
                          volume api-data         volumes mongo-data, mongo-config
```

| Service | What it is |
| --- | --- |
| `mongo` | The official `mongo:8.0` image, started as a one-member **replica set** `rs0`. Its port is published on `127.0.0.1` only, for Compass on this laptop |
| `api` | Our image. It reads the two JWT secrets from `server/.env` (`env_file`), and `environment` overrides the rest: the database `mongodb://mongo:27017/orichal?replicaSet=rs0`, `NODE_ENV=production`, `HTTPS_ORIGIN=false` (plain http, F2), `SEED_ON_START=true`, `PORT=4000`, `TZ=Asia/Kolkata` (F2). Port 4000 inside is 8080 on the laptop |

- **How `api` finds `mongo` (service discovery):** Compose puts both containers on one network, where Docker's DNS answers each service's name with its container's address. So the database host is simply `mongo`.
- **Start order:** `depends_on: mongo: condition: service_healthy`. `api` starts only once MongoDB takes writes, and Compose then reports `api` healthy when `GET /api/v1/health` answers.
- **Volumes:** `mongo-data` holds the database, `api-data` holds `store.json` and the uploaded images. `docker compose down` keeps them; `down -v` deletes them, and the next start seeds afresh.
- `name: orichal` names the project, so the containers are `orichal-mongo-1` and `orichal-api-1` and the volumes `orichal_…`, easy to tell apart from other projects on the same laptop.

### Why a replica set of one

A **replica set** is a group of MongoDB servers holding copies of the same data: one **primary** takes the writes, the others follow. Ours has one member, so it copies nothing, but MongoDB allows **multi-document transactions** only on a replica set, and F13 needs them. Atlas is a replica set too, so the laptop's stack behaves like the cloud.

[`infra/mongo/init-replica.js`](../infra/mongo/init-replica.js) is the healthcheck. The first time, `rs.status()` fails because the set doesn't exist yet, so the script calls `rs.initiate()` with the one member `mongo:27017`. It exits successfully only once this member is the PRIMARY.

**Compass** connects with `mongodb://localhost:27017/?directConnection=true`. `directConnection` tells the driver to talk to that one server, instead of asking it for the set's members: their name, `mongo`, only means something inside Docker's network.

### In CI

A third job, `docker`, runs `docker build .` on every push, so a change that breaks the image turns the commit red. Nothing is pushed to any registry.

### How to check F3

```powershell
docker compose up --build -d --wait     # both services healthy
docker compose ps
docker compose exec mongo mongosh --quiet --eval "rs.status().members.map((m) => m.stateStr)"   # [ 'PRIMARY' ]
docker compose down; docker compose up -d --wait      # the data is still there
docker compose down -v; docker compose up -d --wait   # seeded afresh
```

Then http://localhost:8080 in Chrome or Edge: sign in with the code, place a limit order, see it from the admin's window, reload. With Wi-Fi off, the same.

### Be ready to answer

- **Image or container?** The image is the packed program; a container is the image running. One image can run as many containers.
- **What is a layer, and why is `package*.json` copied first?** Each instruction makes a layer, and Docker reuses a layer until what it depends on changes. Installing the dependencies before copying the code keeps that slow layer cached across code changes.
- **Why `--omit=dev` and `USER node`?** A smaller image without test tools, and a process that isn't root.
- **What is a volume for?** Data that must outlive the container: the database and the uploads. `down` keeps it, `down -v` deletes it.
- **What do the healthchecks and `depends_on` do?** Docker runs each check every few seconds; `api` starts only when `mongo` is healthy, so it never finds the database missing.
- **How does `api` find `mongo`?** By its service name, through Docker's DNS on the stack's network.
- **Why a one-node replica set?** Transactions (F13) need a replica set, and Atlas is one.
- **Why is no secret in `docker-compose.yml`?** The file is in the repository; the secrets come from `server/.env`, which isn't, and `.dockerignore` keeps it out of the image.
- **Does it need the internet?** Only to download the images the first time. After that, everything it uses is on the laptop.

## F4. Vite builds the client

Until F3 the browser loaded the client's source files one by one, as they are in the repository, and Express served them. F4 puts **Vite** in between. In development it serves the source and updates the open page as you edit; for production it **builds** the client into `client/dist`, a small set of optimised files that Express serves. The client's code doesn't change: F5's React needs this tooling first. F4 also records a **markup baseline** before anything changes, so that every React page can be compared with the page it replaces.

### The words

| Word | Meaning here |
| --- | --- |
| **ES modules** | Files that `import` and `export`. Browsers load them natively: each `import` is one more request |
| **Bundler** | A tool that follows the imports from an entry file and joins the modules into a few files. Vite 8's is Rolldown |
| **Build** | Running the bundler for production: `npm run build` writes `client/dist` |
| **Chunk** | One JavaScript file of the build: the entry, one per page, and shared ones |
| **Hashed name** | A file name that includes a fingerprint of the content, such as `index-DNxvBM0C.js`. New content gets a new name |
| **Hot update** (HMR, hot module replacement) | The dev server tells the open page over a WebSocket that a file changed, and the page swaps it in place, without a reload |
| **Proxy** | The dev server passes some paths on to another server and returns its answers as its own |
| **Markup baseline** | An outline of every page's DOM, recorded from the CE-2 client, to compare the React pages with |

### Two ports in development, one in production

```text
npm run dev
  browser ──▶ http://localhost:5173   Vite: index.html, src/ as ES modules, public/
                    │  /api, /health, /socket.io (the proxy, WebSocket too)
                    ▼
              http://localhost:4000   Express: the API and the socket (PORT in server/.env)

npm run build, then npm start (and Docker on 8080, and Render on https)
  browser ──▶ one server: client/dist, the API and the socket
```

`npm run dev` starts both, with [`concurrently`](https://www.npmjs.com/package/concurrently): `dev:api` is `node --watch server/src/server.js`, and `dev:web` is `vite --config client/vite.config.js`. Either can run alone.

**Why the proxy keeps one origin.** The page comes from `localhost:5173`, and so does every API call and the socket: Vite forwards them to 4000. So the browser sees one origin, as in production:
- the `rt` cookie stays first-party, which `SameSite=Strict` needs;
- no CORS is needed;
- the Content-Security-Policy's `'self'` covers the API and the socket.

Without the proxy, a page on 5173 calling 4000 would be cross-origin.

### What Vite does

- **In development** Vite doesn't bundle. It serves `index.html`, then each module when the browser asks for it, and changes only what the browser can't run as it is (F5's JSX). When a module changes, the page swaps it in: a hot update.
- **In a build** it starts from `src/main.jsx` and follows every import: 218 modules become 86 files under `dist/bundle/`, minified, with hashed names. The work is **code-split**:
  - an entry chunk for the start-up;
  - one chunk per page, loaded when its route first opens;
  - shared chunks, such as the Socket.IO client, the QR encoder and the formatters.

  `dist/index.html` gets the entry's `<script>` and `modulepreload` links for the chunks the start-up needs. The whole of `dist` is 890 KB.

### `public/` and imported files

- **`client/public/`** holds `assets/` (fonts, favicon, icons) and `styles/`. Vite copies it into `dist` unchanged, at the same URLs, such as `/styles/base.css` and `/assets/fonts/…`. The stylesheets stay there because `index.html` and each page link to their sheets by URL, and the CSS rules, the checks and the markup all rely on those `<link>`s. `git mv` moved the folders, so their history is kept.
- **Imported files** go into the bundle: everything under `src/`, and two libraries from npm.
  - `socket.io-client` (in [`models/realtime/socket.js`](../client/src/models/realtime/socket.js));
  - `qrcode-generator` (in [`views/components/ui/QrCode.js`](../client/src/views/components/ui/QrCode.js)).
- The copies that used to be committed in `client/assets/vendor` are gone. The version now comes from `package-lock.json`, like every other library, and `npm run vendor` copies only the fonts.
- Both libraries moved to `dependencies` because the client runs them in the browser. `devDependencies` are the tools: Vite, ESLint, Playwright, Newman.

### [`client/vite.config.js`](../client/vite.config.js)

| Setting | Why |
| --- | --- |
| `root`: the `client` folder | `--config client/vite.config.js` works from the repository root |
| `publicDir: 'public'` | Copied as it is, as above |
| `build.outDir: 'dist'` | What the server serves; git-ignored |
| `build.assetsDir: 'bundle'` | The hashed files go under `/bundle/`, so the server can give exactly those a long cache |
| `build.target: 'es2022'` | The start-up awaits at the top level of a module (`await` outside a function), which ES2022 allows |
| `server.port: 5173`, `strictPort` | If 5173 is taken, Vite stops instead of moving to 5174 |
| `server.proxy` | `/api`, `/health` and `/socket.io` (with `ws: true`, for the WebSocket) to `http://localhost:4000` |
| `build.sourcemap: true` | A `.map` beside each bundle file: DevTools on the live site shows the original source files. Turned on when F2 closed; the repository is public, so they show nothing new |
| `plugins: [react()]` | JSX and Fast Refresh for F5. Until React is installed, the dev server warns that it can't pre-bundle it; the build doesn't |

**CSS edits without a reload.** Vite hot-updates only the files in its module graph, and the stylesheets in `public/` aren't in it. So at first a saved CSS edit did nothing until a reload. A small plugin in the config handles this, and runs only in the dev server (`apply: 'serve'`):
1. When a `.css` file under `public/` changes, the plugin sends the page a custom event with that sheet's URL.
2. [`src/main.jsx`](../client/src/main.jsx) listens for it through `import.meta.hot`, which doesn't exist in a build, so the build leaves the code out.
3. It adds a fresh `<link>` for that sheet beside the old one, and removes the old one once the new one has loaded, so the page never shows unstyled.

### Page loaders: `import.meta.glob`

[`routes.js`](../client/src/app/routes.js) used to load a page with ``import(`/src/views/pages/${path}`)``. That path is only known when the code runs, so a bundler can't tell which files to include. `import.meta.glob('/src/views/pages/**/*.js')` is Vite's answer: at build time it lists every matching file and returns an object of loaders, `{ '/src/views/pages/market/HomePage.js': () => import(…) , … }`. `page(path)` looks its loader up, and a wrong path now throws when the routes are built, at start-up, instead of on the first visit. Each page is still its own chunk, loaded when its route opens.

### The server serves the build

[`app.js`](../server/src/app.js), with `PORT` now 4000 by default:
- When `client/dist/index.html` exists and `SERVE_CLIENT` isn't `false` (checked once, at start-up), it serves `client/dist`. Any other path without a file falls back to `index.html`, so a link straight to a page works.
- Otherwise it serves the API only, and `/` answers with one line: run `npm run build`, or `npm run dev`.
- **Cache headers.** Files under `/bundle/` get `public, max-age=31536000, immutable`: the browser may keep them for a year without asking, because a hashed name never gets new content. Everything else gets `no-cache`: the browser asks first, and the server answers 304 if nothing changed. `index.html` must be `no-cache`, because it names the current bundle files; after a deploy, the browser fetches the new `index.html`, which names the new files.
- The source folder, `client/src`, is no longer served at all.

### The checks run against the build

`npm run checks` builds the client first, which takes a few seconds, then tests `client/dist`; `-- --no-build` tests the build already there. `shots`, `compare` and `markup` build only when there is no build. [`harness.mjs`](../scripts/checks/harness.mjs) has `buildClient()` and `ensureBuild()`.

**Why the build and not the dev server?** The build is what Docker and Render serve: bundled, split, minified, with hashed names and cache headers. A mistake that shows only there, such as a page the glob misses or a chunk that doesn't load, would pass against the dev server and fail in production. And each check file still needs only its own server and its own in-memory MongoDB, with no Vite running.

Ten check files used to import client modules inside the page, with ``import('/src/models/…')``: to sign out, read a balance, or place an order to set up a test. In the build those paths don't exist. The checks now do the same through the API, from the page and with its session: `asPage(method, path, body)` gets an access token through the refresh cookie and calls `/api/v1`, and `signOutPage()` signs out. The assertions are the same, and there are still 591.

### The markup baseline: `npm run markup`

[`scripts/markup.mjs`](../scripts/markup.mjs) opens every route of `routes.js` at 1440 px on fresh demo data, with a sample for each parameter (`BTC-USDT`, `BTC`, `terms`, the demo user's id). It signs in as the route needs (the demo trader or the admin) and waits until nothing is loading. Then it writes an outline of the page to `scripts/data/markup-baseline/<route>.json`. The outline holds:
- each element's tag, classes, role, `for`, `aria-*` attributes, input type and link path;
- the text, with digits and ids masked, so a live price never counts as a difference;
- one row for each run of identical siblings, so a list of 9 rows matches a list of 12;
- the page's title.

`npm run markup -- --compare` prints each difference by route, and exits 1 when there is any. The baseline was recorded from the CE-2 client and committed on its own. From F5 to F11 each React page must match it: same tags, classes, roles and text, so the CSS and the checks keep working.

### Docker and Render build the client too

[`Dockerfile`](../Dockerfile) now has **two stages**:
1. `build` installs every dependency, Vite included, and runs `npm run build`.
2. The final image is F3's (production dependencies only, `USER node`) plus `COPY --from=build /app/client/dist client/dist`.

Vite, ESLint and Playwright never reach the final image: 297 MB, against 288 MB in F3. Two variables keep the build stage's install from downloading what it won't use: `MONGOMS_DISABLE_POSTINSTALL=1` (no test MongoDB) and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` (no browsers). Render's build command is `npm ci --include=dev && npm run build`, with the same two variables. The Blueprint sets `NODE_ENV=production`, which applies during Render's build too, and under it a plain `npm ci` would skip Vite.

### How to check F4

```powershell
npm run build                      # dist/, no warnings
npm run checks -- --no-build       # 591 against the build
npm run markup -- --compare        # 34 routes, 0 with differences
npm run dev                        # then http://localhost:5173
npm run build; npm start           # then http://localhost:4000
docker compose up --build -d --wait   # then http://localhost:8080
```

On http://localhost:5173, the Network tab in the browser's DevTools shows the `/src/…` modules one by one and a WebSocket to `/socket.io`. Change a colour in `client/public/styles/pages/trade.css` and save: the open trade page changes, without a reload. On 4000 or 8080 there are only a few `/bundle/…` files, and each answers with `Cache-Control: public, max-age=31536000, immutable`.

### Be ready to answer

- **What does Vite do in development, and in a build?** In development it serves the source as native ES modules and swaps changed files into the open page (a hot update). In a build it bundles, minifies, splits the code into chunks and gives the files hashed names, into `client/dist`.
- **What is code splitting here?** One chunk per page, loaded when its route first opens, plus shared chunks, so the first page doesn't download the other 32.
- **Why hashed names, and why may those files be cached for a year while `index.html` may not?** A hashed name changes whenever the content does, so a cached copy can never be stale. `index.html` keeps its name and says which bundle files are current, so the browser must check it every time.
- **Why the proxy?** It keeps one origin in development, as in production: a first-party cookie, no CORS, and a CSP of `'self'`.
- **What goes in `public/`, and what gets imported?** `public/` is copied as it is, at fixed URLs: our stylesheets, fonts and icons. Imported files are bundled and hashed: our modules and the npm libraries.
- **Why `import.meta.glob`?** A bundler can't follow an `import()` whose path is built at run time. The glob lists the page files at build time, and each page stays a lazy chunk.
- **Why do the checks test the build?** It is what gets deployed, and some mistakes show only in a build.
- **Why two stages in the Dockerfile?** Building needs the dev dependencies and running doesn't: the final image takes only the result.
- **Why `--include=dev` on Render?** With `NODE_ENV=production`, `npm ci` skips the dev dependencies, and Vite is one of them.
- **Why did `socket.io-client` move to `dependencies`?** The client runs it in the browser; it isn't a tool.
- **What is the markup baseline for?** It proves that a React page builds the same DOM as the page it replaces.
- **Why ports 5173 and 4000?** 5173 is Vite's usual port and stays the address you open. The API moved to 4000, behind the proxy, and Docker and Render serve everything from one port.

## F5. The React shell

F5 hands the **shell** to React 19: the router, the five layouts, the navigation, the guards, the toasts and the session. The 33 pages don't change yet. Each one runs as it is inside a React component, `LegacyPage`, until a later milestone converts it (F6, F9, F10, F11). This is the **strangler** pattern: the new code grows around the old and replaces it piece by piece, and the app works at every step. The proof that nothing changed for the user is the markup comparison from F4: every route builds the same DOM as before, 0 differences, and the 591 checks pass.

### The words

| Word | Meaning here |
| --- | --- |
| **Component** | A function that takes props and returns JSX: what to show. `AppHeader({ vm, actions })` |
| **JSX** | HTML-like syntax in JavaScript. The build turns `<p className="t-muted">{body}</p>` into `jsx('p', { className: 't-muted', children: body })`, much as our views called `h('p', { class: 't-muted' }, body)` |
| **Props** | A component's inputs, passed like attributes: `<Brand href="/" onInk />` |
| **Hook** | A function starting with `use` that gives a component state or effects: `useState`, `useEffect`, `useContext`, and our own `usePresenter`, `useSession` |
| **Reconciliation** | After a render, React compares the new JSX tree with the last one and changes only the DOM nodes that differ. Our old `render()` in `dom.js` did the same job by comparing real DOM trees |
| **Context** | A value that a provider gives every component below it, without passing it through each level's props |
| **Nested routes** | Routes inside routes: a parent renders `<Outlet />`, where its matching child appears |
| **Strangler migration** | Replacing a system piece by piece while it keeps running |

### What React renders now

```text
main.jsx      restoreSession(), then createRoot(#app).render(<App />)
└── App                      SessionProvider, RouterProvider, the toasts (portal into #toasts)
    └── Root                 links, app:navigate, title, scroll, focus
        └── PublicLayout     (or Trade, Account, Admin, Auth): header, <main>, footer
            └── ProtectedRoute   (or GuestRoute, AdminRoute; none for public pages)
                └── Page(/wallet)
                    └── LegacyPage   mounts WalletPage.js, the old page module, into <main>
```

React DevTools shows this tree on any page of `npm run dev`.

### Presenters stay; `usePresenter` connects them

The presenters (over 6,000 lines of tested logic) don't change and don't import React. Each is a plain factory: `createNavbarPresenter()` returns `{ vm, actions, subscribe, dispose }`. One hook, [`presenters/shared/usePresenter.js`](../client/src/presenters/shared/usePresenter.js), connects a presenter to a component:

```jsx
const { vm, actions } = usePresenter(createNavbarPresenter);       // a layout
const { vm, actions } = usePresenter(createTradePresenter, [symbol]); // a page, from F6
```

1. `useMemo` makes the presenter once for each value of the dependencies, and React keeps it across renders.
2. `useEffect` subscribes to it. Each `changed()` calls a `useState` setter, a counter, so React renders the component again and reads the new `vm`.
3. The effect's cleanup disposes the presenter when the component unmounts or the dependencies change.

So **MVP holds**: the view (the component) gets `vm` and `actions`, calls the actions, and never touches a model. A detail worth knowing: the effect runs only after the browser has painted, so a change made in between would be lost. `track()` listens from the moment the presenter exists, and redraws once if it missed something.

### The stores on Zustand

[`models/stores/createStore.js`](../client/src/models/stores/createStore.js) now wraps **Zustand**'s vanilla store, which works without React. The interface is the same as before, so no store and no presenter changed:
- `get()` returns the current state;
- `set({ ... })` merges a patch;
- `set((s) => ...)` replaces the state with what the updater returns;
- `subscribe(fn)` calls `fn` after each change.

### The Auth Context: `SessionContext`

[`app/SessionContext.jsx`](../client/src/app/SessionContext.jsx): `SessionProvider` reads the session store with `useSyncExternalStore`, React's hook for subscribing to a store outside React. It provides `{ status, user, isAdmin, logout }`, and any component reads it with `useSession()`.

**Context against prop drilling.** The guards and the layouts sit at different depths of the tree. Without context, `App` would have to pass the session down through every level as props, including through components that don't use it. Context hands it to whoever asks.

The tokens never pass through the context: the access token stays in `http.js` memory, and the refresh token in the `httpOnly` cookie, as in CE-2.

### The router: nested routes from `routes.js`

[`app/router.jsx`](../client/src/app/router.jsx) builds React Router 7's `createBrowserRouter` from the rows of [`routes.js`](../client/src/app/routes.js), which stays plain data. The nesting:
- **`Root`**;
- under it, the `/account` redirect (`<Navigate to="/account/profile" replace />`) and one **layout route** per layout. Each layout renders `<Outlet />` inside its `<main>`;
- under a layout, the public pages, and one **guard route** for each kind of access: `GuestRoute`, `ProtectedRoute`, `AdminRoute`. Each guard also renders `<Outlet />`;
- under a guard, its pages.

Because the layout is the parent, it **stays mounted** while the pages under it change. The header isn't rebuilt between `/markets` and `/wallet`.

Each page route is **lazy**: `lazy()` loads the page's module and its style sheets the first time the route opens, before the page shows. In the build each page is its own chunk.

**`useParams`**: inside a route, `useParams()` returns the address's parameters, such as `{ symbol: 'BTC-USDT' }` on `/trade/BTC-USDT`. `LegacyPage` passes them to the old page as `ctx.params`.

**Errors**: every page route has `errorElement: <RouteError />`, which shows `PageError` in the layout with "Try again".
- If the module didn't load, "Try again" reloads the document. React Router remembers a failed load, and after a deploy the reload also brings the new `index.html`.
- If the page threw an error, "Try again" opens the address again.

### The guards

| Guard | Signed out | Signed in |
| --- | --- | --- |
| `GuestRoute` (log in, create an account) | the page | `<Navigate to="/markets" replace />` |
| `ProtectedRoute` (wallet, orders, account) | `<Navigate to="/login?next=…" replace />` | the page |
| `AdminRoute` (admin pages) | to the login, with `next=` | an admin gets the page; a trader goes to `/markets`, with the toast "That page is for admins only." |

`replace` swaps the history entry, so Back doesn't return to a page that only redirects. `next=` brings the user back after the login.

A guard decides **when the page is entered** ([`useArrival`](../client/src/app/guards/useArrival.js)), as the old router did, not again whenever the session changes. The order of events matters:
- **After a login**, the login presenter sends the user to the `next=` address. A `GuestRoute` that reacted at once would send them to `/markets` first.
- **After a logout** from the header on `/wallet`, the old router first closed the page (towards the login), then the navbar's own `navigate('/')` won. `router.jsx` keeps that order: it closes a page that needs a user inside the session store's change, before the navbar goes on.

The same listener closes `/orders` when you log out **in another tab**: the session store tells other tabs through a `BroadcastChannel`.

### Root

[`app/Root.jsx`](../client/src/app/Root.jsx) keeps what the old router did around every page:
- **Link clicks.** The views write plain `<a href>`, so one listener on the document catches same-origin link clicks and navigates without loading the document again.
- **`app:navigate`.** Presenters fire an `app:navigate` event ([`navigation.js`](../client/src/presenters/shared/navigation.js)), so they never import the router.
- **Title, scroll and focus.** Once a page has drawn, it calls `pageShown()` from [`ShellContext`](../client/src/views/ShellContext.js). A `useEffect` in Root then sets the title to "Page · Orichal". After a navigation, though not on the first load, it scrolls to the top and puts focus on the page's `h1`, so a screen reader announces the new page.

A `?tab=` change that the page handles itself keeps the focus on the tab.

### `LegacyPage`: old pages inside React

[`views/LegacyPage.jsx`](../client/src/views/LegacyPage.jsx) calls the old page module's `mount(outlet, ctx, layoutApi)` in a `useLayoutEffect`, which runs before the browser paints. The page draws into the layout's `<main>` itself; a wrapper `div` would have shown in the markup comparison and broken the trade page's flex layout. React renders nothing else inside that `<main>`, so React and the old page never touch the same nodes.

On each navigation:
- **another route** is another component, so React unmounts this one, and the page with it;
- **the same route with new parameters** mounts the page again;
- **only a new query**, such as `?tab=history`, goes to the page's `update(ctx)` when it has one.

`layoutApi` gives the old pages what they drew into in the old layouts: the admin `topbar()`, the sign-in `aside`, and the trade page's `headerCenter()`.

One detail cost a debugging round. React attaches a parent's ref after its children's effects have run, so at first `LegacyPage` found the layout's `<main>` still `null`. The layouts now keep `<main>` in state through a callback ref (`ref={setMain}`), and render the page only once it exists. React does that second render at once, before painting.

### The components in JSX

The 5 layouts, the 8 navigation components, `Toaster`, `PageStates`, `Icon` and `Popover` are now `.jsx` files beside their old `.js` versions. The old versions stay until F11, for the pages that still import them.

The markup is the same tag for tag:
- `class` becomes `className` and `tabindex` becomes `tabIndex`;
- lists get keys from ids, never from indexes;
- text that was one string stays one expression, such as ``{`We sent a link to ${banner.email}.`}``, because the markup outline joins a node's text pieces with spaces.

The toasts render into `#toasts`, outside `#app`, through a **portal** (`createPortal`), so a page change never touches them.

### Why no StrictMode, and why `useTransitions={false}`

- **No `<StrictMode>`.** In development, StrictMode renders every component twice and runs every effect twice to expose impure code. A presenter starts loading and subscribing when it is made, so StrictMode would make two of each.
- **`useTransitions={false}`** on `RouterProvider`: the router renders its updates at once, as the old router drew a page at once. React can otherwise abandon a half-done render, and a presenter made in an abandoned render would never be disposed.

### ESLint for React

Three plugins check the React files:
- **`eslint-plugin-react-hooks`** checks the rules of hooks (hooks only at the top level of a component, and complete dependency lists), plus the React Compiler's checks: no ref read during render, no state set directly in an effect, and pure renders;
- **`eslint-plugin-react-refresh`** checks that a file exports only components, so Fast Refresh can swap it in place;
- ESLint 10 itself counts a component used in JSX as a use of its import.

### How to check F5

```powershell
npm run build
npm run checks -- --no-build        # 591
npm run markup -- --compare         # 34 routes, 0 differences
npm run dev                         # then http://localhost:5173
```

With `npm run dev`, React DevTools' Components tab shows App, RouterProvider, Root, PublicLayout and LegacyPage. Change some text in `client/src/views/layouts/PublicLayout.jsx` and save: the page updates without reloading, and you stay signed in. In the browser:
- `/wallet` signed out goes to `/login?next=%2Fwallet`;
- `/admin` as the demo trader goes to `/markets` with the toast;
- Back and Forward move between pages without reloading.

### Be ready to answer

- **What does JSX compile to?** Calls to `jsx(type, props)` that build a description of the elements, much as our views called `h(tag, props, ...children)` to build real elements.
- **What does reconciliation do, and how is it like our `render()`?** Both compare the new tree with the current one and change only what differs, so focus, the caret and scroll positions survive an update. React compares its element trees; `dom.js` compared DOM trees.
- **What are nested routes, and what is `<Outlet />`?** Routes inside routes: the parent's component stays mounted and renders the matching child where it puts `<Outlet />`. Our layouts and guards are parent routes.
- **How does a page get its URL parameters?** With `useParams()`, for example `{ symbol }` on `/trade/:symbol`.
- **How do the guards work?** A guard route checks the session from `useSession()` when a page is entered and either renders `<Outlet />` or redirects with `<Navigate replace />`. `ProtectedRoute` keeps `next=`; `AdminRoute` also shows a toast.
- **Why Context?** The session is needed at several depths. Context gives it to the components that ask, without passing it through every level (prop drilling).
- **How does `usePresenter` keep MVP?** The presenter stays plain JavaScript holding the state and the logic. The hook only creates it, subscribes, re-renders on `changed()` and disposes it. The component receives `vm` and `actions` and nothing else.
- **Why no StrictMode?** It would create each presenter twice in development, and each one loads and subscribes on creation.
- **What is the strangler migration, and why use it?** React took over the shell first, while the old pages ran inside `LegacyPage`. At every step the app worked and the 591 checks passed, instead of one big switch at the end.
- **Why does `LegacyPage` draw into `<main>` and not into its own `div`?** An extra element would change the DOM the CSS and the checks expect (`.trade-page` must be the flex child of `<main>`).
- **What does Zustand do here?** It is the store under `createStore.js`, with the same `get`, `set` and `subscribe` as before, so nothing else had to change.

## F6. React pages: sign-in, home, markets and information

F6 converts the first pages, the ones anyone can open: Log in, Create an account, the Google callback, Home, Markets, Fees, the legal pages, the "isn't built yet" page and Not found. Each page is now a React component; the presenters are the same files as before.

### First, checks for the old pages

Home and Markets had no check file. Before converting them, [`home.check.mjs`](../scripts/checks/home.check.mjs) (24 checks) and [`markets.check.mjs`](../scripts/checks/markets.check.mjs) (29) were written against the **old** pages and committed passing ("Check the home and markets pages").
- **Home:** the pitch and its links, the live ladder with the sample order marked as yours, the ticker strip, the movers, and the banner only visitors see.
- **Markets:** the rows and their links to Trade, the tabs and their counts, the search, the three-way sort, and the watchlist stars.

The converted pages then had to pass the same checks. That is how you know the conversion didn't change what the page does.

### What a React page looks like

```jsx
export const styles = ['/styles/pages/markets.css'];   // loaded before the page shows
export const title = () => 'Markets';                  // "Markets · Orichal"

export default function MarketsPage() {
  const { vm, actions } = usePresenter(createMarketsPresenter);
  return (
    <div className="container page markets-page">
      …
      <SearchInput id="market-search" value={vm.query} onInput={actions.setQuery} … />
      <MarketTable vm={vm} actions={actions} />
    </div>
  );
}
```

- **The default export is the page.** The router sees it and runs the module in [`ReactPage`](../client/src/views/ReactPage.jsx); a module without one is an old page, run by `LegacyPage`.
- **`ReactPage` keys the page by its path,** so `/legal/terms` → `/legal/privacy` mounts a fresh page with a fresh presenter. It tells Root when the page has drawn, for the title, the scroll and the focus.
- **A presenter with options gets a small adapter,** such as `const loginFor = (next) => createLoginPresenter({ next })`, used as `usePresenter(loginFor, [next])`. The dependencies must be plain values: an object written inline is a new object on every render, which would make a new presenter on every render.

### Controlled forms

```jsx
<input id="login-email" value={vm.email} onChange={(e) => actions.setEmail(e.target.value)} />
```

- **Controlled:** the input shows `vm.email`, the presenter's value, and every change goes to an action. The presenter is the one place the value lives: it validates the value and clears its error.
- **Uncontrolled** would mean the DOM keeps the value and the code reads it when needed, through a ref or `FormData`.
- **`onChange` fires on every key.** React's `onChange` is the browser's `input` event, not `change` (which waits for the field to lose focus). So the value in the vm is never behind what is on the screen.
- **Submitting:** `<form noValidate onSubmit={(ev) => { ev.preventDefault(); actions.submit(); }}>`. `preventDefault` stops the browser's own submit, which would load a new page. `noValidate` leaves the checks to the presenter, so the messages are ours.
- **Errors beside their fields:** each field draws `vm.errors.email` under itself, as `<p id="login-email-error">`. The input points to it with `aria-describedby` and has `aria-invalid="true"`, so a screen reader reads the error with the field. A server's answer, such as a wrong password, shows at the top of the form instead.
- **The code step is conditional rendering:** `{vm.step === 'code' ? <TwoFactorPrompt …/> : <LoginForm …/>}`. When the prompt appears, an effect puts the caret in the code. "Use a different account" sends the caret back to the password.

### Lists and keys

Every list is keyed by what identifies its item:
- markets by symbol;
- ladder rows by price;
- features by their number;
- legal paragraphs by their text.

A key tells React which item is which when the list changes: with keys, a sort moves the rows instead of rewriting them. Fixed slots, such as the six code boxes and the four strength bars, get names rather than their index, as `CLAUDE.md` asks.

**What an index key breaks:** with `key={i}`, sorting the markets would tell React that row 0 is still row 0. React would keep row 0's DOM, and rewrite its contents with another market. Anything attached to that element, such as focus on its star button or an animation, would stay with the wrong market.

### The sign-in pages' aside: the outlet context

The brand panel on the left of AuthLayout belongs to the layout, but its words depend on the page: the facts on Log in, "One more step" on the code step, "10,000 USDT" on Register. AuthLayout passes its aside element to the page through React Router's **outlet context**:

```jsx
// AuthLayout
<Outlet context={{ aside }} />
// LoginPage
const { aside } = useOutletContext();
return <>{…}{createPortal(<LoginAside facts={vm.facts} />, aside)}</>;
```

- `createPortal` renders the panel into that element, outside the page's own DOM, while it stays part of the page's React tree.
- The guard routes between the layout and the page pass the context on (`<Outlet context={useOutletContext()} />`).
- The outlet context replaces the old pages' `layoutApi.aside`.

### `cx`, and what stays

- [`views/cx.js`](../client/src/views/cx.js) joins class names, as `dom.js`'s `cx` did: `cx('tab', { current: t.current })`. The React views use it, so nothing new depends on `dom.js`, which goes in F11.
- The old `.js` pages and components stay until F11, for the pages that aren't converted yet. The Home hero's ladder already uses the React `OrderBook`, which F10 reuses for the trade page.

### How to check F6

```powershell
npm run checks -- auth oauth-callback security fees legal not-found home markets
npm run markup -- --compare
```

By hand, at `/login`:
- submit the empty form: each error shows under its field;
- a wrong password: the message at the top, and the password field emptied;
- `demo@orichal.app` with the right password: the code step, with the caret in the code. Letters typed into the code are dropped.

At `/register`: every field's error, and the strength meter as you type.

### Be ready to answer

- **Controlled or uncontrolled?** A controlled input's value comes from state (here the presenter's vm) and changes only through `onChange`. An uncontrolled one keeps its own value in the DOM, read through a ref or `FormData`. Ours are controlled, so the presenter can check and clear the value as it is typed.
- **Why does React's `onChange` fire on every key?** It is the browser's `input` event under React's name, so state follows the field keystroke by keystroke.
- **Why `preventDefault` in `onSubmit`?** Without it the browser submits the form itself and loads a new page.
- **How does the code step appear?** Conditional rendering on `vm.step`: the presenter changes the step, and React renders the other component.
- **What do keys do, and what do index keys break?** They tell React which item is which between renders. Index keys follow positions, not items, so after a sort or an insert React updates the wrong elements, and their focus and state go with them.
- **How does a sign-in reach the token?** The form's `submit` calls the presenter, which posts to `/api/v1/auth/login`, and the 2FA code if needed. The server answers with the access token and sets the `rt` refresh cookie (`HttpOnly`). `startUser` keeps the access token in memory (`http.js`), and the session store's change re-renders whatever reads `useSession()`.
- **How does the Log in page fill the layout's left panel?** Through the outlet context: AuthLayout gives the page its aside element, and the page renders into it with `createPortal`.

## F7. Redis: cache, rate limits and idempotency keys

F7 gives the server a **Redis** store for three jobs: a cache for the market and asset lists, the counters behind the rate limits, and the idempotency keys that make a retried order safe. Redis is optional:
- with `REDIS_URL` set (Docker, Render, one CI step), the three jobs use Redis;
- without it (the laptop's `npm run dev`, the checks), each falls back to the server's memory, so nothing on the laptop needs Docker.

### The words

| Word | Meaning here |
| --- | --- |
| **Redis** | An in-memory key-value store: very fast reads and writes, keys that can expire on their own (a TTL), and atomic commands such as "set this key only if it doesn't exist" |
| **TTL** | Time to live: after so many seconds Redis deletes the key by itself |
| **Cache-aside** | The code asks the cache first; on a miss it reads the source, then stores a copy in the cache |
| **Invalidation** | Deleting a cached copy when the source changes, so the next read is fresh |
| **Rate limit** | At most N requests in a period for one IP, user or email; over it, `429 Too Many Requests` |
| **Idempotency key** | A unique id the client sends with a request it may retry, so the server can recognise the retry |
| **Valkey** | An open-source fork of Redis, made when Redis changed its licence in 2024. It speaks the same protocol, so ioredis can't tell the difference. Render's Key Value service is built on it |

### One client: [`lib/redis.js`](../server/src/lib/redis.js)

`connectRedis()` makes one ioredis client when `REDIS_URL` is set. The settings that matter:

| Setting | What it does |
| --- | --- |
| `enableOfflineQueue: false` | While Redis is down, a command fails at once instead of waiting in a queue, so a request is never held up by Redis |
| `retryStrategy` | Tries to connect again after 0.5 s, 1 s, 1.5 s, and then every 5 s, for as long as it takes |
| `keyPrefix` (`REDIS_PREFIX`) | Puts a prefix on every key, so the checks' servers can share one Redis without reading each other's keys |

- The log says "Redis is up" or "Redis is down: ECONNREFUSED" once per change, never the URL.
- `/api/v1/health` adds `redis: up | down | off`.
- `server.js` waits up to 3 s for Redis at start-up, then starts with it or without it.

### The cache: [`model/cache.js`](../server/src/model/cache.js)

```js
const { value, hit } = await cached('cache:markets', 30, () => /* read the markets */);
```

- **Cache-aside:** read the key. On a hit, return the copy. On a miss, call `load()`, store the result with `SET … EX 30` (30 s), and return it. The handler returns `cache: 'HIT'` or `'MISS'`, and the adapter sets the `X-Cache` header: handlers never touch Express.
- **What is cached:**
  - `GET /assets`: `cache:assets` for 300 s.
  - `GET /markets`: `cache:markets` for 30 s, holding each market's rules and status. The live ticker is added to every answer, so no price is ever 30 s old.
- **Invalidation:** an admin's market change (`PATCH /admin/markets/:symbol`), the demo reset and every start-up delete both keys, so the next read is a miss with fresh data.
- **When Redis fails:** an error counts as a miss. The request reads the source and still answers.

**Cache-aside, write-through, write-behind:**
- *Cache-aside* (ours): the code fills the cache on a miss, and the cache only ever holds copies. Simple, and the cache can disappear without losing anything.
- *Write-through:* every write goes to the cache and to the database together. Reads are always fresh, but every write pays twice.
- *Write-behind:* writes go to the cache first, and the cache writes to the database later. Fast writes, but a crash can lose them.

### Rate limits: [`middleware/rateLimit.js`](../server/src/middleware/rateLimit.js)

| Rule | Limit | Counted for |
| --- | --- | --- |
| `POST /auth/login` | 5 a minute | each IP and email together |
| `POST /auth/login/2fa` | 5 a minute | each login ticket |
| `POST /auth/register` | 10 an hour | each IP |
| `POST /orders`, `DELETE /orders` | 10 a second | each user, placing and cancelling together |
| `POST /wallet/deposits` | 5 a minute | each user |
| anything else | 120 a minute, or 600 when nobody is signed in | each user, or each IP |

- **How a limit refuses:** over a limit, the request gets `429 RATE_LIMITED` (through `ApiError`), and `Retry-After` says how many seconds to wait.
- **Fixed windows:** `rate-limiter-flexible` counts with fixed windows. The first request starts a window as long as the rule's period, the key `rl:{rule}:{id}` counts the requests in it, and the key expires when the window ends.
- **Why Redis:** with two or more API instances behind a load balancer, counters in each process's memory would let a client make N requests per instance. In Redis, every instance increments the same counter.
- **The insurance limiter:** if Redis fails, an in-memory limiter counts instead, so the limits still hold, per process, until Redis is back.
- **Switching them off:** `RATE_LIMITS=false` turns them off. The checks and Newman set it, because they sign in and trade faster than any person; `rate-limits.check.mjs` turns them on to test them.

### Idempotency keys: [`model/idempotency.js`](../server/src/model/idempotency.js)

A phone on a train sends "buy 0.001 BTC", and the answer is lost on the way back. The app sends the request again. Without a key, the user would own two orders. With the same `Idempotency-Key` on both:

1. The first request **claims** `idem:{userId}:{key}` with `SET key running EX 60 NX`. `NX` sets the key only if it doesn't exist, in one atomic step. So of two requests with one key, however close together and on whichever instance, exactly one wins.
2. When it is done, the server stores its answer, the status and the body, for 24 h.
3. A retry finds the stored answer and gets it back word for word. No second order is made.
4. A retry while the first is still running gets `409 CONFLICT`: try again in a moment.
5. A request that fails gives its key back, so a retry runs it again.

- **Where it applies:** the adapter does this for `POST /orders`, `POST /wallet/deposits` and `POST /wallet/withdrawals`. The keys used to live in the JSON store; now they're in Redis, or in memory without it.
- **Why the "running" mark lasts only 60 s:** a request cut off by a crash doesn't block its key for a day.

### Docker, CI and Render

- **Docker:** a `redis` service (`redis:7-alpine`) runs with [`infra/redis/redis.conf`](../infra/redis/redis.conf):
  - `appendonly yes`: every write also goes to a file, so a restart keeps the keys;
  - `maxmemory 64mb` with `volatile-lru`: when full, Redis drops the least recently used key that has a TTL.

  It has a volume and a `redis-cli ping` healthcheck. `api` waits for it and gets `REDIS_URL=redis://redis:6379`.
- **CI:** the test job starts a Redis service. One more step runs `rate-limits` and `api` with `REDIS_URL` set, so the Redis path is tested on every push, not only the memory path.
- **Render:** the owner made a free Key Value instance (`orichal-redis`, Singapore) and put its internal URL in `REDIS_URL`. A free instance keeps its data in memory only, so a restart empties it, and that costs nothing here:
  - the caches fill again on the next miss;
  - the counters start fresh windows;
  - an idempotency key only needs to outlive a retry, which comes within seconds.
- **The demo collection:** [`docs/postman/rate-limits.postman_collection.json`](postman/rate-limits.postman_collection.json) shows the three in Postman: `X-Cache: HIT` on the second read, a login refused with 429 on the sixth try, and an order sent twice with one key.

### How to check F7

```powershell
npm run checks -- rate-limits                          # in memory: 20 checks
docker compose up --build -d --wait
curl.exe -i http://localhost:8080/api/v1/markets        # X-Cache: MISS
curl.exe -i http://localhost:8080/api/v1/markets        # X-Cache: HIT
docker compose exec redis redis-cli --scan             # cache:markets, rl:…, idem:…
docker compose exec redis redis-cli ttl cache:markets  # at most 30
docker compose stop redis                              # the app goes on; health: redis down
docker compose start redis
```

### Be ready to answer

- **Cache-aside, write-through, write-behind?** Cache-aside fills the cache on a miss and only ever holds copies. Write-through writes the cache and the database together. Write-behind writes the cache first and the database later. Ours is cache-aside, so losing the cache loses nothing.
- **How does a cached copy stay right?** Each key has a TTL (30 s, 300 s), and every admin change deletes both keys, so the next read is fresh.
- **Why not cache the ticker?** It changes several times a second. A 30-second copy would show an old price, so the live ticker is added to every answer.
- **Why keep the counters in Redis?** With several API instances, counters in each process would multiply the limit by the number of instances. Redis is one counter all of them share.
- **What is a fixed window, and what is the insurance limiter?** The first request starts a window as long as the rule's period, and the count resets when it ends. If Redis fails, the insurance limiter counts in memory instead.
- **How does an idempotency key stop a double order?** The first request claims `idem:{userId}:{key}` with `SET NX`, which only one request can win. It then stores its answer, and a retry gets that answer back instead of placing a second order.
- **What is Valkey, and what does a free Key Value instance lose on a restart?** Valkey is the open-source fork of Redis that Render's Key Value runs. A free instance holds its data in memory, so a restart loses the caches, the counters and the keys. All three rebuild themselves or only matter for seconds.

## F8. Logging, health probes and the Nginx gateway

F8 makes the server observable and puts a gateway in front of the local stack:
- **structured logs** through Winston, with one id that follows a request from the browser to the log;
- **health probes** that say whether the API can serve;
- **Nginx** in front of the API in Docker, as the declaration's gateway.

### The words

| Word | Meaning here |
| --- | --- |
| **Structured log** | One JSON object per line, with named fields, instead of free text |
| **Log level** | How serious a line is: `error`, `warn`, `info`, `http`, `verbose`, `debug`. `LOG_LEVEL` keeps that level and the ones above it |
| **Request id** | A unique id for one request, sent back in `X-Request-Id` and written on every log line about it |
| **Liveness** | "Is the process alive?" If not, restart it |
| **Readiness** | "Can it serve now?" If not, send it no traffic, but restarting won't help |
| **Reverse proxy** | A server that receives the clients' requests and passes them on to the servers behind it |
| **Gateway** | The one way in: here, Nginx serves the client and routes `/api/`, `/socket.io/` and `/health/` |

### Winston: [`lib/logger.js`](../server/src/lib/logger.js)

Every line the server writes goes through one Winston logger; `server/src` has no `console` call left.
- **In production** (Docker, Render), one JSON object per line:

  ```json
  {"level":"http","message":"GET /api/v1/markets 200 3 ms","method":"GET","path":"/api/v1/markets",
   "status":200,"ms":3,"requestId":"018a6de3db6dcaafb42d1a386dd57572","timestamp":"2026-12-14T16:10:45.289Z"}
  ```

  A log service, or `docker compose logs api | findstr 018a6de3`, can then find every line of one request, or every 500 of the day, by field.
- **In development**, a short coloured line: `21:41:26 http GET /api/v1/markets 200 2 ms  a10f6a1c`.

**Why JSON?** A person reads text, but a program searches fields. Production logs are searched by programs: "every line with `status` 500", "every line of this `requestId`".

**What is never logged:** passwords, tokens, cookies, 2FA codes, connection strings and request bodies. An access line has the path, never the query string, which may carry more than a log should keep.

### One id per request: [`middleware/requestId.js`](../server/src/middleware/requestId.js)

The first middleware takes `X-Request-Id` from the proxy in front (Nginx sends its `$request_id`) or makes one with `crypto.randomUUID()`. It puts the id on `req.id` and on the response.
- morgan writes each API request's line through Winston at the `http` level, with the method, path, status, time and request id.
- The error handler logs a 500 with its stack and request id at `error`, and each 4xx at `info`, with its code.

So a failing request seen in DevTools, with its `X-Request-Id` header, leads straight to its lines in the log.

### The probes: [`view/routes/health.js`](../server/src/view/routes/health.js)

| Probe | Answers | Who asks |
| --- | --- | --- |
| `GET /health/live` | `200 { status: 'ok' }` while the process answers | Nginx's own healthcheck in Docker |
| `GET /health/ready` | `200 { status: 'ok', checks: { mongo, redis } }` when MongoDB answers a ping and, with `REDIS_URL`, Redis answers `PING`; otherwise `503 NOT_READY`, naming what failed | Docker's healthcheck on `api`, and Render's health check |

- **Why two probes:** a process can be alive but not ready, for instance while the database is unreachable. Restarting it wouldn't help; it should get no traffic until the database is back.
- **`/api/v1/health` stays** as CE-2 had it, with the commit on Render, for Postman and the checks.
- **Where they are:** outside `/api/v1`, as the declaration has them, so a platform can ask without knowing the API.
- **The new code:** `NOT_READY` is new, recorded as a departure. Section 4 gives the probe's answer but no code for its failure.

### Nginx: [`infra/nginx/nginx.conf`](../infra/nginx/nginx.conf)

```text
browser ──▶ nginx :80 (published as 8080)
             ├── /bundle/…, /assets/…, /styles/…, any page   the client's build, from its own disk
             ├── /api/, /health/                              ──▶ api:4000
             └── /socket.io/  (Upgrade: websocket)             ──▶ api:4000, held open
```

- **What it serves:** the client's build, which the `Dockerfile`'s `nginx` stage copies in. `try_files $uri /index.html` sends a page's address to `index.html`, as Express's fallback did.
- **Headers:** the bundle gets the year-long `immutable` cache, everything else `no-cache`, and the same security headers Helmet sends (`security-headers.conf`).
- **Gzip:** the CSS, the JavaScript and the JSON go out compressed.
- **Uploads:** `client_max_body_size 11m` lets the identity form's two images (5 MB each at most) and its fields through, and stops anything larger with a 413. A single image over 5 MB still reaches the API, whose own 413 names the file. (F8 had `6m`, which stopped a form with both images near 5 MB; F9 raised it.)
- **What Nginx passes to the API:** `X-Forwarded-For` (the client's address), `X-Forwarded-Proto` (http or https) and `X-Request-Id $request_id`.

  The API runs with `TRUST_PROXY=1`, so Express reads `req.ip` and `req.secure` from those headers. Without that, every request would seem to come from Nginx, and the rate limits would count everyone as one IP.
- **The WebSocket:** it starts as an HTTP request with `Upgrade: websocket`. Nginx speaks HTTP/1.0 to the upstream by default and drops hop-by-hop headers, so the `/socket.io/` location sets `proxy_http_version 1.1` and passes `Upgrade` and `Connection` on. `proxy_read_timeout 1h` keeps a quiet socket open.
- **How Nginx finds `api`:** through Docker's own DNS server, at `127.0.0.11` inside every container on the stack's network. It answers the service name with the container's address. Nginx asks again every 10 s, so a re-created container is found at its new address.

The `api` service now publishes no port and runs with `SERVE_CLIENT=false`: only Nginx reaches it. Four services, all with healthchecks:
- `mongo` and `redis` start first;
- `api` waits for both, and its healthcheck is `/health/ready`;
- `nginx` waits for a healthy `api`.

**Why one API replica?** Section 9: the engine runs inside the API, on its working set in memory. Two replicas would each match orders on their own copy.

### How to check F8

```powershell
docker compose up --build -d --wait               # four services (healthy)
curl.exe -i http://localhost:8080/api/v1/markets   # note X-Request-Id
docker compose logs api | findstr <that id>        # its JSON line
docker compose stop redis
curl.exe -i http://localhost:8080/health/ready     # 503 NOT_READY, naming Redis
docker compose start redis
```

Then the live site: Render's health check is `/health/ready` from this milestone on, and a deploy goes live only once it answers 200.

### Be ready to answer

- **Why JSON logs?** They can be searched and counted by field (status, requestId, level) instead of by matching text.
- **What are log levels for?** Each line says how serious it is, and `LOG_LEVEL` decides how much is written: `http` adds one line per request; `warn` would keep only problems.
- **What does a request id give you?** One id from Nginx through the API to every log line, and back to the browser in `X-Request-Id`, so one request can be followed across the system.
- **Liveness or readiness, and who asks?** Liveness asks whether the process is alive, and a failure means restart it. Readiness asks whether it can serve now (the database and Redis answer), and a failure means send it no traffic. Docker and Render ask readiness; Nginx's healthcheck asks liveness through the API.
- **What does Nginx do here?** It is a reverse proxy and the gateway. It serves the static build itself, routes `/api/`, `/socket.io/` and `/health/` to the API, adds the forwarding headers, compresses, limits the body size and caches the bundle.
- **How does it find `api`?** Docker's DNS on the stack's network turns the service name into the container's address.
- **What does a WebSocket need through a proxy?** HTTP/1.1, and the `Upgrade` and `Connection` headers passed on, which Nginx drops by default.
- **Why one replica?** The engine lives in the API process. Two replicas would each run a separate engine on their own copy of the books.

## F9. The signed-in pages in React, on Axios

F9 converts the pages a signed-in trader uses, changes how every request is sent, and shows the identity upload's progress:
- **eight pages in React:** Wallet, Deposit, Withdraw, History, Orders, Profile, Security and Verification, with their components (`components/wallet/`, `orders/`, `account/`, `charts/AllocationBar`) and the `ui/` parts they use;
- **Axios** under `models/api/http.js`, with interceptors for the token and for one shared refresh;
- **a progress bar** for the KYC upload, whose state is a `useReducer`.

Only the trade page (F10) and the admin pages (F11) still run through `LegacyPage`.

### The words

| Word | Meaning here |
| --- | --- |
| **Axios** | An HTTP client library. Here one instance, made with `axios.create`, sends every API request |
| **Interceptor** | A function Axios runs on every request before it goes, or on every answer before the caller gets it |
| **Access token** | The short-lived JWT (15 minutes) a request carries in `Authorization: Bearer …` |
| **Refresh token** | The long-lived one (7 days), in the `rt` cookie, that gets a new access token from `POST /auth/refresh` |
| **`useReducer`** | React state that changes only through `dispatch({ type, … })`, with a pure function, the reducer, deciding the next state |
| **Uncontrolled input** | An input whose value the DOM holds, not React state |
| **Custom hook** | A function named `use…` that calls React's hooks, so components can share the logic |

### Axios: [`models/api/http.js`](../client/src/models/api/http.js)

One instance: `axios.create({ baseURL: VITE_API_URL or '/api/v1', withCredentials: true })`. `withCredentials` sends the `rt` cookie when the API is on another origin (Vercel, from F12).

```text
request(method, path)
  └─ request interceptor: Authorization: Bearer <access token in memory>
       └─ the API
            └─ response interceptor
                 ├─ no answer at all            → ApiError(0, NETWORK)
                 ├─ 401, not an auth route,
                 │   not repeated yet           → one shared refresh, then the same request once more
                 └─ any other error             → ApiError(status, code, message, details) from the envelope
  ← the envelope's data
```

- **The exports didn't change:** `request`, `get`, `post`, `patch`, `put`, `del`, `ApiError`, `refreshToken`, `setAccessToken`, `getAccessToken`, `onAccessTokenRefreshed` and `idempotencyKey`. So the `*.api.js` files, the presenters and the checks didn't change either.
- **One refresh for many 401s:** `refreshing ??= client.post('/auth/refresh')…`. The first 401 starts the refresh; every other request that gets a 401 meanwhile waits for the same promise. Each request is then sent once more (`config.repeated` stops a loop). The `refresh` check proves it: with 5-second tokens, the withdraw page's four requests fail together, one refresh follows, and all four are answered.
- **Where the tokens live:** the access token in a variable of this module (memory), the refresh token in the `rt` cookie, which is `HttpOnly`, `Secure`, `SameSite=Strict` and limited to `/api/v1/auth`. Script can't read an `HttpOnly` cookie. Anything in `localStorage` can be read by any script on the page, an injected one included. A reload loses the access token, and the page gets a new one with the cookie.
- **An identity document** comes back as bytes: for `…/document` the answer is a `blob`, and an image is returned as `{ image }`.
- **Uploads** report their progress through two events on `window`. The page shows them without importing a model:
  - `app:upload-progress` with `{ path, loaded, total }`, from Axios's `onUploadProgress`;
  - `app:upload-end` with `{ path, ok }`, once the answer is in.

### Pages that follow the address

Some old pages had an `update(ctx)` that told the presenter when the query changed without a new page: Deposit and Withdraw follow `?asset=`, History `?tab=`, Orders its whole query (`?tab=`, `?order=` for the drawer, `?trade=`).

In React, the page reads the query with React Router's `useSearchParams` or `useLocation`, and gives:
- the first value to the presenter when it's made: `usePresenter(depositFor, [first])`, with `first` kept in `useState`, so the presenter isn't made again;
- each later value to the presenter's action (`syncAsset`, `syncTab`, `sync`), through [`useQueryChange`](../client/src/views/useQueryChange.js), a small custom hook that calls it when the value changes after the first render.

### The KYC upload: [`views/useUpload.js`](../client/src/views/useUpload.js)

```text
  idle ──choose──▶ chosen ──progress──▶ uploading ──end ok──▶ done
                                            └────────end fail──▶ failed ──choose──▶ chosen
```

- `useUpload('/kyc')` holds `{ phase, percent }` in a `useReducer`, and listens for the two upload events of its path.
- `KycForm` dispatches `choose` when a file is picked or removed. Under the files, from `chosen` on, it shows a `<progress max="100">` with a `<label>` for its words: "Not uploaded yet", "Uploading… 42%", "Uploaded" or, in red, "The upload failed".
- **Why `useReducer` and not `useState`:** four kinds of event move the state, and each move depends on the state it starts from. For example, a file chosen while one is on its way changes nothing. A reducer puts every rule in one pure function, which is easy to read and to test.
- **Which files are chosen** stays the presenter's: the reducer holds only the phase and the percentage, which no presenter has.
- **Why the file input is uncontrolled:** a file input's value can be read but never set by code, except to empty it. React can't hold it in state. `FileDrop`'s `onChange` hands the chosen `File` to the presenter and empties the input.
- **Two limits:**
  - the presenter refuses an image over 5 MB before anything is sent;
  - sent anyway, straight to the API, it gets `413 PAYLOAD_TOO_LARGE`, from Multer's limit of 5 MB per file.

  In Docker, Nginx's `client_max_body_size` is now `11m`: two images of 5 MB and the form's fields. The plan's `6m` would have stopped a form with both images near the limit, with Nginx's own HTML page instead of the API's answer.

### Other parts that hold state

- **`CopyButton`:** the "Copied" moment is `useState`. A `useEffect` sets the 1.6 s timer and clears it if the button goes away first. The old one edited its own DOM.
- **`Overlay`** (drawer, modal, confirm): on opening, a `useLayoutEffect` moves focus into the dialog, to its `data-autofocus` button or its title. Its cleanup gives focus back to what had it.
- **`FileDrop`:** whether a file is dragged over the box is view-only state, in `useState`.

### "Load older" with cursors

The History and Orders tables load 20 rows at a time, Security's activity 10, and "Load older" asks for the next ones.
- The API answers with `nextCursor`, which marks where the page stopped. The next request sends it back, and the server starts after it.
- `presenters/shared/cursorList.js` keeps the rows, the cursor and the loading flag. The button calls `actions.loadMore`.
- **Why a cursor and not a page number:** new rows arrive at the top all the time. With page numbers, a new deposit would push a row from page 1 onto page 2, and it would show twice.

### How to check F9

```powershell
npm run build
npm run checks -- wallet deposit withdraw history orders profile security verification --no-build
npm run checks -- refresh upload --no-build     # one refresh for many 401s; the progress bar and the 413
npm run markup -- --compare
```

By hand, on `npm run dev`:
- create an account (its identity check starts at "not started") and open Account · Verification;
- in DevTools, Network, set the throttling to "Slow 4G";
- fill in the form, choose a JPEG of 1 or 2 MB and send it: the bar climbs, then the status says Pending review.

### Be ready to answer

- **Axios next to `fetch`?** `fetch` is built in and enough for one call. Axios adds interceptors (one place for the token and the refresh), errors for 4xx and 5xx answers, JSON by default, and upload progress, which `fetch` can't report.
- **What are interceptors?** Functions that run on every request (add the token) or every answer (unwrap errors, refresh and retry) before the caller sees it, so no API file repeats that code.
- **One refresh for many 401s: how?** One shared promise: the first 401 starts the refresh, the others wait for it. Then each request is sent once more with the new token. Without it, four 401s would send four refreshes. Each one rotates the refresh token, and the server would have to forgive three of them as a race (it accepts a token one version old for 30 seconds, for two tabs refreshing at once).
- **Where do the tokens live, and why not `localStorage`?** The access token in memory, the refresh token in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie. Any script on the page, an injected one too, can read `localStorage`, but no script can read an `HttpOnly` cookie.
- **`useReducer` next to `useState`?** `useState` suits one value that is simply set. `useReducer` suits state that moves through named events, each depending on the current state, like the upload's five phases.
- **Why is a file input uncontrolled?** Its value can't be set by code, so React can't control it. The page reads the chosen file in `onChange`.
- **How does a page learn that `?tab=` changed?** `useSearchParams` gives the new value, and `useQueryChange` passes it to the presenter's `syncTab`.

## F10. The trade page in React

F10 converts the busiest page: the chart, the price ladder, the tape, the order ticket and your orders. The page changes several times a second, so this milestone is about doing as little work as possible on each change:
- the chart draws itself through effects, and only when it has changed;
- the book's and the tape's rows render only when what they show has changed.

### The words

| Word | Meaning here |
| --- | --- |
| **Effect** | Code React runs after it has updated the page (`useEffect`), or just before the browser paints (`useLayoutEffect`). Its cleanup runs before the next run and when the component goes away |
| **Ref** | `useRef`: a box that keeps a value across renders without causing one. Here it holds the chart's element |
| **Dependency array** | The values an effect uses. React runs the effect again only when one of them has changed |
| **`React.memo`** | Wraps a component so that React skips its render when its props haven't changed |
| **Portal** | `createPortal(children, element)`: renders children into an element elsewhere in the page, while they stay in the component's React tree |
| **External store** | Something outside React that changes and can be subscribed to, like a media query. `useSyncExternalStore` reads it |

### The files

| File | What it is |
| --- | --- |
| [`pages/trade/TradePage.jsx`](../client/src/views/pages/trade/TradePage.jsx) | The desk layout (market bar; chart and your orders; ladder; ticket and tape) and the phone layout (price, Chart, Book and Trades tabs, the Buy and Sell bar, the ticket in a sheet) |
| [`components/trade/`](../client/src/views/components/trade/) | `MarketHeader` (with the market switcher), `MarketStatusBanner`, `MyOrdersPanel`, `OrderForm` (with `PercentButtons`, `OrderSummary`, `LoginToTradeCTA`), `RecentTrades`, and `OrderBook` from F6, whose rows are now memoised |
| [`components/charts/PriceChart.jsx`](../client/src/views/components/charts/PriceChart.jsx) | The candle chart and its toolbar |
| [`views/useMediaQuery.js`](../client/src/views/useMediaQuery.js) | Phone or desk, as React state |
| [`views/sameFields.js`](../client/src/views/sameFields.js) | The comparison the memoised rows use |
| [`layouts/TradeLayout.jsx`](../client/src/views/layouts/TradeLayout.jsx) | Gives the page the header's middle through the outlet context |

### The chart: drawn by effects, through a ref

React renders only the chart's box, `<div class="chart">`, and, while candles load or after an error, the line that says so. Two effects do the rest, the way a chart library (Lightweight Charts, D3) works inside React. React owns the box, and the drawing code owns what's in it.

```text
useEffect([actions])              ResizeObserver on the box ──▶ presenter.setRoom({ slots, width, height })
                                  cleanup: disconnect
useLayoutEffect([drawing, …])     build the <svg> with document.createElementNS ──▶ append it to the box
                                  cleanup: remove that <svg> (and its pointer listeners with it)
```

- **What `drawing` is:** the plot and its label as JSON text. The trade presenter builds a new plot object every time anything on the page changes, a book tick included. An effect that depended on the object would redraw on every tick. One that depends on the text redraws only when the chart really changed: a new candle, another interval, another size.
- **Why `useLayoutEffect` for the drawing:** it runs before the browser paints, so the old chart never shows beside the "Loading candles…" line of the next interval.
- **Cleanup:** each drawing's cleanup removes its own SVG before the next one goes in, and when the page goes away. So there is never more than one SVG, and no listener outlives its chart.

The `chart` check proves it:
- the chart draws once measured;
- hovering moves the readout without ever drawing the same chart twice;
- an interval change and a resize redraw it;
- another market draws its own.

### Fast lists: keys and `React.memo`

- **Keys:** a book row's key is its side and its price (`ask-` or `bid-` and the price), a tape row's the trade's id. A key tells React which row is which from one update to the next. A level that stays keeps its row; a new level gets a new one. With index keys, one new level at the top would change the key of every row below it.
- **Memoised rows:** `memo(Row, compare)`. React skips the row's render when `compare` says its props are the same.
- **Why a comparator:** the presenters build new row objects on every change. `React.memo`'s own comparison asks "the same object?" and would always answer no. `sameFields` compares the values the row shows instead.
- **Stable functions:** `onPick` is a prop too. The presenter's actions are made once, so `actions.book.pick` is the same function on every render. On the phone the page adds a step (open the ticket), wrapped in `useCallback` so that function stays the same too.

Measured over 15 seconds on the desk, with a small React DevTools hook that sees each commit:

| Rows | Rendered | Mounted (new level or print) | Skipped (memo: unchanged) |
| --- | --- | --- | --- |
| Book, 364 row-commits | 16 | 123 | 225 |
| Tape, 141 row-commits | 0 | 1 | 140 |

Without the memo, every row that isn't new would render on every commit. In the same 15 seconds, the production build drew 902 frames, none longer than 17 ms.

### How a socket event reaches the screen

```text
Socket.IO "orderbook" event ──▶ liveBook (presenters/shared) applies the change to the book it holds
  ──▶ the presenter's changed() (once per tick, in a microtask) ──▶ usePresenter sets its counter
  ──▶ React renders TradePage ──▶ OrderBook ──▶ only the rows whose values changed
```

Prices take the same road through a Zustand store: the socket's ticker events go into `ticker.store.js`, and the presenters that show a price subscribe to it.

### The header slot: the outlet context and a portal

On a phone, the market switcher sits in the header's middle, which belongs to `TradeLayout`.
- The layout passes that element as `{ headerCenter }` through `<Outlet context>`.
- The page reads it with `useOutletContext()` and renders `HeaderMarketSwitch` into it with `createPortal`.

This replaces the old `layoutApi.headerCenter()`. With a portal, the switcher stays in the page's React tree, so its state and events work as usual, while its elements sit in the header.

### Phone or desk: `useMediaQuery`

`useMediaQuery('(max-width: 767px)')` reads `matchMedia` with `useSyncExternalStore`, subscribed to the query's change event. Crossing 768 px renders the page again in the other layout. The old page added and removed that listener by hand.

### How to check F10

```powershell
npm run build
npm run checks -- trade chart --no-build
npm run markup -- --compare
```

By hand, on `npm run dev` at `/trade/BTC-USDT`:
- React DevTools, Components, ⚙, "Highlight updates when components render": as the book moves, only the rows that changed flash;
- the Performance panel, recording 10 seconds: no long frames;
- the chart follows an interval change and a window resize;
- the console stays empty.

### Be ready to answer

- **Why draw the chart in an effect?** React decides what's on the page, then effects run code that works on the real elements: measuring the box, drawing into it. The chart is the kind of thing a library draws, and React only provides its box.
- **What are dependency arrays and cleanup for?** React runs an effect again only when a value in its array changes. The cleanup undoes the last run before the next one, or when the component goes: here it disconnects the observer and removes the old SVG.
- **`React.memo`, `useMemo` and `useCallback`?** `memo` skips a component's render when its props are unchanged. `useMemo` keeps a computed value between renders. `useCallback` keeps a function the same between renders, so a memoised child that receives it can still skip.
- **Why do keys matter in a list that changes several times a second?** They let React match each row to its element across updates. Rows that stay keep their elements, and only new or changed rows cost anything. With index keys, one new row would shift every key and every row would change.
- **How does a socket event reach the screen?** The socket, then the book the presenter keeps (or the ticker store, for prices), the presenter's `changed()`, `usePresenter`, a render, and only the changed rows.
- **Why compare the plot's text and not the object?** The presenter makes a new object on every change of the page. Comparing objects would redraw the chart on every book tick.
- **Why a portal for the header's switcher?** Its state lives in the page, but it's drawn in the layout's header. A portal puts the elements there and keeps the component in the page's tree.

## F11. The admin pages in React, and the old view layer gone

F11 finishes the move to React:
- **the seven admin pages** are React components, and their code is a chunk that only an admin's browser downloads;
- **the old view layer is gone:** `dom.js` with its `h()`, `mountView.js`, `LegacyPage.jsx` and every old `.js` view, 107 files. The `ce2` tag keeps them.

Every page of the app is now a React component on its unchanged presenter.

### The words

| Word | Meaning here |
| --- | --- |
| **Chunk** | One JavaScript file of the build. The browser downloads a chunk only when some code needs it |
| **Code splitting** | Cutting the build into chunks, so a page downloads only the code it uses |
| **Lazy loading** | Fetching a chunk at the moment it's needed, with `import()`, instead of with the first page |
| **Strangler migration** | Replacing a system piece by piece while it keeps running, until nothing of the old one is left |

### The files

| File | What it is |
| --- | --- |
| [`pages/admin/`](../client/src/views/pages/admin/) | Dashboard, Users, User, KYC review, Withdrawals, Markets and System, as `.jsx` |
| [`components/admin/`](../client/src/views/components/admin/) | StatCard, QueueCard, UserTable, UserDetail, KycReview, RejectReasonModal, WithdrawalQueueTable, MarketAdmin, SystemHealth |
| [`components/charts/VolumeBarChart.jsx`](../client/src/views/components/charts/VolumeBarChart.jsx) | The dashboard's fourteen days of volume, drawn the way F10 draws the price chart |
| [`components/ui/Pagination.jsx`](../client/src/views/components/ui/Pagination.jsx) | Previous, the page numbers, Next |
| [`layouts/AdminLayout.jsx`](../client/src/views/layouts/AdminLayout.jsx) | Gives the page the top bar through the outlet context |
| [`app/AdminPages.jsx`](../client/src/app/AdminPages.jsx) | Fetches the admin layout and pages, only once the guard has let an admin in |
| [`app/pageModule.js`](../client/src/app/pageModule.js) | Loads a page's module and its style sheets, for both kinds of route |
| [`vite.config.js`](../client/vite.config.js) | Puts the admin code in one chunk, `admin-[hash].js` |

### The top bar: the outlet context again

An admin page's title, tabs and buttons sit in the layout's top bar, outside `<main>`.
- `AdminLayout` passes that element as `{ topbar }` through `<Outlet context>`.
- The page renders its top bar into it with `createPortal`, as the trade page does with the header (F10).

This replaces the old `layoutApi.topbar()`.

The page's `h1` is in the top bar, so the layout tells Root to look for it in the body that holds both the top bar and `<main>`. After a navigation, focus now reaches the admin page's heading. The old admin pages never had that: Root looked in `<main>` only.

### The volume chart

The bars are drawn into the view's box by a layout effect, through a ref, and only when their numbers change, like the price chart (F10). The table view is ordinary React.

### The admin chunk

The build puts the admin layout, its sidebar and top bar, the seven pages, their components and their presenters into one chunk. `codeSplitting.groups` in `vite.config.js` does it, with `includeDependenciesRecursively: false`. The default would also pull in everything those files import, such as the shared fields and dialogs, and then the main bundle would load the admin chunk for everyone.

| Build | JS files | All JS (gzip) | Main bundle (gzip) | Admin code |
| --- | --- | --- | --- | --- |
| F10 | 139 | 912 kB (330 kB) | 249 kB (76 kB) | in the main bundle and seven page chunks |
| F11 | 85 | 807 kB (276 kB) | 241 kB (74 kB) | `admin-[hash].js`, 72 kB (21 kB), and eight tiny entry files |

**Who downloads it:** only an admin. The guard decides first:

```text
/admin/…  ──▶  AdminRoute (in the main bundle)
               ├── not signed in  ──▶ /login?next=…      nothing fetched
               ├── a trader       ──▶ /markets, toast   nothing fetched
               └── an admin       ──▶ AdminShell fetches the layout, AdminPage the page
                                       (the admin chunk), then they render
```

- **Why not the router's `lazy()`?** React Router fetches a route's code as soon as the address matches, before any component renders, so before the guard could turn a trader away. The `admin-chunk` check caught it: a trader at `/admin` downloaded the chunk.
- **Why load in an effect and not with `Suspense`?** When a suspended component's code arrives, React renders it again in a render it may throw away and start over. A page makes its presenter while it renders, so a restarted render could make two presenters and fetch everything twice. The `admin-kyc` check caught that under load: one document view was audited twice. In an effect, the code arrives, the state is set, and the page renders once, in an ordinary update.
- **Leaving a page:** each admin route's element has its own key, so leaving a page unmounts it, and its presenter, at once.

The `admin-chunk` check covers it:
- a guest and a trader, browsing and at `/admin`, never request the admin code;
- an admin requests the chunk once;
- after a navigation, focus is on the page's `h1` in the top bar.

### Hiding admin links is not security

The guard and the chunk only decide what a browser shows and downloads. A trader could still send requests to `/api/v1/admin/…` by hand. The server is what stops them: every admin route runs `requireAuth` then `requireAdmin`, which reloads the user from the database and answers 403 to anyone who isn't an active admin. Code splitting saves the traders' bandwidth, and the server's `authorize` keeps the data safe.

### Page numbers next to cursors

The admin lists page by number: `GET /admin/users?page=2&limit=10` answers `{ items, page, total }`.
- An admin works through a queue and jumps between pages, and the total says how many pages there are.
- A trader's lists, deposits or orders, use cursors instead (F9), because new rows arrive at the top all the time and would shift the pages.

### What the strangler migration bought

From F5 to F11, the app worked after every milestone:
- the React shell ran the old pages inside `LegacyPage`, and the pages moved over group by group (F6, F9, F10, F11);
- each step was checked by the behaviour checks (591 in F5, 707 now), and by the markup comparison, which shows every page builds the same DOM as before;
- nothing had to be rewritten in one go, and every commit could be deployed.

### Two fixes to the tooling

- **A check's server is the one it started.** The harness finds a free port, releases it, then starts the server on it. In between, another check file could take the same port, and then this file would test the other file's server. It happened once: `rate-limits` found no limits, because the other server ran without them. Now the harness waits for its own server to say it listens on its port, and tries another port if that server stops.
- **Dates in the markup comparison.** Masked, "30 Nov" is "# Nov". The dashboard's fourteen days moved into December on 15 Dec, so the comparison now reads a day and its month as "# Mon" on both sides, as it already treated the chart's clock labels (F2).

### How to check F11

```powershell
npm run build                                  # admin-[hash].js on its own
npm run checks -- admin-chunk admin-dashboard admin-users admin-user-detail admin-kyc admin-withdrawals admin-markets admin-system --no-build
npm run markup -- --compare
```

By hand:
- sign in as the trader and open DevTools, Network, JS;
- browse, then type `/admin`: no `admin-` file loads, and you land on the markets;
- sign in as the admin: `admin-…js` loads once, with the dashboard.

### Be ready to answer

- **What are lazy routes and chunks?** Each page is fetched with `import()` the first time it's opened, so the first load carries only what the first page needs. The admin code is one chunk that loads only for admins.
- **Why isn't hiding admin links security?** The client is in the user's hands, and anyone can send requests by hand. The server checks the role on every admin request (`requireAdmin`), and that check is the security.
- **Why page numbers on the admin lists and cursors on the trader's?** Admins jump between pages of a known total. A trader's lists keep growing at the top, where page numbers would shift and repeat rows.
- **What did the strangler migration buy?** A working, tested, deployable app after every step, instead of one big rewrite that works only at the end.
- **Why does the guard come before the admin code loads?** So that a browser that isn't an admin's never downloads it. React Router's own lazy loading would fetch it as soon as the address matched.
