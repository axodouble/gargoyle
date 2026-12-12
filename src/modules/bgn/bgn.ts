import GargoyleClient from '@classes/gargoyleClient.js';
import GargoyleModule from '@src/system/backend/classes/gargoyleModule.js';
import {
    ActionRowBuilder,
    AnySelectMenuInteraction,
    ApplicationIntegrationType,
    ButtonInteraction,
    ButtonStyle,
    ChannelType,
    ChatInputCommandInteraction,
    ClientEvents,
    ContainerBuilder,
    Events,
    GuildMember,
    InteractionContextType,
    MessageActionRowComponentBuilder,
    MessageCreateOptions,
    MessageEditOptions,
    MessageFlags,
    ModalActionRowComponentBuilder,
    ModalSubmitInteraction,
    PrivateThreadChannel,
    Role,
    SectionBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    StringSelectMenuBuilder,
    TextChannel,
    TextDisplayBuilder,
    TextInputBuilder,
    TextInputStyle,
    ThreadChannel,
    User
} from 'discord.js';
import GargoyleSlashCommandBuilder from '@src/system/backend/builders/gargoyleSlashCommandBuilder.js';
import GargoyleButtonBuilder, { GargoyleURLButtonBuilder } from '@src/system/backend/builders/gargoyleButtonBuilder.js';
import { editAsServer } from '@src/system/backend/tools/server.js';
import { GargoyleStringSelectMenuBuilder } from '@src/system/backend/builders/gargoyleSelectMenuBuilders.js';
import GargoyleModalBuilder from '@src/system/backend/builders/gargoyleModalBuilder.js';
import { sleep, SQL } from 'bun';
import Emojis from '@src/system/backend/tools/emojis.js';
import GargoyleEvent from '@src/system/backend/classes/gargoyleEvent';
import client from '@src/system/botClient';

export default class Brads extends GargoyleModule {
    public override name: string = 'bgn';
    public override category: string = 'bgn';

    public override slashCommands = [
        new GargoyleSlashCommandBuilder()
            .setName('bgn')
            .setDescription("A command for Brad's RP")
            .setContexts(InteractionContextType.Guild)
            .setIntegrationTypes(ApplicationIntegrationType.GuildInstall)
            .addGuild('750209335841390642') // Ceraia Guild
            .addGuilds('324195889977622530', '1442961061207736672') // Brad's Staff & Brad's Network
            .addSubcommandGroup((group) =>
                group
                    .setName('sheets')
                    .setDescription('BGN Staff Sheets')
                    .addSubcommand((subcommand) => subcommand.setName('week').setDescription('Get this weeks staff activity'))
                    .addSubcommand((subcommand) => subcommand.setName('lastweek').setDescription('Get last weeks staff activity'))
                    .addSubcommand((subcommand) =>
                        subcommand
                            .setName('days')
                            .setDescription('Get the last X days of staff activity')
                            .addIntegerOption((option) =>
                                option
                                    .setName('days')
                                    .setDescription('Number of days to get staff activity for')
                                    .setMinValue(1)
                                    .setMaxValue(365)
                                    .setRequired(true)
                            )
                    )
            )
            .addSubcommand((subcommand) =>
                subcommand
                    .setName('link')
                    .setDescription('Link your Discord account to your BGN staff account')
                    .addStringOption((option) => option.setName('code').setDescription('The link code from the BGN staff panel').setRequired(false))
            )
            .addSubcommand((subcommand) => subcommand.setName('panel').setDescription('Send the BGN panel')) as GargoyleSlashCommandBuilder
    ];

    private panelMessage = {
        components: [
            new ContainerBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        '# Staff, Support & Appeals' +
                            '\n> Click the buttons below to get support, be it to report an issue, apply for staff or appeal a ban, if you just have a question feel free to open a ticket.'
                    )
                )
                .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent('# 📩 Support Ticket\n> Support with purchases, reports or other general inqueries')
                        )
                        .setButtonAccessory(
                            new GargoyleButtonBuilder(this, 'support').setLabel('Support').setStyle(ButtonStyle.Secondary).setEmoji('📩')
                        )
                )
                .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(new TextDisplayBuilder().setContent('# 📝 Staff Reports\n> Reports & questions relating to staff.'))
                        .setButtonAccessory(
                            new GargoyleButtonBuilder(this, 'staff', '1160189039454982316')
                                .setLabel('Staff Reports')
                                .setStyle(ButtonStyle.Secondary)
                                .setEmoji('📝')
                        )
                )
                .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(new TextDisplayBuilder().setContent('# 🚪 Staff Applications\n> Apply to staff.'))
                        .setButtonAccessory(
                            new GargoyleButtonBuilder(this, 'apply').setLabel('Staff Applications').setStyle(ButtonStyle.Secondary).setEmoji('🚪')
                        )
                )
                .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent('# 🔨 Ban Appeals\n> For if you want to appeal or question an in-game ban.')
                        )
                        .setButtonAccessory(
                            new GargoyleButtonBuilder(this, 'ban', '1160189039454982316')
                                .setLabel('Ban Appeals')
                                .setStyle(ButtonStyle.Secondary)
                                .setEmoji('🔨')
                        )
                )
                .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
                .addSectionComponents(
                    new SectionBuilder()
                        .addTextDisplayComponents(new TextDisplayBuilder().setContent("# 🛒 Store\n> For if you want to donate to Brad's Network"))
                        .setButtonAccessory(
                            new GargoyleURLButtonBuilder('https://store.bradsnetwork.com/')
                                .setLabel('Donate')
                                .setStyle(ButtonStyle.Link)
                                .setEmoji('🛒')
                        )
                )
                .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `# If you are having the "missing asset" or "server is running a different version of:" error please try the following.\n` +
                            `\n` +
                            `> 1. Unsubscribe from all mods via Steam.\n` +
                            `> 2. Delete 304390 folder (SteamLibrary -> steamapps -> workshop -> content).\n` +
                            `> 3. Delete appworkshop_304930.acf (SteamLibrary -> steamapps -> workshop).\n` +
                            `> 4. Delete Unturned_Data folder  (SteamLibrary -> steamapps -> common -> Unturned).\n` +
                            `> 5. Verify integrity of Unturned.\n` +
                            `> 6. Start game and try again.\n`
                    )
                )
                .setAccentColor(0x0ed6ff)
        ],
        flags: [MessageFlags.IsComponentsV2]
    } as MessageCreateOptions;

    private async getStaffMemberData(client: GargoyleClient, lastDays: number) {
        client.logger.trace(`Attempting to get staff sheets at ${process.env.BGN_STAFF_DB_HOST}`);
        const sql = new SQL({
            adapter: 'mariadb',
            hostname: process.env.BGN_STAFF_DB_HOST,
            username: process.env.BGN_STAFF_DB_USER,
            password: process.env.BGN_STAFF_DB_PASS,
            database: process.env.BGN_STAFF_DB_NAME,
            port: 3306
        });

        const filingChannel = client.channels.cache.get('1442969575003127919') as TextChannel;
        if (!filingChannel) {
            return [];
        }

        const steamIdsThread = (await filingChannel.threads.fetch('1442971015041912842')) as ThreadChannel;
        if (!steamIdsThread) {
            return [];
        }

        // Example message from the steam IDs thread:
        // Discord Username: <@495315654866501632>  | Cactus
        // Steam Profile Link: https://steamcommunity.com/profiles/76561199123498942/
        // Steam 64ID: 76561199123498942

        // Extract the steam ids and the author ids
        const steamIdMessages = await steamIdsThread.messages.fetch({ limit: 100 });

        // Structure:
        // Id      | SteamId     | CharacterName | RankId       | ConnectDate | DisconnectDate
        // INT(10) | VARCHAR(50) | VARCHAR(255)  | VARCHAR(255) | DATETIME    | DATETIME

        // Staff hours are counted from last Sunday 19:00 to the following Sunday 19:00
        // If specified, only get the last X days
        let results = [];
        if (lastDays === -1) {
            // Get data from 1 weeks ago Sunday 15:00 to last Sunday 15:00
            results = await sql`
                SELECT SteamId, CharacterName, RankId, ConnectDate, DisconnectDate
                FROM StaffActivities
                WHERE ConnectDate >= DATE_ADD(
                    DATE_SUB(CURRENT_DATE(), INTERVAL (WEEKDAY(CURRENT_DATE()) + 8) DAY),
                    INTERVAL 19 HOUR
                )
                AND ConnectDate < DATE_ADD(
                    DATE_ADD(
                        DATE_SUB(CURRENT_DATE(), INTERVAL (WEEKDAY(CURRENT_DATE()) + 8) DAY),
                        INTERVAL 7 DAY
                    ),
                    INTERVAL 19 HOUR
                )
            `;
        } else if (lastDays === 0) {
            // Get data from last Sunday 19:00 to this Sunday 19:00
            results = await sql`
                SELECT SteamId, CharacterName, RankId, ConnectDate, DisconnectDate
                FROM StaffActivities
                WHERE ConnectDate >= DATE_ADD(
                    DATE_SUB(CURRENT_DATE(), INTERVAL (WEEKDAY(CURRENT_DATE()) + 1) DAY),
                    INTERVAL 19 HOUR
                )
                AND ConnectDate < DATE_ADD(
                    DATE_ADD(
                        DATE_SUB(CURRENT_DATE(), INTERVAL (WEEKDAY(CURRENT_DATE()) + 1) DAY),
                        INTERVAL 7 DAY
                    ),
                    INTERVAL 19 HOUR
                )
            `;
        } else {
            results = await sql`
                SELECT SteamId, CharacterName, RankId, ConnectDate, DisconnectDate
                FROM StaffActivities
                WHERE DisconnectDate >= NOW() - INTERVAL ${lastDays || 7} DAY
                ORDER BY ConnectDate DESC
            `;
        }

        if (results.length === 0) {
            return [];
        }

        // Compile a list of how many hours each staff member has worked
        const staffMembers = new Map<
            string,
            { author: string | null; characterName: string | null; steamId: string | null; rankId: string | null; hours: number }
        >();
        const filingMembers = new Set<User>(
            steamIdMessages.map((msg) => {
                return msg.author;
            })
        );

        for (const row of results) {
            const connectDate = new Date(row.ConnectDate as string);
            // A missing disconnect date means the session is still open, so count it up to now instead
            const disconnectDate = row.DisconnectDate === null ? new Date() : new Date(row.DisconnectDate as string);
            if (Number.isNaN(connectDate.getTime()) || Number.isNaN(disconnectDate.getTime())) {
                continue;
            }
            const hoursWorked = Math.max(0, (disconnectDate.getTime() - connectDate.getTime()) / (1000 * 60 * 60));

            const discordUser = steamIdMessages.find((msg) => msg.content.includes(row.SteamId as string))?.author.id;

            if (!staffMembers.has(row.SteamId as string)) {
                staffMembers.set(row.SteamId as string, {
                    author: discordUser || null,
                    characterName: row.CharacterName as string,
                    steamId: row.SteamId as string,
                    rankId: row.RankId as string,
                    hours: 0
                });
            }

            staffMembers.get(row.SteamId as string)!.hours += hoursWorked;
        }

        for (const member of filingMembers) {
            if (!Array.from(staffMembers.values()).some((staff) => staff.author === member.id)) {
                staffMembers.set(`unknown-${member.id}`, {
                    author: member.id,
                    characterName: null,
                    steamId: null,
                    rankId: null,
                    hours: 0
                });
            }
        }

        await sql.end();
        return Array.from(staffMembers.values()).sort((a, b) => b.hours - a.hours);
    }

    public override async executeSlashCommand(client: GargoyleClient, interaction: ChatInputCommandInteraction): Promise<void> {
        if (interaction.options.getSubcommandGroup() === 'sheets') {
            if (interaction.options.getSubcommand() === 'week') {
                await interaction.deferReply({});
                const staffMembers = await this.getStaffMemberData(client, interaction.options.getInteger('days', false) || 0);

                await interaction.editReply(
                    this.staffActivityMessage(staffMembers, interaction.options.getInteger('days', false) || 0) as MessageEditOptions
                );
            } else if (interaction.options.getSubcommand() === 'lastweek') {
                await interaction.deferReply({});
                const staffMembers = await this.getStaffMemberData(client, -1);
                await interaction.editReply(this.staffActivityMessage(staffMembers, -1) as MessageEditOptions);
            } else if (interaction.options.getSubcommand() === 'days') {
                await interaction.deferReply({});
                const staffMembers = await this.getStaffMemberData(client, interaction.options.getInteger('days', true));
                await interaction.editReply(
                    this.staffActivityMessage(staffMembers, interaction.options.getInteger('days', true)) as MessageEditOptions
                );
            }
        } else if (interaction.options.getSubcommand() === 'panel') {
            if (interaction.guildId !== '324195889977622530') {
                await interaction.reply("This command can only be used in Brad's RP.");
                return;
            }
            if (!interaction.channel) {
                interaction.reply('You can only use this interaction in channels.');
                return;
            }
            const channel = (await client.channels.fetch(interaction.channel.id)) as TextChannel;

            if (!channel) {
                interaction.reply('I cannot find the channel to send this to');
                return;
            }

            try {
                await channel.send(this.panelMessage);
                await interaction.reply({ content: 'Sent the panel to the channel.', flags: [MessageFlags.Ephemeral] });
            } catch (err) {
                client.logger.error(err as string);
                await interaction.reply({ content: 'Failed to send the panel.', flags: [MessageFlags.Ephemeral] });
            }
        } else if (interaction.options.getSubcommand() === 'recent') {
            await interaction.deferReply({});
            if (!interaction.guild || !interaction.channel) {
                await interaction.editReply({ content: 'This can only be used in a guild channel.' });
                return;
            }

            const ticketChannel = interaction.guild.channels.cache.find(
                (channel) => channel.name === 'support' && channel.type === ChannelType.GuildText
            );

            if (!ticketChannel) {
                await interaction.editReply({ content: 'Could not find the "support" channel.' });
                return;
            }

            const threads = await (ticketChannel as TextChannel).threads.fetchArchived({
                type: 'private',
                limit: 10
            });

            if (threads.threads.size === 0) {
                await interaction.editReply({ content: 'No recent tickets found.' });
                return;
            }

            await interaction.editReply({
                components: [
                    new ContainerBuilder().addTextDisplayComponents(new TextDisplayBuilder().setContent('### Recent Tickets')).addSectionComponents(
                        threads.threads.map((thread) => {
                            const threadMembers = thread.members.cache.filter((m) => !m.user!.bot).map((m) => m);
                            const member = threadMembers[0];

                            return new SectionBuilder()
                                .addTextDisplayComponents(
                                    new TextDisplayBuilder().setContent(
                                        `- ${member ? `<@!${member.id}>` : thread.name.split('-')[1]}${
                                            thread.createdAt ? ` on <t:${Math.floor(thread.createdAt.getTime() / 1000)}:f>` : ``
                                        }`
                                    )
                                )
                                .setButtonAccessory(
                                    new GargoyleURLButtonBuilder(`https://discord.com/channels/${interaction.guild!.id}/${thread.id}`).setLabel(
                                        'Get Transcript'
                                    )
                                );
                        })
                    )
                ],
                flags: [MessageFlags.IsComponentsV2],
                allowedMentions: { parse: [] }
            });
        } else if (interaction.options.getSubcommand() === 'user') {
            await interaction.deferReply({});
            if (!interaction.guild || !interaction.channel) {
                await interaction.editReply({ content: 'This can only be used in a guild channel.' });
                return;
            }

            const user = interaction.options.getUser('user', true);
            const ticketChannel = interaction.guild.channels.cache.find(
                (channel) => channel.name === 'support' && channel.type === ChannelType.GuildText
            );

            if (!ticketChannel) {
                await interaction.editReply({ content: 'Could not find the "support" channel.' });
                return;
            }

            const threads = await (ticketChannel as TextChannel).threads.fetchArchived({
                type: 'private',
                limit: 100
            });

            const userThreads = threads.threads.filter((thread) => thread.members.cache.has(user.id));

            if (userThreads.size === 0) {
                await interaction.editReply({ content: `No recent tickets found for ${user.username}.` });
                return;
            }

            const limitedUserThreads = userThreads.first(10);

            await interaction.editReply({
                components: [
                    new ContainerBuilder()
                        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`### Recent Tickets for ${user.username}`))
                        .addSectionComponents(
                            limitedUserThreads.map((thread) => {
                                const threadMembers = thread.members.cache.filter((m) => !m.user!.bot).map((m) => m);
                                const member = threadMembers[0];

                                return new SectionBuilder()
                                    .addTextDisplayComponents(
                                        new TextDisplayBuilder().setContent(
                                            `- ${member ? `<@!${member.id}>` : thread.name.split('-')[1]}${
                                                thread.createdAt ? ` on <t:${Math.floor(thread.createdAt.getTime() / 1000)}:f>` : ``
                                            }`
                                        )
                                    )
                                    .setButtonAccessory(
                                        new GargoyleURLButtonBuilder(`https://discord.com/channels/${interaction.guild!.id}/${thread.id}`).setLabel(
                                            'Get Transcript'
                                        )
                                    );
                            })
                        )
                ],
                flags: [MessageFlags.IsComponentsV2],
                allowedMentions: { parse: [] }
            });
        } else if (interaction.options.getSubcommand() === 'link') {
            await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
            const code = interaction.options.getString('code', false);

            if (!code) {
                let newCode: string;
                do {
                    newCode = Math.floor(100000 + Math.random() * 900000).toString();
                } while (this.linkingCodes.has(newCode));
                this.linkingCodes.set(newCode, { discordId: interaction.user.id, steamId: null });
                await interaction.editReply(`To link your account, please enter this code in the BGN Server \`/link ${newCode}\``);
                return;
            } else {
                const entry = this.linkingCodes.get(code);
                if (!entry) {
                    await interaction.editReply('Invalid code provided.');
                    return;
                }
                if (entry.discordId && entry.discordId !== interaction.user.id) {
                    await interaction.editReply('This code has already been used by another Discord account.');
                    return;
                }
                entry.discordId = interaction.user.id;
                this.linkingCodes.set(code, entry);

                const db = new SQL({
                    adapter: 'mariadb',
                    hostname: process.env.BGN_STAFF_DB_HOST,
                    username: process.env.BGN_ADMIN_DB_USER,
                    password: process.env.BGN_ADMIN_DB_PASS,
                    database: 'ustocks'
                });

                // Schema in LinkeduStock
                // SteamID     | DiscordID
                // VarChar(17) | VarChar(20)
                await db`
                    INSERT INTO LinkeduStock (SteamID, DiscordID)
                    VALUES (${entry.steamId}, ${entry.discordId})
                `;

                await db.end();
                this.linkingCodes.delete(code);

                await interaction.editReply('Successfully linked your Discord account to your BGN staff account.');
            }
        }
    }

    public override async executeSelectMenuCommand(_client: GargoyleClient, interaction: AnySelectMenuInteraction, ...args: string[]): Promise<void> {
        if (args[0] === 'remove') {
            await interaction.deferUpdate();
            for (const userId of interaction.values) {
                await (interaction.channel as PrivateThreadChannel).members.remove(userId).catch(() => {});
            }
            interaction.editReply({ content: 'Removed all of the selected members.', components: [] });
        }
    }

    public override async executeButtonCommand(client: GargoyleClient, interaction: ButtonInteraction, ...args: string[]): Promise<void> {
        if (args[0] === 'refreshstaffsheets') {
            await interaction.deferUpdate();
            await interaction.message.edit(
                this.staffActivityMessage(
                    await this.getStaffMemberData(client, args[1] ? parseInt(args[1]) : 0),
                    args[1] ? parseInt(args[1]) : 0
                ) as MessageEditOptions
            );
        } else if (args[0] === 'apply') {
            const member = await interaction.guild!.members.fetch(interaction.user.id).catch(() => null);
            if (!member) {
                await interaction.reply({ content: 'You must be a member of the server to apply for staff.', flags: MessageFlags.Ephemeral });
                return;
            }

            if (member.roles.cache.some((role) => role.name.toLowerCase().includes('staff blacklist'))) {
                await interaction.reply({ content: 'You are blacklisted from applying for staff.', flags: MessageFlags.Ephemeral });
                return;
            }

            const cooldownEnds = this.getApplicationCooldownEnd(interaction.user.id);
            if (cooldownEnds) {
                await interaction.reply({
                    content: `You are on a 3 day cooldown from applying for staff. You can apply again <t:${Math.floor(cooldownEnds / 1000)}:R>.`,
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            if (args.length === 1) {
                await interaction.deferReply({ flags: MessageFlags.Ephemeral });
                await interaction.editReply({
                    components: [
                        new ContainerBuilder()
                            .addTextDisplayComponents(
                                new TextDisplayBuilder().setContent(
                                    'You can apply for staff by clicking the button below. You will be asked to fill out a form with some questions, please answer them as best as you can.'
                                ),
                                new TextDisplayBuilder().setContent(
                                    '## Requirements' +
                                        '\n> - You must be at least 15 years old.' +
                                        '\n> - You must have at least had 50 hours of gameplay on the server.' +
                                        '\n> - You must have linked steam with your discord account.' +
                                        '\n> - You must have a good understanding of the rules.' +
                                        '\n> - You must not have received any form of punishment 2 weeks before/after applying.' +
                                        '\n> - You must not be on a Permanent ban agreement when applying, You may apply once it is over.'
                                )
                            )
                            .addActionRowComponents(
                                new ActionRowBuilder<GargoyleButtonBuilder>().addComponents(
                                    new GargoyleButtonBuilder(this, 'apply', 'apply')
                                        .setLabel('Apply for Staff')
                                        .setStyle(ButtonStyle.Primary)
                                        .setEmoji('🚪')
                                )
                            )
                    ],
                    flags: [MessageFlags.IsComponentsV2]
                });
            } else if (args[1] === 'continue') {
                // Modal part 2: the remaining 5 questions. Only the user whose application is pending may continue.
                // Args: [apply, continue, userId]
                if (args[2] !== interaction.user.id || !this.getPendingApplication(interaction.user.id)) {
                    await interaction.reply({ content: 'You have no pending application to continue.', flags: MessageFlags.Ephemeral });
                    return;
                }
                await interaction
                    .showModal(
                        new GargoyleModalBuilder(this, 'apply2')
                            .setTitle('Staff Application (Part 2)')
                            .setComponents(
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('What made you think of joining the staff?')
                                        .setCustomId('reason')
                                        .setStyle(TextInputStyle.Paragraph)
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('What makes you a good staff member?')
                                        .setPlaceholder('What makes you think you would be a good staff member?')
                                        .setCustomId('good')
                                        .setStyle(TextInputStyle.Paragraph)
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('What qualities should a good staff have?')
                                        .setPlaceholder('What qualities do you believe a good staff member should have?')
                                        .setCustomId('qualities')
                                        .setStyle(TextInputStyle.Paragraph)
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('How would you handle a disrespectful player?')
                                        .setPlaceholder('How would you handle a player who is disrespectful toward you?')
                                        .setCustomId('disrespect')
                                        .setStyle(TextInputStyle.Paragraph)
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('How would you respond to insults?')
                                        .setPlaceholder('A player starts insulting you after you punish them. How would you respond?')
                                        .setCustomId('insult')
                                        .setStyle(TextInputStyle.Paragraph)
                                )
                            )
                    )
                    .catch((err) => {
                        client.logger.error(`Failed to show application modal part 2: ${err.stack}`);
                    });
            } else {
                await interaction
                    .showModal(
                        new GargoyleModalBuilder(this, 'apply')
                            .setTitle('Staff Application')
                            .setComponents(
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder().setLabel('Ingame name:').setCustomId('ingame').setStyle(TextInputStyle.Short)
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('Steam link')
                                        .setCustomId('steam')
                                        .setStyle(TextInputStyle.Short)
                                        .setPlaceholder('https://steamcommunity.com/profiles/1234567890')
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder().setLabel('Age:').setCustomId('age').setStyle(TextInputStyle.Short)
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('What timezone are you in?')
                                        .setCustomId('timezone')
                                        .setStyle(TextInputStyle.Short)
                                        .setPlaceholder('Amsterdam, Berlin, Rome, Stockholm, Vienna (UTC+1)')
                                ),
                                new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                                    new TextInputBuilder()
                                        .setLabel('What would you do while you are within staff?')
                                        .setCustomId('duties')
                                        .setStyle(TextInputStyle.Paragraph)
                                )
                            )
                    )
                    .catch((err) => {
                        client.logger.error(`Failed to show application modal : ${err.stack}`);
                    });
            }
            return;
        } else if (args[0] === 'discuss') {
            // Args[1] is the user ID of the person who applied, so we can use it to send a message to them later
            // Args[2] is the channel ID of the panel where the thread can be made
            await interaction.deferUpdate();

            if (!interaction.guild || !interaction.channel || interaction.channel.type !== ChannelType.GuildText) {
                await interaction.followUp({ content: 'This can only be used in a guild channel.', flags: MessageFlags.Ephemeral });
                return;
            }

            const member = await interaction.guild.members.fetch(args[1]);
            if (!member) {
                await interaction.followUp({ content: 'Could not find the member to discuss their application.', flags: MessageFlags.Ephemeral });
                return;
            }
            const channel = interaction.guild.channels.cache.get(args[2]) as TextChannel | undefined;
            if (!channel || channel.type !== ChannelType.GuildText) {
                await interaction.followUp({ content: 'Could not find the channel to discuss the application.', flags: MessageFlags.Ephemeral });
                return;
            }

            const staffRoles = interaction.guild.roles.cache.filter(
                (role) => role.name.toLowerCase().includes('staff supervisor') || role.name.toLowerCase().includes('head of staff')
            );

            let thread: ThreadChannel | undefined = undefined;
            try {
                thread = await channel.threads.create({
                    name: `staff-discussion-${member.user.username}`,
                    type: ChannelType.PrivateThread,
                    invitable: true,
                    autoArchiveDuration: 1440 // 1 day
                });
            } catch (error) {
                await interaction.followUp({ content: `Failed to create a discussion thread: ${error}`, flags: MessageFlags.Ephemeral });
            }

            if (thread) {
                await thread.members.add(member.id).catch(() => {});
                await thread.members.add(interaction.user.id).catch(() => {});
                await thread.send({
                    components: [
                        new ContainerBuilder().addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `### Discussion Thread for ${member.user.username}'s Staff Application\n-# ${staffRoles.map((role) => `<@&${role.id}>`).join(' ')}`
                            )
                        )
                    ],
                    flags: [MessageFlags.IsComponentsV2]
                });
                await interaction.followUp({ content: `Discussion thread created: <#${thread.id}>`, flags: MessageFlags.Ephemeral });
            }
            return;
        }

        if (args[0] === 'accept') {
            await interaction.showModal(
                // Args[1] is the user ID of the person who applied, so we can use it to send a message to them later
                new GargoyleModalBuilder(this, 'accept', args[1], interaction.message.id)
                    .setTitle('Reason for Accepting')
                    .setComponents(
                        new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                            new TextInputBuilder()
                                .setStyle(TextInputStyle.Paragraph)
                                .setCustomId('reason')
                                .setLabel('Reason for Accepting')
                                .setPlaceholder('Please explain why you are accepting this application.')
                        )
                    )
            );
            return;
        } else if (args[0] === 'deny') {
            await interaction.showModal(
                // Args[1] is the user ID of the person who applied, so we can use it to send a message to them later
                new GargoyleModalBuilder(this, 'deny', args[1], interaction.message.id)
                    .setTitle('Reason for Denying')
                    .setComponents(
                        new ActionRowBuilder<ModalActionRowComponentBuilder>().setComponents(
                            new TextInputBuilder()
                                .setStyle(TextInputStyle.Paragraph)
                                .setCustomId('reason')
                                .setLabel('Reason for Denying')
                                .setPlaceholder('Please explain why you are denying this application.')
                        )
                    )
            );
            return;
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        if (!interaction.guild || !interaction.channel) {
            interaction.editReply({ content: 'This can only be used in a guild channel.' });
            return;
        }

        if (args[0] === 'archive') {
            if (!interaction.channel.isThread()) {
                await interaction.editReply({ content: 'This is only available in threads.' });
                return;
            }

            await interaction.channel.send({ content: `<@!${interaction.user.id}> is closing the ticket.` }).catch((err) => client.logger.error(err));

            await (interaction.channel as PrivateThreadChannel).setArchived(true);
            await interaction.editReply({ content: 'Ticket archived.' });

            return;
        } else if (args[0] === 'lock') {
            if (!interaction.channel.isThread()) {
                await interaction.editReply({ content: 'This is only available in threads.' });
                return;
            }

            await (interaction.channel as PrivateThreadChannel).setInvitable(!(interaction.channel as PrivateThreadChannel).invitable);
            await interaction.editReply({
                content: `${(interaction.channel as PrivateThreadChannel).invitable ? 'Unlocked' : 'Locked'} the thread.`
            });
            return;
        } else if (args[0] === 'kick') {
            const member = await interaction.guild.members.fetch(interaction.user.id);

            if (!interaction.channel.isThread() || !interaction.guild) {
                await interaction.editReply({ content: 'This is only available in threads.' });
                return;
            }

            if (member.roles.cache.has(args[1])) {
                const options = (await (interaction.channel as PrivateThreadChannel).members.fetch())
                    .filter((user) => !user.user?.bot)
                    .map((user) => {
                        return {
                            label:
                                user.guildMember?.displayName ||
                                user.user?.displayName ||
                                interaction.guild?.members.cache.get(user.id)?.displayName ||
                                client.users.cache.get(user.id)?.displayName ||
                                user.id,
                            value: user.id
                        };
                    }); // A carefully designed monster to just add everyone who is not a member of that role

                await interaction.editReply({
                    content: null,
                    components: [
                        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
                            new GargoyleStringSelectMenuBuilder(this, 'remove')
                                .setPlaceholder('Members to remove')
                                .setMaxValues(options.length > 25 ? 25 : options.length)
                                .setOptions(options)
                        )
                    ]
                });
            } else {
                await interaction.editReply({ content: 'You do not have permission to remove people from this ticket.' });
            }

            return;
        } else if ((args[0] === 'ban' || args[0] === 'staff') && args.length === 2) {
            if (!interaction.guild || !interaction.channel) {
                await interaction.editReply({ content: 'This can only be used in a guild channel.' });
                return;
            }
        }

        if (interaction.channel.type !== ChannelType.GuildText) {
            await interaction.editReply({ content: 'This command is only available in guild message channels.' });
            return;
        }

        if (args.length > 0) {
            if (
                interaction.guild?.members.cache
                    .get(interaction.user.id)
                    ?.roles.cache.some((role) => role.name.toLowerCase().includes(`${args[0].toLowerCase()} blacklist`))
            ) {
                await interaction.editReply({
                    content: `You are blacklisted from using any ${args[0].toLowerCase()} commands.`
                });
                return;
            }

            await interaction.message.edit(this.panelMessage as MessageEditOptions).catch(async () => {
                await editAsServer(this.panelMessage as MessageEditOptions, interaction.channel as TextChannel, interaction.message.id);
            });

            const role = interaction.guild.roles.cache.find((role) => role.name.toLowerCase() === args[0].toLowerCase());

            const roleOverride = interaction.guild.roles.cache.get(args[1]);

            const member = await interaction.guild.members.fetch(interaction.user.id);

            const ticket = await this.makeTicketThread(
                client,
                interaction.channel,
                args[0],
                args[0] === 'ban'
                    ? {
                          content:
                              `Staff member who banned you : \n` +
                              `In-game name : \n` +
                              `Steam profile link : \n` +
                              `Apology / why you think you should be unbanned :`
                      }
                    : args[0] === 'staff'
                      ? {
                            content:
                                `Staff member being reported : \n` +
                                `Reason for report : \n` +
                                `Any relevant Information regarding this report : \n` +
                                `All relevant proof for this report :`
                        }
                      : undefined,

                {
                    members: [member],
                    roles: roleOverride ? [roleOverride] : role ? [role] : []
                }
            );

            if (typeof ticket === 'string') {
                await interaction.editReply({ content: `Failed to create a ticket: ${ticket}` });
                return;
            }

            await interaction.editReply({ content: `Ticket has been made, you can view it here <#${ticket.id}>` });
            return;
        }
    }

    public override async executeModalCommand(client: GargoyleClient, interaction: ModalSubmitInteraction, ...args: string[]): Promise<void> {
        if (args[0] === 'apply') {
            // Modal part 1: cache the first 5 answers, then show a button to continue to part 2
            await interaction.deferUpdate({});

            this.pendingApplications.set(interaction.user.id, {
                ingame: interaction.fields.getTextInputValue('ingame'),
                steam: interaction.fields.getTextInputValue('steam'),
                age: interaction.fields.getTextInputValue('age'),
                timezone: interaction.fields.getTextInputValue('timezone'),
                duties: interaction.fields.getTextInputValue('duties'),
                startedAt: Date.now()
            });

            await interaction.editReply({
                components: [
                    new ContainerBuilder()
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent('Please complete the rest of your application by clicking the button below.')
                        )
                        .addActionRowComponents(
                            new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
                                new GargoyleButtonBuilder(this, 'apply', 'continue', interaction.user.id)
                                    .setLabel('Continue Application')
                                    .setStyle(ButtonStyle.Primary)
                                    .setEmoji('🚪')
                            )
                        )
                ],
                flags: [MessageFlags.IsComponentsV2]
            });
            return;
        } else if (args[0] === 'apply2') {
            await interaction.deferUpdate({});

            const pending = this.getPendingApplication(interaction.user.id);
            if (!pending) {
                await interaction.editReply({
                    content: 'Could not find your pending application. Please start again from the staff applications panel.'
                });
                return;
            }
            this.pendingApplications.delete(interaction.user.id);

            const { ingame, steam, age, timezone, duties } = pending;
            const reason = interaction.fields.getTextInputValue('reason');
            const good = interaction.fields.getTextInputValue('good');
            const qualities = interaction.fields.getTextInputValue('qualities');
            const disrespect = interaction.fields.getTextInputValue('disrespect');
            const insult = interaction.fields.getTextInputValue('insult');

            if (!interaction.guild || !interaction.channel || interaction.channel.type !== ChannelType.GuildText) {
                interaction.editReply({ content: 'This can only be used in a guild channel.' });
                return;
            }

            const cooldownEnds = this.getApplicationCooldownEnd(interaction.user.id);
            if (cooldownEnds) {
                await interaction.editReply({
                    components: [
                        new ContainerBuilder()
                            .setAccentColor(0xff0000)
                            .addTextDisplayComponents(
                                new TextDisplayBuilder().setContent(
                                    '### Application Rejected\n> You are on a 3 day cooldown from applying for staff. You can apply again <t:' +
                                        Math.floor(cooldownEnds / 1000) +
                                        ':R>.'
                                )
                            )
                    ]
                });
                return;
            }

            const guild = await interaction.guild.fetch();
            const applicationsChannel = guild.channels.cache.find(
                (c) => c.type === ChannelType.GuildText && c.name.toLowerCase().includes('staff-applications')
            ) as TextChannel | undefined;

            if (!applicationsChannel) {
                await interaction.editReply({ content: 'Could not find the staff applications channel.' });
                return;
            }

            const staffRoles = guild.roles.cache.filter(
                (role) => role.name.toLowerCase().includes('staff supervisor') || role.name.toLowerCase().includes('head of staff')
            );

            try {
                await applicationsChannel.send({
                    components: [
                        new ContainerBuilder().addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `### Staff Application from <@!${interaction.user.id}>` +
                                    `\n-# ${staffRoles.map((role) => `<@&${role.id}>`).join(' ')}` +
                                    `\n**Ingame name :**` +
                                    `\n> ${ingame}` +
                                    `\n**Steam link :**` +
                                    `\n> ${steam}` +
                                    `\n**Age :**` +
                                    `\n> ${age}` +
                                    `\n**Timezone :**` +
                                    `\n> ${timezone}` +
                                    `\n**What would you do while you are within staff? :**` +
                                    `\n> ${duties.replaceAll('\n', '\n> ')}` +
                                    `\n**What made you think of joining the staff? :**` +
                                    `\n> ${reason.replaceAll('\n', '\n> ')}` +
                                    `\n**What makes you think you would be a good staff member? :**` +
                                    `\n> ${good.replaceAll('\n', '\n> ')}` +
                                    `\n**What qualities do you believe a good staff member should have? :**` +
                                    `\n> ${qualities.replaceAll('\n', '\n> ')}` +
                                    `\n**How would you handle a player who is disrespectful toward you? :**` +
                                    `\n> ${disrespect.replaceAll('\n', '\n> ')}` +
                                    `\n**A player starts insulting you after you punish them. How would you respond? :**` +
                                    `\n> ${insult.replaceAll('\n', '\n> ')}`
                            )
                        ),
                        new ContainerBuilder().addActionRowComponents(
                            new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(
                                new GargoyleButtonBuilder(this, 'accept', interaction.user.id).setLabel('Accept').setStyle(ButtonStyle.Success),
                                new GargoyleButtonBuilder(this, 'discuss', interaction.user.id, interaction.channelId!)
                                    .setLabel('Discuss')
                                    .setStyle(ButtonStyle.Secondary),
                                new GargoyleButtonBuilder(this, 'deny', interaction.user.id).setLabel('Deny').setStyle(ButtonStyle.Danger)
                            )
                        )
                    ],
                    flags: [MessageFlags.IsComponentsV2]
                });
                this.lastStaffApplication.set(interaction.user.id, Date.now());

                await interaction.editReply({
                    components: [
                        new ContainerBuilder()
                            .setAccentColor(0x00ff00)
                            .addTextDisplayComponents(new TextDisplayBuilder().setContent('### Application Submitted!'))
                    ]
                });
            } catch (err) {
                client.logger.error(`Failed to send application message: ${(err as Error).stack}`);
                await interaction.editReply({
                    content: 'There was an error submitting your application. Please try again later.'
                });
            }
            return;
        } else if (args[0] === 'accept' || args[0] === 'deny') {
            // Args[1] is the user ID of the person who applied, so we can use it to send a message to them later
            // Args[2] is the message ID of the application message, so we can edit it later
            await interaction.deferUpdate({});

            const reason = interaction.fields.getTextInputValue('reason');

            const member = await interaction.guild!.members.fetch(args[1]).catch(async () => {
                client.logger.trace(`Failed to fetch member with ID ${args[1]} for application update.`);
                return null;
            });

            if (!member && args[0] === 'accept') {
                await interaction.followUp({
                    content: 'Could not find the member to update their application status.',
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            if (!interaction.guild || !interaction.channel || interaction.channel.type !== ChannelType.GuildText) {
                await interaction.followUp({ content: 'This can only be used in a guild channel.', flags: MessageFlags.Ephemeral });
                return;
            }

            await interaction.guild.fetch();
            const ticketChannel = interaction.guild.channels.cache.find(
                (channel) => channel.name.includes('staff-applications') && channel.type === ChannelType.GuildText
            ) as TextChannel | undefined;

            if (!ticketChannel) {
                await interaction.followUp({ content: 'Could not find the staff applications channel.', flags: MessageFlags.Ephemeral });
                return;
            }

            const staffRole = interaction.guild.roles.cache.find(
                (role) => role.name.toLowerCase().includes('staff interviewee') || role.name.toLowerCase().includes('staff applicant')
            );

            if (!staffRole) {
                await interaction.followUp({ content: 'Could not find the staff role to update the member.', flags: MessageFlags.Ephemeral });
                return;
            }

            const applicationMessage = await ticketChannel.messages.fetch(interaction.message!.id);

            await applicationMessage.edit({
                components: [
                    applicationMessage.components[0],
                    new ContainerBuilder()
                        .setAccentColor(args[0] === 'accept' ? 0x00ff00 : 0xff0000)
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `### ${args[0] === 'accept' ? 'Accepted' : 'Denied'} by <@!${interaction.user.id}>` + `\n> ${reason}`
                            )
                        )
                ],
                flags: [MessageFlags.IsComponentsV2]
            });

            if (member) {
                if (args[0] === 'accept') {
                    await member.roles.add(staffRole).catch((err) => {
                        interaction.followUp({
                            content: `Failed to add the staff role to the user: ${err}\nYou will have to add the <@&${staffRole.id}> role manually.`,
                            flags: MessageFlags.Ephemeral,
                            allowedMentions: { roles: [] }
                        });
                    });
                }
                member
                    .send({
                        content:
                            `Your staff application has been ${args[0] === 'accept' ? 'accepted' : 'denied'} by <@!${interaction.user.id}>.` +
                            `\n> Reason: ${reason}` +
                            (args[0] === 'accept' ? `\n\n> A staff member will contact you soon to discuss the next steps.` : '')
                    })
                    .catch(async () => {
                        await interaction.followUp({
                            content: `Failed to send a message to the user, they may have DMs disabled.`,
                            flags: MessageFlags.Ephemeral
                        });
                    });
            }
        }
    }

    private staffActivityMessage(
        staffMembers: Array<{
            author: string | null;
            characterName: string | null;
            steamId: string | null;
            rankId: string | null;
            hours: number;
        }>,
        days: number
    ) {
        let messageContent = '### Staff Activity Sheets\n';

        messageContent += `-# Updated <t:${Math.floor(Date.now() / 1000)}:F>\n\n`;

        let members = [];
        for (const staffMember of staffMembers) {
            members.push({
                highest: client.guilds.cache.get('1442961061207736672')?.members.cache.get(staffMember.author || '0')?.roles.highest.rawPosition || 0,
                ...staffMember
            });
        }

        for (const staffMember of members.sort((ma, mb) => mb.highest - ma.highest)) {
            let userString = '';
            if (staffMember.author) userString += `<@!${staffMember.author}> `;
            else userString += 'Unknown User ';

            if (staffMember.steamId) userString += `[${staffMember.characterName}](https://steamcommunity.com/profiles/${staffMember.steamId}) `;
            else userString += `${staffMember.characterName || 'Unknown'} `;

            userString += ` ${staffMember.hours.toFixed(2)} hours.\n`;

            if (messageContent.length + userString.length > 4000 && !messageContent.endsWith('\n-# Message truncated due to length limit.')) {
                messageContent += '\n-# Message truncated due to length limit. Contact @Axodouble for a full report.';
                continue;
            } else messageContent += userString;
        }

        const container = new ContainerBuilder();

        container.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(new TextDisplayBuilder().setContent(messageContent.substring(0, 4000)))
                .setButtonAccessory(
                    new GargoyleButtonBuilder(this, 'refreshstaffsheets', `${days}`).setEmoji(Emojis.Refresh).setStyle(ButtonStyle.Secondary)
                )
        );

        return {
            components: [container],
            flags: [MessageFlags.IsComponentsV2],
            allowedMentions: { parse: [] }
        };
    }

    private async makeTicketThread(
        client: GargoyleClient,
        channel: TextChannel,
        category: string,
        extraMessage: MessageCreateOptions | undefined,
        access: { members: GuildMember[]; roles?: Role[] }
    ): Promise<PrivateThreadChannel | string> {
        if (access.members.length === 0) return 'No members were supplied when opening a ticket.';
        try {
            const threadName = `${category}-${access.members[0].user.username}`;
            const hasThread = channel.threads.cache.filter((thread) => thread.name === threadName && !thread.locked && !thread.archived);

            if (hasThread) {
                const fetch = await channel.threads.fetchActive(true);
                if (fetch.threads.find((thread) => thread.name === threadName && !thread.locked && !thread.archived)) {
                    return `User already has a thread, <#${hasThread.first()!.id}>`;
                }
            }

            const thread = (await channel.threads
                .create({
                    reason: `Ticket opened by ${access.members[0].user.username}`,
                    name: threadName,
                    type: ChannelType.PrivateThread,
                    invitable: true,
                    autoArchiveDuration: 1440 // 1 day
                })
                .catch((_err) => {
                    return null;
                })) as PrivateThreadChannel | null;

            if (!thread) return `Failed to create thread, likely no permissions.`;

            const message = {
                flags: [MessageFlags.IsComponentsV2],
                components: [
                    new ContainerBuilder()
                        .addSectionComponents(
                            new SectionBuilder()
                                .addTextDisplayComponents(
                                    new TextDisplayBuilder().setContent(
                                        '### Archive Ticket\n> Close the ticket and archive it if it is no longer needed.'
                                    )
                                )
                                .setButtonAccessory(
                                    new GargoyleButtonBuilder(
                                        this,
                                        'archive',
                                        access.roles && access.roles.length > 0 ? access.roles[0].id : channel.guild.roles.everyone.id
                                    )
                                        .setLabel('Archive Ticket')
                                        .setStyle(ButtonStyle.Secondary)
                                        .setEmoji('📦')
                                )
                        )
                        .addSectionComponents(
                            new SectionBuilder()
                                .addTextDisplayComponents(new TextDisplayBuilder().setContent('### Kick User\n> Kick a user from the ticket.'))
                                .setButtonAccessory(
                                    new GargoyleButtonBuilder(
                                        this,
                                        'kick',
                                        access.roles && access.roles.length > 0 ? access.roles[0].id : channel.guild.roles.everyone.id
                                    )
                                        .setLabel('Kick Members')
                                        .setStyle(ButtonStyle.Secondary)
                                        .setEmoji('🥾')
                                )
                        )
                        .addSectionComponents(
                            new SectionBuilder()
                                .addTextDisplayComponents(
                                    new TextDisplayBuilder().setContent('### Lock Ticket\n> Lock the ticket to prevent adding new members.')
                                )
                                .setButtonAccessory(
                                    new GargoyleButtonBuilder(this, 'lock').setLabel('Lock Ticket').setStyle(ButtonStyle.Secondary).setEmoji('🔒')
                                )
                        )
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                '### Add Participants\n> To add participants to the ticket, you can mention them in the channel.'
                            )
                        )
                        .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
                        .addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `-# Initially involved parties ${access.members
                                    .map((entry) => {
                                        return `<@!${entry.id}>`;
                                    })
                                    .join(', ')}${access.roles ? access.roles.map((entry) => `<@&${entry.id}>`).join('') : ''}`
                            )
                        )
                ]
            } as MessageCreateOptions;

            await thread.send({ ...message });

            if (extraMessage) await thread.send({ ...extraMessage });

            return thread;
        } catch (err) {
            client.logger.error(err as string);
            return 'An unknown error occured';
        }
    }

    private linkingCodes: Map<string, { discordId: string | null; steamId: string | null }> = new Map();

    private lastStaffApplication = new Map<string, number>();

    private pendingApplications = new Map<
        string,
        { ingame: string; steam: string; age: string; timezone: string; duties: string; startedAt: number }
    >();

    /**
     * Returns the pending application data for a user, or null if there is none.
     * Entries older than 24 hours are considered abandoned and removed.
     */
    private getPendingApplication(userId: string): { ingame: string; steam: string; age: string; timezone: string; duties: string } | null {
        const pending = this.pendingApplications.get(userId);
        if (!pending) return null;
        if (Date.now() - pending.startedAt > 24 * 60 * 60 * 1000) {
            this.pendingApplications.delete(userId);
            return null;
        }
        return pending;
    }

    private getApplicationCooldownEnd(userId: string): number | null {
        const lastApplication = this.lastStaffApplication.get(userId);
        if (!lastApplication) return null;
        const cooldownEnds = lastApplication + 3 * 24 * 60 * 60 * 1000;
        if (Date.now() >= cooldownEnds) {
            this.lastStaffApplication.delete(userId);
            return null;
        }
        return cooldownEnds;
    }

    public override async executeApiRequest(_client: GargoyleClient, request: Request): Promise<Response> {
        const url = new URL(request.url);
        if (url.pathname === '/api/bgn/v1/user/link') {
            const apiKey = process.env.BGN_API_KEY || '';
            const requestApiKey = url.searchParams.get('apiKey');
            if (apiKey !== requestApiKey) {
                return Promise.resolve(new Response('Unauthorized', { status: 401, headers: { 'Content-Type': 'text/plain' } }));
            }
            const codeParam = url.searchParams.get('code');
            const steamIdParam = url.searchParams.get('steamId');
            if (!codeParam || steamIdParam) {
                // Linking initiated in the game server
                // And will be finalized in Discord
                let code: number;
                do {
                    code = Math.floor(100000 + Math.random() * 900000);
                } while (this.linkingCodes.has(code.toString()));

                this.linkingCodes.set(code.toString(), { discordId: null, steamId: steamIdParam });
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            code: code
                        }),
                        { status: 200, headers: { 'Content-Type': 'application/json' } }
                    )
                );
            } else if (codeParam && steamIdParam) {
                // Linking initiated in Discord
                // And will be finalized in the game server
                const entry = this.linkingCodes.get(codeParam);
                if (!entry) {
                    return Promise.resolve(new Response('Invalid code', { status: 400, headers: { 'Content-Type': 'text/plain' } }));
                }

                entry.discordId = steamIdParam;
                this.linkingCodes.set(codeParam, entry);

                return Promise.resolve(
                    new Response(JSON.stringify({ discordId: entry.discordId }), { status: 200, headers: { 'Content-Type': 'application/json' } })
                );
            } else {
                return Promise.resolve(new Response('Invalid parameters', { status: 400, headers: { 'Content-Type': 'text/plain' } }));
            }
        }

        return Promise.resolve(new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain' } }));
    }

    public override events: GargoyleEvent[] = [new SuggestionThread()];
}

class SuggestionThread extends GargoyleEvent {
    public override event: keyof ClientEvents = Events.ThreadCreate as const;
    public override async execute(_client: GargoyleClient, thread: ThreadChannel, _newlyCreated: boolean, _args: string[]): Promise<void> {
        if (
            thread.parent?.name.toLowerCase().includes('suggestions') &&
            thread.type === ChannelType.PublicThread &&
            thread.guildId === '324195889977622530'
        ) {
            const starterMessage = await thread.fetchStarterMessage();
            if (!starterMessage) return;
            await starterMessage.react('✅');
            await sleep(2500);
            await starterMessage.react('❌');
        }
    }
}
