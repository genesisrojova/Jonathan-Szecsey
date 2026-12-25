CREATE TABLE "stock_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"price_id" integer NOT NULL,
	"kind" text NOT NULL,
	"qty" numeric(10, 2),
	"unit" text,
	"on_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "prices" ADD COLUMN "low_at" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "stock_entries" ADD CONSTRAINT "stock_entries_price_id_prices_id_fk" FOREIGN KEY ("price_id") REFERENCES "public"."prices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stock_entries_price" ON "stock_entries" USING btree ("price_id","id");