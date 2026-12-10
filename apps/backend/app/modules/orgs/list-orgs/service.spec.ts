import { test } from "@japa/runner";
import { db } from "#database/connection";
import { organizations } from "#database/schema/organizations";
import { orgEvents } from "#database/schema/org-events";
import { seedOrganizations } from "#commands/backfill-organizations";
import { Service as UpdateOrgService } from "#modules/admin/update-org/service";
import { forgetPublicOrgs } from "#shared/cache/list-cache";
import { DatabaseService } from "#database/service";
import { imageUrl } from "#utils/image-url";
import { todayInZone } from "#utils/event-time";
import { DeleteEventService } from "#modules/orgs/events/delete/service";
import { eq } from "drizzle-orm";
import { DateTime } from "luxon";

const DAY_MS = 24 * 60 * 60 * 1000;

function dateFromToday(days: number): string {
  return DateTime.utc().plus({ days }).toISODate()!;
}

async function addEvent(
  slug: string,
  endDate: string,
  timezone: string | null = null
) {
  const org = await db.query.organizations.findFirst({ where: { slug } });
  const [event] = await db
    .insert(orgEvents)
    .values({
      orgId: org!.id,
      name: `${slug} event ending ${endDate}`,
      startDate: endDate,
      endDate,
      timezone,
    })
    .returning({ id: orgEvents.id });
  return { orgId: org!.id, eventId: event!.id };
}

async function listedSlugs(client: {
  get: (url: string) => Promise<{ body: () => unknown }>;
}) {
  const response = await client.get("/orgs");
  return (response.body() as { slug: string }[]).map((o) => o.slug);
}

test.group("GET /orgs", (group) => {
  group.each.setup(async () => {
    await db.delete(organizations).execute();
    await seedOrganizations();
  });

  test("returns all organizations sorted by name", async ({
    client,
    assert,
  }) => {
    const response = await client.get("/orgs");
    response.assertStatus(200);
    const body = response.body() as {
      slug: string;
      name: string;
      logoUrl: string | null;
      primaryColor: string | null;
    }[];
    assert.isAbove(body.length, 0);
    const names = body.map((o) => o.name);
    assert.deepEqual(
      names,
      [...names].sort((a, b) => a.localeCompare(b))
    );
    const summit = body.find((o) => o.slug === "summit");
    assert.exists(summit);
    assert.equal(summit!.name, "Sharpen Up - The Summit");
    assert.equal(summit!.primaryColor, "#1a1a2e");
  });

  test("serves an uploaded logo key at avatar size and an older full URL as it is", async ({
    client,
    assert,
  }) => {
    const key =
      "avatar/7d5a3c1e-0b6f-4d8e-9a2c-1f3e5b7d9a0c/2b4d6f8a-1c3e-4a5b-8d7f-9e0a1b2c3d4e";
    await db
      .update(organizations)
      .set({ logoUrl: key })
      .where(eq(organizations.slug, "summit"));
    await db
      .update(organizations)
      .set({ logoUrl: "https://cdn.example.com/logo.png" })
      .where(eq(organizations.slug, "core"));
    await forgetPublicOrgs();

    const response = await client.get("/orgs");
    const body = response.body() as {
      slug: string;
      logoUrl: string | null;
    }[];

    const logo = (slug: string) => body.find((o) => o.slug === slug)?.logoUrl;
    assert.equal(logo("summit"), imageUrl(key, "avatar"));
    assert.equal(logo("core"), "https://cdn.example.com/logo.png");
  });

  test("shows an admin's rename on the next request despite the cache", async ({
    client,
    assert,
  }) => {
    const before = await client.get("/orgs");
    before.assertHeader("cache-control", "public, max-age=300");

    const summit = await db.query.organizations.findFirst({
      where: { slug: "summit" },
    });
    await new UpdateOrgService(new DatabaseService()).execute({
      params: { id: summit!.id },
      name: "The Summit, Renamed",
    });

    const after = await client.get("/orgs");
    const body = after.body() as {
      slug: string;
      name: string;
    }[];
    assert.equal(
      body.find((o) => o.slug === "summit")?.name,
      "The Summit, Renamed"
    );
  });

  test("is publicly accessible with no auth header", async ({ client }) => {
    const response = await client.get("/orgs");
    response.assertStatus(200);
  });

  test("hides an Org once its last event has ended and keeps one whose event is still to come", async ({
    client,
    assert,
  }) => {
    await addEvent("summit", dateFromToday(-30));
    await addEvent("summit", dateFromToday(-2));
    await addEvent("core", dateFromToday(-30));
    await addEvent("core", dateFromToday(30));

    const slugs = await listedSlugs(client);
    assert.notInclude(slugs, "summit");
    assert.include(slugs, "core");
  });

  test("keeps an Org with no events", async ({ client, assert }) => {
    const slugs = await listedSlugs(client);
    assert.include(slugs, "summit");
  });

  test("keeps an Org through the last day of its event in the event's zone", async ({
    client,
    assert,
  }) => {
    const zone = "Pacific/Kiritimati";
    const lastDayThere = todayInZone(zone);
    const lastDayInUtc = todayInZone("UTC");
    await addEvent("summit", lastDayThere, zone);
    await addEvent("core", lastDayInUtc);
    await addEvent("prodigy", todayInZone(zone, Date.now() - DAY_MS), zone);

    const slugs = await listedSlugs(client);
    assert.include(slugs, "summit");
    assert.include(slugs, "core");
    assert.notInclude(slugs, "prodigy");
  });

  test("lists an Org again as soon as its ended event is deleted", async ({
    client,
    assert,
  }) => {
    const { orgId, eventId } = await addEvent("summit", dateFromToday(-2));
    assert.notInclude(await listedSlugs(client), "summit");

    await new DeleteEventService(new DatabaseService()).execute(orgId, eventId);

    assert.include(await listedSlugs(client), "summit");
  });
});
