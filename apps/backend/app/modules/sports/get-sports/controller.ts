import cache from "@adonisjs/cache/services/main";
import { inject } from "@adonisjs/core";
import { HttpContext } from "@adonisjs/core/http";
import { Service } from "./service.ts";

export default class GetSportsController {
  @inject()
  async handle(ctx: HttpContext, service: Service) {
    // Only seeds and migrations change this catalog.
    const sports = await cache.getOrSet({
      key: "catalog:sports",
      ttl: "1h",
      factory: () => service.execute(),
    });

    return ctx.response.ok(sports);
  }
}
