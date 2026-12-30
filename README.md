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
| Background worker with crash recovery | Built, no agents connected yet |
| Seven agents, web research, reports, spending limits | Next (Day 2) |
| Boardroom, finances, plan updates, decisions, tasks | Day 3 |

## Run it on your computer

You need Node.js 22 or newer and a MongoDB database (installed locally, or a free Atlas cluster).

```bash
npm install
cp .env.example .env.local     # then fill in the values
npm run dev                    # http://localhost:3000
npm run worker:dev             # in a second terminal
```

Without a `RESEND_API_KEY`, emails are written to the `.mail` folder. Open the newest file to find the confirmation link.

## Check it

```bash
npm run typecheck
npm run lint
npm test                       # unit and integration tests
npx playwright install chromium
npm run test:e2e               # full user journeys on desktop and phone sizes
```

The tests start their own temporary MongoDB.

## Documentation

- [Architecture and database](docs/architecture.md)
- [Code walkthrough](docs/walkthrough.md)
- [Deployment](docs/deployment.md)
- [Final project requirements checklist](docs/compliance.md)

## License

[MIT](LICENSE)
