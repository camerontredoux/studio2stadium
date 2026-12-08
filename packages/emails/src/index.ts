// Templates
export {
  VerificationEmail,
  type VerificationEmailProps,
} from "./templates/VerificationEmail.js";

export {
  ForgotPasswordEmail,
  type ForgotPasswordEmailProps,
} from "./templates/ForgotPasswordEmail.js";

export {
  SchoolWelcomeEmail,
  type SchoolWelcomeEmailProps,
} from "./templates/SchoolWelcomeEmail.js";

export {
  SchoolRejectedEmail,
  type SchoolRejectedEmailProps,
} from "./templates/SchoolRejectedEmail.js";

export {
  DancerWelcomeEmail,
  type DancerWelcomeEmailProps,
} from "./templates/DancerWelcomeEmail.js";

export {
  ShowInterestEmail,
  type ShowInterestEmailProps,
} from "./templates/ShowInterestEmail.js";

export {
  SpotlightSentEmail,
  type SpotlightSentEmailProps,
} from "./templates/SpotlightSentEmail.js";

export {
  ProfileViewedEmail,
  type ProfileViewedEmailProps,
} from "./templates/ProfileViewedEmail.js";

export {
  SchoolJoinedEmail,
  type SchoolJoinedEmailProps,
} from "./templates/SchoolJoinedEmail.js";

export {
  ProspectStatusEmail,
  type ProspectStatusEmailProps,
} from "./templates/ProspectStatusEmail.js";

export {
  ContactUsEmail,
  type ContactUsEmailProps,
} from "./templates/ContactUsEmail.js";

export {
  FeedbackEmail,
  type FeedbackEmailProps,
} from "./templates/FeedbackEmail.js";

export {
  DeleteFeedbackEmail,
  type DeleteFeedbackEmailProps,
} from "./templates/DeleteFeedbackEmail.js";

export {
  GoodbyeEmail,
  type GoodbyeEmailProps,
} from "./templates/GoodbyeEmail.js";

export {
  PremiumWelcomeEmail,
  type PremiumWelcomeEmailProps,
} from "./templates/PremiumWelcomeEmail.js";

export {
  PaymentFailedEmail,
  type PaymentFailedEmailProps,
} from "./templates/PaymentFailedEmail.js";

export {
  SubscriptionEndedEmail,
  type SubscriptionEndedEmailProps,
} from "./templates/SubscriptionEndedEmail.js";

export {
  OrgInviteEmail,
  type OrgInviteEmailProps,
} from "./templates/OrgInviteEmail.js";

export {
  FreeTierInviteEmail,
  type FreeTierInviteEmailProps,
} from "./templates/FreeTierInviteEmail.js";

export {
  OrgRosterAddedEmail,
  type OrgRosterAddedEmailProps,
} from "./templates/OrgRosterAddedEmail.js";

export {
  SchoolAccountInviteEmail,
  type SchoolAccountInviteEmailProps,
} from "./templates/SchoolAccountInviteEmail.js";

export {
  ProspectReminderEmail,
  type ProspectReminderEmailProps,
} from "./templates/ProspectReminderEmail.js";

export {
  ProspectSubmissionsDigestEmail,
  type ProspectSubmissionsDigestEmailProps,
  type DigestDancer,
} from "./templates/ProspectSubmissionsDigestEmail.js";

export {
  EventTierPurchaseDeactivatedEmail,
  type EventTierPurchaseDeactivatedEmailProps,
} from "./templates/EventTierPurchaseDeactivatedEmail.js";

export {
  EventTierOrgReadyEmail,
  type EventTierOrgReadyEmailProps,
} from "./templates/EventTierOrgReadyEmail.js";

export {
  ApplicationSubmittedEmail,
  type ApplicationSubmittedEmailProps,
} from "./templates/ApplicationSubmittedEmail.js";

export {
  MonthlyRecapEmail,
  type MonthlyRecapEmailProps,
  type RecapDancer,
} from "./templates/MonthlyRecapEmail.js";

// Render utilities
export { renderEmail, renderEmailText } from "./render.js";

// Components (for custom emails)
export { Layout } from "./components/Layout.js";
export { OrgEmailLayout } from "./components/OrgEmailLayout.js";
export { Button } from "./components/Button.js";
export { Footer } from "./components/Footer.js";
export * from "./components/styles.js";

export {
  WeekPassWelcomeEmail,
  weekPassWelcomePreview,
  type WeekPassWelcomeEmailProps,
  type WeekPassWelcomeVariant,
} from "./templates/WeekPassWelcomeEmail.js";

export {
  WeekPassExpiredEmail,
  WEEK_PASS_EXPIRED_PREVIEW,
  WEEK_PASS_DESIGN_PLANS,
  type WeekPassExpiredEmailProps,
  type WeekPassPlanPrice,
} from "./templates/WeekPassExpiredEmail.js";

export {
  WEEK_PASS_ASSETS,
  WEEK_PASS_ASSET_BASE_URL,
  weekPassAssetUrl,
  type WeekPassAssetName,
  type WeekPassAssetUrls,
} from "./components/WeekPassLayout.js";
