ALTER TABLE "factions" ADD COLUMN "cooldown_ms" bigint DEFAULT 259200000 NOT NULL;--> statement-breakpoint
UPDATE "factions" SET "cooldown_ms" = g."cooldown_ms" FROM "guilds" g WHERE "factions"."guild_id" = g."guild_id";--> statement-breakpoint
ALTER TABLE "application_cooldowns" ADD COLUMN "faction_id" integer;--> statement-breakpoint
ALTER TABLE "application_cooldowns" DROP CONSTRAINT "application_cooldowns_pkey";--> statement-breakpoint
INSERT INTO "application_cooldowns" ("guild_id", "user_id", "faction_id", "until", "duration_ms")
    SELECT ac."guild_id", ac."user_id", f."id", ac."until", ac."duration_ms"
    FROM "application_cooldowns" ac JOIN "factions" f ON f."guild_id" = ac."guild_id";--> statement-breakpoint
DELETE FROM "application_cooldowns" WHERE "faction_id" IS NULL;--> statement-breakpoint
ALTER TABLE "application_cooldowns" ALTER COLUMN "faction_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "application_cooldowns" ADD CONSTRAINT "application_cooldowns_pkey" PRIMARY KEY ("guild_id", "user_id", "faction_id");--> statement-breakpoint
ALTER TABLE "application_cooldowns" ADD CONSTRAINT "application_cooldowns_faction_id_factions_id_fk" FOREIGN KEY ("faction_id") REFERENCES "public"."factions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guilds" DROP COLUMN "cooldown_ms";