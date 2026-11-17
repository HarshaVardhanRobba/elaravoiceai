[← Back to README](../README.md)

# Testing

## Run the tests

Same on every OS.

```bash
npm install
npm test                  # unit tests, no accounts or .env needed
npm run test:coverage     # unit tests with a coverage report in coverage/
```

Browser tests use Playwright, a tool that drives a real browser. Install its browser once, then run:

```bash
npx playwright install chromium
npm run test:e2e          # builds the app, starts it on port 3100, runs the tests
npm run test:e2e:report   # opens the report with screenshots, video and traces
```

A filled `.env` is needed to build the app. On Linux, use `npx playwright install --with-deps chromium`.

## Results

Run on 2026-12-07, Windows 11, Node.js 22.15.0.

| Suite | Passed | Skipped | Duration |
|-------|--------|---------|----------|
| Unit (Vitest) | 19 | 0 | 14.8 s with coverage |
| Browser (Playwright) | 6 | 1 | 1.6 min, including the app build |

The skipped test is the full sign-up flow, which has not been run yet.

Coverage of the server code the unit tests target (webhook, API procedures, access rules): 47.8% of lines. `src/trpc/init.ts` reaches 92%, the webhook 57%.

## What each file covers

| File | Tests | Covers |
|------|-------|--------|
| `tests/unit/webhook.test.ts` | 9 | Signature check, agent connect, duplicate delivery, rollback on failure, leaving, call end, transcript |
| `tests/unit/meeting-completion.test.ts` | 5 | A meeting completes only with summary, transcript and recording |
| `tests/unit/api-access.test.ts` | 5 | Sign-in required, free plan limit, other users' records hidden when read |
| `tests/e2e/smoke.spec.ts` | 6 | Landing page, form validation, redirects, health endpoint, API refusal |
| `tests/e2e/full-flow.spec.ts` | 1 | Sign up, create an agent, create a meeting |

The unit tests use a real Postgres running in memory (PGlite), built from `src/db/schema.ts`. Stream, OpenAI, Inngest and Polar are replaced with fakes. The webhook signature check is Stream's own code.

## Full flow test

It creates real records in the database, Polar and Stream named in `.env`. Use development accounts only.

Windows PowerShell:

```powershell
$env:E2E_FULL = "1"; npm run test:e2e
```

Linux and macOS:

```bash
E2E_FULL=1 npm run test:e2e
```

## Continuous integration

`.github/workflows/tests.yml` runs on every push to `main` and on pull requests:

| Job | Steps |
|-----|-------|
| Type check and unit tests | `npx tsc --noEmit`, `npm run test:coverage` |
| Browser tests | `npm run test:e2e` with placeholder settings; the full flow test is skipped |

Each run keeps the coverage and Playwright reports as downloadable artifacts. Results are on the [Actions page](https://github.com/HarshaVardhanRobba/Elara---voice-ai/actions).

Lint is not part of the workflow: `npm run lint` currently reports 3 errors and 29 warnings.

## Manual end-to-end check

The live voice call is not automated. Run the app, Inngest and ngrok as described in [SETUP.md](SETUP.md).

| Step | Expected |
|------|----------|
| Open `/api/webhook` | `{"status":"warm"}` |
| Sign up | The dashboard opens |
| Create an agent and a meeting | The meeting is `upcomming` |
| Join the call | The agent joins and greets you; the server logs `[agent <id>]` lines |
| Speak | The agent replies |
| Leave | The meeting becomes `pending` |
| Wait | The meeting becomes `completed` with summary, transcript and recording |
| Ask a question in Ask AI | The agent replies in the chat |
