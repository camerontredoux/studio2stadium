import { db } from "#database/connection";
import { featuredPlacements, spotlightRefunds } from "#database/schema/dancers";
import { outbox } from "#database/schema/notifications";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { RevokeSpotlightService } from "#modules/dancers/revoke-spotlight/service";
import stripe from "#payments/stripe/main";
import { createDancer, createSchool } from "#tests/helpers/premium";
import emitter from "@adonisjs/core/services/emitter";
import mail from "@adonisjs/mail/services/main";
import { faker } from "@faker-js/faker";
import { test } from "@japa/runner";
import { eq, sql } from "drizzle-orm";
import { type Stripe } from "stripe";
import SpotlightSentEmail from "./email.ts";
import { SpotlightSentEvent } from "./event.ts";
import {
  DUPLICATE_REASON,
  FulfillSpotlightService,
  type SpotlightSession,
} from "./service.ts";

type RefundParams = Stripe.RefundCreateParams;

function stubRefunds() {
  const asked: { params: RefundParams; idempotencyKey?: string }[] = [];
  const create = stripe.api.refunds.create;
  stripe.api.refunds.create = (async (
    params: RefundParams,
    options?: Stripe.RequestOptions
  ) => {
    asked.push({ params, idempotencyKey: options?.idempotencyKey });
    return { id: `re_test_${asked.length}` };
  }) as unknown as typeof stripe.api.refunds.create;
  return {
    asked,
    restore: () => {
      stripe.api.refunds.create = create;
    },
  };
}

function paidSession(dancerId: string, schoolId: string): SpotlightSession {
  return {
    id: `cs_test_${faker.string.alphanumeric(16)}`,
    metadata: { purchase: "spotlight", dancerId, schoolId },
    payment_status: "paid",
    payment_intent: `pi_test_${faker.string.alphanumeric(12)}`,
  };
}

function spotlightNotices(dancerId: string) {
  return db
    .select()
    .from(outbox)
    .where(
      sql`${outbox.type} = 'school.spotlight' and ${outbox.payload}->>'dancerId' = ${dancerId}`
    );
}

const fulfill = () => new FulfillSpotlightService(new DatabaseService());

test.group("Fulfill spotlight", (group) => {
  let refunds: ReturnType<typeof stubRefunds>;

  group.each.setup(async () => {
    await db.execute(sql`truncate table ${users} cascade`);
    refunds = stubRefunds();
    return () => refunds.restore();
  });

  test("a paid checkout tells the program once, however often it is confirmed", async ({
    assert,
    cleanup,
  }) => {
    const events = emitter.fake();
    cleanup(() => emitter.restore());
    const school = await createSchool();
    const dancer = await createDancer();
    const session = paidSession(dancer.profileId, school.id);

    const first = await fulfill().execute(session);
    const again = await fulfill().execute(session);

    assert.equal(first.outcome, "placed");
    assert.equal(again.outcome, "already-fulfilled");
    const notices = await spotlightNotices(dancer.profileId);
    assert.lengthOf(notices, 1);
    assert.deepEqual(notices[0].payload, {
      dancerId: dancer.profileId,
      schoolId: school.id,
      placementId: first.outcome === "placed" ? first.placementId : null,
    });
    events.assertEmittedCount(SpotlightSentEvent, 1);
  });

  test("the program's account gets an email naming the dancer and linking their profile", async ({
    assert,
    cleanup,
  }) => {
    const fake = mail.fake();
    cleanup(() => mail.restore());
    const school = await createSchool();
    const dancer = await createDancer();

    await emitter.emit(
      SpotlightSentEvent,
      new SpotlightSentEvent({
        dancerId: dancer.profileId,
        schoolId: school.id,
        featuredUntil: new Date("2026-12-07T12:00:00Z"),
      })
    );

    fake.mails.assertSent(SpotlightSentEmail, (email) => {
      email.message.assertSubject(
        `${dancer.firstName} ${dancer.lastName} sent ${school.name} a Priority Spotlight`
      );
      return true;
    });
    const [sent] = fake.mails.sent();
    assert.include(
      String(sent.message.toJSON().message.html),
      `/${dancer.username}`
    );
  });

  test("a second checkout paid for the same program is refunded, recorded, and places nothing", async ({
    assert,
    cleanup,
  }) => {
    emitter.fake();
    cleanup(() => emitter.restore());
    const school = await createSchool();
    const dancer = await createDancer();
    const first = paidSession(dancer.profileId, school.id);
    const second = paidSession(dancer.profileId, school.id);

    const placed = await fulfill().execute(first);
    const refunded = await fulfill().execute(second);
    const repeated = await fulfill().execute(second);

    assert.equal(refunded.outcome, "refunded");
    assert.equal(repeated.outcome, "already-fulfilled");
    const placements = await db
      .select()
      .from(featuredPlacements)
      .where(eq(featuredPlacements.dancerId, dancer.profileId));
    assert.lengthOf(placements, 1);
    assert.equal(placements[0].checkoutSessionId, first.id);

    assert.lengthOf(refunds.asked, 1);
    assert.equal(refunds.asked[0].params.payment_intent, second.payment_intent);
    assert.equal(refunds.asked[0].params.reason, "duplicate");
    assert.equal(
      refunds.asked[0].idempotencyKey,
      `spotlight-duplicate-${second.id}`
    );

    const recorded = await db.select().from(spotlightRefunds);
    assert.lengthOf(recorded, 1);
    assert.include(recorded[0], {
      checkoutSessionId: second.id,
      stripeRefundId: "re_test_1",
      reason: DUPLICATE_REASON,
      coveringPlacementId:
        placed.outcome === "placed" ? placed.placementId : "",
    });
    assert.lengthOf(await spotlightNotices(dancer.profileId), 1);
  });

  test("a refunded or disputed payment ends that Spotlight and nothing else", async ({
    assert,
    cleanup,
  }) => {
    emitter.fake();
    cleanup(() => emitter.restore());
    const school = await createSchool();
    const other = await createSchool();
    const dancer = await createDancer();
    const refundedSession = paidSession(dancer.profileId, school.id);
    await fulfill().execute(refundedSession);
    await fulfill().execute(paidSession(dancer.profileId, other.id));

    const revoke = new RevokeSpotlightService(new DatabaseService());
    const revoked = await revoke.execute(
      refundedSession.payment_intent as string
    );
    const again = await revoke.execute(
      refundedSession.payment_intent as string
    );

    assert.isNotNull(revoked);
    assert.isNull(again);
    const rows = await db
      .select()
      .from(featuredPlacements)
      .where(eq(featuredPlacements.dancerId, dancer.profileId));
    const ended = rows.find((r) => r.schoolId === school.id)!;
    const live = rows.find((r) => r.schoolId === other.id)!;
    assert.isNotNull(ended.revokedAt);
    assert.isAtMost(ended.featuredUntil.getTime(), Date.now());
    assert.isNull(live.revokedAt);
    assert.isAbove(live.featuredUntil.getTime(), Date.now());
  });
});
