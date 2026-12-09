import { db } from "#database/connection";
import { danceEvents } from "#database/schema/events";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { createSchool } from "#tests/helpers/premium";
import { test } from "@japa/runner";
import { EVENTS_PAGE_SIZE, Service } from "./service.ts";

test.group("GetEvents Service", (group) => {
  group.each.setup(async () => {
    await db.delete(danceEvents).execute();
    await db.delete(users).execute();
  });

  test("pages upcoming events in date order across every page", async ({
    assert,
  }) => {
    const school = await createSchool();
    const start = Date.now() + 24 * 60 * 60 * 1000;
    const total = EVENTS_PAGE_SIZE + 3;

    await db.insert(danceEvents).values(
      Array.from({ length: total }, (_, i) => {
        const startDatetime = new Date(start + i * 24 * 60 * 60 * 1000);
        return {
          schoolId: school.id,
          title: `Event ${String(i).padStart(3, "0")}`,
          description: "Auditions",
          location: "CA",
          type: "audition" as const,
          startDatetime,
          endDatetime: new Date(startDatetime.getTime() + 60 * 60 * 1000),
        };
      })
    );

    const service = new Service(new DatabaseService());
    const first = await service.execute(school.userId, {});
    const second = await service.execute(school.userId, { page: 1 });

    const titles = (result: typeof first) =>
      result.months.flatMap((month) => month.events.map((e) => e.title));

    assert.lengthOf(titles(first), EVENTS_PAGE_SIZE);
    assert.equal(first.nextPage, 1);
    assert.isNull(second.nextPage);
    assert.deepEqual(
      [...titles(first), ...titles(second)],
      Array.from(
        { length: total },
        (_, i) => `Event ${String(i).padStart(3, "0")}`
      )
    );
  });
});

test.group("GetEvents Service: types filter", (group) => {
  group.each.setup(async () => {
    await db.delete(danceEvents).execute();
    await db.delete(users).execute();
  });

  test("returns only events of the selected types", async ({ assert }) => {
    const school = await createSchool();
    const start = Date.now() + 24 * 60 * 60 * 1000;
    const types = ["audition", "clinic", "intensive", "convention"] as const;

    await db.insert(danceEvents).values(
      types.map((type, i) => {
        const startDatetime = new Date(start + i * 24 * 60 * 60 * 1000);
        return {
          schoolId: school.id,
          title: `${type} event`,
          description: "Details",
          location: "CA",
          type,
          startDatetime,
          endDatetime: new Date(startDatetime.getTime() + 60 * 60 * 1000),
        };
      })
    );

    const service = new Service(new DatabaseService());
    const result = await service.execute(school.userId, {
      types: ["clinic", "convention"],
    });
    const returned = result.months.flatMap((month) =>
      month.events.map((event) => event.type)
    );

    assert.deepEqual(returned, ["clinic", "convention"]);

    const all = await service.execute(school.userId, {});
    assert.lengthOf(
      all.months.flatMap((month) => month.events),
      types.length
    );
  });
});
