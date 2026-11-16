// The Stream webhook, run against a real in-memory Postgres. Stream, OpenAI and
// Inngest are replaced with fakes; the signature check is Stream's real one.
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDb, getMeeting, seedMeeting, type TestDb } from "../helpers/db";

const fakes = vi.hoisted(() => ({
  secret: "test-secret",
  db: undefined as unknown,
  connectOpenAi: vi.fn(),
  getCall: vi.fn(),
  endCall: vi.fn(),
  sendEvent: vi.fn(),
}));

vi.mock("@/db", () => ({
  get db() {
    return fakes.db;
  },
}));

vi.mock("@/lib/stream-video", async () => {
  const { StreamClient } = await import("@stream-io/node-sdk");
  const real = new StreamClient("test-key", fakes.secret);
  return {
    streamVideo: {
      verifyWebhook: real.verifyWebhook.bind(real),
      video: {
        call: () => ({ get: fakes.getCall, end: fakes.endCall }),
        connectOpenAi: fakes.connectOpenAi,
      },
    },
  };
});

vi.mock("@/lib/stream-chat", () => ({ streamChat: {} }));
vi.mock("@/inngest/client", () => ({ inngest: { send: fakes.sendEvent } }));
vi.mock("openai", () => ({ default: class {} }));

const { POST } = await import("@/app/api/webhook/route");

let db: TestDb;

const realtimeClient = () => ({
  isConnected: () => true,
  on: vi.fn(),
  realtime: { on: vi.fn() },
  updateSession: vi.fn(),
  sendUserMessageContent: vi.fn(),
});

const send = (body: string, signature?: string) =>
  POST(
    new NextRequest("http://localhost/api/webhook", {
      method: "POST",
      body,
      headers: signature ? { "x-signature": signature } : {},
    }),
  );

const sendSigned = (event: object) => {
  const body = JSON.stringify(event);
  return send(body, createHmac("sha256", fakes.secret).update(body).digest("hex"));
};

const sessionStarted = (meetingId: string) => ({
  type: "call.session_started",
  call: { id: meetingId, custom: { meetingId } },
});

beforeAll(async () => {
  db = await createTestDb();
  fakes.db = db;
  for (const method of ["log", "warn", "error"] as const) {
    vi.spyOn(console, method).mockImplementation(() => {});
  }
});

afterAll(() => vi.restoreAllMocks());

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  fakes.connectOpenAi.mockReset().mockImplementation(async () => realtimeClient());
  fakes.getCall.mockReset().mockResolvedValue({ call: { cid: "default:x", session: { participants: [] } } });
  fakes.endCall.mockReset();
  fakes.sendEvent.mockReset();
});

describe("signature check", () => {
  it("rejects a request with no signature", async () => {
    const response = await send("{}");
    expect(response.status).toBe(400);
  });

  it("rejects a request with a wrong signature", async () => {
    const response = await send("{}", "wrong");
    expect(response.status).toBe(401);
  });
});

describe("call.session_started", () => {
  it("marks the meeting active and gives the agent its instructions", async () => {
    const client = realtimeClient();
    fakes.connectOpenAi.mockResolvedValue(client);
    const { meetingId, agentId } = await seedMeeting(db);

    const response = await sendSigned(sessionStarted(meetingId));

    expect(response.status).toBe(200);
    expect((await getMeeting(db, meetingId)).status).toBe("active");
    expect(fakes.connectOpenAi).toHaveBeenCalledWith(expect.objectContaining({ agentUserId: agentId }));
    expect(client.updateSession).toHaveBeenCalledWith(
      expect.objectContaining({ instructions: "Teach physics." }),
    );
  });

  it("connects only one agent when the event is delivered twice at once", async () => {
    const { meetingId } = await seedMeeting(db);

    await Promise.all([
      sendSigned(sessionStarted(meetingId)),
      sendSigned(sessionStarted(meetingId)),
    ]);

    expect(fakes.connectOpenAi).toHaveBeenCalledTimes(1);
  });

  it("returns the meeting to upcomming when the agent cannot connect", async () => {
    fakes.connectOpenAi.mockRejectedValue(new Error("Could not connect"));
    const { meetingId } = await seedMeeting(db);

    const response = await sendSigned(sessionStarted(meetingId));

    expect(response.status).toBe(500);
    const meeting = await getMeeting(db, meetingId);
    expect(meeting.status).toBe("upcomming");
    expect(meeting.startedAt).toBeNull();
  });
});

describe("call.session_participant_left", () => {
  const left = (meetingId: string, userId: string) => ({
    type: "call.session_participant_left",
    call_cid: `default:${meetingId}`,
    participant: { user: { id: userId }, user_session_id: "leaving" },
  });

  it("ends the call when the last person leaves", async () => {
    const { meetingId, userId } = await seedMeeting(db, { status: "active" });

    await sendSigned(left(meetingId, userId));

    expect(fakes.endCall).toHaveBeenCalledTimes(1);
  });

  it("keeps the call open when only the agent leaves", async () => {
    const { meetingId, agentId } = await seedMeeting(db, { status: "active" });

    await sendSigned(left(meetingId, agentId));

    expect(fakes.endCall).not.toHaveBeenCalled();
  });
});

describe("after the call", () => {
  it("marks an ended meeting pending", async () => {
    const { meetingId } = await seedMeeting(db, { status: "active" });

    await sendSigned({ type: "call.session_ended", call: { id: meetingId } });

    const meeting = await getMeeting(db, meetingId);
    expect(meeting.status).toBe("pending");
    expect(meeting.endedAt).not.toBeNull();
  });

  it("saves the transcript and queues the summary job", async () => {
    const { meetingId } = await seedMeeting(db, { status: "pending" });

    await sendSigned({
      type: "call.transcription_ready",
      call_cid: `default:${meetingId}`,
      call_transcription: { url: "https://example.com/t.jsonl" },
    });

    expect((await getMeeting(db, meetingId)).transcriptUrl).toBe("https://example.com/t.jsonl");
    expect(fakes.sendEvent).toHaveBeenCalledWith({
      name: "meetings/processing",
      data: { meetingId, transcriptUrl: "https://example.com/t.jsonl" },
    });
  });
});
