import { forgetSchoolLists } from "#shared/cache/list-cache";
import { danceEvents } from "#database/schema/events";
import { DatabaseService } from "#database/service";
import { E_NOT_FOUND } from "#exceptions/not-found";
import { inject } from "@adonisjs/core";
import { and, eq } from "drizzle-orm";
import { DeleteEventSchema } from "./schema.ts";

@inject()
export class DeleteEventService {
  constructor(private db: DatabaseService) {}

  async execute(schoolId: string, { params }: DeleteEventSchema) {
    const deleted = await this.db.use((db) =>
      db
        .delete(danceEvents)
        .where(
          and(eq(danceEvents.id, params.id), eq(danceEvents.schoolId, schoolId))
        )
        .returning({ id: danceEvents.id })
    );

    if (deleted.length === 0) {
      throw new E_NOT_FOUND("Event not found");
    }

    await forgetSchoolLists();
  }
}
