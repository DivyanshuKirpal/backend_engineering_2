# The Orichal final phase: a guide for the viva

This guide explains the final phase, for a teammate getting ready for the final evaluation's viva. It grows by one section per milestone, written when that milestone is finished and pushed, so every section describes work that exists and runs. The plan behind the work is [`docs/final-plan.md`](final-plan.md). The CE-2 server it builds on is explained in [`docs/backend-guide.md`](backend-guide.md) and in the CE-2 viva guide, [`study/Orichal_Study_Guide.pdf`](../study/Orichal_Study_Guide.pdf).

## Contents

1. [F0. Close CE-2 and put the plan in the repo](#f0-close-ce-2-and-put-the-plan-in-the-repo)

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
