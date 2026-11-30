CREATE TABLE IF NOT EXISTS "featured_placements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"dancer_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"featured_until" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "featured_placements" ADD COLUMN IF NOT EXISTS "checkout_session_id" text;--> statement-breakpoint
ALTER TABLE "featured_placements" ADD COLUMN IF NOT EXISTS "payment_intent_id" text;--> statement-breakpoint
ALTER TABLE "featured_placements" ADD COLUMN IF NOT EXISTS "revoked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "featured_placements" DROP COLUMN IF EXISTS "paid";--> statement-breakpoint
DROP INDEX IF EXISTS "featured_placements_dancer_id_school_id_index";--> statement-breakpoint
CREATE TABLE "spotlight_refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"dancer_id" uuid NOT NULL,
	"school_id" uuid NOT NULL,
	"checkout_session_id" text NOT NULL UNIQUE,
	"payment_intent_id" text NOT NULL,
	"stripe_refund_id" text NOT NULL,
	"reason" text NOT NULL,
	"covering_placement_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "featured_placements_school_id_featured_until_index" ON "featured_placements" ("school_id","featured_until");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "featured_placements_dancer_id_school_id_created_at_index" ON "featured_placements" ("dancer_id","school_id","created_at");--> statement-breakpoint
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'featured_placements'::regclass AND conname = 'featured_placements_checkout_session_id_key') THEN
		ALTER TABLE "featured_placements" ADD CONSTRAINT "featured_placements_checkout_session_id_key" UNIQUE ("checkout_session_id");
	END IF;
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'featured_placements'::regclass AND conname = 'featured_placements_dancer_id_dancer_profiles_id_fkey') THEN
		ALTER TABLE "featured_placements" ADD CONSTRAINT "featured_placements_dancer_id_dancer_profiles_id_fkey" FOREIGN KEY ("dancer_id") REFERENCES "dancer_profiles"("id") ON DELETE CASCADE;
	END IF;
	IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'featured_placements'::regclass AND conname = 'featured_placements_school_id_school_profiles_id_fkey') THEN
		ALTER TABLE "featured_placements" ADD CONSTRAINT "featured_placements_school_id_school_profiles_id_fkey" FOREIGN KEY ("school_id") REFERENCES "school_profiles"("id") ON DELETE CASCADE;
	END IF;
END $$;--> statement-breakpoint
ALTER TABLE "spotlight_refunds" ADD CONSTRAINT "spotlight_refunds_dancer_id_dancer_profiles_id_fkey" FOREIGN KEY ("dancer_id") REFERENCES "dancer_profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "spotlight_refunds" ADD CONSTRAINT "spotlight_refunds_school_id_school_profiles_id_fkey" FOREIGN KEY ("school_id") REFERENCES "school_profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "spotlight_refunds" ADD CONSTRAINT "spotlight_refunds_sgtuPSDBlPFe_fkey" FOREIGN KEY ("covering_placement_id") REFERENCES "featured_placements"("id") ON DELETE CASCADE;
