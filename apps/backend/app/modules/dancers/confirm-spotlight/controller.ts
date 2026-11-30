import { E_NOT_FOUND } from "#exceptions/not-found";
import {
  FulfillSpotlightService,
  isSpotlightSession,
} from "#modules/dancers/fulfill-spotlight/service";
import { schema } from "#modules/subscriptions/confirm-checkout/validator";
import stripe from "#payments/stripe/main";
import { inject } from "@adonisjs/core";
import { HttpContext } from "@adonisjs/core/http";
import Stripe from "stripe";

export default class ConfirmSpotlightController {
  @inject()
  async handle(ctx: HttpContext, fulfill: FulfillSpotlightService) {
    const user = ctx.auth.getUserOrFail();
    const { sessionId } = await ctx.request.validateUsing(schema);

    const session = await stripe.api.checkout.sessions
      .retrieve(sessionId)
      .catch((error: unknown) => {
        if (error instanceof Stripe.errors.StripeInvalidRequestError) {
          return null;
        }
        throw error;
      });

    if (
      !session ||
      session.client_reference_id !== user.id ||
      !isSpotlightSession(session)
    ) {
      throw new E_NOT_FOUND("Checkout session not found");
    }

    await fulfill.execute(session);

    return ctx.response.ok({ sent: session.payment_status === "paid" });
  }
}
