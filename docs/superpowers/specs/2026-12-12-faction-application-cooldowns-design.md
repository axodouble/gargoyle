# Per-Application Cooldowns for Faction Applications

## Intent

Faction application cooldowns are currently guild-wide: a single duration (set via `/faction cooldown set`, stored on the guild row) applies to every faction, and applying to any faction locks the user out of all applications. Faction leaders want per-faction cooldown control — configurable when setting up the application and changeable afterwards.

## Decisions (made with user)

- Per-faction cooldowns only. The guild-wide `/faction cooldown` command and `guilds.cooldown_ms` are removed (option B).
- The migration copies each guild's already-configured cooldown onto every existing faction, and carries over in-progress user cooldowns to every faction, so nobody loses an active cooldown.

## Goals

- Each faction has its own cooldown duration (hours/days via the existing `parseDuration`, or `0` = disabled).
- Settable at `/faction setup`, changeable via `/faction edit`.
- Cooldown enforcement, the post-submit cooldown, and the post-denial cooldown all use the faction's own duration.

## Non-goals

- No per-user cooldown overrides or manual cooldown granting.
- No changes to blacklists, drafts, questions, or panel behaviour beyond the leader-panel display line.

## Schema changes

- `factions.cooldown_ms` — bigint, NOT NULL, default 259200000 (3 days, the historical default).
- `application_cooldowns.faction_id` — integer, NOT NULL, references `factions.id`; primary key becomes (guild_id, user_id, faction_id).
- `guilds.cooldown_ms` — dropped.

## Migration (next drizzle migration, data statements hand-added)

1. `ALTER TABLE factions ADD COLUMN cooldown_ms bigint NOT NULL DEFAULT 259200000`
2. `UPDATE factions SET cooldown_ms = guilds.cooldown_ms` — every existing faction inherits its guild's configured duration
3. `ALTER TABLE application_cooldowns ADD COLUMN faction_id integer` (nullable for the copy)
4. `INSERT INTO application_cooldowns SELECT ... JOIN factions` — duplicate every existing cooldown row for each faction in that guild, so active cooldowns keep blocking all applications exactly as before
5. Delete rows with NULL faction_id, set NOT NULL, replace the primary key with (guild_id, user_id, faction_id)
6. `ALTER TABLE guilds DROP COLUMN cooldown_ms`

Migrations are applied manually with `bun run db:migrate` (the app does not auto-migrate at startup).

## Command changes

- `/faction setup` gains an optional `cooldown` option (`12h`, `3d`, `0` to disable); omitted → 3-day default.
- `/faction edit` gains an optional `cooldown` option; `0` disables that faction's cooldown.
- The `/faction cooldown` subcommand group and its handler are removed; `getCooldownDuration`/`setCooldownDuration` are deleted.
- The cooldown rejection message names the faction: "You are on a cooldown from applying to **X**."

## Other changes

- `getCooldownEnd` / `setCooldown` take a `factionId` parameter.
- The leader panel (`/faction leader-panel`) shows each faction's current cooldown ("Cooldown: 3d" / "Cooldown: disabled").

## Builder calls (my decisions, correctable)

- New factions created without an explicit `cooldown` option get the 3-day default, matching historical behaviour; leaders can change it any time with `/faction edit`.
- Changing a faction's cooldown does not retroactively alter cooldown rows already in progress — only future applications use the new duration.
- Expired cooldown rows are duplicated as-is during migration (they're ignored by the expiry check; no cleanup added).