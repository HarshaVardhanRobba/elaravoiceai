// A meeting is completed only when summary, transcript and recording all exist.
import { beforeAll, describe, expect, it, vi } from "vitest";

import { createTestDb, getMeeting, seedMeeting, type TestDb } from "../helpers/db";

const fakes = vi.hoisted(() => ({ db: undefined as unknown }));

vi.mock("@/db", () => ({
  get db() {
    return fakes.db;
  },
}));

const { promoteMeetingIfReady } = await import("@/modules/meetings/server/promote-meeting");

const results = { summary: "Notes", transcriptUrl: "https://t", recordingUrl: "https://r" };

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
  fakes.db = db;
});

describe("promoteMeetingIfReady", () => {
  it("completes a pending meeting that has all three results", async () => {
    const { meetingId } = await seedMeeting(db, { status: "pending", ...results });

    expect(await promoteMeetingIfReady(meetingId)).toBe(true);
    expect((await getMeeting(db, meetingId)).status).toBe("completed");
  });

  it.each(["summary", "transcriptUrl", "recordingUrl"] as const)(
    "waits while %s is missing",
    async (missing) => {
      const { meetingId } = await seedMeeting(db, { status: "pending", ...results, [missing]: null });

      expect(await promoteMeetingIfReady(meetingId)).toBe(false);
      expect((await getMeeting(db, meetingId)).status).toBe("pending");
    },
  );

  it("leaves a meeting that is still in progress alone", async () => {
    const { meetingId } = await seedMeeting(db, { status: "active", ...results });

    expect(await promoteMeetingIfReady(meetingId)).toBe(false);
    expect((await getMeeting(db, meetingId)).status).toBe("active");
  });
});
