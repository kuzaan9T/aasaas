# Contributing

1. Follow "Run it on your computer" in the [README](README.md). Tests need no API keys.
2. Make one change per pull request, and add a test when behaviour changes.
3. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e`. GitHub runs the same checks.

Keep these rules in mind. They are explained in [docs/architecture.md](docs/architecture.md).

- Agents only propose. Only the founder's approval changes a business.
- Code does the calculations, not the AI.
- Every paid request goes through `withBudget`.
- Every business route uses `workspaceRoute`.
- Never commit keys or `.env` files.
