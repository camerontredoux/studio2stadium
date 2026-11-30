import cache from "@adonisjs/cache/services/main";
import { inject } from "@adonisjs/core";
import { HttpContext } from "@adonisjs/core/http";
import { Service } from "./service.ts";

export default class GetSkillsController {
  @inject()
  async handle(ctx: HttpContext, service: Service) {
    // Only seeds and migrations change this catalog.
    const skills = await cache.getOrSet({
      key: "catalog:skills",
      ttl: "1h",
      factory: () => service.execute(),
    });

    return ctx.response.ok(skills);
  }
}
