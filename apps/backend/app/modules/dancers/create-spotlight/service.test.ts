import { db } from "#database/connection";
import { dancerProfiles, featuredPlacements } from "#database/schema/dancers";
import { schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import {
  FulfillSpotlightService,
  type SpotlightSession,
} from "#modules/dancers/fulfill-spotlight/service";
import { Service as GetMySpotlightsService } from "#modules/dancers/get-my-spotlights/service";
import { Service as GetPrioritySpotlightsService } from "#modules/dancers/get-priority-spotlights/service";
import stripe from "#payments/stripe/main";
import env from "#start/env";
import { normalizeEmail } from "#utils/normalize-email";
import hash from "@adonisjs/core/services/hash";
import { faker } from "@faker-js/faker";
import { test } from "@japa/runner";
import { and, eq, sql } from "drizzle-orm";
import { type Stripe } from "stripe";
import { Service } from "./service.ts";

const PASSWORD = "create-spotlight-test-password";
const DAY_MS = 24 * 60 * 60 * 1000;

async function createSchool() {
  const displayEmail = faker.internet.email().toLowerCase();
  const email = await normalizeEmail(displayEmail);
  const [user] = await db
    .insert(users)
    .values({
      username: faker.internet.username().toLowerCase(),
      email,
      displayEmail,
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      password: await hash.make(PASSWORD),
      role: "user",
      type: "school",
      verified: true,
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

  return profile;
}

async function createDancer() {
  const displayEmail = faker.internet.email().toLowerCase();
  const email = await normalizeEmail(displayEmail);
  const [user] = await db
    .insert(users)
    .values({
      username: faker.internet.username().toLowerCase(),
      email,
      displayEmail,
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      password: await hash.make(PASSWORD),
      role: "user",
      type: "dancer",
      verified: true,
    })
    .returning();

  const [profile] = await db
    .insert(dancerProfiles)
    .values({
      userId: user.id,
      birthday: "2008-01-01",
      location: "CA",
      gpa: 3.9,
      gradYear: 2027,
    })
    .returning();

  return profile;
}

// Simulate the passage of time by backdating a placement's send/expiry so the
// service's `Date.now()`-based windows resolve as if `daysAgo` have elapsed.
async function backdate(dancerId: string, schoolId: string, daysAgo: number) {
  const sentAt = new Date(Date.now() - daysAgo * DAY_MS);
  await db
    .update(featuredPlacements)
    .set({
      createdAt: sentAt,
      featuredUntil: new Date(sentAt.getTime() + 7 * DAY_MS),
    })
    .where(
      and(
        eq(featuredPlacements.dancerId, dancerId),
        eq(featuredPlacements.schoolId, schoolId)
      )
    );
}

function rows(dancerId: string, schoolId: string) {
  return db
    .select()
    .from(featuredPlacements)
    .where(
      and(
        eq(featuredPlacements.dancerId, dancerId),
        eq(featuredPlacements.schoolId, schoolId)
      )
    );
}

type SessionParams = Stripe.Checkout.SessionCreateParams;

function stubCheckout() {
  const opened: SessionParams[] = [];
  const create = stripe.api.checkout.sessions.create;
  stripe.api.checkout.sessions.create = (async (params: SessionParams) => {
    opened.push(params);
    return { url: "https://checkout.stripe.test/session" };
  }) as unknown as typeof stripe.api.checkout.sessions.create;
  return {
    opened,
    restore: () => {
      stripe.api.checkout.sessions.create = create;
    },
  };
}

function sessionFor(
  dancerId: string,
  schoolId: string,
  overrides: Partial<SpotlightSession> = {}
): SpotlightSession {
  return {
    id: `cs_test_${faker.string.alphanumeric(16)}`,
    metadata: { purchase: "spotlight", dancerId, schoolId },
    payment_status: "paid",
    payment_intent: "pi_test",
    ...overrides,
  };
}

const fulfill = () => new FulfillSpotlightService(new DatabaseService());

async function pay(dancerId: string, schoolId: string) {
  await fulfill().execute(sessionFor(dancerId, schoolId));
}

const dancerOf = (profile: { id: string; userId: string }) => ({
  userId: profile.userId,
  email: "dancer@example.com",
  profileId: profile.id,
});

test.group("Create spotlight", (group) => {
  let checkout: ReturnType<typeof stubCheckout>;

  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
    env.set("STRIPE_PRICE_ID_SPOTLIGHT", "price_test_spotlight");
    checkout = stubCheckout();
    return () => checkout.restore();
  });

  test("opens a checkout for the program and records nothing until it is paid", async ({
    assert,
  }) => {
    const school = await createSchool();
    const dancer = await createDancer();

    const result = await new Service(new DatabaseService()).execute(
      dancerOf(dancer),
      { schoolId: school.id }
    );

    assert.equal(result.url, "https://checkout.stripe.test/session");
    assert.lengthOf(checkout.opened, 1);
    assert.equal(checkout.opened[0].mode, "payment");
    assert.equal(checkout.opened[0].client_reference_id, dancer.userId);
    assert.deepEqual(checkout.opened[0].line_items, [
      { price: "price_test_spotlight", quantity: 1 },
    ]);
    assert.deepEqual(checkout.opened[0].metadata, {
      purchase: "spotlight",
      dancerId: dancer.id,
      schoolId: school.id,
    });
    assert.lengthOf(await rows(dancer.id, school.id), 0);
  });

  test("an unpaid checkout does not start the cooldown", async ({ assert }) => {
    const school = await createSchool();
    const dancer = await createDancer();
    const service = new Service(new DatabaseService());

    await service.execute(dancerOf(dancer), { schoolId: school.id });
    await service.execute(dancerOf(dancer), { schoolId: school.id });

    assert.lengthOf(checkout.opened, 2);
  });

  test("blocks a second spotlight to the same program within 30 days and reports when it is allowed", async ({
    assert,
  }) => {
    const school = await createSchool();
    const dancer = await createDancer();
    await pay(dancer.id, school.id);

    let meta: Record<string, unknown> | undefined;
    await assert.rejects(async () => {
      try {
        await new Service(new DatabaseService()).execute(dancerOf(dancer), {
          schoolId: school.id,
        });
      } catch (error) {
        meta = (error as { meta?: Record<string, unknown> }).meta;
        throw error;
      }
    }, /cooldown/);

    assert.lengthOf(checkout.opened, 0);
    const eligible = new Date(meta!.nextEligibleAt as string).getTime();
    assert.closeTo(eligible, Date.now() + 30 * DAY_MS, 60 * 1000);
  });

  test("allows another spotlight after 30 days", async ({ assert }) => {
    const school = await createSchool();
    const dancer = await createDancer();
    await pay(dancer.id, school.id);
    await backdate(dancer.id, school.id, 31);

    await new Service(new DatabaseService()).execute(dancerOf(dancer), {
      schoolId: school.id,
    });

    assert.lengthOf(checkout.opened, 1);
  });

  test("a spotlight to one program does not affect eligibility for another", async ({
    assert,
  }) => {
    const schoolA = await createSchool();
    const schoolB = await createSchool();
    const dancer = await createDancer();
    await pay(dancer.id, schoolA.id);

    await new Service(new DatabaseService()).execute(dancerOf(dancer), {
      schoolId: schoolB.id,
    });

    assert.lengthOf(checkout.opened, 1);
  });

  test("rejects a spotlight to a program that does not exist", async ({
    assert,
  }) => {
    const dancer = await createDancer();

    await assert.rejects(
      () =>
        new Service(new DatabaseService()).execute(dancerOf(dancer), {
          schoolId: faker.string.uuid(),
        }),
      /not found/i
    );
  });

  test("refuses to send while the Spotlight price is unset", async ({
    assert,
  }) => {
    const school = await createSchool();
    const dancer = await createDancer();
    env.set("STRIPE_PRICE_ID_SPOTLIGHT", "");

    await assert.rejects(
      () =>
        new Service(new DatabaseService()).execute(dancerOf(dancer), {
          schoolId: school.id,
        }),
      /aren't available/
    );
    assert.lengthOf(checkout.opened, 0);
  });
});

test.group("Fulfil spotlight", (group) => {
  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
  });

  test("a paid checkout features the dancer to the program for 7 days, once", async ({
    assert,
  }) => {
    const school = await createSchool();
    const dancer = await createDancer();
    const session = sessionFor(dancer.id, school.id);

    await Promise.all([fulfill().execute(session), fulfill().execute(session)]);
    await fulfill().execute(session);

    const placements = await rows(dancer.id, school.id);
    assert.lengthOf(placements, 1);
    assert.equal(placements[0].checkoutSessionId, session.id);
    assert.equal(placements[0].paymentIntentId, "pi_test");
    assert.closeTo(
      placements[0].featuredUntil.getTime() - Date.now(),
      7 * DAY_MS,
      60 * 1000
    );

    const priority = await new GetPrioritySpotlightsService(
      new DatabaseService()
    ).execute(school.id);
    assert.lengthOf(priority, 1);
    assert.equal(priority[0].id, dancer.id);
    assert.isTrue(priority[0].active);

    const mine = await new GetMySpotlightsService(
      new DatabaseService()
    ).execute(dancer.id);
    assert.lengthOf(mine, 1);
    assert.isTrue(mine[0].active);
  });

  test("an unpaid checkout features no one", async ({ assert }) => {
    const school = await createSchool();
    const dancer = await createDancer();

    await fulfill().execute(
      sessionFor(dancer.id, school.id, { payment_status: "unpaid" })
    );

    assert.lengthOf(await rows(dancer.id, school.id), 0);
  });
});
