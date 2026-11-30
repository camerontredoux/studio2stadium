import { achievements } from "#database/schema/dancers";
import { DatabaseService } from "#database/service";
import { E_NOT_FOUND } from "#exceptions/not-found";
import { inject } from "@adonisjs/core";
import { and, eq } from "drizzle-orm";
import { Validator } from "./validator.ts";

@inject()
export class UpdateAchievementService {
  constructor(private db: DatabaseService) {}

  async execute(profileId: string, { params, ...data }: Validator) {
    const updated = await this.db.use((db) =>
      db
        .update(achievements)
        .set(data)
        .where(
          and(
            eq(achievements.id, params.id),
            eq(achievements.profileId, profileId)
          )
        )
        .returning({ id: achievements.id })
    );

    if (updated.length === 0) {
      throw new E_NOT_FOUND("Achievement not found");
    }
  }
}
