CREATE TABLE "history" (
	"id" serial PRIMARY KEY NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" integer,
	"user_name" text NOT NULL,
	"action" text NOT NULL,
	"section" text NOT NULL,
	"kind" text NOT NULL,
	"entity" text,
	"record_id" integer,
	"title" text NOT NULL,
	"details" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notify" boolean DEFAULT false NOT NULL,
	"seen_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_owner" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "history" ADD CONSTRAINT "history_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "history_section_at" ON "history" USING btree ("section","at");--> statement-breakpoint
-- Jonathan's login is the one with the business email. Without a match, the first login made.
UPDATE "users" SET "is_owner" = true WHERE "email" = (SELECT lower("email") FROM "business_info" WHERE "id" = 1);--> statement-breakpoint
UPDATE "users" SET "is_owner" = true WHERE "id" = (SELECT min("id") FROM "users") AND NOT EXISTS (SELECT 1 FROM "users" WHERE "is_owner");
