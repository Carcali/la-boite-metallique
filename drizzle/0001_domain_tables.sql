CREATE TYPE "public"."certainty" AS ENUM('certain', 'probable', 'unconfirmed');--> statement-breakpoint
CREATE TYPE "public"."date_precision" AS ENUM('day', 'month', 'year', 'decade', 'circa');--> statement-breakpoint
CREATE TYPE "public"."person_status" AS ENUM('incomplete', 'complete');--> statement-breakpoint
CREATE TYPE "public"."relationship_type" AS ENUM('parent_of', 'union');--> statement-breakpoint
CREATE TYPE "public"."sex" AS ENUM('female', 'male', 'unknown');--> statement-breakpoint
CREATE TABLE "places" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "places_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"city" text,
	"country" text,
	"latitude" double precision,
	"longitude" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "places_latitude_range" CHECK ("places"."latitude" between -90 and 90),
	CONSTRAINT "places_longitude_range" CHECK ("places"."longitude" between -180 and 180),
	CONSTRAINT "places_coordinates_complete" CHECK (("places"."latitude" is null) = ("places"."longitude" is null))
);
--> statement-breakpoint
CREATE TABLE "chapters" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "chapters_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title" text,
	"original_filename" text NOT NULL,
	"front_key" text NOT NULL,
	"back_key" text,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"date_start" date,
	"date_end" date,
	"date_precision" date_precision,
	"caption" text,
	"story" jsonb,
	"place_id" integer,
	"chapter_id" integer,
	"completion_score" integer DEFAULT 0 NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photos_front_key_unique" UNIQUE("front_key"),
	CONSTRAINT "photos_back_key_unique" UNIQUE("back_key"),
	CONSTRAINT "photos_dimensions_positive" CHECK ("photos"."width" > 0 and "photos"."height" > 0),
	CONSTRAINT "photos_completion_score_range" CHECK ("photos"."completion_score" between 0 and 100),
	CONSTRAINT "photos_date_complete" CHECK (("photos"."date_start" is null and "photos"."date_end" is null and "photos"."date_precision" is null)
        or ("photos"."date_start" is not null and "photos"."date_end" is not null and "photos"."date_precision" is not null)),
	CONSTRAINT "photos_date_ordered" CHECK ("photos"."date_start" <= "photos"."date_end")
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "people_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"first_name" text NOT NULL,
	"last_name" text,
	"birth_name" text,
	"nickname" text,
	"sex" "sex" DEFAULT 'unknown' NOT NULL,
	"birth_date_start" date,
	"birth_date_end" date,
	"birth_date_precision" date_precision,
	"birth_place_id" integer,
	"death_date_start" date,
	"death_date_end" date,
	"death_date_precision" date_precision,
	"death_place_id" integer,
	"portrait_photo_id" integer,
	"biography" jsonb,
	"notes" text,
	"status" "person_status" DEFAULT 'incomplete' NOT NULL,
	"completion_score" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "people_completion_score_range" CHECK ("people"."completion_score" between 0 and 100),
	CONSTRAINT "people_birth_date_complete" CHECK (("people"."birth_date_start" is null and "people"."birth_date_end" is null and "people"."birth_date_precision" is null)
        or ("people"."birth_date_start" is not null and "people"."birth_date_end" is not null and "people"."birth_date_precision" is not null)),
	CONSTRAINT "people_birth_date_ordered" CHECK ("people"."birth_date_start" <= "people"."birth_date_end"),
	CONSTRAINT "people_death_date_complete" CHECK (("people"."death_date_start" is null and "people"."death_date_end" is null and "people"."death_date_precision" is null)
        or ("people"."death_date_start" is not null and "people"."death_date_end" is not null and "people"."death_date_precision" is not null)),
	CONSTRAINT "people_death_date_ordered" CHECK ("people"."death_date_start" <= "people"."death_date_end")
);
--> statement-breakpoint
CREATE TABLE "appearances" (
	"photo_id" integer NOT NULL,
	"person_id" integer NOT NULL,
	"position" text,
	"certainty" "certainty" DEFAULT 'certain' NOT NULL,
	CONSTRAINT "appearances_photo_id_person_id_pk" PRIMARY KEY("photo_id","person_id")
);
--> statement-breakpoint
CREATE TABLE "relationships" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "relationships_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"person_a_id" integer NOT NULL,
	"person_b_id" integer NOT NULL,
	"type" "relationship_type" NOT NULL,
	"date_start" date,
	"date_end" date,
	"date_precision" date_precision,
	CONSTRAINT "relationships_people_type_unique" UNIQUE("person_a_id","person_b_id","type"),
	CONSTRAINT "relationships_distinct_people" CHECK ("relationships"."person_a_id" <> "relationships"."person_b_id"),
	CONSTRAINT "relationships_union_ordered" CHECK ("relationships"."type" <> 'union' or "relationships"."person_a_id" < "relationships"."person_b_id"),
	CONSTRAINT "relationships_date_complete" CHECK (("relationships"."date_start" is null and "relationships"."date_end" is null and "relationships"."date_precision" is null)
        or ("relationships"."date_start" is not null and "relationships"."date_end" is not null and "relationships"."date_precision" is not null)),
	CONSTRAINT "relationships_date_ordered" CHECK ("relationships"."date_start" <= "relationships"."date_end")
);
--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_chapter_id_chapters_id_fk" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_birth_place_id_places_id_fk" FOREIGN KEY ("birth_place_id") REFERENCES "public"."places"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_death_place_id_places_id_fk" FOREIGN KEY ("death_place_id") REFERENCES "public"."places"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "people" ADD CONSTRAINT "people_portrait_photo_id_photos_id_fk" FOREIGN KEY ("portrait_photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appearances" ADD CONSTRAINT "appearances_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appearances" ADD CONSTRAINT "appearances_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_person_a_id_people_id_fk" FOREIGN KEY ("person_a_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relationships" ADD CONSTRAINT "relationships_person_b_id_people_id_fk" FOREIGN KEY ("person_b_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "places_name_idx" ON "places" USING btree ("name");--> statement-breakpoint
CREATE INDEX "chapters_sort_order_idx" ON "chapters" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "photos_date_start_idx" ON "photos" USING btree ("date_start");--> statement-breakpoint
CREATE INDEX "photos_place_id_idx" ON "photos" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "photos_chapter_id_idx" ON "photos" USING btree ("chapter_id");--> statement-breakpoint
CREATE INDEX "photos_completion_score_idx" ON "photos" USING btree ("completion_score");--> statement-breakpoint
CREATE INDEX "photos_created_by_idx" ON "photos" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "people_last_name_first_name_idx" ON "people" USING btree ("last_name","first_name");--> statement-breakpoint
CREATE INDEX "people_birth_date_start_idx" ON "people" USING btree ("birth_date_start");--> statement-breakpoint
CREATE INDEX "people_birth_place_id_idx" ON "people" USING btree ("birth_place_id");--> statement-breakpoint
CREATE INDEX "people_death_place_id_idx" ON "people" USING btree ("death_place_id");--> statement-breakpoint
CREATE INDEX "people_portrait_photo_id_idx" ON "people" USING btree ("portrait_photo_id");--> statement-breakpoint
CREATE INDEX "people_completion_score_idx" ON "people" USING btree ("completion_score");--> statement-breakpoint
CREATE INDEX "appearances_person_id_idx" ON "appearances" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "relationships_person_b_id_idx" ON "relationships" USING btree ("person_b_id");