import { featuredPlacements } from "#database/schema/dancers";
import { schoolProfiles } from "#database/schema/schools";
import { DatabaseService } from "#database/service";
import { E_BAD_REQUEST } from "#exceptions/bad-request";
import { E_NOT_FOUND } from "#exceptions/not-found";
import { SPOTLIGHT_PURCHASE } from "#modules/dancers/fulfill-spotlight/service";
import { spotlightPriceId } from "#modules/dancers/get-spotlight-price/service";
import stripe from "#payments/stripe/main";
import env from "#start/env";
import { inject } from "@adonisjs/core";
import { and, desc, eq } from "drizzle-orm";
import { Validator } from "./validator.ts";

// A dancer may send to the same program only once per 30 days, measured from
// the moment the previous spotlight to that program was sent (not from expiry).
const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

type Dancer = { userId: string; email: string; profileId: string };

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  async execute(dancer: Dancer, data: Validator) {
    const price = spotlightPriceId();

    const [program] = await this.db.use((db) =>
      db
        .select({ id: schoolProfiles.id })
        .from(schoolProfiles)
        .where(eq(schoolProfiles.id, data.schoolId))
        .limit(1)
    );

    if (!program) {
      throw new E_NOT_FOUND("Program not found");
    }

    const [latest] = await this.db.use((db) =>
      db
        .select({ sentAt: featuredPlacements.createdAt })
        .from(featuredPlacements)
        .where(
          and(
            eq(featuredPlacements.dancerId, dancer.profileId),
            eq(featuredPlacements.schoolId, data.schoolId)
          )
        )
        .orderBy(desc(featuredPlacements.createdAt))
        .limit(1)
    );

    if (latest) {
      const eligibleAt = latest.sentAt.getTime() + COOLDOWN_MS;
      if (eligibleAt > Date.now()) {
        throw new E_BAD_REQUEST(
          "You can send another spotlight to this program after the 30-day cooldown ends.",
          {
            code: "E_SPOTLIGHT_COOLDOWN",
            nextEligibleAt: new Date(eligibleAt).toISOString(),
          }
        );
      }
    }

    const returnUrl = `${env.get("SITE_URL")}/recruiting/my-spotlights`;

    const session = await stripe.api.checkout.sessions.create({
      mode: "payment",
      client_reference_id: dancer.userId,
      customer_email: dancer.email,
      metadata: {
        purchase: SPOTLIGHT_PURCHASE,
        dancerId: dancer.profileId,
        schoolId: data.schoolId,
      },
      payment_method_types: ["card"],
      line_items: [{ price, quantity: 1 }],
      success_url: `${returnUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: returnUrl,
    });

    if (!session.url) {
      throw new E_BAD_REQUEST("Failed to create checkout session");
    }

    return { url: session.url };
  }
}
