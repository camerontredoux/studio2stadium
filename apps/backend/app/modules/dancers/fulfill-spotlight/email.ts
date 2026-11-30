import { BaseMail } from "@adonisjs/mail";
import { renderEmail, renderEmailText, SpotlightSentEmail } from "@stos/emails";

interface SpotlightSentEmailData {
  schoolEmail: string;
  schoolName: string;
  dancerName: string;
  dancerProfileUrl: string;
  featuredUntil: string;
}

export default class SpotlightSentEmailMail extends BaseMail {
  subject: string;

  constructor(private data: SpotlightSentEmailData) {
    super();
    this.subject = `${data.dancerName} sent ${data.schoolName} a Priority Spotlight`;
  }

  async prepare() {
    const { schoolEmail, ...props } = this.data;
    const template = SpotlightSentEmail(props);

    this.message.to(schoolEmail);
    this.message.html(await renderEmail(template));
    this.message.text(await renderEmailText(template));
  }
}
