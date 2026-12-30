# Code walkthrough

Written to help you explain the code. Each part says what it does, how, why, and what a reviewer may ask.

## Day 1

### 1. Accounts

**Main files:** `src/lib/auth.ts`, `src/lib/session.ts`, `src/app/(auth)/`

**What:** registration, email confirmation, login, logout, password reset and account deletion.

**How:** Better Auth provides the routes under `/api/auth`. After login the browser holds a session cookie that JavaScript cannot read. `getUser()` asks Better Auth who owns that cookie. Pages use `requireUserPage()`, which sends visitors to the login page.

**Why:** login code is easy to get wrong, so we use a tested library and only configure it.

**You may be asked**
- *Why does registering with an existing email show the same message?* So nobody can use the page to find out who has an account.
- *How are passwords stored?* As a hash, which cannot be turned back into the password.

### 2. Workspaces and access control

**Main files:** `src/lib/workspaces.ts`, `src/lib/api.ts`, `src/models/workspace.ts`, `src/lib/workspace-schema.ts`

**What:** create, view, edit and delete a business. Each user sees only their own.

**How:** a save goes through these steps:

1. `WorkspaceForm` checks the input in the browser.
2. `apiRoute` checks the request came from our site and that the user is logged in.
3. `requireWorkspace` loads the business by id **and** owner.
4. `readBody` checks the input again with the same Zod schema.
5. The change and an audit entry are saved.

**Why check twice?** The browser check is for convenience. Anyone can skip it and call the API directly, so only the server check protects the data.

**You may be asked**
- *What if I change the id in the URL?* The search includes the owner, so nothing is found and you get "Page not found".
- *Why store 1000 dollars as 100000?* Whole cents are exact. In JavaScript `0.1 + 0.2` is `0.30000000000000004`.
- *Why may the budget be empty?* `null` means "unknown". Saving 0 would make the agents believe there is no money.

### 3. The background worker

**Main files:** `src/engine/engine.ts`, `src/engine/process-step.ts`, `src/worker.ts`, `src/models/step.ts`

**What:** a separate program that will run the agents. Agent work takes minutes, which is too long for one web request.

**How:** a *run* is made of *steps* saved in MongoDB.

1. `claimStep` finds a ready step and marks it as taken in one database operation. Two workers cannot take the same step.
2. The claim writes a random `claimToken` and a 60-second lease. While working, the worker renews the lease every 20 seconds.
3. If the worker crashes, the lease ends and another worker takes the step with a **new** token.
4. Saving a result requires the current token. A slow old worker therefore cannot overwrite the new one.
5. `settleRun` unlocks the steps that were waiting. It only looks at saved state, so running it twice changes nothing.

**Why no Redis?** The steps must be saved anyway to show progress and history. Using the same records as the queue means there is only one version of the truth.

**You may be asked**
- *What if the worker crashes in the middle?* The step is taken again after the lease ends, at most 3 times. Finished steps are kept.
- *Which bug did testing find?* Two workers looked at the same run while a step was failing, and the run was marked "completed" from old information. `settleRun` now reads the steps again before it decides. A test repeats that exact moment.
- *What does idempotent mean?* Doing something twice has the same effect as doing it once.

### 4. Deployment

**Main files:** `Dockerfile`, `compose.yml`, `deploy/`

**What:** three containers on the server: web, worker and database. Caddy receives visitors and provides HTTPS.

**You may be asked**
- *Can someone connect to the database from the internet?* No. It has no public port, only the two app containers can reach it, and it needs a password.
- *What happens after the server restarts?* Docker starts the containers again, and the data is kept in a volume.
