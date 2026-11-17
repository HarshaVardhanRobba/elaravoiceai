[← Back to README](../README.md)

# Results

## Measured

Setup for the local checks: Windows 11, Node.js 22.15.0, npm 11.19.0, measured on 2026-12-07 on a developer machine.

| Measure | Value | Method |
|---------|-------|--------|
| Unit tests | 19 passed, 0 skipped, 14.8 s | `npm run test:coverage` |
| Browser tests | 6 passed, 1 skipped, 1.6 min with the build | `npm run test:e2e` |
| Line coverage of targeted server code | 47.8% | Same coverage run; see [TESTING.md](TESTING.md) |
| Type check | passes | `npx tsc --noEmit` |
| Lint | 32 problems: 3 errors, 29 warnings | `npm run lint` |
| Production build | succeeds; compile step 29.1 s | `npm run build`, one successful run |
| Static page generation | 11 of 11 steps, in 2.5 s | Output of the same build |
| First response from the live site | HTTP 200 after 64.7 s | One `curl` request to `https://elaravoiceai.onrender.com` |

Notes:

- An earlier build on the same day failed while loading Google Fonts. The next run succeeded.
- The 64.7 s figure is a single request. A sleeping server is a likely cause, but this was not confirmed.

## Recorded in the git history

| Observation | Source |
|-------------|--------|
| With `@stream-io/openai-realtime-api` 0.3.x the agent's connection closed about 0.4 s after it joined. Version 0.4.2 fixed it. | Commit `f0a215b`, 2026-09-20. The commit does not record the measuring method |

## Not measured yet

| Measure | Value |
|---------|-------|
| Time for the agent to join a call | coming soon |
| Delay between the end of your speech and the agent's reply | coming soon |
| Time from end of call to finished summary | coming soon |
| Summary accuracy | coming soon |
| Ask AI answer accuracy | coming soon |
| Cost per meeting (Stream and OpenAI) | coming soon |
| Number of calls the server can hold at once | coming soon |

The server logs print the time of each agent connection step, tagged `[agent <meetingId>]`. They are a starting point for the join-time measurement.

## Charts

![Tests by file: 25 passed, 1 skipped](images/tests-by-file.png)

![Line coverage by file: 47.8% overall](images/coverage-by-file.png)

Charts of agent join time and reply delay are coming soon.

<!-- ![Agent join time](images/join-time.png) -->

<!-- ![Reply delay](images/latency.png) -->

## Screenshots

Playwright report from the browser test run:

![Playwright report: 6 passed, 1 skipped](images/playwright-report.png)

Coverage report from the unit tests, generated on 2026-12-08:

![Coverage report: 47.77% of lines](images/coverage-report.png)

Pages captured by the browser tests:

<table>
  <tr>
    <td align="center" width="33%"><img src="images/test-signup-page.png" alt="Sign-up page" /><br /><em>The landing page leads to sign-up</em></td>
    <td align="center" width="33%"><img src="images/test-signup-validation.png" alt="Sign-up form showing required-field errors" /><br /><em>An empty form is refused</em></td>
    <td align="center" width="33%"><img src="images/test-signin-redirect.png" alt="Sign-in page" /><br /><em>A signed-out visitor is sent to sign-in</em></td>
  </tr>
</table>

Screens of the signed-in app, taken from the live site:

<table>
  <tr>
    <td align="center" width="50%"><a href="images/app-meetings.png"><img src="images/app-meetings.png" alt="Meetings list with name, status and agent filters" /></a><br /><em>Meetings list with name, status and agent filters</em></td>
    <td align="center" width="50%"><a href="images/app-agents.png"><img src="images/app-agents.png" alt="Agents list" /></a><br /><em>Agents list</em></td>
  </tr>
  <tr>
    <td align="center" width="50%"><a href="images/app-summary.png"><img src="images/app-summary.png" alt="Meeting summary written after the call" /></a><br /><em>Meeting summary written after the call</em></td>
    <td align="center" width="50%"><a href="images/app-transcript.png"><img src="images/app-transcript.png" alt="Searchable transcript" /></a><br /><em>Searchable transcript</em></td>
  </tr>
  <tr>
    <td align="center" width="50%"><a href="images/app-recording.png"><img src="images/app-recording.png" alt="Call recording" /></a><br /><em>Call recording</em></td>
    <td align="center" width="50%"><a href="images/app-ask-ai.png"><img src="images/app-ask-ai.png" alt="Ask AI chat about the meeting" /></a><br /><em>Ask AI chat about the meeting</em></td>
  </tr>
  <tr>
    <td align="center" width="50%"><a href="images/app-upgrade.png"><img src="images/app-upgrade.png" alt="Upgrade page (test payments only)" /></a><br /><em>Upgrade page (test payments only)</em></td>
  </tr>
</table>

The [demo recording](media/demo.mp4) is one call with a voice agent.
