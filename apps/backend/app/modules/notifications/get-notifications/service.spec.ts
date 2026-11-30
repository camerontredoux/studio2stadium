import { db } from "#database/connection";
import { danceEvents } from "#database/schema/events";
import { notifications } from "#database/schema/notifications";
import { schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { createDancer, createSchool } from "#tests/helpers/premium";
import { test } from "@japa/runner";
import { randomUUID } from "node:crypto";
import { Service } from "./service.ts";

async function notify(userId: string, content: object, minutesAgo: number) {
  await db.insert(notifications).values({
    userId,
    content,
    createdAt: new Date(Date.now() - minutesAgo * 60_000),
  });
}

test.group("GetNotifications Service", (group) => {
  group.each.setup(async () => {
    await db.delete(notifications).execute();
    await db.delete(danceEvents).execute();
    await db.delete(schoolProfiles).execute();
    await db.delete(users).execute();
  });

  test("enriches a mixed page from batched lookups and drops rows whose subject is gone", async ({
    assert,
  }) => {
    const recipient = await createDancer();
    const dancer = await createDancer();
    const school = await createSchool();
    const [schoolUser] = await db.query.users.findMany({
      where: { id: school.userId },
      columns: { username: true },
    });
    const [event] = await db
      .insert(danceEvents)
      .values({
        schoolId: school.id,
        title: "Spring Showcase",
        description: "Open audition",
        location: "CA",
        type: "audition",
        startDatetime: new Date(Date.now() + 86_400_000),
        endDatetime: new Date(Date.now() + 90_000_000),
      })
      .returning();

    await notify(
      recipient.id,
      { type: "school.followed", dancerId: dancer.profileId },
      1
    );
    await notify(
      recipient.id,
      { type: "school.interest", dancerId: dancer.profileId },
      2
    );
    await notify(
      recipient.id,
      { type: "school.event-created", schoolId: school.id, eventId: event!.id },
      3
    );
    await notify(
      recipient.id,
      { type: "event.attended", userId: dancer.id, eventId: event!.id },
      4
    );
    await notify(
      recipient.id,
      { type: "school.followed", dancerId: randomUUID() },
      5
    );
    await notify(recipient.id, { type: "video.ready", videoId: "vid-1" }, 6);

    const { data, nextCursor } = await new Service().execute(recipient.id);

    assert.isNull(nextCursor);
    assert.deepEqual(
      data.map((n) => [n.type, n.message, n.link]),
      [
        ["school.followed", "followed your school", `/${dancer.username}`],
        [
          "school.interest",
          "showed interest in your school",
          `/${dancer.username}`,
        ],
        ["school.event-created", "created a new event", `/events/${event!.id}`],
        ["event.attended", "is attending your event", `/${dancer.username}`],
        [
          "video.ready",
          "Your video has finished processing and is now live",
          null,
        ],
      ]
    );
    assert.equal(
      data[0]!.actor?.name,
      `${dancer.firstName} ${dancer.lastName}`
    );
    assert.equal(data[2]!.actor?.name, school.name);
    assert.equal(
      data[2]!.actor?.profileUrl,
      `/explore/${schoolUser!.username}`
    );
    assert.deepEqual(data[3]!.metadata, {
      eventId: event!.id,
      eventTitle: "Spring Showcase",
      eventLink: `/events/${event!.id}`,
    });
  });
});
