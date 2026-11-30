import { forgetPublicOrgs } from "#shared/cache/list-cache";
import { organizations } from "#database/schema/organizations";
import { DatabaseService } from "#database/service";
import { inject } from "@adonisjs/core";
import { Validator } from "./validator.ts";

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  async execute(input: Validator) {
    const [org] = await this.db.use((db) =>
      db
        .insert(organizations)
        .values({
          name: input.name,
          slug: input.slug,
          logoUrl: input.logoKey,
          primaryColor: input.primaryColor,
          accentColor: input.accentColor,
          features: input.features ?? {},
          settings: input.settings ?? {},
        })
        .returning()
    );

    await forgetPublicOrgs();
    return org;
  }
}
