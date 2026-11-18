[← Back to README](../README.md)

# Architecture

## Terms

| Term | Meaning |
|------|---------|
| Agent | A saved name and set of instructions for the AI |
| Meeting | One call between a user and an agent. Its id is also the Stream call id and chat channel id |
| Webhook | An HTTP request a service sends to Elara when something happens |
| HMAC signature | A code made from the request body and a shared secret, proving who sent it |

## System

```mermaid
flowchart TB
    subgraph Browser
      UI[React pages]
      CallUI[Call screen]
      ChatUI[Ask AI chat]
    end
    subgraph Server[Next.js server]
      TRPC[api/trpc]
      AUTH[api/auth]
      HOOK[api/webhook]
      ING[api/inngest]
    end
    DB[(Neon Postgres)]
    SV[Stream Video]
    SC[Stream Chat]
    OA[OpenAI]
    IN[Inngest]
    PO[Polar]

    UI --> TRPC
    UI --> AUTH
    TRPC --> DB
    TRPC --> SV
    TRPC --> SC
    TRPC --> PO
    AUTH --> DB
    AUTH --> PO
    CallUI <--> SV
    ChatUI <--> SC
    SV --> HOOK
    SC --> HOOK
    HOOK --> DB
    HOOK <--> SV
    HOOK --> SC
    HOOK --> OA
    HOOK --> IN
    SV <--> OA
    IN --> ING
    ING --> OA
    ING --> DB
```

## A meeting from start to end

```mermaid
sequenceDiagram
    participant U as User
    participant A as App
    participant S as Stream
    participant O as OpenAI
    participant I as Inngest
    U->>A: Create meeting
    A->>S: Create call (recording and transcription on)
    U->>S: Join call
    S->>A: call.session_started
    A->>A: Claim meeting (upcomming to active)
    A->>S: connectOpenAi
    A->>O: Instructions and greeting request
    U->>S: Leave
    S->>A: call.session_participant_left
    A->>S: End call
    S->>A: call.session_ended
    A->>A: Meeting becomes pending
    S->>A: call.transcription_ready
    A->>I: meetings/processing
    I->>O: Summarize transcript
    I->>A: Save summary
    S->>A: call.recording_ready
    A->>A: Meeting becomes completed
```

The events after the call can arrive in any order.

## Meeting states

The value `upcomming` is spelled this way in the code and database.

```mermaid
stateDiagram-v2
    [*] --> upcomming
    upcomming --> active: session started
    active --> upcomming: agent failed to connect
    active --> pending: session ended
    pending --> completed: summary, transcript and recording saved
```

A fifth value, `cancelled`, exists but no code sets it.

## Webhook events

| Event | Action |
|-------|--------|
| `call.session_started` | Claim the meeting, connect the agent, send instructions, request a greeting |
| `call.session_participant_left` | End the call when no human is left. The agent leaving does not end it |
| `call.session_ended` | Set `pending` and `endedAt` |
| `call.transcription_ready` | Save the transcript URL, send the `meetings/processing` event |
| `call.recording_ready` | Save the recording URL |
| `message.new` | In a completed meeting, reply to the user's message |

Any other event is logged and answered with `{"status":"ok"}`.

## The summary job

`src/inngest/functions.ts`:

1. Download the transcript (JSONL: one JSON object per line).
2. Parse it.
3. Match each speaker id to a user or agent name; unmatched speakers become `Unknown`.
4. Ask `gpt-4o-mini` for a summary with `Overview` and `Notes` sections.
5. Save the summary.
6. Mark the meeting `completed` if it is `pending` and transcript and recording are also saved.

## Data model

```mermaid
erDiagram
    user ||--o{ session : has
    user ||--o{ account : has
    user ||--o{ agents : owns
    user ||--o{ meetings : owns
    agents ||--o{ meetings : attends
```

A `verification` table is also defined for sign-in. Deleting a user or agent deletes its meetings.

## Design decisions and trade-offs

| Decision | Why | Trade-off |
|----------|-----|-----------|
| Stream carries media and connects OpenAI | No custom audio handling | Depends on two outside services |
| Webhooks drive meeting state | State follows what happened in the call, even if the browser closes | Local work needs a public address |
| Claim a meeting with one conditional update | Only one delivery can move it from `upcomming` to `active` | A failed connect must undo the claim |
| Keep an in-memory slot per meeting for the agent | Stops two simultaneous deliveries connecting two agents | Works for one server process only |
| The agent connection lives in the web server process | No separate worker to run | A restart drops the agent; short-lived serverless functions are a poor fit |
| `pending` until all three results exist | The page never shows a half-finished meeting | If one result never arrives, the meeting stays `pending` |
| Summaries run in Inngest | The webhook answers without waiting for the model | If sending the event fails, it is only logged |
| Ask AI uses the summary, not the full transcript | Smaller requests | It cannot answer about details the summary left out |
| Server voice detection (`server_vad`) | The model decides when you stopped talking | No manual push-to-talk |

Fixed values in the code: agent call token 3 hours, user video token 1 hour, chat history 5 messages, summary and chat model `gpt-4o-mini`. The code does not choose the live voice model; the Stream library's default is used.

## What did not work

Taken from commit messages and code comments.

| What failed | Cause | Fix |
|-------------|-------|-----|
| Agent dropped about 0.4 s after joining | `openai-realtime-api` 0.3.x sent a session update without a type, which OpenAI rejected | Upgrade to 0.4.2 |
| Every agent socket write threw `bufferUtil.mask is not a function` | Webpack bundled the optional native helpers of `ws` incorrectly | List them in `serverExternalPackages` in `next.config.ts` |
| The agent stayed silent | `turn_detection` defaults to `null` | Set `server_vad` |
| First webhook in development failed the signature check | `next dev` compiles a route on first request and the body arrived empty | `scripts/dev-warm.mjs` calls the route at startup |
| Two agents could join one call | A slow first delivery made Stream send the event again | Database claim and in-memory slot |

## Stack

| Layer | Technology |
|-------|------------|
| Web | Next.js 16 (App Router), React 18, React Compiler |
| API | tRPC 11, TanStack Query 5, Zod 4 |
| Data | Neon Postgres over HTTP, Drizzle ORM |
| Services | Stream, OpenAI, Inngest, Better Auth, Polar |
