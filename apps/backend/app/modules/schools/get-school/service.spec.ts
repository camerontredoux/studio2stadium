import { test } from "@japa/runner";
import { db } from "#database/connection";
import { danceEvents } from "#database/schema/events";
import { schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { like } from "drizzle-orm";
import { DateTime } from "luxon";
import { Service } from "./service.ts";

const PREFIX = "get-school-deadlines-";

function hoursFromNow(hours: number) {
  return DateTime.now().plus({ hours }).toJSDate();
}

test.group("Service (get-school) profile events", (group) => {
  group.each.setup(async () => {
    // Scoped to this file's rows; other suites share this database.
    await db
      .delete(users)
      .where(like(users.username, `${PREFIX}%`))
      .execute();
  });

  test("keeps deadline-like events for two days past their stored time, and nothing else", async ({
    assert,
  }) => {
    const handle = `${PREFIX}${Date.now()}`;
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

    const base = {
      schoolId: school!.id,
      description: "x",
      location: "Online",
    };
    await db.insert(danceEvents).values([
      {
        ...base,
        title: "Upcoming Clinic",
        type: "clinic",
        startDatetime: hoursFromNow(48),
        endDatetime: hoursFromNow(50),
      },
      {
        ...base,
        title: "Typed Deadline",
        type: "deadline",
        startDatetime: hoursFromNow(-20),
        endDatetime: hoursFromNow(-19),
      },
      {
        ...base,
        title: "Recruitment Video Submission Deadline",
        type: "recruitment",
        startDatetime: hoursFromNow(-20),
        endDatetime: hoursFromNow(-19),
      },
      {
        ...base,
        title: "Past Workshop",
        type: "workshop",
        startDatetime: hoursFromNow(-20),
        endDatetime: hoursFromNow(-19),
      },
      {
        ...base,
        title: "Old Deadline",
        type: "deadline",
        startDatetime: hoursFromNow(-72),
        endDatetime: hoursFromNow(-71),
      },
    ]);

    const profile = await new Service(new DatabaseService()).execute(handle);
    const titles = profile!.events.map((e) => e.title).sort();

    assert.deepEqual(titles, [
      "Recruitment Video Submission Deadline",
      "Typed Deadline",
      "Upcoming Clinic",
    ]);
  });
});
