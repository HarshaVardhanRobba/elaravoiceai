import { PGlite } from "@electric-sql/pglite";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";

import * as schema from "@/db/schema";

/** A real Postgres running in memory, with the tables from src/db/schema.ts. */
export async function createTestDb() {
  const client = new PGlite();
  const statements = await generateMigration(
    generateDrizzleJson({}),
    generateDrizzleJson(schema),
  );
  for (const statement of statements) await client.exec(statement);
  return drizzle(client, { schema });
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;

type MeetingValues = Partial<typeof schema.meetings.$inferInsert>;

let sequence = 0;

/** Inserts a user, one agent and one meeting with unique ids. */
export async function seedMeeting(db: TestDb, values: MeetingValues = {}) {
  const n = ++sequence;
  const userId = `user-${n}`;
  const agentId = `agent-${n}`;
  const meetingId = `meeting-${n}`;

  await db.insert(schema.user).values({ id: userId, name: "Test User", email: `u${n}@example.com` });
  await db.insert(schema.agents).values({ id: agentId, userId, name: "Tutor", instructions: "Teach physics." });
  await db.insert(schema.meetings).values({ id: meetingId, userId, agentId, name: "Lesson", ...values });

  return { userId, agentId, meetingId };
}

export async function getMeeting(db: TestDb, id: string) {
  const [meeting] = await db.select().from(schema.meetings).where(eq(schema.meetings.id, id));
  return meeting;
}
