import { forgetPublicOrgs } from "#shared/cache/list-cache";
import { ORG_LOGO_KEY } from "#shared/org/logo-url";
import drive from "@adonisjs/drive/services/main";
import { organizations } from "#database/schema/organizations";
import { DatabaseService } from "#database/service";
import { inject } from "@adonisjs/core";
import { eq } from "drizzle-orm";
import { Validator } from "./validator.ts";

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  async execute({ params, ...data }: Validator) {
    const values: Record<string, unknown> = {};

    if (data.name !== undefined) values.name = data.name;
    if (data.slug !== undefined) values.slug = data.slug;
    if (data.logoKey !== undefined) values.logoUrl = data.logoKey;
    if (data.primaryColor !== undefined)
      values.primaryColor = data.primaryColor;
    if (data.accentColor !== undefined) values.accentColor = data.accentColor;
    if (data.features !== undefined) values.features = data.features;
    if (data.settings !== undefined) values.settings = data.settings;

    if (Object.keys(values).length === 0) {
      return this.db.use((db) =>
        db.query.organizations.findFirst({ where: { id: params.id } })
      );
    }

    values.updatedAt = new Date();

    const previous =
      data.logoKey === undefined
        ? undefined
        : await this.db.use((db) =>
            db.query.organizations.findFirst({
              where: { id: params.id },
              columns: { logoUrl: true },
            })
          );

    const [org] = await this.db.use((db) =>
      db
        .update(organizations)
        .set(values)
        .where(eq(organizations.id, params.id))
        .returning()
    );

    await forgetPublicOrgs();

    // A replaced or removed uploaded logo has nothing left pointing at it.
    const oldLogo = previous?.logoUrl;
    if (
      org &&
      oldLogo &&
      ORG_LOGO_KEY.test(oldLogo) &&
      oldLogo !== org.logoUrl
    ) {
      await drive.use().delete(oldLogo);
    }

    return org;
  }
}
