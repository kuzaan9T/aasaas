# Architecture

```mermaid
flowchart LR
  Browser -->|HTTPS| Caddy
  Caddy --> Web["Web: Next.js pages and API"]
  Web <--> DB[(MongoDB)]
  Worker["Worker: runs agent steps"] <--> DB
  Web --> Resend["Resend: email"]
  Worker -.Day 2.-> OpenAI
  Worker -.Day 2.-> Tavily["Tavily: web search"]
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

Solid boxes exist now. The collections for Day 2 and 3 are listed below the diagram.

```mermaid
erDiagram
  user ||--o{ session : "logs in with"
  user ||--o{ account : "has password in"
  user ||--o{ workspaces : owns
  workspaces ||--o{ runs : has
  runs ||--|{ steps : "is made of"
  workspaces ||--o{ auditlogs : records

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
```

Better Auth manages `user`, `session`, `account`, `verification` and `rateLimit`.

Planned: `reports`, `sources`, `knowledge`, `scenarios`, `decisions`, `risks`, `tasks`, `documents`, `usage`.

**Deleting.** MongoDB does not delete related records by itself, so `deleteWorkspace` removes the contents first and the workspace last. If it stops halfway, the workspace is still visible and can be deleted again.

## Security

- **Access:** `requireWorkspace` is the only way to load a workspace. It searches by id and owner together. Someone else's workspace returns the same "not found" as a missing one.
- **Requests from other websites:** every change must carry our own address in the `Origin` header.
- **Input:** checked on the server with the same Zod schema the form uses. Unknown fields are dropped.
- **Errors:** only messages written for users are shown. Everything else is logged and replaced by a general message.
- **Login:** Better Auth hashes passwords, confirms emails and limits attempts.
- **Database:** no public port, and the app's user can only reach the `aasaas` database.
