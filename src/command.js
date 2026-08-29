import { SlashCommandBuilder } from 'discord.js';

export const COMMAND_NAME = 'compare';

// The /compare slash command: two required player names, plus an optional
// season override. Used both for registration and for handling.
export const compareCommand = new SlashCommandBuilder()
  .setName(COMMAND_NAME)
  .setDescription('Compare two footballers and get an LLM verdict on who edges it.')
  .addStringOption((opt) =>
    opt
      .setName('player_a')
      .setDescription('First player, e.g. "Haaland"')
      .setRequired(true),
  )
  .addStringOption((opt) =>
    opt
      .setName('player_b')
      .setDescription('Second player, e.g. "Mbappe"')
      .setRequired(true),
  )
  .toJSON();
