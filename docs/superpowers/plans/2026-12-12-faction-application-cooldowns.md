# Per-Application Faction Cooldowns Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the guild-wide faction application cooldown with a per-faction cooldown that leaders set at `/faction setup` and change via `/faction edit`.

**Architecture:** A `cooldown_ms` column on the `factions` table (default 3 days) plus `faction_id` on the `application_cooldowns` table (PK becomes guild+user+faction). All cooldown reads/writes thread a `factionId`. A data migration copies each guild's configured duration onto its factions and duplicates in-progress user cooldowns to every faction, then the guild-wide column and command are removed.

**Tech Stack:** TypeScript (Bun runtime), discord.js v14, Drizzle ORM + drizzle-kit (PostgreSQL), psql + throwaway `postgres:18` docker container for migration verification.

**Spec:** `docs/superpowers/specs/2026-12-12-faction-application-cooldowns-design.md`

## Global Constraints

- No test framework exists in this repo. Verification is `npx tsc --noEmit` — the ONLY acceptable remaining error is the pre-existing one in `src/modules/factions/_blacklist.ts` (duplicate `@discordjs/builders` types). Any new error is a failure.
- Durations use the existing `parseDuration` (`<n>h`, `<n>d`, `0` = disabled). No new duration formats.
- Default cooldown is `DEFAULT_COOLDOWN_MS` = `3 * 24 * 60 * 60 * 1000` (259200000) in `src/modules/factions/_types.ts`; the schema column default is the literal `259200000`.
- Migrations are applied manually with `bun run db:migrate`; the app never auto-migrates.
- Code style: 4-space indent, single quotes, no trailing commas (see prettier config in package.json).

## Review Focus

- `setCooldown`'s `onConflictDoUpdate` target must list all three PK columns `[guild_id, user_id, faction_id]`; a two-column target throws "no unique constraint matching ON CONFLICT specification" the first time a user applies to a second faction. Pinned by Task 2's upsert assertion.
- `getCooldownEnd` must filter by `faction_id`; without it, one application still blocks every faction (the exact bug being fixed). Pinned by Task 1 step 4.
- Migration ordering: the old PK must be dropped BEFORE duplicating rows (duplicate (guild,user) pairs violate it), and the new PK added only after `SET NOT NULL`. Pinned by Task 2 steps 2–4.
- Invalid duration input in `/faction setup` or `/faction edit` must be rejected with an error BEFORE any database write. Pinned by Task 1 step 5.
- The denial flow must use `faction.cooldown_ms` (the guild-wide getter is deleted); a denied applicant gets a per-faction cooldown. Pinned by Task 1 step 4.

---

### Task 1: Thread per-faction cooldowns through schema and code

All TypeScript changes are one compile unit: removing the guild-wide functions breaks their callers until every file is updated, so typecheck only goes green after all steps below.

**Files:**
- Modify: `src/system/backend/database/schema.ts` (guildsTable ~line 46, factionsTable ~line 61, applicationCooldownsTable ~line 129)
- Modify: `src/modules/factions/_types.ts` (append `formatDuration`)
- Modify: `src/modules/factions/_db.ts` (createFaction, updateFaction, getCooldownEnd, setCooldown; delete getCooldownDuration + setCooldownDuration)
- Modify: `src/modules/factions/_application.ts` (imports ~line 29, validateApplication ~line 47, submit ~line 256, denial ~line 351)
- Modify: `src/modules/factions/factions.ts` (imports ~lines 22/34, subcommand defs ~lines 64-154, cooldown handler ~lines 218-234, setup ~lines 238-265, edit ~lines 267-342)
- Modify: `src/modules/factions/_panels.ts` (leaderPanel ~line 191)

**Interfaces:**
- Consumes: nothing (first task)
- Produces:
  - `FactionRow.cooldown_ms: number` (from schema)
  - `formatDuration(ms: number): string` in `_types.ts` — `'disabled'` for 0, `'<n>d'` for whole days, else `'<n>h'`
  - `getCooldownEnd(client: GargoyleClient, guildId: string, userId: string, factionId: number): Promise<Date | null>`
  - `setCooldown(client: GargoyleClient, guildId: string, userId: string, factionId: number, until: Date, durationMs: number): Promise<void>`
  - `createFaction` data param gains `cooldown_ms: number`
  - `updateFaction` Pick union gains `'cooldown_ms'`

- [ ] **Step 1: schema.ts**

  - `guildsTable`: delete the `cooldown_ms: p.bigint({ mode: 'number' }).notNull().default(259200000)` line.
  - `factionsTable`: add after `questions`: `cooldown_ms: p.bigint({ mode: 'number' }).notNull().default(259200000)`
  - `applicationCooldownsTable`: add `faction_id: p.integer().notNull().references(() => factionsTable.id)` after `user_id`, and change the primary key to `p.primaryKey({ columns: [t.guild_id, t.user_id, t.faction_id], name: 'application_cooldowns_pkey' })`.

- [ ] **Step 2: _types.ts — add `formatDuration`**

  ```typescript
  export function formatDuration(ms: number): string {
      if (ms === 0) return 'disabled';
      const day = 24 * 60 * 60 * 1000;
      if (ms % day === 0) return `${ms / day}d`;
      return `${ms / (60 * 60 * 1000)}h`;
  }
  ```

- [ ] **Step 3: _db.ts**

  - `createFaction`: add `cooldown_ms: number` to the `data` parameter type.
  - `updateFaction`: add `'cooldown_ms'` to the `Pick<FactionRow, ...>` union.
  - `getCooldownEnd`: add `factionId: number` as 4th parameter and add `eq(schema.applicationCooldownsTable.faction_id, factionId)` to the `and(...)` where clause.
  - `setCooldown`: add `factionId: number` as 4th parameter (before `until`), include `faction_id: factionId` in `.values(...)`, and change the conflict target to `target: [schema.applicationCooldownsTable.guild_id, schema.applicationCooldownsTable.user_id, schema.applicationCooldownsTable.faction_id]`.
  - Delete `getCooldownDuration` and `setCooldownDuration` entirely.

- [ ] **Step 4: _application.ts**

  - Imports: remove `getCooldownDuration` from the `./_db.js` import list.
  - `validateApplication`: change the cooldown lookup to `getCooldownEnd(client, member.guild.id, member.id, faction.id)` and the message to `` `You are on a cooldown from applying to **${faction.name}**. You can apply again <t:${Math.floor(cooldownEnd.getTime() / 1000)}:R>.` ``
  - Submit handler (~line 256): replace the two `getCooldownDuration`/`setCooldown` lines with:
    ```typescript
    if (faction.cooldown_ms > 0) {
        await setCooldown(client, interaction.guildId!, member.id, faction.id, new Date(Date.now() + faction.cooldown_ms), faction.cooldown_ms);
    }
    ```
  - Denial handler (~line 351, inside `if (decision === 'deny')`): same replacement using `faction.cooldown_ms` and `application.user_id`.

- [ ] **Step 5: factions.ts**

  - Imports: add `DEFAULT_COOLDOWN_MS, formatDuration` to the `./_types.js` import; remove `setCooldownDuration` from the `./_db.js` import.
  - Delete the entire `cooldown` subcommand group definition (`.addSubcommandGroup(...)` with `setName('cooldown')`) and the `if (interaction.options.getSubcommandGroup() === 'cooldown') { ... }` handler block.
  - `/faction setup`: add an optional string option `cooldown` — description `'Cooldown after applying (e.g. 12h, 3d, 0 to disable)'`, not required. In the handler, parse it BEFORE `createFaction`:
    ```typescript
    const cooldownInput = interaction.options.getString('cooldown');
    let cooldownMs = DEFAULT_COOLDOWN_MS;
    if (cooldownInput !== null) {
        const parsed = parseDuration(cooldownInput);
        if (parsed === null) {
            await interaction.reply({
                content: 'Invalid duration. Use a number followed by h or d (e.g. 12h, 3d), or 0 to disable.',
                flags: [MessageFlags.Ephemeral]
            });
            return;
        }
        cooldownMs = parsed;
    }
    ```
    Pass `cooldown_ms: cooldownMs` in the `createFaction` call, and extend the creation reply to: `` `Faction **${name}** created (cooldown: ${formatDuration(cooldownMs)}). Add application questions with /faction questions ${name}.` ``
  - `/faction edit`: add the same optional `cooldown` string option. In the handler, after the `denyRole` block and BEFORE the `changed.length === 0` check:
    ```typescript
    const cooldownInput = interaction.options.getString('cooldown');
    if (cooldownInput !== null) {
        const parsed = parseDuration(cooldownInput);
        if (parsed === null) {
            await interaction.reply({
                content: 'Invalid duration. Use a number followed by h or d (e.g. 12h, 3d), or 0 to disable.',
                flags: [MessageFlags.Ephemeral]
            });
            return;
        }
        updates.cooldown_ms = parsed;
        changed.push(`cooldown → ${formatDuration(parsed)}`);
    }
    ```

- [ ] **Step 6: _panels.ts — leaderPanel**

  Change the faction section text to append the cooldown line:
  ```typescript
  `**${faction.name}** — ${faction.enabled ? '✅ Open' : '⛔ Closed'}\n> ${faction.questions.length} question${
      faction.questions.length === 1 ? '' : 's'
  } configured\n> Cooldown: ${formatDuration(faction.cooldown_ms)}`
  ```
  Add `formatDuration` to the `./_types.js` import (create the import if absent).

- [ ] **Step 7: Typecheck**

  Run: `npx tsc --noEmit -p .`
  Expected: only the pre-existing `src/modules/factions/_blacklist.ts` error. No errors in any factions file, schema.ts, or elsewhere.

- [ ] **Step 8: Commit**

  ```bash
  git add src/system/backend/database/schema.ts src/modules/factions/
  git commit -m "feat: per-faction application cooldowns"
  ```

---

### Task 2: Migration + scratch-database verification

**Files:**
- Create: `drizzle/0019_<name>.sql`, `drizzle/meta/0019_snapshot.json`, updated `drizzle/meta/_journal.json` (produced by drizzle-kit, then hand-edited)
- Create (throwaway, NOT committed): `/tmp/opencode/verify-cooldown-migration.sh`

**Interfaces:**
- Consumes: Task 1's `schema.ts` (drizzle-kit generate reads it) and the committed `drizzle/0000`–`0018` migrations
- Produces: a verified migration file that `bun run db:migrate` applies cleanly

- [ ] **Step 1: Generate the migration**

  Run: `bun run db:generate`
  Expected: new `drizzle/0019_*.sql` + `drizzle/meta/0019_snapshot.json` + journal entry. (drizzle-kit generate works offline; no DB needed.)

- [ ] **Step 2: Reconcile the generated SQL to this exact sequence**

  The ordering is load-bearing: the old PK must be dropped before the duplicate-insert (duplicate (guild,user) pairs would violate it), and the new PK can only be added after `faction_id` is NOT NULL. Replace/merge the generated statements so the file contains, in order (statements separated by `--> statement-breakpoint`, keep drizzle's generated constraint names where they match):

  ```sql
  ALTER TABLE "factions" ADD COLUMN "cooldown_ms" bigint DEFAULT 259200000 NOT NULL;
  UPDATE "factions" SET "cooldown_ms" = g."cooldown_ms" FROM "guilds" g WHERE "factions"."guild_id" = g."guild_id";
  ALTER TABLE "application_cooldowns" ADD COLUMN "faction_id" integer;
  ALTER TABLE "application_cooldowns" DROP CONSTRAINT "application_cooldowns_pkey";
  INSERT INTO "application_cooldowns" ("guild_id", "user_id", "faction_id", "until", "duration_ms")
      SELECT ac."guild_id", ac."user_id", f."id", ac."until", ac."duration_ms"
      FROM "application_cooldowns" ac JOIN "factions" f ON f."guild_id" = ac."guild_id";
  DELETE FROM "application_cooldowns" WHERE "faction_id" IS NULL;
  ALTER TABLE "application_cooldowns" ALTER COLUMN "faction_id" SET NOT NULL;
  ALTER TABLE "application_cooldowns" ADD CONSTRAINT "application_cooldowns_pkey" PRIMARY KEY ("guild_id", "user_id", "faction_id");
  ALTER TABLE "application_cooldowns" ADD CONSTRAINT "application_cooldowns_faction_id_factions_id_fk" FOREIGN KEY ("faction_id") REFERENCES "public"."factions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
  ALTER TABLE "guilds" DROP COLUMN "cooldown_ms";
  ```

  If drizzle generated anything different (e.g. `ADD COLUMN ... NOT NULL` directly, or a table rebuild), prefer the sequence above — it is the only order that works on a non-empty table.

- [ ] **Step 3: Start a scratch Postgres and apply migrations 0000–0018**

  ```bash
  docker run -d --name gargoyle-mig-test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=gargoyle_test -p 5433:5432 postgres:18
  until docker exec gargoyle-mig-test pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
  for f in $(ls drizzle/00*.sql | grep -v 0019 | sort); do
      psql -h localhost -p 5433 -U postgres -d gargoyle_test -v ON_ERROR_STOP=1 -q -f "$f" || { echo "FAILED: $f"; break; }
  done
  ```
  Expected: all migrations apply with no errors.

- [ ] **Step 4: Insert fixtures and apply migration 0019**

  ```bash
  psql -h localhost -p 5433 -U postgres -d gargoyle_test -v ON_ERROR_STOP=1 <<'SQL'
  INSERT INTO "guilds" ("guild_id", "prefix", "auto_roles", "invite_tree_roles", "experience", "cooldown_ms")
  VALUES ('g1', ',', '{}', '{}', true, 86400000);
  INSERT INTO "factions" ("guild_id", "name", "description", "leader_role_id", "application_channel_id", "accept_role_ids", "enabled", "questions")
  VALUES ('g1', 'Alpha', '', 'r1', 'c1', '{}', true, '[]'),
         ('g1', 'Beta', '', 'r2', 'c2', '{}', true, '[]');
  INSERT INTO "application_cooldowns" ("guild_id", "user_id", "until", "duration_ms")
  VALUES ('g1', 'u1', now() + interval '1 day', 86400000),
         ('g1', 'u2', now() - interval '1 day', 86400000);
  SQL
  psql -h localhost -p 5433 -U postgres -d gargoyle_test -v ON_ERROR_STOP=1 -f drizzle/0019_*.sql
  ```
  Expected: fixtures insert; migration applies with no errors. (`--> statement-breakpoint` lines are SQL comments, so psql runs the whole file.)

- [ ] **Step 5: Assert the migrated state**

  ```bash
  psql -h localhost -p 5433 -U postgres -d gargoyle_test -v ON_ERROR_STOP=1 <<'SQL'
  SELECT (SELECT count(*) FROM "factions" WHERE "cooldown_ms" = 86400000) = 2 AS factions_inherited_guild_value;
  SELECT count(*) = 4 AS rows_duplicated_per_faction FROM "application_cooldowns";
  SELECT count(*) = 2 AS active_cooldown_copied_to_both_factions
  FROM "application_cooldowns" ac JOIN "factions" f ON f."id" = ac."faction_id"
  WHERE ac."user_id" = 'u1' AND ac."until" > now();
  SELECT count(*) = 2 AS expired_row_copied FROM "application_cooldowns" WHERE "user_id" = 'u2' AND "until" < now(); -- duplicated per faction, same as active rows (spec: expired rows are copied as-is)
  SELECT count(*) = 1 AS new_primary_key FROM pg_constraint
  WHERE conname = 'application_cooldowns_pkey' AND contype = 'p';
  SELECT count(*) = 0 AS guild_column_dropped FROM information_schema.columns
  WHERE table_name = 'guilds' AND column_name = 'cooldown_ms';
  -- upsert sanity: mirrors setCooldown's on-conflict path for a fresh row and an existing one
  INSERT INTO "application_cooldowns" ("guild_id", "user_id", "faction_id", "until", "duration_ms")
  VALUES ('g1', 'u3', 1, now() + interval '2 days', 172800000)
  ON CONFLICT ("guild_id", "user_id", "faction_id") DO UPDATE SET "until" = excluded."until", "duration_ms" = excluded."duration_ms";
  INSERT INTO "application_cooldowns" ("guild_id", "user_id", "faction_id", "until", "duration_ms")
  VALUES ('g1', 'u3', 1, now() + interval '3 days', 259200000)
  ON CONFLICT ("guild_id", "user_id", "faction_id") DO UPDATE SET "until" = excluded."until", "duration_ms" = excluded."duration_ms";
  SELECT count(*) = 1 AND max("duration_ms") = 259200000 AS upsert_updated_existing FROM "application_cooldowns" WHERE "user_id" = 'u3';
  SQL
  ```
  Expected: every assertion column is `t` (true), and both upserts succeed without constraint errors.

- [ ] **Step 6: Tear down and commit**

  ```bash
  docker rm -f gargoyle-mig-test
  git add drizzle/
  git commit -m "feat: migration for per-faction application cooldowns"
  ```

  Remind the user: run `bun run db:migrate` against the real database when deploying.

---

## Self-review notes

- Spec coverage: schema (§Schema changes) → Task 1 step 1; migration incl. guild-value copy + cooldown carry-over (§Migration) → Task 2; setup/edit options + removal of `/faction cooldown` (§Command changes) → Task 1 step 5; enforcement + submit + denial (§Other changes) → Task 1 steps 3–4; leader panel display (§Other changes) → Task 1 step 6; `DEFAULT_COOLDOWN_MS` default for new factions → Task 1 step 5.
- Type consistency: `setCooldown(client, guildId, userId, factionId, until, durationMs)` and `getCooldownEnd(client, guildId, userId, factionId)` are used identically in _db.ts, _application.ts call sites, and the upsert assertion.
- The plan is intentionally code-heavy only where ordering is load-bearing (migration SQL sequence) or copy is user-facing (error messages, panel line).