import { filteredListKey, SCHOOL_LISTS_TAG } from "#shared/cache/list-cache";
import cache from "@adonisjs/cache/services/main";
import { inject } from "@adonisjs/core";
import { HttpContext } from "@adonisjs/core/http";
import { Service } from "./service.ts";
import { validator } from "./validator.ts";

export default class GetSchoolsController {
  @inject()
  async handle(ctx: HttpContext, service: Service) {
    const user = ctx.auth.getUserOrFail();
    const override = user.role === "admin";

    const payload = await ctx.request.validateUsing(validator);
    const { upcomingEvents, page, ...filters } = payload;

    if (!Object.keys(filters).length) {
      if (override) {
        return ctx.response.ok(
          await service.execute(payload, override, user.id, null)
        );
      }

      const schools = await cache.getOrSet({
        key: upcomingEvents ? "schools:list:all:upcoming" : "schools:list:all",
        factory: () => service.execute(payload, override, user.id, null),
        ttl: "10m",
        tags: [SCHOOL_LISTS_TAG],
      });
      return ctx.response.ok(schools);
    }

    const pageNumber = page ?? 0;

    if (override || filters.following) {
      return ctx.response.ok(
        await service.execute(payload, override, user.id, pageNumber)
      );
    }

    const schools = await cache.getOrSet({
      key: filteredListKey("schools:list", { ...payload, page: pageNumber }),
      factory: () => service.execute(payload, override, user.id, pageNumber),
      ttl: "2m",
      tags: [SCHOOL_LISTS_TAG],
    });
    return ctx.response.ok(schools);
  }
}
