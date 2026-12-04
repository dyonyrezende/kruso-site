CREATE TABLE "boosts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"minutes" integer NOT NULL,
	"minutes_left" integer NOT NULL,
	"status" text DEFAULT 'available' NOT NULL,
	"opening_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"activated_at" timestamp with time zone,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "chest_openings" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"chest_id" text NOT NULL,
	"chest_name" text NOT NULL,
	"cost" integer NOT NULL,
	"prize_id" integer,
	"prize_kind" text NOT NULL,
	"prize_amount" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chest_prizes" (
	"id" serial PRIMARY KEY NOT NULL,
	"chest_id" text NOT NULL,
	"kind" text NOT NULL,
	"amount" integer DEFAULT 0 NOT NULL,
	"chance" integer DEFAULT 0 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chests" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"image_url" text NOT NULL,
	"cost" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "boosts" ADD CONSTRAINT "boosts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "boosts" ADD CONSTRAINT "boosts_opening_id_chest_openings_id_fk" FOREIGN KEY ("opening_id") REFERENCES "public"."chest_openings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chest_openings" ADD CONSTRAINT "chest_openings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chest_openings" ADD CONSTRAINT "chest_openings_chest_id_chests_id_fk" FOREIGN KEY ("chest_id") REFERENCES "public"."chests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chest_openings" ADD CONSTRAINT "chest_openings_prize_id_chest_prizes_id_fk" FOREIGN KEY ("prize_id") REFERENCES "public"."chest_prizes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chest_prizes" ADD CONSTRAINT "chest_prizes_chest_id_chests_id_fk" FOREIGN KEY ("chest_id") REFERENCES "public"."chests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "boosts_user" ON "boosts" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "boosts_one_active" ON "boosts" USING btree ("user_id") WHERE "boosts"."status" = 'active';--> statement-breakpoint
CREATE INDEX "chest_openings_user" ON "chest_openings" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "chest_prizes_chest" ON "chest_prizes" USING btree ("chest_id");