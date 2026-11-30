import { db } from "#database/connection";
import { orgMemberships, organizations } from "#database/schema/organizations";
import { schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { faker } from "@faker-js/faker";
import { test } from "@japa/runner";
import { sql } from "drizzle-orm";
import { Service } from "./service.ts";

async function createProgram(
  overrides: Partial<typeof users.$inferInsert> = {}
) {
  const email = faker.internet.email().toLowerCase();
  const [user] = await db
    .insert(users)
    .values({
      username: faker.internet.username().toLowerCase(),
      email,
      displayEmail: email,
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      password: "unused",
      role: "user",
      type: "school",
      verified: true,
      ...overrides,
    })
    .returning();

  const [profile] = await db
    .insert(schoolProfiles)
    .values({
      userId: user.id,
      name: `${faker.company.name()} ${faker.string.alphanumeric(6)}`,
      location: "CA",
    })
    .returning();

  return { user, profile };
}

test.group("Get spotlight programs", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
  });

  test("lists an ordinary school and leaves out internal, admin and Org admin accounts", async ({
    assert,
  }) => {
    const school = await createProgram();
    await createProgram({ username: "SummitTesting" });
    await createProgram({ role: "admin" });
    const orgAdmin = await createProgram();
    const [org] = await db
      .insert(organizations)
      .values({ name: "Summit", slug: faker.string.alphanumeric(12) })
      .returning();
    await db.insert(orgMemberships).values({
      userId: orgAdmin.user.id,
      orgId: org.id,
      role: "admin",
      type: "organizer",
    });

    const programs = await new Service(new DatabaseService()).execute();

    assert.deepEqual(
      programs.map((p) => p.id),
      [school.profile.id]
    );
  });
});
