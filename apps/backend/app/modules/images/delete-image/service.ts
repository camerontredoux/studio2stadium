import { feed } from "#database/schema/feed";
import { images } from "#database/schema/media";
import { DatabaseService } from "#database/service";
import { E_BAD_REQUEST } from "#exceptions/bad-request";
import { E_NOT_FOUND } from "#exceptions/not-found";
import { inject } from "@adonisjs/core";
import drive from "@adonisjs/drive/services/main";
import { and, eq } from "drizzle-orm";
import { Validator } from "./validator.ts";

@inject()
export class DeleteProfileImageService {
  constructor(private db: DatabaseService) {}

  async execute(userId: string, { params }: Validator) {
    const disk = drive.use();

    const image = await this.db.use((db) =>
      db.query.images.findFirst({
        where: {
          id: params.id,
          userId,
        },
        columns: {
          id: true,
          mediaUrl: true,
        },
      })
    );

    if (!image) {
      throw new E_NOT_FOUND("Image not found");
    }

    const exists = await disk.exists(image.mediaUrl);

    if (exists) {
      try {
        await disk.delete(image.mediaUrl);
      } catch (e) {
        throw new E_BAD_REQUEST(
          e instanceof Error ? e.message : "Failed to delete file"
        );
      }
    }

    await this.db.tx(async (tx) => {
      await tx
        .delete(images)
        .where(and(eq(images.id, image.id), eq(images.userId, userId)));
      await tx
        .delete(feed)
        .where(
          and(eq(feed.contentId, image.id), eq(feed.contentType, "image"))
        );
    });
  }
}
