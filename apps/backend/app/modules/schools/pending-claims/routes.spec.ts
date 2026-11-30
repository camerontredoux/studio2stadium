import { db } from "#database/connection";
import { eventRosters, orgEvents } from "#database/schema/org-events";
import { organizations, orgMemberships } from "#database/schema/organizations";
import { schoolInvites, schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { PASSWORD, login } from "#tests/helpers/premium";
import { normalizeEmail } from "#utils/normalize-email";
import hash from "@adonisjs/core/services/hash";
import { faker } from "@faker-js/faker";
import type { ApiClient } from "@japa/api-client";
import { test } from "@japa/runner";
import { and, eq, sql } from "drizzle-orm";

const COACH_EMAIL = "reel.coach@example.com";
const ROSTER_ORG = "Riverside University";

test.group("Pending claims are tied to the invited email", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users}, ${organizations} cascade`);
  });

  const createSchool = async (email: string, name: string) => {
    const [user] = await db
      .insert(users)
      .values({
        username: `${faker.internet.username().toLowerCase()}${faker.string.alphanumeric(6)}`,
        email: await normalizeEmail(email),
        displayEmail: email,
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        password: await hash.make(PASSWORD),
        role: "user",
        type: "school",
        verified: true,
      })
      .returning();
    await db
      .insert(schoolProfiles)
      .values({ userId: user!.id, name, location: "CA" });
    return user!;
  };

  const seedCoachRoster = async () => {
    const [org] = await db
      .insert(organizations)
      .values({
        name: "Summit Organizers",
        slug: `summit-${faker.string.alphanumeric(8)}`,
      })
      .returning();
    const [event] = await db
      .insert(orgEvents)
      .values({
        orgId: org!.id,
        name: "The Summit",
        startDate: "2026-01-01",
        endDate: "2026-01-02",
      })
      .returning();
    const [roster] = await db
      .insert(eventRosters)
      .values({
        eventId: event!.id,
        type: "coach",
        email: COACH_EMAIL,
        firstName: "Reel",
        lastName: "Coach",
        organization: ROSTER_ORG,
      })
      .returning();
    await db.insert(schoolInvites).values({
      eventId: event!.id,
      email: COACH_EMAIL,
      organization: ROSTER_ORG,
      token: faker.string.alphanumeric(40),
      expiresAt: new Date(Date.now() + 86_400_000),
    });
    return { org: org!, event: event!, roster: roster! };
  };

  const listClaims = (client: ApiClient, token: string) =>
    client
      .get("/schools/me/pending-claims")
      .header("Authorization", `Bearer ${token}`);

  const claim = (client: ApiClient, token: string, rosterId: string) =>
    client
      .post(`/schools/me/pending-claims/${rosterId}/claim`)
      .header("Authorization", `Bearer ${token}`);

  test("a look-alike school cannot see or claim another coach's entry", async ({
    client,
    assert,
  }) => {
    const { org, roster } = await seedCoachRoster();
    const attacker = await createSchool("attacker@example.com", ROSTER_ORG);
    const token = await login(client, "attacker@example.com");

    const list = await listClaims(client, token);
    list.assertStatus(200);
    list.assertBodyContains({ claims: [] });

    const attempt = await claim(client, token, roster.id);
    attempt.assertStatus(404);

    const memberships = await db
      .select()
      .from(orgMemberships)
      .where(
        and(
          eq(orgMemberships.userId, attacker.id),
          eq(orgMemberships.orgId, org.id)
        )
      );
    assert.lengthOf(memberships, 0);

    const [after] = await db
      .select({ userId: eventRosters.userId })
      .from(eventRosters)
      .where(eq(eventRosters.id, roster.id));
    assert.isNull(after!.userId);
  });

  test("the invited coach can see and claim the entry and joins the org", async ({
    client,
    assert,
  }) => {
    const { org, event, roster } = await seedCoachRoster();
    const coach = await createSchool(COACH_EMAIL, "Reel Coach High School");
    const token = await login(client, COACH_EMAIL);

    const list = await listClaims(client, token);
    list.assertStatus(200);
    list.assertBodyContains({ claims: [{ rosterId: roster.id }] });

    const accepted = await claim(client, token, roster.id);
    accepted.assertStatus(200);
    accepted.assertBodyContains({ claimed: true });

    const memberships = await db
      .select()
      .from(orgMemberships)
      .where(
        and(
          eq(orgMemberships.userId, coach.id),
          eq(orgMemberships.orgId, org.id)
        )
      );
    assert.lengthOf(memberships, 1);
    assert.equal(memberships[0]!.type, "coach");

    const [claimedRoster] = await db
      .select({ userId: eventRosters.userId })
      .from(eventRosters)
      .where(eq(eventRosters.id, roster.id));
    assert.equal(claimedRoster!.userId, coach.id);

    const [invite] = await db
      .select({ consumedAt: schoolInvites.consumedAt })
      .from(schoolInvites)
      .where(eq(schoolInvites.eventId, event.id));
    assert.isNotNull(invite!.consumedAt);
  });
});
