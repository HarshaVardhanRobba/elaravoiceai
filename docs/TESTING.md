[← Back to README](../README.md)

# Testing

## Current state

The repository has **no automated tests**: no test files and no `test` script. So there is no pass, skip or duration figure.

## Checks that exist

Same on every OS. Results from 2026-12-07.

| Command | What it checks | Result |
|---------|----------------|--------|
| `npx tsc --noEmit` | Types | passes |
| `npm run lint` | Code rules | 3 errors, 29 warnings |
| `npm run build` | The app compiles for production | passes on a machine with a filled `.env` and internet access (for fonts) |

The errors reported are the rule `react-hooks/set-state-in-effect`, in the call and chat screens.

## Scripts

There are no end-to-end test scripts. `scripts/dev-warm.mjs` is a development helper, not a test: it starts `next dev` and calls `/api/webhook` once a second, up to 60 times, until it answers.

## Manual end-to-end check

Run the app, Inngest and ngrok as described in [SETUP.md](SETUP.md).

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

## Tests worth adding first

- `promoteMeetingIfReady`: only completes when all three results exist.
- Webhook: rejects a missing or wrong signature.
- Webhook: a repeated `call.session_started` connects one agent.
- Free plan limit at 5 agents and 5 meetings.
