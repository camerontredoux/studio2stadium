import { E_BAD_REQUEST } from "#exceptions/bad-request";
import stripe from "#payments/stripe/main";
import env from "#start/env";

export function spotlightPriceId() {
  const price = env.get("STRIPE_PRICE_ID_SPOTLIGHT");
  if (!price) {
    throw new E_BAD_REQUEST("Spotlights aren't available yet.");
  }
  return price;
}

export class Service {
  async execute() {
    const price = await stripe.api.prices.retrieve(spotlightPriceId());
    return { amount: price.unit_amount ?? 0, currency: price.currency };
  }
}
