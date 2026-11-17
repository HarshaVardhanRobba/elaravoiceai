<div align="center">

<h1>Elara</h1>

<p><strong>Talk to your own AI agent on a video call, then get the recording, transcript and summary.</strong></p>

<p>Elara is a web app where you write instructions for an AI agent, meet it on a live call, and ask it questions about the call afterwards.</p>

<p>
  <a href="docs/RESULTS.md"><strong>Results</strong></a> ·
  <a href="docs/ARCHITECTURE.md"><strong>Architecture</strong></a> ·
  <a href="docs/SETUP.md"><strong>Setup</strong></a> ·
  <a href="docs/API.md"><strong>API</strong></a> ·
  <a href="docs/TESTING.md"><strong>Testing</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Stream-Video_and_Chat-005FFF" alt="Stream Video and Chat" />
  <img src="https://img.shields.io/badge/OpenAI-Realtime-412991" alt="OpenAI Realtime" />
  <a href="https://github.com/HarshaVardhanRobba/Elara---voice-ai/actions/workflows/tests.yml"><img src="https://github.com/HarshaVardhanRobba/Elara---voice-ai/actions/workflows/tests.yml/badge.svg" alt="Test workflow status" /></a>
  <img src="https://img.shields.io/badge/tests-25_passing-brightgreen" alt="25 passing tests" />
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license" />
</p>

</div>

> **In one line:** you create an agent, join a video call where it listens and speaks, and after the call Elara saves the recording and transcript, writes a summary, and lets you chat with the agent about it.

<p align="center">
  <a href="docs/media/demo.mp4"><img src="docs/images/demo-thumbnail.png" alt="Watch the demo recording" width="640" /></a>
  <br />
  <em><a href="docs/media/demo.mp4">Watch the demo</a>: the recording of a call with a voice agent (1 min 52 s, turn sound on)</em>
</p>

The app is live at [elaravoiceai.onrender.com](https://elaravoiceai.onrender.com). The first page load can be slow ([measured](docs/RESULTS.md)).

---

## Overview

Elara joins three jobs that are often done with separate tools: holding a call, keeping notes of it, and looking things up later. You describe how the agent should behave in plain text. The agent then takes part in the call by voice. When the call ends, a background job (work that runs after the request has finished) turns the transcript into a written summary.

| What | Why it matters |
|------|----------------|
| An **agent**: a name plus written instructions | You decide how the AI behaves, without writing code |
| A **live voice call** with that agent | You speak instead of typing |
| An automatic **record** of each meeting | Recording, transcript and summary are kept in one place |
| **Ask AI**: a chat about a finished meeting | You can ask a question instead of replaying the call |

### Highlights

<table>
  <tr>
    <td width="50%" valign="top"><strong>Live voice agent</strong><br />The agent connects to the call through OpenAI Realtime (speech in, speech out) and is asked to greet you in 1 short sentence.</td>
    <td width="50%" valign="top"><strong>Automatic recording and transcript</strong><br />Every meeting is created with recording at 1080p and English transcription switched on.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><strong>Written summary</strong><br />The <code>gpt-4o-mini</code> model writes a summary in 2 parts: an overview and notes grouped by theme.</td>
    <td width="50%" valign="top"><strong>Ask AI</strong><br />The agent answers from the summary, its instructions and up to 5 earlier chat messages.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><strong>Guards against repeated events</strong><br />2 guards, one in the database and one in server memory, stop a re-sent event from adding a second agent.</td>
    <td width="50%" valign="top"><strong>Searchable history</strong><br />Meetings can be filtered by name, agent and 5 status values, and transcripts have text search.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><strong>Sign-in</strong><br />3 ways to sign in: email and password, GitHub, or Google.</td>
    <td width="50%" valign="top"><strong>Free and paid plans</strong><br />The free plan allows 5 agents and 5 meetings; billing runs through Polar, currently in its test mode (sandbox).</td>
  </tr>
</table>

---

## Status

| Built | Not yet built |
|-------|---------------|
| Create, list, search, rename and delete agents | Automated test of the live voice call |
| Create, edit and delete meetings | Cancelling a meeting (the status and screen exist, but nothing sets it) |
| Live video call with a voice agent | Real (non-sandbox) payments |
| Recording, transcript, summary, Ask AI chat | Transcription in languages other than English |
| Sign-in and plan limits | Running more than one server instance |

---

## The problem

| Problem | What actually happens |
|---------|-----------------------|
| Notes compete with talking | You either follow the conversation or write it down |
| Recordings are slow to search | Finding one decision means replaying the call |
| General chatbots do not know your meeting | You paste text in and explain the background again |
| Voice AI is hard to wire into a video call | Audio, tokens and live connections must all be handled |
| Call events arrive late or twice | A re-sent event can start a second agent that talks over the first |
| Results arrive at different times | A meeting looks finished while its transcript or recording is still missing |

<p align="center"><em>Image coming soon: how a meeting is handled without Elara.</em></p>

<!-- ![The problem](docs/images/problem.png) -->

---

## How it solves it

Elara lets Stream (a hosted video and chat service) carry the audio and video, and uses Stream's webhooks (HTTP calls that report an event) to move each meeting from one state to the next.

```mermaid
flowchart LR
    A[You join the call] --> B[Stream sends session_started]
    B --> C[Elara webhook]
    C --> D[Voice agent joins the call]
    D <--> A
    A --> E[Call ends]
    E --> F[Transcript and recording ready]
    F --> G[Inngest job writes summary]
    G --> H[(Neon Postgres)]
    H --> I[Meeting page and Ask AI]
```

| Step | Component | What it does |
|------|-----------|--------------|
| 1. Set up | Next.js app and tRPC API | Saves the agent and meeting, creates the call in Stream |
| 2. Call | Stream Video | Carries audio and video, records, transcribes |
| 3. Agent | OpenAI Realtime | Listens and speaks inside the call |
| 4. Events | `POST /api/webhook` | Checks each event's signature and updates the meeting |
| 5. Summary | Inngest (runs background jobs) | Reads the transcript, names the speakers, writes the summary |
| 6. Follow-up | Stream Chat and `gpt-4o-mini` | Answers questions about the finished meeting |

| Problem | How Elara solves it |
|---------|---------------------|
| Notes compete with talking | Recording and transcription start on their own |
| Recordings are slow to search | Summary, searchable transcript and recording on one page |
| General chatbots do not know your meeting | Ask AI is given that meeting's summary |
| Voice AI is hard to wire into a video call | Stream's `connectOpenAi` places the model in the call |
| Call events arrive late or twice | The meeting is claimed in one database update before the agent connects |
| Results arrive at different times | The meeting is `completed` only when summary, transcript and recording all exist |

<p align="center"><em>Image coming soon: the meeting life cycle.</em></p>

<!-- ![Meeting life cycle](docs/images/lifecycle.png) -->

Full design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Before and after

The "before" column is the manual approach: a video call tool, hand-written notes and a separate chatbot.

| Measure | Manual approach | With Elara |
|---------|-----------------|------------|
| Time from end of call to summary | coming soon | coming soon |
| Time to find one decision in a past call | coming soon | coming soon |
| Time for the agent to join a call | no agent | coming soon |
| Delay before the agent replies | no agent | coming soon |
| Running cost per meeting | coming soon | coming soon |

None of these have been measured yet, so no speed or cost claim is made. What has been measured is in [docs/RESULTS.md](docs/RESULTS.md).

---

## Results and screenshots

### Test results

![Tests by file: 25 passed, 1 skipped](docs/images/tests-by-file.png)

![Line coverage by file: 47.8% overall](docs/images/coverage-by-file.png)

Coverage means the share of code lines that ran during the tests.

![Playwright report: 6 passed, 1 skipped](docs/images/playwright-report.png)

Screenshots taken by the browser tests:

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/test-signup-page.png" alt="Sign-up page" /><br /><em>The landing page leads to sign-up</em></td>
    <td align="center" width="33%"><img src="docs/images/test-signup-validation.png" alt="Sign-up form showing required-field errors" /><br /><em>An empty form is refused</em></td>
    <td align="center" width="33%"><img src="docs/images/test-signin-redirect.png" alt="Sign-in page" /><br /><em>A signed-out visitor is sent to sign-in</em></td>
  </tr>
</table>

### App screenshots

From the live app.

<table>
  <tr>
    <td align="center" width="50%"><a href="docs/images/app-meetings.png"><img src="docs/images/app-meetings.png" alt="Meetings list with name, status and agent filters" /></a><br /><em>Meetings list with name, status and agent filters</em></td>
    <td align="center" width="50%"><a href="docs/images/app-agents.png"><img src="docs/images/app-agents.png" alt="Agents list" /></a><br /><em>Agents list</em></td>
  </tr>
  <tr>
    <td align="center" width="50%"><a href="docs/images/app-summary.png"><img src="docs/images/app-summary.png" alt="Meeting summary written after the call" /></a><br /><em>Meeting summary written after the call</em></td>
    <td align="center" width="50%"><a href="docs/images/app-transcript.png"><img src="docs/images/app-transcript.png" alt="Searchable transcript" /></a><br /><em>Searchable transcript</em></td>
  </tr>
  <tr>
    <td align="center" width="50%"><a href="docs/images/app-recording.png"><img src="docs/images/app-recording.png" alt="Call recording" /></a><br /><em>Call recording</em></td>
    <td align="center" width="50%"><a href="docs/images/app-ask-ai.png"><img src="docs/images/app-ask-ai.png" alt="Ask AI chat about the meeting" /></a><br /><em>Ask AI chat about the meeting</em></td>
  </tr>
  <tr>
    <td align="center" width="50%"><a href="docs/images/app-upgrade.png"><img src="docs/images/app-upgrade.png" alt="Upgrade page (test payments only)" /></a><br /><em>Upgrade page (test payments only)</em></td>
  </tr>
</table>

---

## Setup info

| Tool | Windows | Linux | macOS |
|------|---------|-------|-------|
| Node.js 20.9 or newer (includes npm) | [Installer](https://nodejs.org/en/download) | [Package or nvm](https://nodejs.org/en/download) | [Installer](https://nodejs.org/en/download) |
| Git | [Git for Windows](https://git-scm.com/download/win) | [Package](https://git-scm.com/download/linux) | [Installer](https://git-scm.com/download/mac) |
| ngrok (gives your computer a public address) | [Download](https://ngrok.com/download) | [Download](https://ngrok.com/download) | [Download](https://ngrok.com/download) |

You also need accounts at [Stream](https://getstream.io), [OpenAI](https://platform.openai.com) (with Realtime access), [Neon](https://neon.tech) (hosted Postgres database) and [Polar sandbox](https://sandbox.polar.sh) (test billing).

### 1. Clone

Same on every OS.

```bash
git clone https://github.com/HarshaVardhanRobba/Elara---voice-ai.git
cd Elara---voice-ai
npm install
```

### 2. Set the environment

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux and macOS:

```bash
cp .env.example .env
```

| Variable | How to get it |
|----------|---------------|
| `DATABASE_URL` | Neon project, connection string |
| `BETTER_AUTH_SECRET` | Any long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `BETTER_AUTH_URL` | `http://localhost:3000` for local work |
| `NEXT_PUBLIC_STREAM_VIDEO_API_KEY`, `STREAM_VIDEO_SECRET_KEY` | Stream app, API key and secret |
| `NEXT_PUBLIC_STREAM_CHAT_API_KEY`, `STREAM_CHAT_SECRET_KEY` | The same key and secret from the same Stream app |
| `OPENAI_API_KEY` | OpenAI platform, API keys |
| `POLAR_ACCESS_TOKEN` | Polar **sandbox** organization, access token |

GitHub and Google sign-in need extra values; see [docs/SETUP.md](docs/SETUP.md).

### 3. Start it

Same on every OS. Create the database tables once:

```bash
npm run db:push
```

Then run each of these in its own terminal:

```bash
npm run dev            # the app, on http://localhost:3000
npm run db:inngest     # the local background job server
ngrok http 3000        # the public address for webhooks
```

In the Stream dashboard, set the webhook URL for both Video and Chat to `https://<your-ngrok-address>/api/webhook`.

### 4. Use it

1. Open `http://localhost:3000` and sign up.
2. Create an agent: a name and its instructions.
3. Create a meeting with that agent, then choose **Start Meeting**.
4. Allow the camera and microphone, then join. The agent greets you.
5. Leave the call. The meeting page shows the results when they are ready.

<details>
<summary>Check the server from the command line</summary>

Windows PowerShell:

```powershell
Invoke-RestMethod http://localhost:3000/api/webhook
```

Linux and macOS:

```bash
curl http://localhost:3000/api/webhook
```

The expected answer is `{"status":"warm"}`. More requests are in [docs/API.md](docs/API.md).

</details>

### 5. Run the tests

Same on every OS.

```bash
npm test                          # 19 unit tests, no accounts needed
npx playwright install chromium   # once
npm run test:e2e                  # 6 browser tests, needs a filled .env
```

Details, coverage and the browser report: [docs/TESTING.md](docs/TESTING.md).

Per-system steps, deployment and every setting: [docs/SETUP.md](docs/SETUP.md).

---

## Project structure

```text
.
├── src/
│   ├── app/
│   │   ├── (marketing)/        # public landing page
│   │   ├── (auth)/             # sign-in and sign-up pages
│   │   ├── (dashboard)/        # agents, meetings and upgrade pages
│   │   ├── call/[meetingId]/   # the live call page
│   │   └── api/
│   │       ├── auth/           # sign-in endpoints
│   │       ├── trpc/           # the app's own API
│   │       ├── inngest/        # entry point for background jobs
│   │       └── webhook/        # Stream events: agent, meeting state, Ask AI
│   ├── modules/                # code grouped by feature
│   │   ├── agents/             # agent API and screens
│   │   ├── meetings/           # meeting API and screens
│   │   ├── call/               # lobby, live call, call ended
│   │   ├── premium/            # plans and billing
│   │   ├── auth/               # sign-in and sign-up forms
│   │   ├── dashboard/          # sidebar and top bar
│   │   └── home/               # landing page content
│   ├── components/             # shared interface pieces
│   ├── db/                     # database tables and connection
│   ├── inngest/                # the summary job
│   ├── lib/                    # clients for Stream, Polar and sign-in
│   └── trpc/                   # API setup and access rules
├── tests/                      # unit and browser tests
├── .github/workflows/          # runs the tests on GitHub
├── scripts/dev-warm.mjs        # starts the dev server and prepares the webhook
├── docs/                       # detailed documentation
├── drizzle.config.ts           # database tool settings
├── next.config.ts              # Next.js settings
└── .env.example                # list of settings to fill in
```

---

## Learn more

| Document | What is in it |
|----------|---------------|
| [docs/RESULTS.md](docs/RESULTS.md) | Measured numbers, method, and what is not measured |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Diagrams, request flow, design decisions, what did not work |
| [docs/SETUP.md](docs/SETUP.md) | Setup per OS, deployment, all settings |
| [docs/API.md](docs/API.md) | Endpoints, request and response shapes, errors, code map |
| [docs/TESTING.md](docs/TESTING.md) | Test results, what each file covers, how to run them |

## Tech stack

| Layer | Technology |
|-------|------------|
| Language | TypeScript 5 |
| Web framework | Next.js 16, React 18 |
| Interface | Tailwind CSS 4, Radix UI |
| API | tRPC (typed functions called from the browser), TanStack Query, Zod |
| Database | Neon Postgres, Drizzle ORM (database library) |
| Sign-in and billing | Better Auth, Polar |
| Calls and chat | Stream Video, Stream Chat |
| AI | OpenAI Realtime, `gpt-4o-mini` |
| Background jobs | Inngest |
| Hosting | Render |

## Inspiration

TODO: write, in your own words, why you built Elara.

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [MIT license](LICENSE).

<div align="center">
<sub>Built with Next.js, Stream, OpenAI and Inngest.</sub>
</div>
