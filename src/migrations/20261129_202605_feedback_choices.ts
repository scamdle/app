import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_game_settings_questions_type" ADD VALUE 'choice' BEFORE 'scale';
  CREATE TABLE "game_settings_questions_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar
  );
  
  ALTER TABLE "game_settings_questions_options" ADD CONSTRAINT "game_settings_questions_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."game_settings_questions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "game_settings_questions_options_order_idx" ON "game_settings_questions_options" USING btree ("_order");
  CREATE INDEX "game_settings_questions_options_parent_id_idx" ON "game_settings_questions_options" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "game_settings_questions_options" CASCADE;
  ALTER TABLE "game_settings_questions" ALTER COLUMN "type" SET DATA TYPE text;
  ALTER TABLE "game_settings_questions" ALTER COLUMN "type" SET DEFAULT 'scale'::text;
  DROP TYPE "public"."enum_game_settings_questions_type";
  CREATE TYPE "public"."enum_game_settings_questions_type" AS ENUM('scale', 'comment');
  ALTER TABLE "game_settings_questions" ALTER COLUMN "type" SET DEFAULT 'scale'::"public"."enum_game_settings_questions_type";
  ALTER TABLE "game_settings_questions" ALTER COLUMN "type" SET DATA TYPE "public"."enum_game_settings_questions_type" USING "type"::"public"."enum_game_settings_questions_type";`)
}
