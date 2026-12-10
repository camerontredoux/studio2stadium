import env from "#start/env";
import { unsubscribeUrl } from "#shared/prospect-emails/unsubscribe-token";
import { BaseMail } from "@adonisjs/mail";
import {
  MonthlyRecapEmail,
  renderEmail,
  renderEmailText,
  type RecapDancer,
} from "@stos/emails";

interface MonthlyRecapMailData {
  email: string;
  userId: string;
  programName: string;
  monthLabel: string;
  monthName: string;
  submissionsAwaitingCount: number;
  spotlightDancers: RecapDancer[];
  spotlightCount: number;
  interestedCount: number;
  newFollowersCount: number;
}

export class MonthlyRecapMail extends BaseMail {
  constructor(private data: MonthlyRecapMailData) {
    super();
  }

  async prepare() {
    const siteUrl = env.get("SITE_URL").replace(/\/$/, "");
    // Built from API_URL, not SITE_URL: the route is on this backend, and
    // providers POST to it unauthenticated. Reuses the prospect-email token so
    // one unsubscribe silences every recruiting email the coach receives.
    const url = unsubscribeUrl(env.get("API_URL"), this.data.userId);
    const template = MonthlyRecapEmail({
      programName: this.data.programName,
      monthLabel: this.data.monthLabel,
      monthName: this.data.monthName,
      submissionsAwaitingCount: this.data.submissionsAwaitingCount,
      reviewUrl: `${siteUrl}/recruiting`,
      spotlightDancers: this.data.spotlightDancers,
      spotlightCount: this.data.spotlightCount,
      viewSpotlightsUrl: `${siteUrl}/recruiting/priority-spotlights`,
      interestedCount: this.data.interestedCount,
      newFollowersCount: this.data.newFollowersCount,
      homeUrl: `${siteUrl}/feed`,
      loginUrl: `${siteUrl}/login`,
      unsubscribeUrl: url,
    });

    this.message.subject(`Your ${this.data.monthName} recruiting recap`);
    this.message.to(this.data.email);
    this.message.html(await renderEmail(template));
    this.message.text(await renderEmailText(template));

    // RFC 8058: one-click unsubscribe. Both headers are required — mailbox
    // providers ignore List-Unsubscribe-Post without List-Unsubscribe.
    this.message.header("List-Unsubscribe", `<${url}>`);
    this.message.header("List-Unsubscribe-Post", "List-Unsubscribe=One-Click");
  }
}
