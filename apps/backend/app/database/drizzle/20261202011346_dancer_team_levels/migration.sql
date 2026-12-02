-- A dancer can now hold several team levels. Each existing single value
-- becomes a one-element array, verbatim, so nothing is lost; null and blank
-- values become an empty array.
ALTER TABLE "dancer_profiles" ADD COLUMN "team_levels" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
UPDATE "dancer_profiles" SET "team_levels" = ARRAY["team_level"] WHERE "team_level" IS NOT NULL AND btrim("team_level") <> '';--> statement-breakpoint
ALTER TABLE "dancer_profiles" DROP COLUMN "team_level";
