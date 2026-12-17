import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_exercises_region" ADD VALUE 'be-fr';
  ALTER TYPE "public"."enum_scenarios_region" ADD VALUE 'be-fr';
  ALTER TYPE "public"."enum_daily_sets_region" ADD VALUE 'be-fr';
  ALTER TYPE "public"."enum_feedback_region" ADD VALUE 'be-fr';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "exercises" ALTER COLUMN "region" SET DATA TYPE text;
  ALTER TABLE "exercises" ALTER COLUMN "region" SET DEFAULT 'all'::text;
  DROP TYPE "public"."enum_exercises_region";
  CREATE TYPE "public"."enum_exercises_region" AS ENUM('all', 'ee', 'nl', 'de', 'pt', 'be');
  ALTER TABLE "exercises" ALTER COLUMN "region" SET DEFAULT 'all'::"public"."enum_exercises_region";
  ALTER TABLE "exercises" ALTER COLUMN "region" SET DATA TYPE "public"."enum_exercises_region" USING "region"::"public"."enum_exercises_region";
  ALTER TABLE "scenarios" ALTER COLUMN "region" SET DATA TYPE text;
  ALTER TABLE "scenarios" ALTER COLUMN "region" SET DEFAULT 'all'::text;
  DROP TYPE "public"."enum_scenarios_region";
  CREATE TYPE "public"."enum_scenarios_region" AS ENUM('all', 'ee', 'nl', 'de', 'pt', 'be');
  ALTER TABLE "scenarios" ALTER COLUMN "region" SET DEFAULT 'all'::"public"."enum_scenarios_region";
  ALTER TABLE "scenarios" ALTER COLUMN "region" SET DATA TYPE "public"."enum_scenarios_region" USING "region"::"public"."enum_scenarios_region";
  ALTER TABLE "daily_sets" ALTER COLUMN "region" SET DATA TYPE text;
  ALTER TABLE "daily_sets" ALTER COLUMN "region" SET DEFAULT 'all'::text;
  DROP TYPE "public"."enum_daily_sets_region";
  CREATE TYPE "public"."enum_daily_sets_region" AS ENUM('all', 'ee', 'nl', 'de', 'pt', 'be');
  ALTER TABLE "daily_sets" ALTER COLUMN "region" SET DEFAULT 'all'::"public"."enum_daily_sets_region";
  ALTER TABLE "daily_sets" ALTER COLUMN "region" SET DATA TYPE "public"."enum_daily_sets_region" USING "region"::"public"."enum_daily_sets_region";
  ALTER TABLE "feedback" ALTER COLUMN "region" SET DATA TYPE text;
  DROP TYPE "public"."enum_feedback_region";
  CREATE TYPE "public"."enum_feedback_region" AS ENUM('all', 'ee', 'nl', 'de', 'pt', 'be');
  ALTER TABLE "feedback" ALTER COLUMN "region" SET DATA TYPE "public"."enum_feedback_region" USING "region"::"public"."enum_feedback_region";`)
}
