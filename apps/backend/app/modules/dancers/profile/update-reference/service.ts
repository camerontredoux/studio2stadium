import { references } from "#database/schema/dancers";
import { DatabaseService } from "#database/service";
import { E_NOT_FOUND } from "#exceptions/not-found";
import { inject } from "@adonisjs/core";
import { and, eq } from "drizzle-orm";
import { Validator } from "./validator.ts";

@inject()
export class UpdateReferenceService {
  constructor(private db: DatabaseService) {}

  async execute(profileId: string, { params, ...data }: Validator) {
    const updated = await this.db.use((db) =>
      db
        .update(references)
        .set(data)
        .where(
          and(eq(references.id, params.id), eq(references.profileId, profileId))
        )
        .returning({ id: references.id })
    );

    if (updated.length === 0) {
      throw new E_NOT_FOUND("Reference not found");
    }
  }
}
