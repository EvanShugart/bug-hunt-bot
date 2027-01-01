import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, Client, Events, GatewayIntentBits,
  LabelBuilder, MessageFlags, ModalBuilder, PermissionFlagsBits, TextInputBuilder, TextInputStyle,
} from "discord.js";
import { getDailyPuzzle, getLeaderboard, hasPlayed, resetAttempts, resetLeaderboard, saveAttempt } from "./daily.js";
import { gradeAnswer } from "./gradeAnswer.js";

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// The button under the puzzle
const explainButton = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId("explain")
    .setLabel("Explain the bug")
    .setStyle(ButtonStyle.Primary)
);

// The pop-up with the text box
const answerForm = new ModalBuilder()
  .setCustomId("answerForm")
  .setTitle("Explain the bug")
  .addLabelComponents(
    new LabelBuilder()
      .setLabel("What is wrong, and how would you fix it?")
      .setTextInputComponent(
        new TextInputBuilder()
          .setCustomId("answer")
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(500)
      )
  );

client.once(Events.ClientReady, async () => {
  await client.application.commands.set(
    [
      { name: "ping", description: "Check if the bot is awake" },
      { name: "bug", description: "Get today's bug to solve" },
      { name: "leaderboard", description: "See who has solved the most bugs" },
      { name: "reset", description: "Clear today's attempts", defaultMemberPermissions: "0" },
      { name: "resetleaderboard", description: "Clear this server's scores", defaultMemberPermissions: "0" },
    ],
    process.env.GUILD_ID
  );
  console.log("Bot is online!");
});

client.on(Events.InteractionCreate, async (interaction) => {
  // Someone clicked the button: open the pop-up
  if (interaction.isButton() && interaction.customId === "explain") {
    await interaction.showModal(answerForm);
    return;
  }

  // Someone submitted the pop-up: grade their answer
  if (interaction.isModalSubmit() && interaction.customId === "answerForm") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // One try per day
    if (await hasPlayed(interaction.user.id)) {
      await interaction.editReply("You already played today. Come back tomorrow!");
      return;
    }

    try {
      const answer = interaction.fields.getTextInputValue("answer");
      const puzzle = await getDailyPuzzle();
      const result = await gradeAnswer(puzzle, answer);
      await saveAttempt(interaction.guildId, interaction.user.id, result.correct);

      const title = result.correct ? "Correct!" : "Not quite.";
      await interaction.editReply(
        `${title} ${result.feedback}\n\n**The bug:** ${puzzle.explanation}`
      );
    } catch (error) {
      console.error(error);
      await interaction.editReply("Google's AI is busy, so your answer wasn't graded. Try again in a minute!");
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === "ping") {
    await interaction.reply("Pong!");
  }

     if (interaction.commandName === "reset") {
    if (interaction.user.id !== process.env.OWNER_ID) {
      await interaction.reply({ content: "Only the bot's owner can do that.", flags: MessageFlags.Ephemeral });
      return;
    }

    await resetAttempts();
    await interaction.reply({ content: "Attempts cleared. You can play again!", flags: MessageFlags.Ephemeral });
  }

  if (interaction.commandName === "resetleaderboard") {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({ content: "Only server admins can do that.", flags: MessageFlags.Ephemeral });
      return;
    }

    await resetLeaderboard(interaction.guildId);
    await interaction.reply({ content: "Leaderboard cleared.", flags: MessageFlags.Ephemeral });
  }

  if (interaction.commandName === "bug") {
    await interaction.deferReply();

    try {
      const puzzle = await getDailyPuzzle();

      await interaction.editReply({
        content:
          `**Today's JavaScript bug:** ${puzzle.goal}\n` +
          "```js\n" + puzzle.code + "\n```\n" +
          `It should print \`${puzzle.expected}\`, but it prints \`${puzzle.actual}\`. Why?`,
        components: [explainButton],
      });
    } catch (error) {
      console.error(error);
      await interaction.editReply("Couldn't get today's puzzle. Try again in a minute!");
    }
  }

  if (interaction.commandName === "leaderboard") {
    const top = await getLeaderboard(interaction.guildId);
    const lines = top.map(([userId, wins], i) => `${i + 1}. <@${userId}>: ${wins} solved`);

    await interaction.reply({
      content: lines.length ? `🏆 **Leaderboard**\n${lines.join("\n")}` : "Nobody has solved one yet!",
      allowedMentions: { parse: [] }, 
    });
  }
});

client.login(process.env.DISCORD_TOKEN);