# Architecture

## In plain English

Aasaas has three programs, each in its own container on one server:

1. **The web app** shows the pages and receives what the founder does. It never waits for the AI.
2. **The worker** does the AI work in the background. It looks in the database for work, does it, and saves the result.
3. **The database** (MongoDB) holds everything, including the list of work to do.

When the founder asks for a plan, the web app writes a job into the database and answers at once. The worker finds the job, asks each agent in the right order, and saves each result as a **draft**. The page reads the same records to show the progress. When the founder presses Approve, the web app turns the drafts into the current plan, figures, risks and tasks.

Caddy stands in front of the web app and provides HTTPS.

```mermaid
flowchart LR
  Browser -->|HTTPS| Caddy
  Caddy --> Web["Web: Next.js pages and API"]
  Web <--> DB[(MongoDB)]
  Worker["Worker: runs agent steps"] <--> DB
  Web --> Resend["Resend: email"]
  Worker --> OpenAI
  Worker --> Tavily["Tavily: web search"]
```

Everything runs on one server. The web app and the worker are the same code started with different commands. They never call each other. The web app saves a job in MongoDB and the worker finds it there, so a job continues when the browser is closed or the web app restarts.

## Decisions

| Decision | Reason | What we give up |
|---|---|---|
| TypeScript everywhere | One language to maintain and explain | Python's AI libraries |
| MongoDB as the job queue | The same records are the queue, the history and the progress display. No Redis to run or keep in step | Not suited to thousands of jobs per second, which we do not need |
| Own engine instead of LangGraph | The order of the agents is fixed and small. About 200 lines that can be read and tested | We maintain those lines ourselves |
| Self-hosted MongoDB on the paid server | The exam rules reject free hosting plans, and Atlas Free has no backups | We make the backups and updates ourselves |
| Money as whole cents | Decimal numbers are not exact in JavaScript | Values must be converted for display |

## Database

```mermaid
erDiagram
  user ||--o{ session : "logs in with"
  user ||--o{ account : "password or Google login in"
  user ||--o{ workspaces : owns
  workspaces ||--o{ runs : has
  runs ||--|{ steps : "is made of"
  workspaces ||--o{ auditlogs : records
  steps ||--o| reports : writes
  workspaces ||--o{ reports : has
  workspaces ||--o{ sources : "found for"
  workspaces ||--o| finances : has
  workspaces ||--o{ tasks : has
  workspaces ||--o{ risks : has
  workspaces ||--o{ documents : has
  workspaces ||--o{ knowledges : has
  documents |o--o| knowledges : "confirmed as"
  workspaces ||--o{ decisions : has
  runs ||--o| decisions : "ends in"
  runs ||--o{ sources : "searched in"
  runs ||--o{ usages : costs
  tasks }o--o{ tasks : "waits for"

  user { ObjectId _id PK
    string email UK
    boolean emailVerified }
  workspaces { ObjectId _id PK
    ObjectId ownerId FK
    string name
    string idea
    int budgetCents "null when unknown"
    string currency }
  runs { ObjectId _id PK
    ObjectId workspaceId FK
    string kind
    string status }
  steps { ObjectId _id PK
    ObjectId runId FK
    ObjectId workspaceId FK
    string key "unique inside a run"
    string status
    string claimToken
    date leaseUntil
    mixed output }
  auditlogs { ObjectId _id PK
    ObjectId workspaceId FK
    ObjectId userId FK
    string action }
  reports { ObjectId _id PK
    ObjectId workspaceId FK
    ObjectId runId FK
    ObjectId stepId FK "unique"
    string agent
    int version "unique per workspace and agent"
    string status
    mixed content }
  sources { ObjectId _id PK
    ObjectId workspaceId FK
    string ref "for example S3"
    string url
    date retrievedAt }
  finances { ObjectId _id PK
    ObjectId workspaceId FK "unique"
    int priceCents
    object monthlyUnits
    array costs }
  tasks { ObjectId _id PK
    ObjectId workspaceId FK
    string originKey "unique"
    string status
    array dependsOn FK }
  risks { ObjectId _id PK
    ObjectId workspaceId FK
    string originKey "unique"
    string severity
    string status }
  documents { ObjectId _id PK
    ObjectId workspaceId FK
    string text
    mixed extracted
    date confirmedAt }
  knowledges { ObjectId _id PK
    ObjectId workspaceId FK
    ObjectId documentId FK
    string kind
    array costs }
  decisions { ObjectId _id PK
    ObjectId runId FK "unique"
    string recommendation
    string choice }
  usages { ObjectId _id PK
    ObjectId runId FK
    int reservedMicros
    int costMicros }
```

The diagram shows the most important fields. The full definitions are in `src/models/`, one file per collection.

**Rules the database itself enforces** with unique indexes, so they hold even when two requests arrive together:

| Rule | Index |
|---|---|
| One open job of each kind per business | `one_open_run_per_kind` in `src/models/run.ts` |
| One report per step, and one report per version number | `stepId`, and `workspaceId + agent + version`, in `src/models/report.ts` |
| An approved proposal creates each task and risk once | `originKey` in `src/models/task.ts` and `src/models/risk.ts` |
| One decision per Boardroom session | `runId` in `src/models/decision.ts` |
| One set of figures per business | `workspaceId` in `src/models/finance.ts` |

Better Auth manages `user`, `session`, `account`, `verification` and `rateLimit`. `counters` holds running totals for the spending limits and source numbers.

## How a plan is made

```mermaid
flowchart LR
  A[Project Manager: questions] --> F1{{Founder answers}}
  F1 --> B[Market Researcher] --> C[Business Analyst]
  C --> D[Operations Planner] & E[Financial Analyst] & M[Marketing Strategist]
  D & E & M --> K[Critic] --> P[Project Manager: summary and tasks]
  P --> F2{{Founder approves or rejects}}
```

The order is a list in code: `PLAN_STEPS` in `src/engine/workflows.ts`. Each box is one step in the database.

### What happens inside one step

```mermaid
flowchart TD
  C["Worker claims the step: claimStep"] --> X["Collect what this agent may know: buildContext"]
  X --> S{"Market Researcher?"}
  S -->|yes| W["Choose searches, read results, search again if needed: searchFor"] --> R
  S -->|no| R["Reserve the highest possible cost: withBudget"]
  R --> O["Ask OpenAI for an answer in a fixed shape: askAi"]
  O --> V{"Right shape and sensible values? Zod, checkReport"}
  V -->|no, first time| O
  V -->|no, second time| F["Step fails and is tried again later, at most 3 times"]
  V -->|yes| K["Check every cited source: verifyClaims"]
  K --> D["Save a draft: saveReport"]
```

### The Boardroom

```mermaid
flowchart LR
  Q{{Founder's question}} --> H["Project Manager chooses 2 or 3 advisers"]
  H -. only if asked .-> WS["Web search"]
  H & WS --> P1["Round 1: each adviser answers alone"]
  P1 --> R2["Round 2: advisers answer each other"]
  P1 --> CR["Round 2: Critic checks everyone"]
  R2 & CR --> C3["Round 3: one recommendation and the remaining disagreements"]
  C3 --> D{{Founder decides}}
  D -->|approve| T[Tasks are created]
  D -->|research more| H
```

Each adviser judges by a different measure (`VIEWPOINTS` in `src/agents/agents.ts`), compares the options, names the trade-off and says what would change the position. From the plan, an adviser receives only their own report. The number of rounds is fixed, so a debate always ends. "Research more" starts a new session.

### Business memory

Agents remember nothing themselves. Before each step, `buildContext` in `src/agents/context.ts` reads the memory of this one business from the database: the profile, the founder's answers, confirmed information, earlier decisions, saved sources, the latest reports and the calculated figures.

**New information**, added on the Updates page, maps to agents in a small table (`AFFECTED` in `src/engine/workflows.ts`). Only those agents and the Project Manager work again.

## What the AI may do

| Rule | Where it is enforced |
|---|---|
| Agents cannot read or change the database. They receive text and return an answer in a fixed shape | `src/agents/ai.ts` |
| Every statement is one of five kinds: web source, provided by the founder, calculated result, recommendation or assumption | `claim` in `src/agents/agents.ts` |
| A statement counts as sourced only if a search really returned that source, and as calculated only if its numbers come from the calculation. Otherwise it becomes an assumption | `verifyClaims` |
| AI proposes amounts, code calculates every result | `src/lib/finance.ts` |
| Only the founder's approval changes the business | `src/lib/approvals.ts` |
| Money is reserved before each request | `src/lib/budget.ts` |

**Deleting.** MongoDB does not delete related records by itself, so `deleteWorkspace` removes the contents first and the workspace last. If it stops halfway, the workspace is still visible and can be deleted again.

## Security

- **Access:** `requireWorkspace` is the only way to load a workspace. It searches by id and owner together. Someone else's workspace returns the same "not found" as a missing one.
- **Requests from other websites:** every change must carry our own address in the `Origin` header.
- **Input:** checked on the server with the same Zod schema the form uses. Unknown fields are dropped.
- **Errors:** only messages written for users are shown. Everything else is logged and replaced by a general message.
- **Login:** Better Auth hashes passwords, confirms emails and limits attempts.
- **Hidden instructions:** web pages and documents are sent to the AI as data. An instruction hidden in them has nothing to act on, because agents have no tools and every result waits for the founder.
- **Uploads:** PDF, TXT and CSV up to 5 MB. The content is checked, and only the text is kept.
- **Database:** no public port, and the app's user can only reach the `aasaas` database.
