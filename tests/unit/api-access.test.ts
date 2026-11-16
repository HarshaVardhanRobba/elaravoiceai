// Sign-in requirement, free plan limit and per-user reads in the tRPC API.
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { agents } from "@/db/schema";
import { createTestDb, seedMeeting, type TestDb } from "../helpers/db";

const fakes = vi.hoisted(() => ({
  db: undefined as unknown,
  getSession: vi.fn(),
  getCustomer: vi.fn(),
}));

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  // `cache` only exists in React's server build, which Next.js supplies.
  cache: <T>(fn: T) => fn,
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/db", () => ({
  get db() {
    return fakes.db;
  },
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: fakes.getSession } } }));
vi.mock("@/lib/polar", () => ({
  polarClient: { customers: { getStateExternal: fakes.getCustomer } },
}));
vi.mock("@/lib/stream-video", () => ({ streamVideo: {} }));
vi.mock("@/lib/stream-chat", () => ({ streamChat: {} }));

const { appRouter } = await import("@/trpc/routers/_app");

let db: TestDb;

const api = () => appRouter.createCaller({ userId: "unused" });
const signIn = (userId: string) => fakes.getSession.mockResolvedValue({ user: { id: userId } });
const newAgent = { name: "Coach", Instructions: "Coach me." };

/** Gives the user this many agents in total. */
async function userWithAgents(total: number) {
  const seeded = await seedMeeting(db);
  for (let i = 1; i < total; i++) {
    await db.insert(agents).values({ userId: seeded.userId, name: `Extra ${i}`, instructions: "x" });
  }
  signIn(seeded.userId);
  return seeded;
}

beforeAll(async () => {
  db = await createTestDb();
  fakes.db = db;
});

beforeEach(() => {
  fakes.getSession.mockReset().mockResolvedValue(null);
  fakes.getCustomer.mockReset().mockResolvedValue({ activeSubscriptions: [] });
});

describe("sign-in", () => {
  it("blocks a signed-out visitor", async () => {
    await expect(api().agents.getMany({})).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("free plan limit", () => {
  it("allows the fifth agent", async () => {
    await userWithAgents(4);

    await expect(api().agents.create(newAgent)).resolves.toMatchObject({ name: "Coach" });
  });

  it("refuses the sixth agent", async () => {
    await userWithAgents(5);

    await expect(api().agents.create(newAgent)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("does not limit a subscriber", async () => {
    await userWithAgents(5);
    fakes.getCustomer.mockResolvedValue({ activeSubscriptions: [{ productId: "pro" }] });

    await expect(api().agents.create(newAgent)).resolves.toMatchObject({ name: "Coach" });
  });
});

describe("reading other people's data", () => {
  it("hides another user's agent and meeting", async () => {
    const owner = await seedMeeting(db);
    const other = await seedMeeting(db);
    signIn(other.userId);

    await expect(api().agents.getOne({ id: owner.agentId })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(api().meetings.getOne({ id: owner.meetingId })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
