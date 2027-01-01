# Aasaas

*Aasaas* is Somali for "foundation".

Aasaas is a workspace where a team of AI agents helps someone turn a business idea into a plan they can check, question and act on. The agents research and propose. The founder decides.

It is a final project for the Dugsiiye Mentorship Program.

## The problem

Many people with a business idea cannot pay a market researcher, an analyst and an accountant. They start with untested assumptions and find the gaps after spending their money. A normal AI chat does not help enough: it forgets, it does not challenge itself, and it mixes facts with guesses.

## Current state

| Part | State |
|---|---|
| Accounts, email confirmation, password reset | Built |
| Business workspaces with access control | Built |
| Background worker with crash recovery | Built |
| Seven agents, web research with source checks, versioned reports | Built |
| Founder account: profile, preferences, two-step login, light and dark theme | Built |
| Private conversations with each agent, and a memory the founder controls | Built |
| Notifications, library of results, usage overview, archive and copy of a business | Built |
| Boardroom, founder approval, decisions, tasks, risks | Built |
| Simple workspace: one menu, one next action, three priorities, on desktop, tablet and phone | Built |
| Simulator with saved scenarios and a comparison, calculated without AI | Built |
| Finances calculated by code, plan updates from new information or documents | Built |
| Spending limits checked before every AI request | Built |

Automated tests use a stand-in for the AI and search services. The same journey was also run on the live site with the real services: see the [results](docs/results.md).

## How it works

1. The founder describes a business. The Project Manager asks up to five questions about what is missing.
2. The Market Researcher searches the web. The Business Analyst, Operations Planner, Financial Analyst and Marketing Strategist build on it, and the Critic attacks the result. The Project Manager combines it.
3. Nothing changes until the founder approves. Then the figures, risks and tasks are saved.
4. In the Boardroom, two or three advisers debate one question with the Critic. The founder decides.
5. A real price or customer feedback starts an update: only the affected agents work again, and the founder approves the new version.

## Run it on your computer

You need Node.js 22 or newer and a MongoDB database (installed locally, or a free Atlas cluster).

```bash
npm install
cp .env.example .env.local     # then fill in the values
npm run dev                    # http://localhost:3000
npm run worker:dev             # in a second terminal
```

The agents need an OpenAI key with credit and a free Tavily key. `npm run check:ai` tells you whether your OpenAI key can use the chosen models.

Without a `RESEND_API_KEY`, emails are written to the `.mail` folder. Open the newest file to find the confirmation link.

## Check it

```bash
npm run typecheck
npm run lint
npm test                       # unit and integration tests
npx playwright install chromium
npm run test:e2e               # full user journeys on desktop and phone sizes
```

The tests start their own temporary MongoDB and stand-ins for OpenAI, Tavily and Resend, so they need no keys and cost nothing.

## Documentation

- [Architecture and database](docs/architecture.md)
- [Code walkthrough](docs/walkthrough.md)
- [Deployment](docs/deployment.md)
- [Final project requirements checklist](docs/compliance.md)
- [Test results, AI times and costs, known limitations](docs/results.md)

## License

[MIT](LICENSE)
