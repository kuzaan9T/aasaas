# Dugsiiye final project requirements

**Done** means built and checked on the live site. **Built** means it works in automated tests but has not been checked live. Last update: 30 December 2026.

## Core requirements

| # | Requirement | Status | Evidence, or what is missing |
|---|---|---|---|
| 1 | Problem solving | Done | The full journey was run on the live site: idea, questions, plan, approval, Boardroom decision, tasks, quotation, updated plan. Also automated in `journey.spec.ts` |
| 2 | Agentic or AI-powered | Done | Seven agents that search, build on each other, criticise and debate. Live run with real AI and real web search: plan in 116 s, Boardroom in 76 s, both citing real local businesses |
| 3 | Full-stack | Done | Next.js pages, API routes and a separate worker, all running on the live server |
| 4 | Database | Done | Linked MongoDB collections with indexes and a diagram in `architecture.md`. Restoring a backup was tested |
| 5 | UX/UI | Done | Live pages inspected at desktop and phone sizes. No page is wider than the phone screen, and pages opened in 1.1 to 1.3 s |
| 6 | Errors and validation | Done | Same Zod rules in the form and on the server, clear messages, "Try again" for stopped jobs. In the live run OpenAI timed out once and the step was repeated without help |
| 7 | Security | Done | Access tests for every business route, origin checks, login limits, upload checks. Checked live: headers, login limit, closed database port, private pages, and a second user who could not open the first user's business |
| 8 | Testing | Done | 97 unit and database tests and 10 browser tests, run on every push |
| 9 | Deployment | Done | Live at https://aasaas.org since 30 December 2026. GitHub tests and releases each push to `main`. Faulty releases were tried on the server and rolled back by themselves |
| 10 | Domain and hosting | Done | Paid Contabo server, registered domain `aasaas.org`, valid HTTPS certificate |
| 11 | Mobile applications | Not applicable | This is a web application |
| 12 | Version control | Done | Git repository on GitHub with separate commits per part |

## AI requirements

| Requirement | Status | Evidence |
|---|---|---|
| AI solves a specific problem | Done | Research, planning and criticism for one real business |
| The student understands the AI service used | Explained in `walkthrough.md` | Depends on practice |
| AI errors and unexpected output are handled | Done | Tests for invalid answers, refusals, outages, missing credit and a used-up budget |
| Limitations, hallucinations and privacy considered | Done | Source checks, "Assumption" labels, terms and privacy pages |
| AI works with the application's data and main flows | Done | Reports, figures, risks, decisions and tasks |
| Limited permissions, logged actions, approval of important actions | Done | Agents have no access to the database. `approvals.ts`, the History page |

## Production quality

| Rule | How it is checked |
|---|---|
| No broken buttons, links, forms or pages | Only finished pages are in the menus. Browser tests use them |
| No fake data | The app shows only what the user entered or the agents produced. Test data exists only in temporary databases |
| No unused or duplicated code | Lint and review |
| The student can explain the code | `walkthrough.md`. This one depends on practice, not on the code |

## Live test, 30 December 2026

One test business on https://aasaas.org, with the real OpenAI, Tavily and Resend services.

| Step | Time | AI and search cost |
|---|---|---|
| Confirmation email arrives | 9 s | |
| Project Manager's questions | 6 s | included in the plan |
| Plan by seven agents, with web search | 116 s | $0.221 |
| Boardroom session, with web search | 76 s | $0.198 |
| Reading a PDF quotation | 7 s | $0.002 |
| Updating the affected reports | 51 s | $0.398 at most |
| Password reset email arrives | 17 s | |

The update cost includes one request that timed out at OpenAI. Its real cost is unknown, so the app counted the highest possible cost ($0.285). The other three requests cost $0.114.

## Still open

- **Continue with Google** is built and passes its browser test. It appears on the site when the Google keys are set on the server.
- The student has to practise explaining the code.
