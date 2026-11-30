import { db } from "#database/connection";
import { feed } from "#database/schema/feed";
import { favorites, follows } from "#database/schema/profiles";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { createDancer, createSchool } from "#tests/helpers/premium";
import { test } from "@japa/runner";
import { randomUUID } from "node:crypto";
import { Service } from "./service.ts";

async function post(userId: string) {
  const contentId = randomUUID();
  await db.insert(feed).values({ userId, contentId, contentType: "profile" });
  return contentId;
}

test.group("GetFeed Service", (group) => {
  group.each.setup(async () => {
    await db.delete(feed).execute();
    await db.delete(users).execute();
  });

  test("a dancer sees posts from followed programs only", async ({
    assert,
  }) => {
    const dancer = await createDancer();
    const followed = await createSchool();
    const other = await createSchool();
    await db
      .insert(follows)
      .values({ dancerId: dancer.profileId, schoolId: followed.id });
    const followedPost = await post(followed.userId);
    await post(other.userId);

    const service = new Service(new DatabaseService());
    const result = await service.execute("dancer", dancer.id);

    assert.deepEqual(
      result.feed.map((item) => item.id),
      [followedPost]
    );
  });

  test("a school sees posts from favorited dancers only, and nothing without favorites", async ({
    assert,
  }) => {
    const school = await createSchool();
    const favorited = await createDancer();
    const other = await createDancer();
    const favoritedPost = await post(favorited.id);
    await post(other.id);

    const service = new Service(new DatabaseService());
    const empty = await service.execute("school", school.userId);
    assert.deepEqual(empty.feed, []);

    await db.insert(favorites).values({
      schoolId: school.id,
      dancerId: favorited.profileId,
      platformName: "core",
    });
    const result = await service.execute("school", school.userId);

    assert.deepEqual(
      result.feed.map((item) => item.id),
      [favoritedPost]
    );
  });
});
