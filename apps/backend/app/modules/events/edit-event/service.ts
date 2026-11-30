import { danceEvents } from "#database/schema/events";
import { DatabaseService } from "#database/service";
import { E_NOT_FOUND } from "#exceptions/not-found";
import { inject } from "@adonisjs/core";
import { and, eq } from "drizzle-orm";
import { EditEventSchema } from "./schema.ts";

@inject()
export class EditEventService {
  constructor(private db: DatabaseService) {}

  async execute(schoolId: string, payload: EditEventSchema) {
    const { params, ...data } = payload;

    const updated = await this.db.use((db) =>
      db
        .update(danceEvents)
        .set({
          ...data,
          startDatetime: data.startDatetime
            ? new Date(data.startDatetime)
            : undefined,
          endDatetime: data.endDatetime
            ? new Date(data.endDatetime)
            : undefined,
        })
        .where(
          and(eq(danceEvents.id, params.id), eq(danceEvents.schoolId, schoolId))
        )
        .returning({ id: danceEvents.id })
    );

    if (updated.length === 0) {
      throw new E_NOT_FOUND("Event not found");
    }
  }
}
