import { db } from "#database/connection";
import { AppEvent } from "#shared/event";
import { guardListener } from "#shared/events/guard-listener";
import env from "#start/env";
import emitter from "@adonisjs/core/services/emitter";
import mail from "@adonisjs/mail/services/main";
import SpotlightSentEmail from "./email.ts";

interface SpotlightSentEventData {
  dancerId: string;
  schoolId: string;
  featuredUntil: Date;
}

export class SpotlightSentEvent extends AppEvent {
  constructor(public data: SpotlightSentEventData) {
    super();
  }
}

class SpotlightSentHandler {
  async handle(event: SpotlightSentEvent) {
    const { dancerId, schoolId, featuredUntil } = event.data;

    const [dancer, school] = await Promise.all([
      db.query.dancerProfiles.findFirst({
        where: { id: dancerId },
        with: { user: true },
      }),
      db.query.schoolProfiles.findFirst({
        where: { id: schoolId },
        with: { user: true },
      }),
    ]);

    if (!dancer?.user || !school?.user?.notifications) {
      return;
    }

    await mail.send(
      new SpotlightSentEmail({
        schoolEmail: school.user.displayEmail,
        schoolName: school.name,
        dancerName: `${dancer.user.firstName} ${dancer.user.lastName}`,
        dancerProfileUrl: `${env.get("SITE_URL")}/${dancer.user.username}`,
        featuredUntil: featuredUntil.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
      })
    );
  }
}

emitter.listen(SpotlightSentEvent, [guardListener(SpotlightSentHandler)]);
