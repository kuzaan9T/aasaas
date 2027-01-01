# Dugsiiye final project requirements

**Done** means built, and checked on the live site where that is possible. Test results, times, costs and limitations are in [results.md](results.md). Last update: 1 January 2027, with the new design (version 3).

## 1. Core requirements

| # | Requirement | Status | What was built | Where to look |
|---|---|---|---|---|
| 1 | Problem solving | Done | People with a business idea start with untested assumptions. Aasaas researches, plans, criticises and keeps the plan up to date | `README.md`, home page, `tests/e2e/journey.spec.ts` |
| 2 | Agentic or AI-powered | Done | Seven agents work in steps, choose their own web searches, use each other's results, debate and propose tasks | `AGENTS` in `src/agents/agents.ts`, `searchFor` and `chair` in `src/engine/handlers.ts` |
| 3 | Full-stack | Done | Next.js pages, API routes, and a separate worker | `src/app/`, `src/app/api/v1/`, `src/worker.ts` |
| 4 | Database | Done | 21 linked application collections, unique indexes, amounts in whole cents | `src/models/`, diagram in `architecture.md` |
| 5 | UX/UI | Done | One design system for the public pages, login, workspace and emails. One menu, one next action on the Overview, light and dark colours. Same pages for desktop, tablet and phone. No page is wider than a phone screen | `src/components/`, `src/app/globals.css`, `tests/e2e/menu.spec.ts` |
| 6 | Errors and validation | Done | One Zod schema checks the form and the server. Clear messages that name the field, automatic retries, and protection of unsaved work when a session ends | `readBody` in `src/lib/api.ts`, `failStep` and `retryRun` in `src/engine/engine.ts` |
| 7 | Security | Done | Every business is loaded by id **and** owner. Origin check, login limits, optional two-step login, hidden keys, upload checks | `requireWorkspace` in `src/lib/workspaces.ts`, `apiRoute` in `src/lib/api.ts`, `src/lib/auth.ts` |
| 8 | Testing | Done | 216 unit and database tests, 88 browser tests, run on every push | `tests/`, `.github/workflows/ci.yml` |
| 9 | Deployment | Done | Live at https://aasaas.org. Each push that passes its tests is released, and a faulty release is replaced by the previous version | `deploy/aasaas-deploy`, `deployment.md` |
| 10 | Domain and hosting | Done | Paid Contabo server, own domain `aasaas.org`, valid HTTPS certificate | https://aasaas.org |
| 11 | Mobile applications | Not applicable | This is a web application | |
| 12 | Version control | Done | Git and GitHub, small commits with clear messages | `git log` |

## 2. AI requirements

| Requirement | Status | What was built | Where to look |
|---|---|---|---|
| AI solves a specific problem | Done | Without the agents there is no research, plan, criticism or debate | `PLAN_STEPS` in `src/engine/workflows.ts` |
| The student understands the AI service | Depends on the student | Models, prices, request settings and limits are in two short files | `src/agents/ai.ts`, `src/lib/budget.ts` |
| Errors and unexpected output are handled | Done | An invalid answer gets one repair, a failed step is tried 3 times, a refusal or missing credit gets its own message | `askAi` and `explainFailure` in `src/agents/ai.ts` |
| Limitations, hallucinations and privacy | Done | A claim without a source that was really found becomes an "Unverified assumption", and so does a "Calculated result" whose numbers the application did not calculate. The privacy page names every outside service | `verifyClaims` in `src/agents/agents.ts`, `src/app/(public)/privacy/page.tsx` |
| AI works with the application's data and main flows | Done | Agents receive the profile, answers, decisions, figures and earlier reports. Approved results become figures, risks and tasks | `buildContext` in `src/agents/context.ts`, `src/lib/approvals.ts` |
| Advice that fits the person | Done | Founder preferences, confirmed memories and settings for each agent go into every job. The facts of the business and the current instruction count more. Everything can be switched off | `personalInput` in `src/lib/founder.ts` |
| Limited permissions | Done | Agents receive text and return text. They have no tool that changes or deletes anything | `src/agents/ai.ts` |
| Logged actions | Done | Every step, request, cost and founder action is saved | `logAction`, `src/models/usage.ts`, the History page (More) |
| Users approve important actions | Done | Agents write drafts. Only the founder's approval changes the business, and deleting asks for confirmation | `approveReports` and `decide` in `src/lib/approvals.ts` |

## 3. Production quality

| Rule | How it is met |
|---|---|
| No broken buttons, links, forms or pages | Browser tests cover the main journey and open every page through the menu. On the live site on 30 December, 31 checks covered the menus, links, forms, loading states and error messages, at desktop and phone sizes |
| No fake data presented as real | The app shows only what the user entered or the agents produced. The example on the demo page is clearly labelled as an illustrative example with sample data. Test data exists only in temporary test databases |
| No generic design or text | Own name, logo and wording. No stock images, invented reviews or statistics. The three photographs were made with AI for this project, and the footer of the public pages says so |
| No unused, duplicated or broken code | Unused files, exports and packages were searched for and removed. Lint and type checks run on every push |
| No AI feature without a purpose | Each agent writes a part of the plan, checks it or helps decide |
| The student can explain the code | `walkthrough.md`. This depends on the student, not on the code |

## 4. Non-negotiable requirements

| Requirement | Status |
|---|---|
| Solve a real problem | Done |
| Be agentic or AI-powered | Done |
| Be functional and in production | Done: paid hosting, own domain, HTTPS |

## Final verification, 30 December 2026

This table is about the version of that day. The founder account was added on 31 December and the new design on 1 January. Their checks are in [results.md](results.md).

| Check | Result |
|---|---|
| Release through GitHub Actions | All three jobs passed, and the live site reports the released commit |
| Click-through of the live site | 31 of 31 checks on desktop and 31 of 31 on a phone, without errors in the browser |
| Whole journey with real AI, search and email | Passed twice, see [results.md](results.md) |
| Placeholder content and unused code | None found |
| Production logs | No errors in the web app or the worker after the final test |
| Backups | Made daily and before every release. Restoring one was tested |
| Secrets | None in the Git history, the build logs, the app logs or the image |
| Dependencies | No known vulnerabilities (`npm audit`) |
