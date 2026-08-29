import { REST, Routes } from 'discord.js';
import { config } from './config.js';
import { compareCommand } from './command.js';

// One-off helper: register the /compare slash command with Discord.
//   npm run register
//
// If DISCORD_GUILD_ID is set, the command is registered to that single server
// and appears INSTANTLY. Otherwise it's registered globally, which can take up
// to an hour to propagate the first time.
async function main() {
  if (!config.discord.token || !config.discord.clientId) {
    console.error(
      'Missing DISCORD_BOT_TOKEN or DISCORD_CLIENT_ID. Copy .env.example to .env and fill them in.',
    );
    process.exit(1);
  }

  const rest = new REST({ version: '10' }).setToken(config.discord.token);
  const body = [compareCommand];

  try {
    if (config.discord.guildId) {
      await rest.put(
        Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId),
        { body },
      );
      console.log(`Registered /compare to guild ${config.discord.guildId} (instant).`);
    } else {
      await rest.put(Routes.applicationCommands(config.discord.clientId), { body });
      console.log('Registered /compare globally (may take up to ~1 hour to appear).');
    }
  } catch (err) {
    console.error('Command registration failed:', err.message);
    process.exit(1);
  }
}

main();
