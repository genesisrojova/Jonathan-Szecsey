CREATE TABLE "guide_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"spot" text,
	"x" double precision,
	"y" double precision,
	"body" text NOT NULL,
	"user_id" integer,
	"user_name" text NOT NULL,
	"done_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "guide_comments" ADD CONSTRAINT "guide_comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guide_comments_created_at" ON "guide_comments" USING btree ("created_at");