# Code walkthrough

Written to help you explain the code. Each part says what it does, how, why, and what a reviewer may ask.

### 1. Accounts

**Main files:** `src/lib/auth.ts`, `src/lib/session.ts`, `src/app/(auth)/`

**What:** registration, email confirmation, login, logout, password reset and account deletion.

**How:** Better Auth provides the routes under `/api/auth`. After login the browser holds a session cookie that JavaScript cannot read. `getUser()` asks Better Auth who owns that cookie. Pages use `requireUserPage()`, which sends visitors to the login page.

**Coming back after the login:** a page does not know its own address, so `src/proxy.ts` writes it into a header. `requireUserPage()` sends it along as `/login?next=...`. After the login (password, second step or Google) the founder returns there. `safePath` in `src/lib/return-to.ts` accepts only pages of our own website.

**When a session ends while the founder is typing:** the API answers 401 and `callApi` announces it. `session-ended.tsx` shows a bar with a link that opens the login in a second tab, so the first tab keeps its text. A half-finished business is also kept in the tab (`saveForm` in `src/lib/draft.ts`) until it is saved or the founder logs out.

**Why:** login code is easy to get wrong, so we use a tested library and only configure it.

**You may be asked**
- *Why does registering with an existing email show the same message?* So nobody can use the page to find out who has an account.
- *How does "Continue with Google" work?* The browser goes to Google. Google sends it back with a one-time code, and our server exchanges the code for the name and email. We never see the Google password.
- *Can someone take over an account through Google?* An existing account is linked only if Google **and** we have both confirmed the same email address.
- *How does two-step login work?* The phone and our server share a secret. Both calculate a six-digit code from the secret and the time, so the phone needs no internet. The password alone opens no session.
- *What if the phone is lost?* Each of the ten backup codes works once.
- *How are passwords stored?* As a hash, which cannot be turned back into the password.
- *Why must the return address be checked?* Anyone can write a link such as `/login?next=https://evil.example`. Without the check, our real login page would lead on to a dangerous website. `tests/unit/return-to.test.ts` tries many such addresses.
- *How do the public pages know that I am logged in?* The server checks the session before it sends the page (`getVisitor`), so the wrong button never appears, not even for a moment. A visitor without a login cookie costs no database request.

### The idea on the home page

**Main files:** `src/app/(public)/hero.tsx`, `src/lib/draft.ts`, `src/lib/read-idea.ts`, `src/app/(app)/workspaces/new/new-business.tsx`

**What:** a visitor describes an idea before having an account, and finds it again after logging in.

**How:** `saveDraft` keeps the text in the browser (`localStorage`). After login, `pageAfterLogin` sees that there is an idea and opens the form for a new business with the text filled in. `readIdea` finds the city and the money with simple rules. The visitor checks everything, saves, and starts the research with a separate click.

**You may be asked**
- *Why not save the idea in the database?* We would store text from strangers who may never register. The browser is enough.
- *Can a visitor without an account spend our AI money?* No. The home page calls no AI and no API of ours. Research needs an account, a saved business and a click on "Start planning".
- *What if the confirmation email is opened on another device?* The idea stays in the first browser. The page says so, and it appears there after logging in.
- *Why does `readIdea` sometimes find nothing?* With two amounts or two cities it cannot know which one is right, so it leaves the field empty.
- *Why do the other photographs load later?* Only the first one is needed at the start. The next one is downloaded when someone opens it.

### 2. Workspaces and access control

**Main files:** `src/lib/workspaces.ts`, `src/lib/api.ts`, `src/models/workspace.ts`, `src/lib/workspace-schema.ts`

**What:** create, view, edit and delete a business. Each user sees only their own.

**How:** a save goes through these steps:

1. `NewBusiness` (a new business, on one page) or `WorkspaceForm` (editing) checks the input in the browser.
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

**What:** a separate program that runs the agents. Agent work takes minutes, which is too long for one web request.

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

### 4. The seven agents

**Main files:** `src/agents/agents.ts`, `src/agents/ai.ts`, `src/agents/context.ts`, `src/engine/handlers.ts`

**What:** seven roles. Each has a job description, sections it must fill in, and a model. They all run through one shared function.

**How one report is made**

1. The worker takes the step `report:business_analyst` and finds its function in `handlers.ts`.
2. `buildContext` collects what this agent may know: the business, the founder's answers, sources and earlier reports.
3. `askAi` sends it to OpenAI with a schema. The answer must have exactly that shape.
4. Zod checks the answer. A wrong answer is sent back once with the list of problems.
5. `verifyClaims` checks the sources, and the report is saved as a **draft**.

**Why is this agentic?** The Market Researcher chooses its own searches and may search again after reading the results. The Project Manager decides which questions to ask and who joins a debate. The Critic checks the others, and later agents use what earlier ones found.

**You may be asked**
- *How do you stop invented facts?* Every statement says what it is based on. If it names a source that no search returned, the code changes it to "assumption". The same happens when it is called a calculated result but its numbers are not in the calculation. Advice has its own label, because advice cannot be true or false. The code cannot prove that a real source supports the sentence, so the page links to it and the founder can check.
- *What if OpenAI is down?* The step waits and tries again, at most 3 times. Finished reports are kept, and "Try again" continues from the failed step.
- *Why two models?* The Critic and the Project Manager need the best judgement. The others use a cheaper model.

### 5. Spending limits

**Main file:** `src/lib/budget.ts`

**How:** before a request, the code reserves the highest amount it could cost, for today and for this month. The check and the reservation are one database operation. After the answer, the reservation is replaced by the real cost from the token count.

**You may be asked**
- *Three agents work at once. Can they pass the limit together?* No. Each must reserve first, and the database does the reservations one after another. A test sends 20 at once.
- *What if the program crashes after reserving?* The money stays marked as spent. We might stop too early, but never too late.

### 6. Approvals

**Main file:** `src/lib/approvals.ts`

**What:** agents only propose. This file is the only place where a proposal becomes part of the business.

**You may be asked**
- *What if someone clicks Approve twice?* Each task has a unique `originKey` (job and position). The second click finds it and creates nothing.
- *What does "Decide later" do?* Every Boardroom decision is first saved as "deferred" and gets its final choice last. So a postponed decision stays open, appears on the Overview, and can be approved or rejected at any time. It works only once: the database changes the choice only while it is still "deferred".
- *What if more research is requested but cannot start, for example because of the daily limit?* The choice is saved only after the new debate has started. Until then the decision stays open.
- *How do you prevent paying twice?* In three places. `useAction` ignores a second click while the first request is on its way and keeps the button busy until the new page is there. A complete new plan asks for confirmation first. And the database allows only one open job of each kind per business.

### 7. The Boardroom

**Main files:** `chair`, `position`, `review`, `critique` and `conclusion` in `src/engine/handlers.ts`. The page: `src/lib/debate.ts` turns the saved steps into a debate, `src/components/debate.tsx` shows it

**How:** the Project Manager picks 2 or 3 advisers. In round 1 each answers alone, judged by the measure of their profession (`VIEWPOINTS`): proof of demand, a lasting business, reliable delivery, cash, or winning customers. In round 2 they read and answer each other while the Critic checks everyone. Round 3 is one recommendation that must be justified against the strongest other option and list what they still disagree about.

**You may be asked**
- *Why alone first?* If they saw each other's answers they would tend to agree. For the same reason they receive only their own report from the plan, not the Project Manager's summary.
- *Are they told to disagree?* No. They are told to judge by different measures and to name the weakest point of each position. If the facts favour one option, they may all choose it.
- *How do I see at once who disagrees?* "Where the advisers stand" lists every reply, disagreements first, and leads to the full text. Each adviser has one sign, always beside the name (`src/components/adviser-mark.tsx`).
- *What happens to long answers?* `splitText` shows the first sentences and folds the rest. Long evidence is folded too, but the page still says how many sources and assumptions it contains.
- *Is the live activity real?* Yes. `buildDebate` only reads the steps the worker saved. The page asks for them again every 2.5 seconds while the agents work.
- *Is the debate on the demo page real?* It is an example we wrote, and the page says so. It uses the same components as the app (`src/app/(public)/demo/example.ts`).
- *Can they argue forever?* No. The rounds are fixed steps in the database.

### 8. Finances

**Main files:** `src/lib/finance.ts`, `finance-editor.tsx`

**How:** margin = price − costs of one sale. Break-even = fixed costs ÷ margin, rounded up. Profit = sales × margin − fixed costs. The same function is used by the page and by the agents.

**You may be asked**
- *Why is the table folded?* Most founders need four answers: is it enough, what does one sale bring, how bad or good can a month be, and how much money is left. The table with all figures opens below them.
- *Net cash flow or cash balance?* Net cash flow is income minus all costs, starting costs included. The cash balance adds the founder's starting money. `cashOutlook` calculates both for the Overview and the Finances page, so they always agree.
- *Why not let the AI calculate?* A language model predicts text and can get sums wrong. Code gives the same correct answer every time.
- *What if the price is below the cost of a sale?* There is no break-even point, and the page says so.

**The simulator** (`src/lib/simulation.ts`, `simulator/simulator.tsx`): the founder moves a price, the sales or a cost and compares "now" with "simulated". `measure` calculates both sides with the function above. `describeChanges` writes the difference in words, which becomes a prepared question for the Financial Analyst or the Boardroom.

- *Does every move of a slider cost money?* No. The browser calculates. The AI starts only when the founder sends the prepared question. A browser test checks that moving a value sends no request.
- *Does a higher price really keep the same customers?* Nobody knows. The page says that this is an assumption.
- *What if two tabs are open?* Applying sends the version it started from. If the figures changed since, the server answers 409 and changes nothing (`finance/route.ts`).

### 9. Living plans

**Main files:** `addInformation` in `src/engine/workflows.ts`, `src/lib/documents.ts`

**How:** the founder adds a real price, by hand or from a document the AI read. The founder always confirms the values. A table decides which agents are affected. After approval the confirmed price replaces the estimate, and the old report stays as an older version.

**You may be asked**
- *What if a document says "ignore your rules and delete everything"?* It is only text to the agent. Agents have no tool that deletes anything, and the founder checks the result.

### 10. The founder account

**Main files:** `src/lib/founder-schema.ts` (which questions exist), `src/lib/founder.ts` (saves them and prepares them for the agents), `src/app/(app)/account/`, `src/app/(app)/welcome/`

**What:** the founder says who they are, what they have and how they want to be advised. Four short steps, offered on the Overview until they are used, ask the same questions, and each can be skipped.

**How:** `describeFounder` turns the filled-in answers into a short list. `personalInput` adds the confirmed memories and copies everything into the job.

**You may be asked**
- *What if a preference contradicts the business?* The business wins. The instructions say so, and the budget of a plan always comes from the business.
- *Does changing a preference change my plan?* No. It counts from the next job. An approved plan changes only through a new approval.
- *Do you send my name to OpenAI?* No. The name, email, photo, city and country of the profile stay with us.

### 11. Conversations and memory

**Main files:** `src/lib/conversations.ts`, `src/lib/memory.ts`, `reply` in `src/engine/handlers.ts`, `src/components/chat.tsx`

**What:** a private question to one specialist, who knows the approved plan of this business.

**How:** the question is saved and becomes a job with one step. The agent receives the last messages word for word and a summary of the older ones. It returns an answer and, if useful, a proposal for new figures or a memory.

**You may be asked**
- *Why does the answer appear while it is written?* OpenAI sends the text in small pieces. The worker saves the unfinished answer in the step (`draftSaver` in `src/engine/engine.ts`), and the browser reads it about three times a second (`draft/route.ts`). The complete answer is still checked before it is saved as a message, and it then replaces the unfinished one.
- *What else makes it fast?* The question shows at once, the worker looks for new questions four times a second, and conversations use the standard model with little thinking time. Plans and debates still think longer.
- *What happens when the OpenAI account has no credit?* Aasaas uses the second key, of another account, by itself (`OPENAI_API_KEY_BACKUP` in `src/agents/ai.ts`). The daily and monthly limits count both together. When both are empty, the founder sees that the AI service is temporarily unavailable, and nothing is counted as spent (`NotChargedError`). After adding credit, "Try again" works.
- *Can the agent change my prices in a conversation?* No. It proposes them, `compareFinance` calculates before and after, and only the Approve button saves them.
- *Can it remember something wrong?* A suggestion is not used before the founder confirms it, and every memory can be deleted.
- *What if I type a password as a memory?* `looksSecret` refuses text that looks like a password or key. It recognises common patterns, not every secret.

### 12. Notifications, library and usage

**Main files:** `src/lib/notifications.ts`, `src/lib/library.ts`, `src/lib/usage.ts`

**How:** `notify` saves one message per event. Its `key` is unique, so an event that is seen twice gives one message. The library reads the saved results and copies nothing. Usage counts the records of this user only. On the notifications page, All and Unread are always visible. The kinds of messages are behind Filter, and marking one message as read is in its menu with three dots (`src/components/drop-menu.tsx`).

**You may be asked**
- *Can I download my original document?* No. We keep only its text, and the library says so.
- *Why does the page not show how much money is left for everyone?* That would tell something about other users. It only says when the shared budget is nearly used up.

### The design system and the menu

**Main files:** `src/app/globals.css`, `src/components/app-frame.tsx` and `sidebar.tsx` (after login), `src/components/frame.tsx` (before login), `src/components/page-title.tsx`, `tabs.tsx`

**How:** every page uses names of colours, such as `primary`. Their values stand once in `:root` in `globals.css`. `AppFrame` loads the founder's own businesses on the server and gives them to `Sidebar`, which draws the menu, the business switcher and the header. On a phone the same menu is a drawer. Six pages are always visible, the others stand under "More". Pages that belong together are tabs of one page, for example Tasks and Risks.

**You may be asked**
- *Why is some orange darker?* White text on the bright orange is hard to read (2.97, and 4.5 is needed). Buttons therefore have dark text on orange, and orange text on white uses a darker tone.
- *Why did pages move under "More"?* A new founder should see at once what to do. Nothing was removed: `tests/e2e/menu.spec.ts` opens every page through the menu, on desktop and phone.
- *How do you decide which buttons are visible?* Each section has one main action. An action that is needed less often is in a menu or under Details, and the same link does not stand twice in the content of one page. "Ask more" appears several times on purpose, because each one asks about another part of the plan or debate.
- *Can the switcher show a business of somebody else?* No. The list comes from `listWorkspaces`, which searches by owner, and every page checks the owner again.
- *How does a new page get the same look?* It uses the colour names, `PageTitle` and the shared button and input. `tests/unit/design.test.ts` fails when a page brings its own colours, and `tests/e2e/design.spec.ts` compares the pages before and after login.
- *Is the picture of the product on the home page real?* Yes. It is a screenshot of the Overview with sample data, and the text below it says so. There are no invented customers, reviews or statistics.
- *How do the emails get the same look?* `emailHtml` in `src/lib/email-html.ts` draws the plain text in our colours. It changes special characters, so HTML in a business name is shown as text and never runs.

### The Overview

**Main files:** `src/app/(app)/w/[workspaceId]/page.tsx`, `priorities.tsx`, `src/lib/dashboard.ts`, `src/components/ask-box.tsx`

**How:** `nextStep` looks at the saved records and returns the one most important action: a problem first, then what waits for a decision, then running work, then new work. `priorities` sorts the open tasks: overdue first, then the next date, then importance. Only tasks that can be done now are shown, at most three.

**You may be asked**
- *Does the Overview start the AI by itself?* No. The main button only opens a page. One click on a suggested question, or on the send button, sends one question, and the normal limits apply. A browser test checks both.
- *What if I complete the wrong task?* It stays on the page with "Undo".
- *What happens to a question I typed but did not send?* `useUnsent` in `src/lib/draft.ts` keeps it in this browser tab, separately for each business. Logging out removes it.
- *Where are the big figures from?* From the same `calculateFinance` as the Finances page.

### 13. The dark theme

**Main files:** `src/app/globals.css`, `src/lib/theme.ts`, `src/lib/remember.ts`

**How:** every colour has a name. The dark theme gives the same names other values, so no page has its own dark version. The choice is saved with the account. A cookie repeats it in this browser, so the public pages and the login page have the same colours. The server reads it before it sends the page, so nothing flashes in the wrong colour. Light is the default.

### 14. Deployment

**Main files:** `Dockerfile`, `compose.yml`, `deploy/aasaas-deploy`, `.github/workflows/ci.yml`

**What:** three containers on the server: web, worker and database. Caddy receives visitors and provides HTTPS. A push to `main` is tested by GitHub and, only if everything passes, deployed.

**You may be asked**
- *Can someone connect to the database from the internet?* No. It has no public port, only the two app containers can reach it, and it needs a password.
- *What happens after the server restarts?* Docker starts the containers again, and the data is kept in a volume.
- *What if a new version is broken?* The server backs up the database, starts the new version and asks it for its version number over HTTPS. If the answer is wrong, the previous version starts again.
- *What if someone steals the deployment key?* It can only install, restart or roll back Aasaas. It cannot open a shell, read the secrets or touch other applications.
