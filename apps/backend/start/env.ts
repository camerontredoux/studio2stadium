/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from "@adonisjs/core/env";

// Read when the schema is validated, after the .env files are loaded into
// process.env.
const usesLocalDisk = () =>
  process.env.DRIVE_DISK === "fs" && process.env.NODE_ENV !== "production";

export default await Env.create(new URL("../", import.meta.url), {
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: "host" }),
  LOG_LEVEL: Env.schema.enum([
    "fatal",
    "error",
    "warn",
    "info",
    "debug",
    "trace",
    "silent",
  ]),
  SITE_URL: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | This backend's own public base URL. SITE_URL is the
  | frontend; links that must resolve to an API route
  | (unsubscribe) use this instead.
  |----------------------------------------------------------
  */
  API_URL: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | The S2S Live marketing site's public base URL. The buyer's
  | browser returns here after an Event Tier Checkout Session,
  | separate from SITE_URL (the product frontend).
  |----------------------------------------------------------
  */
  MARKETING_SITE_URL: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Further origins the marketing site is served from, comma
  | separated (e.g. the apex and www, or a preview deploy).
  | CORS allows these, and MARKETING_SITE_URL's origin, on the
  | Event Tier checkout endpoints only (config/cors.ts).
  |----------------------------------------------------------
  */
  MARKETING_SITE_ORIGINS: Env.schema.string.optional(),

  HEALTH_SECRET: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Scheduled email jobs (default off; must be explicitly
  | enabled in production after a verified dry run)
  |----------------------------------------------------------
  */
  CRON_EMAILS_ENABLED: Env.schema.boolean.optional(),

  /*
  |----------------------------------------------------------
  | Week Pass emails (welcome and expired-pass Premium offer)
  |----------------------------------------------------------
  | Each email has its own switch, off unless set to true;
  | CRON_EMAILS_ENABLED does not turn them on. Turning one on
  | also needs WEEK_PASS_EMAILS_ACTIVE_FROM (only passes bought,
  | or runs ended, at or after it count, so history is never
  | replayed), MAIL_POSTAL_ADDRESS, and
  | EMAIL_SUPPRESSION_IMPORTED_AT: when the Sender and SES
  | suppression history was loaded into email_suppressions.
  | Anything missing keeps that email off.
  */
  WEEK_PASS_WELCOME_EMAIL_ENABLED: Env.schema.boolean.optional(),
  WEEK_PASS_EXPIRED_EMAIL_ENABLED: Env.schema.boolean.optional(),
  WEEK_PASS_EMAILS_ACTIVE_FROM: Env.schema.string.optional(),
  // IANA zone the emails print dates in. Defaults to America/Denver.
  WEEK_PASS_EMAILS_TIMEZONE: Env.schema.string.optional(),
  // Where the decorative email images are served from.
  WEEK_PASS_EMAIL_ASSET_BASE_URL: Env.schema.string.optional(),
  // The business's physical postal address, printed in promotional email.
  MAIL_POSTAL_ADDRESS: Env.schema.string.optional(),
  EMAIL_SUPPRESSION_IMPORTED_AT: Env.schema.string.optional(),
  // The one internal mailbox `node ace week-pass-emails:send-sample` may
  // send to. Unset means samples can be previewed but never sent.
  WEEK_PASS_SAMPLE_RECIPIENT: Env.schema.string.optional({ format: "email" }),
  // JSON object of image file name to https URL, e.g.
  // {"hero-welcome.jpg":"https://cdn.example.com/hero.jpg"}. Overrides
  // WEEK_PASS_EMAIL_ASSET_BASE_URL for the images it names.
  WEEK_PASS_EMAIL_ASSETS: Env.schema.string.optional(),
  // Sender API token for the read-only, send-time opt-out check on the Week
  // Pass emails. Secret: set it with `fly secrets set`, never in a file.
  SENDER_API_TOKEN: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Who gets the "new school application" email when a school
  | submits its application (defaults to
  | abbey@studio2stadium.com when unset)
  |----------------------------------------------------------
  */
  APPLICATION_ALERT_EMAIL: Env.schema.string.optional({ format: "email" }),

  /*
  |----------------------------------------------------------
  | Dev-only one-click sign-in link (GET /auth/dev-sign-in).
  | Set only by run-dev-server's private .env copy; ignored
  | unless NODE_ENV=development.
  |----------------------------------------------------------
  */
  DEV_SIGN_IN_LINK_ENABLED: Env.schema.boolean.optional(),

  /*
  |----------------------------------------------------------
  | Sentry error monitoring (optional; disabled when unset)
  |----------------------------------------------------------
  */
  SENTRY_DSN: Env.schema.string.optional(),
  // Sentry environment tag, e.g. "staging". Defaults to NODE_ENV (read
  // directly by instrument.ts, which loads before this file).
  SENTRY_ENVIRONMENT: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Set by Fly on each machine; routes Transmit requests to
  | the machine holding the SSE stream (unset outside Fly)
  |----------------------------------------------------------
  */
  FLY_MACHINE_ID: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Variables for configuring database connection
  |----------------------------------------------------------
  */
  DATABASE_URL: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring session package
  |----------------------------------------------------------
  */
  REDIS_HOST: Env.schema.string({ format: "host" }),
  REDIS_PORT: Env.schema.number(),
  REDIS_USERNAME: Env.schema.string.optionalWhen(
    process.env.NODE_ENV !== "production"
  ),
  REDIS_PASSWORD: Env.schema.string.optionalWhen(
    process.env.NODE_ENV !== "production"
  ),

  /*
  |----------------------------------------------------------
  | Optional namespace for every Redis key and pub/sub
  | channel (e.g. "staging:"). Staging shares prod's Redis
  | and its DB is a copy of prod, so user ids collide; the
  | prefix keeps sessions, limiter, cache and realtime
  | channels apart. Unset means no prefix (prod).
  |----------------------------------------------------------
  */
  REDIS_KEY_PREFIX: Env.schema.string.optional(),

  SESSION_DRIVER: Env.schema.enum(["cookie", "redis", "memory"] as const),

  /*
  |----------------------------------------------------------
  | Optional auth cookie overrides. Staging shares the
  | .studio2stadium.com cookie domain with prod, so it sets
  | its own cookie names; otherwise prod reads staging's
  | cookies and the other way round. Defaults:
  | COOKIE_DOMAIN ".studio2stadium.com" (production only),
  | SESSION_COOKIE_NAME "auth_session",
  | CACHE_COOKIE_NAME "auth_cache".
  |----------------------------------------------------------
  */
  COOKIE_DOMAIN: Env.schema.string.optional(),
  SESSION_COOKIE_NAME: Env.schema.string.optional(),
  CACHE_COOKIE_NAME: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Optional, comma-separated exact origins that CORS allows
  | on every route in production, in addition to the prod
  | api. and app. hostnames (config/cors.ts). Staging sets
  | its own hostnames here. Unset allows only prod's.
  |----------------------------------------------------------
  */
  CORS_ORIGINS: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the limiter package
  |----------------------------------------------------------
  */
  LIMITER_STORE: Env.schema.enum(["redis", "memory"] as const),

  /*
  |----------------------------------------------------------
  | Variables for configuring the mail package
  |----------------------------------------------------------
  */
  AWS_ACCESS_KEY_ID: Env.schema.string(),
  AWS_SECRET_ACCESS_KEY: Env.schema.string(),
  AWS_REGION: Env.schema.string(),
  MAIL_FROM_ADDRESS: Env.schema.string({ format: "email" }),
  MAIL_TO_ADDRESS: Env.schema.string({ format: "email" }),
  MAIL_FROM_NAME: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Optional outgoing-mail allowlist: comma-separated exact
  | emails and/or "@domain.com" patterns. When set, mail to
  | any other recipient is dropped and logged (staging runs
  | on a copy of prod data). Unset sends to everyone.
  |----------------------------------------------------------
  */
  MAIL_ALLOWLIST: Env.schema.string.optional(),

  SQS_ACCESS_KEY_ID: Env.schema.string(),
  SQS_SECRET_ACCESS_KEY: Env.schema.string(),
  SQS_QUEUE_URL: Env.schema.string(),
  SQS_DEAD_LETTER_QUEUE_URL: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the drive package.
  | "fs" writes files to apps/backend/storage for local
  | development and needs no R2 variables. Production must
  | use "r2": "fs" fails validation there.
  |----------------------------------------------------------
  */
  DRIVE_DISK: (key: string, value?: string) => {
    const disk = Env.schema.enum(["r2", "fs"] as const)(key, value);
    if (disk === "fs" && process.env.NODE_ENV === "production") {
      throw new Error(`${key}=fs cannot be used in production; set it to r2`);
    }
    return disk;
  },
  R2_BUCKET: Env.schema.string.optionalWhen(usesLocalDisk),
  R2_KEY: Env.schema.string.optionalWhen(usesLocalDisk),
  R2_SECRET: Env.schema.string.optionalWhen(usesLocalDisk),
  R2_ENDPOINT: Env.schema.string.optionalWhen(usesLocalDisk),

  /*
  |----------------------------------------------------------
  | Variables for Stripe integration
  |----------------------------------------------------------
  */
  STRIPE_API_KEY: Env.schema.string(),
  STRIPE_WEBHOOK_SECRET: Env.schema.string.optional(),
  STRIPE_PRICE_ID_MONTHLY: Env.schema.string(),
  STRIPE_PRICE_ID_YEARLY: Env.schema.string(),
  // Optional so the app boots before these Stripe Prices exist; checkout
  // refuses a plan whose Price is unset (see #shared/plans).
  STRIPE_PRICE_ID_SEASON_PASS: Env.schema.string.optional(),
  STRIPE_PRICE_ID_WEEK_PASS: Env.schema.string.optional(),
  STRIPE_PRICE_ID_SPOTLIGHT: Env.schema.string.optional(),

  /*
  |----------------------------------------------------------
  | One Stripe one-time Price per self-serve Event Tier (see
  | #shared/org/event-tiers). Enterprise has no fixed price and
  | stays a sales conversation, so it has none here.
  |----------------------------------------------------------
  */
  STRIPE_PRICE_ID_EVENT_TIER_CORE: Env.schema.string(),
  STRIPE_PRICE_ID_EVENT_TIER_REGIONAL: Env.schema.string(),
  STRIPE_PRICE_ID_EVENT_TIER_NATIONAL: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for Cloudflare Stream/Images integration
  |----------------------------------------------------------
  */
  CLOUDFLARE_API_TOKEN: Env.schema.string(),
  CLOUDFLARE_ACCOUNT_ID: Env.schema.string(),
  CLOUDFLARE_WEBHOOK_SECRET: Env.schema.string(),
  CLOUDFLARE_WEBHOOK_URL: Env.schema.string(),
  CLOUDFLARE_STREAM_TOKEN: Env.schema.string(),
  CLOUDFLARE_STREAM_URL: Env.schema.string(),
  CLOUDFLARE_DEPLOY_HOOK: Env.schema.string(),
  // Staging shares prod's Stream account and holds copies of prod's video
  // rows, so it sets this to false: a staging delete would remove a prod video.
  // Base of public image URLs. Unset uses prod's https://studio2stadium.com/img.
  IMAGE_BASE_URL: Env.schema.string.optional({ format: "url", tld: false }),
  CLOUDFLARE_STREAM_DELETES_ENABLED: Env.schema.boolean.optional(),
  // Stream sends one account-wide webhook, to prod. Staging sets this to true
  // to poll Stream each minute for its own uploads that became ready.
  STREAM_READY_POLL_ENABLED: Env.schema.boolean.optional(),
});
