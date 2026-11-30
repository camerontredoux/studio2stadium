import { db } from "#database/connection";
import { images } from "#database/schema/media";
import { users } from "#database/schema/users";
import { createDancer, createSchool, login } from "#tests/helpers/premium";
import cache from "@adonisjs/cache/services/main";
import { faker } from "@faker-js/faker";
import { test } from "@japa/runner";
import { sql } from "drizzle-orm";

async function dancerWithImage() {
  const dancer = await createDancer();
  const [image] = await db
    .insert(images)
    .values({
      userId: dancer.id,
      mediaUrl: `images/${faker.string.uuid()}.jpg`,
    })
    .returning();
  return { dancer, image: image! };
}

const findImage = (id: string) => db.query.images.findFirst({ where: { id } });

test.group("Images / delete", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
    await cache.clear();
  });

  test("a user deletes their own image", async ({ client, assert }) => {
    const { dancer, image } = await dancerWithImage();
    const token = await login(client, dancer.email);

    const response = await client
      .delete(`/images/${image.id}`)
      .header("Authorization", `Bearer ${token}`);

    response.assertStatus(204);
    assert.isUndefined(await findImage(image.id));
  });

  test("another user cannot delete someone else's image", async ({
    client,
    assert,
  }) => {
    const { image } = await dancerWithImage();
    const school = await createSchool();
    const schoolUser = await db.query.users.findFirst({
      where: { id: school.userId },
    });
    const token = await login(client, schoolUser!.email);

    const response = await client
      .delete(`/images/${image.id}`)
      .header("Authorization", `Bearer ${token}`);

    response.assertStatus(404);
    assert.deepEqual(await findImage(image.id), image);
  });
});
