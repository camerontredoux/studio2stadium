import { db } from "#database/connection";
import { schoolApplications, schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { createSchool } from "#tests/helpers/premium";
import { test } from "@japa/runner";
import { eq } from "drizzle-orm";
import { SCHOOLS_PAGE_SIZE, Service } from "./service.ts";

async function namedSchool(name: string, location = "CA") {
  const school = await createSchool();
  await db
    .update(schoolProfiles)
    .set({ name, location })
    .where(eq(schoolProfiles.id, school.id));
  return school;
}

test.group("GetSchools Service", (group) => {
  group.each.setup(async () => {
    await db.delete(schoolProfiles).execute();
    await db.delete(users).execute();
  });

  test("pages filtered schools by name and hides pending applications", async ({
    assert,
  }) => {
    const names = Array.from(
      { length: SCHOOLS_PAGE_SIZE + 2 },
      (_, i) => `School ${String(i).padStart(2, "0")}`
    );
    for (const name of names) await namedSchool(name);
    await namedSchool("Elsewhere", "NY");
    const pending = await namedSchool("School 99");
    await db
      .insert(schoolApplications)
      .values({ schoolId: pending.id, mediaId: "m", status: "pending" });

    const service = new Service(new DatabaseService());
    const filters = { location: "CA" as const };

    const first = await service.execute(filters, false, "", 0);
    const second = await service.execute(filters, false, "", 1);

    assert.deepEqual(
      first.schools.map((s) => s.name),
      names.slice(0, SCHOOLS_PAGE_SIZE)
    );
    assert.equal(first.nextPage, 1);
    assert.deepEqual(
      second.schools.map((s) => s.name),
      names.slice(SCHOOLS_PAGE_SIZE)
    );
    assert.isNull(second.nextPage);
  });

  test("matches the name filter literally and case-insensitively", async ({
    assert,
  }) => {
    await namedSchool("Rhythm 100% Academy");
    await namedSchool("Rhythm 1000 Academy");

    const service = new Service(new DatabaseService());
    const result = await service.execute({ name: "100%" }, false, "", 0);

    assert.deepEqual(
      result.schools.map((s) => s.name),
      ["Rhythm 100% Academy"]
    );

    const unpaged = await service.execute({}, false, "", null);
    assert.lengthOf(unpaged.schools, 2);
    assert.isNull(unpaged.nextPage);
  });
});
