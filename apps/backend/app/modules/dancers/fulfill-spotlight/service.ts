import { outboxService } from "#database/outbox-service";
import { featuredPlacements, spotlightRefunds } from "#database/schema/dancers";
import { DatabaseService } from "#database/service";
import stripe from "#payments/stripe/main";
import { inject } from "@adonisjs/core";
import logger from "@adonisjs/core/services/logger";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { type Stripe } from "stripe";
import { SpotlightSentEvent } from "./event.ts";

const SPOTLIGHT_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export const SPOTLIGHT_PURCHASE = "spotlight";

export type SpotlightSession = Pick<
  Stripe.Checkout.Session,
  "id" | "metadata" | "payment_status" | "payment_intent"
>;

export function isSpotlightSession(
  session: Pick<SpotlightSession, "metadata">
) {
  return session.metadata?.purchase === SPOTLIGHT_PURCHASE;
}

export const SPOTLIGHT_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

export type FulfillResult =
  | { outcome: "placed"; placementId: string }
  | { outcome: "already-fulfilled" }
  | { outcome: "refunded"; placementId: string }
  | { outcome: "unpaid" };

/**
 * Turn a paid Spotlight checkout into a 7-day placement and tell the program,
 * once per Checkout Session however often the webhook or the Dancer's return
 * repeats it. The checkout was only opened outside the cooldown, but two
 * checkouts to one program can both be paid: the later one makes no
 * placement, and its payment is refunded through Stripe.
 */
@inject()
export class FulfillSpotlightService {
  constructor(private db: DatabaseService) {}

  async execute(session: SpotlightSession): Promise<FulfillResult> {
    if (session.payment_status !== "paid") return { outcome: "unpaid" };

    const dancerId = session.metadata?.dancerId;
    const schoolId = session.metadata?.schoolId;
    if (!dancerId || !schoolId) {
      throw new Error(
        `Spotlight session ${session.id} has no dancer or school`
      );
    }
    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : (session.payment_intent?.id ?? null);

    const result = await this.db.tx(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`spotlight:${dancerId}:${schoolId}`}))`
      );

      const [fulfilled] = await tx
        .select({ id: featuredPlacements.id })
        .from(featuredPlacements)
        .where(eq(featuredPlacements.checkoutSessionId, session.id))
        .union(
          tx
            .select({ id: spotlightRefunds.id })
            .from(spotlightRefunds)
            .where(eq(spotlightRefunds.checkoutSessionId, session.id))
        )
        .limit(1);
      if (fulfilled) return { outcome: "already-fulfilled" } as const;

      const [covering] = await tx
        .select({ id: featuredPlacements.id })
        .from(featuredPlacements)
        .where(
          and(
            eq(featuredPlacements.dancerId, dancerId),
            eq(featuredPlacements.schoolId, schoolId),
            isNull(featuredPlacements.revokedAt),
            gt(
              featuredPlacements.createdAt,
              new Date(Date.now() - SPOTLIGHT_COOLDOWN_MS)
            )
          )
        )
        .limit(1);
      if (covering) {
        return { outcome: "refund", placementId: covering.id } as const;
      }

      const [placement] = await tx
        .insert(featuredPlacements)
        .values({
          dancerId,
          schoolId,
          checkoutSessionId: session.id,
          paymentIntentId,
          featuredUntil: new Date(Date.now() + SPOTLIGHT_DURATION_MS),
        })
        .returning({
          id: featuredPlacements.id,
          featuredUntil: featuredPlacements.featuredUntil,
        });

      await outboxService.publish(
        {
          type: "school.spotlight",
          payload: { dancerId, schoolId, placementId: placement.id },
        },
        tx
      );

      return { outcome: "placed", placement } as const;
    });

    if (result.outcome === "placed") {
      SpotlightSentEvent.dispatch({
        dancerId,
        schoolId,
        featuredUntil: result.placement.featuredUntil,
      });
      return { outcome: "placed", placementId: result.placement.id };
    }

    if (result.outcome === "refund") {
      await this.refundDuplicate(session, {
        dancerId,
        schoolId,
        paymentIntentId,
        placementId: result.placementId,
      });
      return { outcome: "refunded", placementId: result.placementId };
    }

    return result;
  }

  private async refundDuplicate(
    session: SpotlightSession,
    input: {
      dancerId: string;
      schoolId: string;
      paymentIntentId: string | null;
      placementId: string;
    }
  ) {
    if (!input.paymentIntentId) {
      throw new Error(`Spotlight session ${session.id} has no payment intent`);
    }

    const refund = await stripe.api.refunds.create(
      {
        payment_intent: input.paymentIntentId,
        reason: "duplicate",
        metadata: {
          purchase: SPOTLIGHT_PURCHASE,
          checkoutSessionId: session.id,
          placementId: input.placementId,
        },
      },
      { idempotencyKey: `spotlight-duplicate-${session.id}` }
    );

    await this.db.use((db) =>
      db
        .insert(spotlightRefunds)
        .values({
          dancerId: input.dancerId,
          schoolId: input.schoolId,
          checkoutSessionId: session.id,
          paymentIntentId: input.paymentIntentId!,
          stripeRefundId: refund.id,
          reason: DUPLICATE_REASON,
          coveringPlacementId: input.placementId,
        })
        .onConflictDoNothing({ target: spotlightRefunds.checkoutSessionId })
    );

    logger.warn(
      { checkoutSessionId: session.id, refundId: refund.id, ...input },
      "Duplicate Spotlight payment refunded"
    );
  }
}

export const DUPLICATE_REASON =
  "A Spotlight to this program was already paid for inside its 30-day cooldown";
