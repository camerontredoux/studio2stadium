-- A durable record of every Dancer who created a dancer profile, kept after
-- the account is deleted (no foreign key to users), so the public homepage
-- dancer count never goes down.
CREATE TABLE "dancer_signup_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
-- Backfill from the live count's own definition (dancer profile, dancer
-- account, role user), so the count starts exactly where it is today.
INSERT INTO "dancer_signup_events" ("user_id", "created_at")
SELECT "dancer_profiles"."user_id", "dancer_profiles"."created_at"
FROM "dancer_profiles"
INNER JOIN "users" ON "users"."id" = "dancer_profiles"."user_id"
WHERE "users"."type" = 'dancer' AND "users"."role" = 'user'
ON CONFLICT ("user_id") DO NOTHING;
