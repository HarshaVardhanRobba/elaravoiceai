[← Back to README](../README.md)

# Setup

## 1. Install the tools

| System | Commands |
|--------|----------|
| Windows (PowerShell) | `winget install OpenJS.NodeJS.LTS` and `winget install Git.Git` |
| macOS (with Homebrew) | `brew install node git` |
| Linux | Install Node.js 20.9 or newer from [nodejs.org](https://nodejs.org/en/download) or with nvm; install `git` with your package manager |

Install ngrok from [ngrok.com/download](https://ngrok.com/download), then register your token once (same on every OS):

```bash
ngrok config add-authtoken <your-token>
```

## 2. Get the code

Same on every OS.

```bash
git clone https://github.com/HarshaVardhanRobba/Elara---voice-ai.git
cd Elara---voice-ai
npm install
```

## 3. Create the settings file

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux and macOS:

```bash
cp .env.example .env
```

## 4. Set up the services

| Service | What to do |
|---------|------------|
| Neon | Create a project and copy the connection string. The code uses Neon's HTTP driver, so a plain local Postgres will not work without code changes |
| Stream | Create one app with Video and Chat. Use its key and secret for both variable pairs: webhook signatures from Video and Chat are checked with the video secret |
| OpenAI | Create an API key on a project with Realtime access and credit |
| Polar | Create a [sandbox](https://sandbox.polar.sh) organization and access token. The code is fixed to the sandbox. Sign-up creates a Polar customer, so the token is required |
| Polar products (optional) | Recurring products appear on `/upgrade`. Metadata `type` (`monthly`, `yearly`, `enterprise`) sets the order, `variant=highlighted` and `badge` change the card |
| GitHub sign-in (optional) | OAuth app with callback `<BETTER_AUTH_URL>/api/auth/callback/github` |
| Google sign-in (optional) | OAuth client with callback `<BETTER_AUTH_URL>/api/auth/callback/google` |

## 5. Create the tables and run

Same on every OS.

```bash
npm run db:push
```

Then run each of these in its own terminal:

```bash
npm run dev
npm run db:inngest
ngrok http 3000
```

Set the Stream webhook URL (Video and Chat) to `https://<your-ngrok-address>/api/webhook`.

`npm run db:webhook` also starts ngrok, but with the author's reserved domain. Change it in `package.json` before using it.

| Script | What it does |
|--------|--------------|
| `npm run dev` | Development server, then calls `/api/webhook` once so it is compiled |
| `npm run dev:raw` | Development server without that call |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | Lint |
| `npm run db:push` | Apply the table definitions to the database |
| `npm run db:studio` | Browse the database |
| `npm run db:inngest` | Local Inngest server |

## Configuration

| Variable | Required | Used for | Read by |
|----------|----------|----------|---------|
| `DATABASE_URL` | yes | Database connection | `src/db/index.ts`, `drizzle.config.ts` |
| `BETTER_AUTH_SECRET` | yes | Signing sessions | Better Auth library |
| `BETTER_AUTH_URL` | yes | Public address of the app | Better Auth library |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | for GitHub sign-in | OAuth | `src/lib/auth.ts` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | for Google sign-in | OAuth | `src/lib/auth.ts` |
| `NEXT_PUBLIC_STREAM_VIDEO_API_KEY` | yes | Video, visible to the browser | `src/lib/stream-video.ts`, call screen, webhook |
| `STREAM_VIDEO_SECRET_KEY` | yes | Video server calls and webhook check | `src/lib/stream-video.ts`, webhook |
| `NEXT_PUBLIC_STREAM_CHAT_API_KEY` | yes | Chat, visible to the browser | `src/lib/stream-chat.ts`, chat screen |
| `STREAM_CHAT_SECRET_KEY` | yes | Chat server calls | `src/lib/stream-chat.ts` |
| `OPENAI_API_KEY` | yes | Voice agent, summary, Ask AI | webhook, summary job |
| `POLAR_ACCESS_TOKEN` | yes | Billing and plan limits | `src/lib/polar.ts` |
| `INNGEST_EVENT_KEY` | in production | Sending job events | Inngest library |
| `INNGEST_SIGNING_KEY` | in production | Verifying job requests | Inngest library |
| `NEXT_PUBLIC_API_URL` | no | Server-side address of the app's API | `src/trpc/client.tsx` |
| `PORT` | no | Port, default 3000 | `scripts/dev-warm.mjs`, Next.js |

## Deployment on Render

The repository has no deployment file, so the service is set up in the Render dashboard.

| Item | Value |
|------|-------|
| Services | One Web Service. Neon, Stream, OpenAI, Inngest and Polar are hosted elsewhere |
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Port | Next.js listens on `PORT` |
| Volumes | none; the app stores nothing on its own disk |
| Health check path | `/api/webhook` (returns `{"status":"warm"}`) |
| Restart policy | Render's default; nothing is set in the repository |
| Instances | one (the agent guard is held in memory) |

Steps:

1. Create the Web Service from the GitHub repository.
2. Add the variables above. Set `BETTER_AUTH_URL` to the Render address.
3. Run `npm run db:push` from your computer against the production `DATABASE_URL`.
4. In Inngest, register the app at `https://<your-app>.onrender.com/api/inngest`.
5. Set the Stream webhook URL to `https://<your-app>.onrender.com/api/webhook`.
6. Add the production OAuth callback addresses.

A Stream app has to point at either your ngrok address or Render. A separate Stream app for development avoids switching.

## Applying changes

| Change | Locally | On Render |
|--------|---------|-----------|
| Code | Reloads on save | Push to the connected branch (with auto-deploy on) |
| `.env` value | Restart `npm run dev` | Edit in the dashboard and redeploy |
| `NEXT_PUBLIC_*` value | Restart | Rebuild: these are written into the build |
| Table definitions | `npm run db:push` | `npm run db:push` against the production database |

Avoid deploying during a call: a restart disconnects the agent.
