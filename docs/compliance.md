# Dugsiiye final project requirements

**Done** means built and checked on the live site. **Built** means it works in automated tests but has not been checked live. Last update: 30 December 2026.

## Core requirements

| # | Requirement | Status | Evidence, or what is missing |
|---|---|---|---|
| 1 | Problem solving | Built | Idea to approved plan, decision, tasks and updated plan. Tested as one journey in `journey.spec.ts` |
| 2 | Agentic or AI-powered | Built | Seven agents that search, build on each other, criticise and debate. A plan and Boardroom sessions were run with the real OpenAI service on 30 December 2026: 25 requests, about 2.5 minutes, $0.18. Real web search is not tested yet |
| 3 | Full-stack | Built | Next.js pages, API routes and a separate worker |
| 4 | Database | Built | Linked MongoDB collections with indexes and a diagram in `architecture.md` |
| 5 | UX/UI | Built | Whole journey tested at desktop and phone sizes |
| 6 | Errors and validation | Built | Same Zod rules in the form and on the server, clear messages, "Try again" for stopped jobs |
| 7 | Security | Built | Access tests for every business route, origin checks, login limits, upload checks. Checked on the live site: headers, login limit, closed database port, private pages |
| 8 | Testing | Built | Unit, database and browser tests |
| 9 | Deployment | Built | Live at https://aasaas.org since 30 December 2026. Registration opens when the email key is set. Faulty releases were tried on the server and rolled back by themselves. The GitHub pipeline has not run yet |
| 10 | Domain and hosting | Done | Paid Contabo server, registered domain `aasaas.org`, valid HTTPS certificate |
| 11 | Mobile applications | Not applicable | This is a web application |
| 12 | Version control | Built | Git repository with separate commits per part |

## AI requirements

| Requirement | Status | Evidence |
|---|---|---|
| AI solves a specific problem | Built | Research, planning and criticism for one real business |
| The student understands the AI service used | Explained in `walkthrough.md` | Depends on practice |
| AI errors and unexpected output are handled | Built | Tests for invalid answers, refusals, outages, missing credit and a used-up budget |
| Limitations, hallucinations and privacy considered | Built | Source checks, "Assumption" labels, terms and privacy pages |
| AI works with the application's data and main flows | Built | Reports, figures, risks, decisions and tasks |
| Limited permissions, logged actions, approval of important actions | Built | Agents have no access to the database. `approvals.ts`, the History page |

## Production quality

| Rule | How it is checked |
|---|---|
| No broken buttons, links, forms or pages | Only finished pages are in the menus. Browser tests use them |
| No fake data | The app shows only what the user entered or the agents produced. Test data exists only in temporary databases |
| No unused or duplicated code | Lint and review |
| The student can explain the code | `walkthrough.md`. This one depends on practice, not on the code |

## Still to check on the live site

- The first automatic deployment from GitHub
- Registration with a real email
- A plan, a Boardroom session and a document with the real AI service
- The full demonstration on a phone
