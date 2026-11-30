import { PUBLIC_ORGS_KEY } from "#shared/cache/list-cache";
import cache from "@adonisjs/cache/services/main";
import { inject } from "@adonisjs/core";
import type { HttpContext } from "@adonisjs/core/http";
import { ListOrgsService } from "./service.ts";

export default class ListOrgsController {
  @inject()
  async handle({ response }: HttpContext, service: ListOrgsService) {
    const orgs = await cache.getOrSet({
      key: PUBLIC_ORGS_KEY,
      ttl: "10m",
      factory: () => service.execute(),
    });
    response.header("Cache-Control", "public, max-age=300");
    return response.ok(orgs);
  }
}
