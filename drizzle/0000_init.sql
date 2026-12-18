CREATE TABLE "business_info" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"legal_name" text DEFAULT 'Abundant Harvest LLC',
	"formed_on" date,
	"ein" text,
	"address" text,
	"phone" text,
	"email" text,
	"sales_tax_number" text,
	"sales_tax_frequency" text DEFAULT 'Not registered',
	"gate_card_number" text,
	"gate_card_expires" date,
	"bank_name" text,
	"checking_last4" text,
	"card_last4" text,
	"payment_apps" text,
	"cpa_name" text,
	"cpa_firm" text,
	"cpa_phone" text,
	"cpa_email" text,
	"cpa_contact_ok" text,
	"past_penalties" text,
	"tax_year" integer DEFAULT 2027 NOT NULL,
	"threshold_1099" numeric(12, 2) DEFAULT 2000 NOT NULL,
	"se_tax_rate" numeric(6, 5) DEFAULT 0.153 NOT NULL,
	"federal_rate" numeric(6, 5) DEFAULT 0.12 NOT NULL,
	"state_rate" numeric(6, 5) DEFAULT 0.04865 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cpa_checklist" (
	"id" serial PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"item" text NOT NULL,
	"status" text DEFAULT 'Not yet',
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text,
	"contact" text,
	"phone_email" text,
	"pay_method" text,
	"terms" text,
	"buys_to_resell" text,
	"st5_on_file" text,
	"st5_date" date,
	"st5_file_id" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deadlines" (
	"id" serial PRIMARY KEY NOT NULL,
	"due_date" date,
	"what" text NOT NULL,
	"who" text,
	"applies" text,
	"status" text DEFAULT 'Not started',
	"done_on" date,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "equipment" (
	"id" serial PRIMARY KEY NOT NULL,
	"item" text NOT NULL,
	"date_bought" date NOT NULL,
	"cost" numeric(12, 2) NOT NULL,
	"seller" text,
	"paid_with" text,
	"new_or_used" text,
	"file_id" integer,
	"date_retired" date,
	"sold_for" numeric(12, 2),
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"vendor" text,
	"description" text,
	"category" text,
	"amount" numeric(12, 2) NOT NULL,
	"paid_with" text,
	"file_id" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" serial PRIMARY KEY NOT NULL,
	"file_name" text NOT NULL,
	"content_type" text NOT NULL,
	"size" integer NOT NULL,
	"blob_pathname" text,
	"data" "bytea",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_flags" (
	"key" text PRIMARY KEY NOT NULL,
	"value" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "labor_payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"worker_id" integer,
	"description" text,
	"amount" numeric(12, 2) NOT NULL,
	"paid_with" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mileage" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"from_place" text,
	"to_place" text,
	"purpose" text,
	"miles" numeric(8, 1) NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mileage_rates" (
	"id" serial PRIMARY KEY NOT NULL,
	"starts_on" date NOT NULL,
	"rate_per_mile" numeric(6, 4) NOT NULL,
	"source" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"item" text NOT NULL,
	"unit" text,
	"price" numeric(12, 2),
	"season" text,
	"niche" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"invoice_no" text,
	"customer_id" integer,
	"description" text,
	"category" text,
	"taxable" text,
	"amount" numeric(12, 2) NOT NULL,
	"sales_tax" numeric(12, 2) DEFAULT 0,
	"pay_method" text,
	"date_paid" date,
	"file_id" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sales_tax_filings" (
	"id" serial PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"period" text NOT NULL,
	"filed_on" date,
	"paid" numeric(12, 2),
	"confirmation" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "workers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"contact" text,
	"w9_on_file" text,
	"file_id" integer,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_st5_file_id_files_id_fk" FOREIGN KEY ("st5_file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipment" ADD CONSTRAINT "equipment_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "labor_payments" ADD CONSTRAINT "labor_payments_worker_id_workers_id_fk" FOREIGN KEY ("worker_id") REFERENCES "public"."workers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales" ADD CONSTRAINT "sales_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workers" ADD CONSTRAINT "workers_file_id_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sales_tax_filings_year_period" ON "sales_tax_filings" USING btree ("year","period");