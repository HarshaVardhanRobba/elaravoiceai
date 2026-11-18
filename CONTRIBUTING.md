# Contributing

## Development setup

Follow [docs/SETUP.md](docs/SETUP.md).

## Checks

There are no automated tests yet. Run:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

See [docs/TESTING.md](docs/TESTING.md) for the current results and the manual end-to-end check.

## Before you open a pull request

- [ ] The type check and build pass.
- [ ] Your change adds no new lint errors or warnings.
- [ ] If you touched calls or the webhook, you ran the manual end-to-end check.
- [ ] New settings are added to `.env.example` and `docs/SETUP.md`.
- [ ] No secrets or `.env` files are committed.

## Reporting a bug

Open an [issue](https://github.com/HarshaVardhanRobba/Elara---voice-ai/issues) with:

- What you did, what you expected and what happened.
- Your operating system, Node.js version and browser.
- Server log lines, especially those starting with `[agent`. Remove keys and tokens first.
