import { achievements } from "#database/schema/dancers";
import { DatabaseService } from "#database/service";
import { E_NOT_FOUND } from "#exceptions/not-found";
import { inject } from "@adonisjs/core";
import { and, eq } from "drizzle-orm";
import { Validator } from "./validator.ts";

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  async execute(profileId: string, { params }: Validator) {
    const deleted = await this.db.use((db) =>
      db
        .delete(achievements)
        .where(
          and(
            eq(achievements.id, params.id),
            eq(achievements.profileId, profileId)
          )
        )
        .returning({ id: achievements.id })
    );

    if (deleted.length === 0) {
      throw new E_NOT_FOUND("Achievement not found");
    }
  }
}
