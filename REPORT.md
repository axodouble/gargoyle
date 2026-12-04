# Gargoyle — Privileged Gateway Intent Usage Report

**Purpose:** Explanation of the privileged Gateway Intents Gargoyle requires, for Discord's privileged intent review.
**Date:** 2026-11-04
**App:** Gargoyle — a feature-rich Discord bot (Discord.js v14 / TypeScript / Bun) providing slash and context commands, server administration, voice tooling, economy/RP features, and cross-platform chat sync.

Intents are configured in exactly one place: `src/system/botClient.ts`.

---

## 1. Server Members Intent (`GUILD_MEMBERS`)

Grants the `GUILD_MEMBER_ADD` / `GUILD_MEMBER_UPDATE` / `GUILD_MEMBER_REMOVE` Gateway events, full member objects in event payloads, and access to REST member endpoints (list/fetch members). Source: [Discord Gateway docs — Privileged Intents](https://discord.com/developers/docs/topics/gateway#privileged-intents).

Functionality that requires it:

1. **Auto-roles on join** — assigns configured roles to new members via `GUILD_MEMBER_ADD` (`src/modules/server/server.ts`).
2. **Role-prefix nickname system** — rebuilds nicknames from role prefixes on `GUILD_MEMBER_UPDATE` (`src/modules/entropy/entropy.ts`).
3. **Member leave logging** — posts to the system channel on `GUILD_MEMBER_REMOVE` (`src/modules/entropy/entropy.ts`).
4. **`/user info`** — join date and role list, via member fetch (`src/modules/utilities/user.ts`).
5. **`/user avatar` / `/user banner` / `/user watermark`** — guild member lookups for avatars, banners, and watermarked renders (`src/modules/utilities/user.ts`).
6. **`/server role give` / `/server role take`** — member fetch + role add/remove (`src/modules/server/server.ts`).
7. **`/server bot customize` / `/server bot disguise`** — edits the bot's own member entry (roles, nickname) (`src/modules/server/server.ts`).
8. **`/server info`** — member count (`src/modules/server/server.ts`).
9. **`/role give all`** — full member enumeration to grant a role to every member (`src/modules/utilities/role.ts`).
10. **Role invite trees / adoption system** — member lookups, display-name resolution, and newest-member pools for the multi-adopt menus (`src/modules/utilities/role.ts`, `src/modules/utilities/_inviteTree.ts`).
11. **`/vc` dynamic voice channels** — member cache for voice-channel ban/invite lists and nicknames in voice state updates (`src/modules/server/vc.ts`).
12. **`/nomic`** — resolves the speaker's voice channel and display name from the member cache (`src/modules/server/nomic.ts`).
13. **`/fun gong`** — defaults to the caller's current voice channel (`src/modules/fun/fun.ts`).
14. **Economy XP level-up announcements** — `message.member` is only populated in guild messages when this intent is enabled (`src/modules/economy/economy.ts`).
15. **Factions application system** — member fetch and permission/role checks for every apply, decide, and blacklist action, plus role assignment on accept/deny (`src/modules/factions/`).
16. **BGN staff panel** — member fetch for staff applications, blacklist role checks, ticket "kick" (member removal), role grants, and staff-sheet sorting (`src/modules/bgn/bgn.ts`).
17. **`/manage support` whois** — member lookup in every guild the bot is in (`src/system/modules/manage.ts`).
18. **Help module permission checks** — member fetch to verify ManageGuild/ManageChannels (`src/system/modules/help.ts`).

REST `members.fetch()` is a partial alternative for point lookups, but the join/update/leave events and the populated member objects in `MESSAGE_CREATE` have no alternative — the intent is required.

---

## 2. Message Content Intent (`MESSAGE_CONTENT`)

Grants access to message content fields (`content`, `embeds`, `attachments`, …) on messages the bot is **not** mentioned in and that it did **not** send. Source: [Discord Gateway docs — Message Content Intent](https://discord.com/developers/docs/topics/gateway#message-content-intent).

Functionality that requires it (all read content of messages that do not mention the bot):

1. **`/nomic` text-to-speech** — speaks the full text of messages posted in the `#nomic` channel out loud in the connected voice channel (`src/modules/server/nomic.ts`).
2. **4th.group lounge sync** — mirrors `#lounge` messages from the Entropy guild into a 4th.group room (`src/modules/entropy/entropy.ts`).
3. **Reputation system** — scans message content for thanks keywords (`thanks`, `+1`, `+rep`, …) to award reputation to the mentioned user (`src/modules/economy/reputation.ts`).
4. **Profanity/moderation detection** — sends message content to a local LLM for an `is_profane` moderation check (`src/modules/entropy/decisions.ts`).
5. **Prefix text-command system** — parses `,…` prefix commands from message content (`src/system/backend/events/commands/handlers/textCommandHandler.ts`). _Note: this system is deprecated and being removed following a previous mail exchange with Discord; it is not a reason we seek approval._

What does **not** require this intent (and therefore is not counted above): slash commands, modals, user select menus, the two message context-menu commands (context-menu target content is always delivered), and content read via REST message fetch.

---

## 3. Presence Intent (`GUILD_PRESENCES`)

> **⚠️ Important — please review before submitting.**
>
> **Gargoyle does not currently use the Presence Intent.** It is not enabled in `src/system/botClient.ts` and no feature in the codebase reads member status, activities, or online/idle/dnd state.
>
> Discord's policy states that a privileged intent may only be enabled if the use case _requires it to function_. A presence request with no concrete feature behind it is likely to be denied, and could weaken the review of the two intents above.
>
> **Recommendation:** do not request this intent unless a specific feature is being added — e.g. showing a user's online status or activity in `/user info`, or an "online members" count in `/server info`. If that is the case, delete this section's warning and replace it with a description of that feature.

What the intent grants (for reference): `PRESENCE_UPDATE` events and initial presence state for guild members — online/idle/dnd/offline status and current activities. Source: [Discord Gateway docs — List of Intents](https://discord.com/developers/docs/topics/gateway#list-of-intents).

---

## Sources

- Discord Developer Docs, _Gateway_ — Privileged Intents, List of Intents, Message Content Intent: <https://discord.com/developers/docs/topics/gateway>
- Discord Developer Docs, _You might not need a privileged intent_: <https://discord.com/developers/docs/topics/gateway/you-might-not-need-a-privileged-intent>
- Gargoyle source: `src/system/botClient.ts` (intent configuration) and the feature files cited above.
