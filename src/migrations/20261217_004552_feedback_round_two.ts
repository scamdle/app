import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_feedback_form" AS ENUM('round-1', 'daily', 'final');
  CREATE TYPE "public"."enum_feedback_language" AS ENUM('en', 'et', 'nl', 'de', 'pt', 'fr');
  DROP INDEX "deviceId_day_idx";
  ALTER TABLE "feedback" ADD COLUMN "form" "enum_feedback_form" DEFAULT 'daily' NOT NULL;
  -- Everything saved before this migration is from the first round of testing.
  UPDATE "feedback" SET "form" = 'round-1';
  ALTER TABLE "feedback" ADD COLUMN "language" "enum_feedback_language";
  ALTER TABLE "feedback" ADD COLUMN "privacy_version" varchar;
  ALTER TABLE "game_settings" ADD COLUMN "round_start" varchar;
  ALTER TABLE "game_settings" ADD COLUMN "final_from" varchar;
  CREATE INDEX "feedback_form_idx" ON "feedback" USING btree ("form");
  CREATE UNIQUE INDEX "deviceId_day_form_idx" ON "feedback" USING btree ("device_id","day","form");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "feedback_form_idx";
  DROP INDEX "deviceId_day_form_idx";
  CREATE UNIQUE INDEX "deviceId_day_idx" ON "feedback" USING btree ("device_id","day");
  ALTER TABLE "feedback" DROP COLUMN "form";
  ALTER TABLE "feedback" DROP COLUMN "language";
  ALTER TABLE "feedback" DROP COLUMN "privacy_version";
  ALTER TABLE "game_settings" DROP COLUMN "round_start";
  ALTER TABLE "game_settings" DROP COLUMN "final_from";
  DROP TYPE "public"."enum_feedback_form";
  DROP TYPE "public"."enum_feedback_language";`)
}
