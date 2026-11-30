import { inject } from "@adonisjs/core";
import { HttpContext } from "@adonisjs/core/http";
import { DeleteProfileImageService } from "./service.ts";
import { schema } from "./validator.ts";

export default class DeleteProfileImageController {
  @inject()
  async handle(ctx: HttpContext, service: DeleteProfileImageService) {
    const payload = await ctx.request.validateUsing(schema);

    await service.execute(ctx.session.id, payload);

    return ctx.response.noContent();
  }
}
