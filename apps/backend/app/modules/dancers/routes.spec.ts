import { db } from "#database/connection";
import { achievements, references } from "#database/schema/dancers";
import { users } from "#database/schema/users";
import { createDancer, login } from "#tests/helpers/premium";
import cache from "@adonisjs/cache/services/main";
import type { ApiClient } from "@japa/api-client";
import { test } from "@japa/runner";
import { sql } from "drizzle-orm";

async function dancerWithRows(client: ApiClient) {
  const dancer = await createDancer();
  const [achievement] = await db
    .insert(achievements)
    .values({ profileId: dancer.profileId, title: "A lot", description: "d" })
    .returning();
  const [reference] = await db
    .insert(references)
    .values({
      profileId: dancer.profileId,
      name: "Coach",
      title: "Director",
      description: "d",
    })
    .returning();
  return {
    achievement: achievement!,
    reference: reference!,
    token: await login(client, dancer.email),
  };
}

const findAchievement = (id: string) =>
  db.query.achievements.findFirst({ where: { id } });
const findReference = (id: string) =>
  db.query.references.findFirst({ where: { id } });

test.group("Dancers / achievements and references", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
    await cache.clear();
  });

  test("a dancer edits and deletes their own achievement and reference", async ({
    client,
    assert,
  }) => {
    const { achievement, reference, token } = await dancerWithRows(client);
    const achievementPath = `/dancers/achievements/achievements/${achievement.id}`;
    const referencePath = `/dancers/references/${reference.id}`;

    const edits = [
      await client
        .patch(achievementPath)
        .header("Authorization", `Bearer ${token}`)
        .json({ title: "Gold" }),
      await client
        .patch(referencePath)
        .header("Authorization", `Bearer ${token}`)
        .json({ name: "Ms. Lee" }),
    ];
    for (const response of edits) response.assertStatus(204);
    const editedAchievement = await findAchievement(achievement.id);
    const editedReference = await findReference(reference.id);
    assert.equal(editedAchievement?.title, "Gold");
    assert.equal(editedReference?.name, "Ms. Lee");

    const deletes = [
      await client
        .delete(achievementPath)
        .header("Authorization", `Bearer ${token}`),
      await client
        .delete(referencePath)
        .header("Authorization", `Bearer ${token}`),
    ];
    for (const response of deletes) response.assertStatus(204);
    assert.isUndefined(await findAchievement(achievement.id));
    assert.isUndefined(await findReference(reference.id));
  });

  test("another dancer cannot edit or delete them", async ({
    client,
    assert,
  }) => {
    const { achievement, reference } = await dancerWithRows(client);
    const { token } = await dancerWithRows(client);
    const achievementPath = `/dancers/achievements/achievements/${achievement.id}`;
    const referencePath = `/dancers/references/${reference.id}`;

    const responses = [
      await client
        .patch(achievementPath)
        .header("Authorization", `Bearer ${token}`)
        .json({ title: "FM-IDOR-ACH" }),
      await client
        .patch(referencePath)
        .header("Authorization", `Bearer ${token}`)
        .json({ name: "FM-IDOR-REF" }),
      await client
        .delete(achievementPath)
        .header("Authorization", `Bearer ${token}`),
      await client
        .delete(referencePath)
        .header("Authorization", `Bearer ${token}`),
    ];

    for (const response of responses) response.assertStatus(404);
    assert.deepEqual(await findAchievement(achievement.id), achievement);
    assert.deepEqual(await findReference(reference.id), reference);
  });
});
