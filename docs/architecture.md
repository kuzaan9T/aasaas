# Architecture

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
  user ||--o{ account : "has password in"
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
  runs ||--o| decisions : "ends in"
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

The **Boardroom** has a fixed number of rounds, so a debate always ends: independent positions, then answers with the Critic's review, then a conclusion that keeps the disagreements.

**New information** maps to agents in a small table (`AFFECTED` in `src/engine/workflows.ts`). Only those agents and the Project Manager work again.

## What the AI may do

| Rule | Where it is enforced |
|---|---|
| Agents cannot read or change the database. They receive text and return an answer in a fixed shape | `src/agents/ai.ts` |
| A statement counts as sourced only if a search really returned that source. Otherwise it becomes an assumption | `verifyClaims` |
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
