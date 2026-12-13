# The Orichal final phase: a guide for the viva

This guide explains the final phase, for a teammate getting ready for the final evaluation's viva. It grows by one section per milestone, written when that milestone is finished and pushed, so every section describes work that exists and runs. The plan behind the work is [`docs/final-plan.md`](final-plan.md). The CE-2 server it builds on is explained in [`docs/backend-guide.md`](backend-guide.md) and in the CE-2 viva guide, [`study/Orichal_Study_Guide.pdf`](../study/Orichal_Study_Guide.pdf).

## Contents

1. [F0. Close CE-2 and put the plan in the repo](#f0-close-ce-2-and-put-the-plan-in-the-repo)
2. [F1. CI on GitHub Actions, with ESLint](#f1-ci-on-github-actions-with-eslint)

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
