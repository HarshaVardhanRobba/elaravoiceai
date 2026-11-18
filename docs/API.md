[← Back to README](../README.md)

# API

## Endpoints

| Path | Methods | Purpose | Auth |
|------|---------|---------|------|
| `/api/trpc/<router>.<procedure>` | GET (reads), POST (writes) | The app's API | Session cookie |
| `/api/auth/*` | GET, POST | Sign-up, sign-in, checkout, billing portal (Better Auth and Polar routes) | per route |
| `/api/webhook` | POST | Stream events | HMAC signature (a code proving Stream sent the request) |
| `/api/webhook` | GET | Warm-up and health check | none |
| `/api/inngest` | GET, POST, PUT | Inngest job entry point | Inngest signing key in production |

## tRPC procedures

tRPC lets the browser call server functions, called procedures. A query reads and a mutation writes. All procedures require a signed-in user.

### agents

| Procedure | Type | Input | Returns |
|-----------|------|-------|---------|
| `getMany` | query | `{ search?, page?, pageSize? }` | `{ items, total, totalPages }`; each item has `meetingsCount` |
| `getOne` | query | `{ id }` | Agent with `meetingsCount` |
| `create` | mutation | `{ name, Instructions }` | Agent. Free plan limit applies |
| `update` | mutation | `{ id, name, Instructions }` | Agent, with the new name |
| `remove` | mutation | `{ id }` | Deleted agent |

### meetings

| Procedure | Type | Input | Returns |
|-----------|------|-------|---------|
| `getMany` | query | `{ search?, page?, pageSize?, agentId?, status? }` | `{ items, total, totalPages }`; each item has `agent`, `duration` (seconds) |
| `getOne` | query | `{ id }` | Meeting with `agent`, `duration` |
| `create` | mutation | `{ name, agentId }` | Meeting; also creates the Stream call. Free plan limit applies |
| `update` | mutation | `{ id, name, agentId }` | Meeting |
| `remove` | mutation | `{ id }` | Deleted meeting |
| `getTranscript` | query | `{ id }` | List of `{ speaker_id, text, type, start_ts, stop_ts, user: { name, image } }`; empty if there is no transcript |
| `generateToken` | mutation | none | Stream Video token, valid 1 hour |
| `generateChatToken` | mutation | none | Stream Chat token |

### premium

| Procedure | Type | Returns |
|-----------|------|---------|
| `getFreeUsage` | query | `{ meetingsCount, agentsCount }`, or `null` with a subscription |
| `getProducts` | query | Recurring Polar products |
| `getCurrentSubscription` | query | The subscribed product, or `null` |

Input rules:

| Field | Rule |
|-------|------|
| `name` | 1 to 100 characters |
| `Instructions` (capital I) | not empty |
| `page` | starts at 1 |
| `pageSize` | 1 to 100, default 2 |
| `search` | matches part of a name, case-sensitive |
| `status` | `upcomming`, `active`, `pending`, `completed` or `cancelled` |

## Examples

<details>
<summary>Sign in and list agents (Linux, macOS, Git Bash)</summary>

```bash
curl -c cookies.txt -X POST http://localhost:3000/api/auth/sign-in/email \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"email":"you@example.com","password":"your-password"}'

curl -b cookies.txt -G http://localhost:3000/api/trpc/agents.getMany \
  --data-urlencode 'input={"page":1,"pageSize":10}'
```

</details>

<details>
<summary>Sign in and list agents (Windows PowerShell)</summary>

```powershell
$body = @{ email = "you@example.com"; password = "your-password" } | ConvertTo-Json
Invoke-RestMethod http://localhost:3000/api/auth/sign-in/email -Method Post -Body $body `
  -ContentType "application/json" -Headers @{ Origin = "http://localhost:3000" } -SessionVariable s

$q = [uri]::EscapeDataString('{"page":1,"pageSize":10}')
Invoke-RestMethod "http://localhost:3000/api/trpc/agents.getMany?input=$q" -WebSession $s
```

</details>

A successful tRPC answer is `{ "result": { "data": ... } }`. An error is `{ "error": { "message", "code", "data": { "code", "httpStatus" } } }`.

## tRPC errors

| Code | HTTP | When |
|------|------|------|
| `BAD_REQUEST` | 400 | Input fails the rules |
| `UNAUTHORIZED` | 401 | No session |
| `FORBIDDEN` | 403 | Free limit reached (5 agents or 5 meetings) |
| `NOT_FOUND` | 404 | No such record for this user |

## Webhook

Request: JSON body from Stream with a `type` field and the `x-signature` header.

| Status | Body | When |
|--------|------|------|
| 200 | `{"status":"ok"}` | Handled, or an unknown event |
| 200 | `{"status":"ignored"}` | Duplicate or not relevant |
| 400 | `error` is `Missing signature`, `Invalid JSON`, `Missing meetingId` or `Missing call_cid` | Bad request |
| 400 | `error` is `GPTResponseText not found` | The model returned no text |
| 401 | `error` is `Invalid signature` | Signature check failed |
| 404 | `error` is `Agent not found` or `Meeting not found` | Missing record |
| 500 | `error` is `Failed to connect agent` or `Internal server error` | Failure |

## Code map

| File | What it holds |
|------|---------------|
| `src/trpc/init.ts` | Sign-in check and free plan limit |
| `src/trpc/routers/_app.ts` | Combines the three routers |
| `src/modules/agents/server/procedures.ts` | `agents` procedures |
| `src/modules/agents/schemas.ts` | Agent input rules |
| `src/modules/meetings/server/procedures.ts` | `meetings` procedures |
| `src/modules/meetings/schemas.ts` | Meeting input rules |
| `src/modules/meetings/server/promote-meeting.ts` | `pending` to `completed` |
| `src/modules/premium/server/procedures.ts` | `premium` procedures |
| `src/app/api/webhook/route.ts` | Webhook handling |
| `src/app/api/trpc/[trpc]/route.ts` | tRPC handler |
| `src/app/api/auth/[...all]/route.ts` | Auth handler |
| `src/app/api/inngest/route.ts` | Inngest handler |
| `src/inngest/functions.ts` | Summary job |
| `src/lib/auth.ts` | Sign-in and billing setup |
| `src/db/schema.ts` | Tables |
| `src/constants.ts` | Page size limits |
