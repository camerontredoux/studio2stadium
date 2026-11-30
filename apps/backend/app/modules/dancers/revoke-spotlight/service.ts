import { featuredPlacements } from "#database/schema/dancers";
import { DatabaseService } from "#database/service";
import { inject } from "@adonisjs/core";
import { and, eq, isNull, sql } from "drizzle-orm";

export interface RevokedSpotlight {
  id: string;
  dancerId: string;
}

/**
 * End the Spotlight bought with a payment that was fully refunded or disputed,
 * as a refunded 1-Week Pass ends. It stops showing to the program now and
 * moves to the Dancer's history. Repeating it changes nothing, so a
 * redelivered webhook is safe.
 */
@inject()
export class RevokeSpotlightService {
  constructor(private db: DatabaseService) {}

  async execute(paymentIntentId: string): Promise<RevokedSpotlight | null> {
    const [revoked] = await this.db.use((db) =>
      db
        .update(featuredPlacements)
        .set({
          revokedAt: sql`now()`,
          featuredUntil: sql`least(${featuredPlacements.featuredUntil}, now())`,
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(featuredPlacements.paymentIntentId, paymentIntentId),
            isNull(featuredPlacements.revokedAt)
          )
        )
        .returning({
          id: featuredPlacements.id,
          dancerId: featuredPlacements.dancerId,
        })
    );

    return revoked ?? null;
  }
}
