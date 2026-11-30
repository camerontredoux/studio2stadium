import { db } from "#database/connection";
import { dancerProfiles } from "#database/schema/dancers";
import { platforms, users } from "#database/schema/users";
import { normalizeEmail } from "#utils/normalize-email";
import cache from "@adonisjs/cache/services/main";
import hash from "@adonisjs/core/services/hash";
import mail from "@adonisjs/mail/services/main";
import { faker } from "@faker-js/faker";
import type { ApiClient } from "@japa/api-client";
import { test } from "@japa/runner";
import { eq, sql } from "drizzle-orm";

const PASSWORD = "create-dancer-test-password";

const onboarding = {
  platform: "core",
  birthday: "2008-01-01",
  location: "Austin, TX",
};

async function createUser(type: "dancer" | "school") {
  const displayEmail = faker.internet.email().toLowerCase();
  const [user] = await db
    .insert(users)
    .values({
      username: faker.internet.username().toLowerCase(),
      email: await normalizeEmail(displayEmail),
      displayEmail,
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      password: await hash.make(PASSWORD),
      role: "user",
      type,
    })
    .returning();
  await db.insert(platforms).values({ userId: user.id, platformName: "core" });
  return user;
}

async function bearerToken(client: ApiClient, email: string) {
  const response = await client
    .post("/auth/login")
    .header("X-Client-Type", "mobile")
    .json({ email, password: PASSWORD });
  response.assertStatus(200);
  return (response.body() as { token: string }).token;
}

async function accountState(userId: string) {
  const [user] = await db
    .select({ verified: users.verified })
    .from(users)
    .where(eq(users.id, userId));
  const profiles = await db
    .select({ id: dancerProfiles.id })
    .from(dancerProfiles)
    .where(eq(dancerProfiles.userId, userId));
  return { verified: user.verified, profiles: profiles.length };
}

test.group("Dancers / create dancer", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
    await cache.clear();
    mail.fake();
  });

  group.each.teardown(() => {
    mail.restore();
  });

  test("a new dancer finishing onboarding is verified with a profile", async ({
    client,
    assert,
  }) => {
    const dancer = await createUser("dancer");
    const token = await bearerToken(client, dancer.email);

    const response = await client
      .post("/dancers")
      .header("Authorization", `Bearer ${token}`)
      .json(onboarding);

    response.assertStatus(204);
    assert.deepEqual(await accountState(dancer.id), {
      verified: true,
      profiles: 1,
    });
  });

  test("a school account is refused and stays unverified", async ({
    client,
    assert,
  }) => {
    const school = await createUser("school");
    const token = await bearerToken(client, school.email);

    const response = await client
      .post("/dancers")
      .header("Authorization", `Bearer ${token}`)
      .json(onboarding);

    response.assertStatus(403);
    assert.deepEqual(await accountState(school.id), {
      verified: false,
      profiles: 0,
    });
  });

  test("a dancer who already has a profile cannot add a second", async ({
    client,
    assert,
  }) => {
    const dancer = await createUser("dancer");
    const token = await bearerToken(client, dancer.email);
    const request = () =>
      client
        .post("/dancers")
        .header("Authorization", `Bearer ${token}`)
        .json(onboarding);

    const first = await request();
    first.assertStatus(204);
    const second = await request();
    second.assertStatus(403);

    assert.deepEqual(await accountState(dancer.id), {
      verified: true,
      profiles: 1,
    });
  });
});
