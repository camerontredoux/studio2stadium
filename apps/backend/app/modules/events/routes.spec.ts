import { db } from "#database/connection";
import { danceEvents } from "#database/schema/events";
import { users } from "#database/schema/users";
import { createDancer, createSchool, login } from "#tests/helpers/premium";
import cache from "@adonisjs/cache/services/main";
import type { ApiClient } from "@japa/api-client";
import { test } from "@japa/runner";
import { eq, sql } from "drizzle-orm";

async function schoolWithEvent(client: ApiClient) {
  const school = await createSchool();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, school.userId));
  const [event] = await db
    .insert(danceEvents)
    .values({
      schoolId: school.id,
      title: "Visit Day",
      description: "Come visit",
      location: "CA",
      website: "https://school.example/signup",
      type: "audition",
      startDatetime: new Date("2027-01-01T10:00:00Z"),
      endDatetime: new Date("2027-01-01T12:00:00Z"),
    })
    .returning();
  return { event: event!, token: await login(client, user!.email) };
}

const findEvent = (id: string) =>
  db.query.danceEvents.findFirst({ where: { id } });

test.group("Events / edit and delete", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
    await cache.clear();
  });

  test("the owning school edits and then deletes its event", async ({
    client,
    assert,
  }) => {
    const { event, token } = await schoolWithEvent(client);

    const edit = await client
      .patch(`/events/${event.id}`)
      .header("Authorization", `Bearer ${token}`)
      .json({ title: "Open House" });
    edit.assertStatus(204);
    const edited = await findEvent(event.id);
    assert.equal(edited?.title, "Open House");

    const remove = await client
      .delete(`/events/${event.id}`)
      .header("Authorization", `Bearer ${token}`);
    remove.assertStatus(204);
    assert.isUndefined(await findEvent(event.id));
  });

  test("another school cannot edit or delete the event", async ({
    client,
    assert,
  }) => {
    const { event } = await schoolWithEvent(client);
    const { token } = await schoolWithEvent(client);

    const edit = await client
      .patch(`/events/${event.id}`)
      .header("Authorization", `Bearer ${token}`)
      .json({ title: "Hijacked", website: "https://evil.example" });
    edit.assertStatus(404);

    const remove = await client
      .delete(`/events/${event.id}`)
      .header("Authorization", `Bearer ${token}`);
    remove.assertStatus(404);

    assert.deepEqual(await findEvent(event.id), event);
  });

  test("a dancer cannot edit or delete an event", async ({
    client,
    assert,
  }) => {
    const { event } = await schoolWithEvent(client);
    const dancer = await createDancer();
    const token = await login(client, dancer.email);

    const edit = await client
      .patch(`/events/${event.id}`)
      .header("Authorization", `Bearer ${token}`)
      .json({ website: "https://evil.example" });
    edit.assertStatus(403);

    const remove = await client
      .delete(`/events/${event.id}`)
      .header("Authorization", `Bearer ${token}`);
    remove.assertStatus(403);

    assert.deepEqual(await findEvent(event.id), event);
  });
});

test.group("Events / list filtered by type", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
    await cache.clear();
  });

  async function seed(client: ApiClient) {
    const school = await createSchool();
    const types = ["audition", "clinic", "intensive", "convention"] as const;
    await db.insert(danceEvents).values(
      types.map((type, i) => ({
        schoolId: school.id,
        title: `${type} event`,
        description: "Details",
        location: "CA",
        type,
        startDatetime: new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000),
        endDatetime: new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000 + 1),
      }))
    );
    const dancer = await createDancer();
    return login(client, dancer.email);
  }

  const typesOf = (body: { months: { events: { type: string }[] }[] }) =>
    body.months.flatMap((month) => month.events.map((event) => event.type));

  test("matches a comma list and repeated keys alike", async ({
    client,
    assert,
  }) => {
    const token = await seed(client);

    for (const query of [
      "types=clinic,convention",
      "types=clinic&types=convention",
    ]) {
      const response = await client
        .get(`/events?${query}`)
        .header("Authorization", `Bearer ${token}`);
      response.assertStatus(200);
      assert.deepEqual(typesOf(response.body()), ["clinic", "convention"]);
    }
  });

  test("rejects an unknown event type", async ({ client }) => {
    const token = await seed(client);

    const response = await client
      .get("/events?types=party")
      .header("Authorization", `Bearer ${token}`);
    response.assertStatus(422);
  });
});
