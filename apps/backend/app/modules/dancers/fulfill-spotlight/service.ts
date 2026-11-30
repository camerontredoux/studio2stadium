import { featuredPlacements } from "#database/schema/dancers";
import { DatabaseService } from "#database/service";
import { inject } from "@adonisjs/core";
import { type Stripe } from "stripe";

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

@inject()
export class FulfillSpotlightService {
  constructor(private db: DatabaseService) {}

  async execute(session: SpotlightSession) {
    if (session.payment_status !== "paid") return;

    const dancerId = session.metadata?.dancerId;
    const schoolId = session.metadata?.schoolId;
    if (!dancerId || !schoolId) {
      throw new Error(
        `Spotlight session ${session.id} has no dancer or school`
      );
    }

    await this.db.use((db) =>
      db
        .insert(featuredPlacements)
        .values({
          dancerId,
          schoolId,
          checkoutSessionId: session.id,
          paymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : (session.payment_intent?.id ?? null),
          featuredUntil: new Date(Date.now() + SPOTLIGHT_DURATION_MS),
        })
        .onConflictDoNothing({ target: featuredPlacements.checkoutSessionId })
    );
  }
}
