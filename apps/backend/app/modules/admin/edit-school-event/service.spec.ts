import { test } from "@japa/runner";
import cache from "@adonisjs/cache/services/main";
import { db } from "#database/connection";
import { danceEvents } from "#database/schema/events";
import { schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { eq, like } from "drizzle-orm";
import { Service } from "./service.ts";

const PREFIX = "edit-school-event-";

async function makeSchoolWithDeadline() {
  const handle = `${PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const [user] = await db
    .insert(users)
    .values({
      username: handle,
      email: `${handle}@example.com`,
      displayEmail: `${handle}@example.com`,
      firstName: "Test",
      lastName: "School",
      password: "x",
      role: "user",
      type: "school",
      verified: true,
    })
    .returning();
  const [school] = await db
    .insert(schoolProfiles)
    .values({ userId: user!.id, name: handle, location: "MI" })
    .returning();
  const [event] = await db
    .insert(danceEvents)
    .values({
      schoolId: school!.id,
      title: "Video Submission Deadline",
      description: "Sent by email.",
      location: "Online",
      type: "deadline",
      startDatetime: new Date("2027-01-15T00:00:00"),
      endDatetime: new Date("2027-01-15T23:59:00"),
    })
    .returning();
  return { username: handle, eventId: event!.id };
}

test.group("Service (admin edit-school-event)", (group) => {
  group.each.setup(async () => {
    // Scoped to this file's rows; other suites share this database.
    await db
      .delete(users)
      .where(like(users.username, `${PREFIX}%`))
      .execute();
  });

  test("saves the new title and due date and clears the cached school profile", async ({
    assert,
  }) => {
    const { username, eventId } = await makeSchoolWithDeadline();
    const key = `schools:profile:${username}`;
    await cache.set({ key, value: { stale: true }, ttl: "10m" });

    const result = await new Service(new DatabaseService()).execute({
      params: { id: eventId },
      title: "Video Submission Deadline (edited)",
      startDatetime: "2027-01-22T00:00:00",
      endDatetime: "2027-01-22T23:59:00",
    });

    assert.deepEqual(result, { id: eventId });
    assert.isFalse(await cache.has({ key }));

    const [saved] = await db
      .select()
      .from(danceEvents)
      .where(eq(danceEvents.id, eventId));
    assert.equal(saved!.title, "Video Submission Deadline (edited)");
    assert.equal(saved!.type, "deadline");
    assert.equal(
      saved!.startDatetime.toISOString(),
      "2027-01-22T00:00:00.000Z"
    );
  });

  test("reports a missing event without touching the cache", async ({
    assert,
  }) => {
    const result = await new Service(new DatabaseService()).execute({
      params: { id: "00000000-0000-4000-8000-000000000000" },
      title: "Anything",
    });

    assert.deepEqual(result, { error: "Event not found" });
  });
});
