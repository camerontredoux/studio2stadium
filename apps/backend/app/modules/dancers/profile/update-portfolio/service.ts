import { dancerProfiles } from "#database/schema/dancers";
import { DatabaseService } from "#database/service";
import { inject } from "@adonisjs/core";
import { eq } from "drizzle-orm";
import { type Validator } from "./validator.ts";

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  async execute(profileId: string, data: Validator) {
    const { teamLevels, ...rest } = data;

    await this.db.use((db) =>
      db
        .update(dancerProfiles)
        .set({
          ...rest,
          // The column is NOT NULL, so a cleared selection is stored as [].
          ...(teamLevels !== undefined && { teamLevels: teamLevels ?? [] }),
        })
        .where(eq(dancerProfiles.id, profileId))
    );
  }
}
