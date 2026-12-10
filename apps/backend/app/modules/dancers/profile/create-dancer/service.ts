import { dancerProfiles, dancerSignupEvents } from "#database/schema/dancers";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { E_FORBIDDEN } from "#exceptions/forbidden";
import { inject } from "@adonisjs/core";
import { eq } from "drizzle-orm";
import { DancerCreatedEvent } from "./event.ts";
import { type Validator } from "./validator.ts";

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  async createDancer(userId: string, data: Validator) {
    await this.db.tx(async (tx) => {
      const [user] = await tx
        .select({ type: users.type, role: users.role })
        .from(users)
        .where(eq(users.id, userId))
        .for("update");

      if (user?.type !== "dancer") {
        throw new E_FORBIDDEN(
          "Only dancer accounts can create a dancer profile."
        );
      }

      const [existingProfile] = await tx
        .select({ id: dancerProfiles.id })
        .from(dancerProfiles)
        .where(eq(dancerProfiles.userId, userId))
        .limit(1);

      if (existingProfile) {
        throw new E_FORBIDDEN("This account already has a dancer profile.");
      }

      await tx
        .update(users)
        .set({
          ...(data.phoneNumber && { phone: data.phoneNumber }),
          verified: true,
        })
        .where(eq(users.id, userId));

      await tx.insert(dancerProfiles).values({
        userId,
        birthday: data.birthday.toISOString(),
        location: data.location,
      });

      // Durable record for the public dancer count; survives account deletion.
      if (user.role === "user") {
        await tx
          .insert(dancerSignupEvents)
          .values({ userId })
          .onConflictDoNothing({ target: dancerSignupEvents.userId });
      }
    });

    DancerCreatedEvent.dispatch({ userId });
  }
}
