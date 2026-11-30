import { inject } from "@adonisjs/core";
import { HttpContext } from "@adonisjs/core/http";
import { Service } from "./service.ts";
import { schema } from "./validator.ts";

export default class CreateSpotlightController {
  @inject()
  async handle(ctx: HttpContext, service: Service) {
    const user = ctx.auth.getUserOrFail();
    const payload = await ctx.request.validateUsing(schema);

    return ctx.response.ok(
      await service.execute(
        {
          userId: user.id,
          email: user.displayEmail,
          profileId: ctx.session.profileId,
        },
        payload
      )
    );
  }
}
