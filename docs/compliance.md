# Dugsiiye final project requirements

Updated at the end of each phase. **Done** means built and checked on the live site. **Built** means it works in automated tests but has not been checked live. Last update: Day 1, 30 December 2026.

## Core requirements

| # | Requirement | Status | Evidence, or what is missing |
|---|---|---|---|
| 1 | Problem solving | Started | Problem explained in the README and on the landing page. The solution needs the agents (Day 2 and 3) |
| 2 | Agentic or AI-powered | Not started | The worker that will run the agents is built. No AI yet |
| 3 | Full-stack | Built | Next.js pages, API routes and a separate worker |
| 4 | Database | Built | MongoDB collections with references, indexes and a diagram in `architecture.md` |
| 5 | UX/UI | Built | Main journey tested at desktop and phone sizes |
| 6 | Errors and validation | Built | Same Zod rules in the form and on the server, clear messages |
| 7 | Security | Built | Access checks, origin checks, login limits, hidden errors, database without public access |
| 8 | Testing | Built | Unit, database and browser tests |
| 9 | Deployment | Prepared | Docker setup and guide ready |
| 10 | Domain and hosting | Prepared | Paid Contabo server and registered domain `aasaas.org`. HTTPS starts with the first deployment |
| 11 | Mobile applications | Not applicable | This is a web application |
| 12 | Version control | Started | Git repository with separate commits per part |

## AI requirements

| Requirement | Status |
|---|---|
| AI solves a specific problem | Day 2 |
| The student understands the AI service used | Day 2, explained in `walkthrough.md` |
| AI errors and unexpected output are handled | Retries, timeouts and failure states are built. Output checks come on Day 2 |
| Limitations, hallucinations and privacy considered | Day 2 |
| AI works with the application's data and main flows | Day 2 and 3 |
| Limited permissions, logged actions, approval of important actions | Activity log built. Agent permissions and approvals on Day 2 and 3 |

## Production quality

| Rule | How it is checked |
|---|---|
| No broken buttons, links, forms or pages | Only finished pages are in the menus. Browser tests use them |
| No fake data | The app shows only what the user entered. Test data exists only in temporary databases |
| No unused or duplicated code | Lint and review at the end of each phase |
| The student can explain the code | `walkthrough.md`. This one depends on practice, not on the code |
