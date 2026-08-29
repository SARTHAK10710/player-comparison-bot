import {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  REST,
  Routes,
} from 'discord.js';
import { config } from './config.js';
import { COMMAND_NAME, compareCommand } from './command.js';
import { getPlayerStats } from './stats.js';
import { compareStats, formatStatLine } from './compare.js';
import { parseMatchup } from './parse.js';
import { mockPlayerNames } from './mockStats.js';

const num = (v) => (v === null || v === undefined ? 'n/a' : v);

// The core pipeline, shared by the Discord command and the CLI:
// fetch both players' stats (Node 3), then ask the LLM for a verdict (Node 4).
async function runComparison(nameA, nameB, { dryRun = false } = {}) {
  const [a, b] = await Promise.all([
    getPlayerStats(nameA),
    getPlayerStats(nameB),
  ]);

  const missing = [];
  if (!a) missing.push(nameA);
  if (!b) missing.push(nameB);
  if (missing.length) return { missing };

  const verdict = dryRun ? null : await compareStats(a, b);
  return { a, b, verdict };
}

// A compact stat block for a Discord embed field.
function statBlock(p) {
  return [
    `${p.team} · ${p.league}`,
    `**${num(p.goals)}** G · **${num(p.assists)}** A in ${num(p.appearances)} apps (${num(p.minutes)}′)`,
    `xG ${num(p.xg)} · xA ${num(p.xa)} · ${num(p.shots)} shots · ${num(p.dribbles)} dribbles`,
    `rating ${num(p.rating)}`,
  ].join('\n');
}

function buildEmbed(a, b, verdict) {
  return new EmbedBuilder()
    .setTitle(`⚽ ${a.name} vs ${b.name}`)
    .setColor(0x1abc9c)
    .setDescription(verdict || '*(dry run — no verdict generated)*')
    .addFields(
      { name: a.name, value: statBlock(a), inline: true },
      { name: b.name, value: statBlock(b), inline: true },
    )
    .setFooter({
      text: `stats: ${a.source} / ${b.source} · model: ${config.llm.model}`,
    })
    .setTimestamp();
}

function missingMessage(missing) {
  const base = `I couldn't find stats for: **${missing.join('**, **')}**.`;
  if (!config.stats.rapidApiKey) {
    return (
      `${base}\nRunning on the bundled demo dataset. Try one of: ` +
      mockPlayerNames.join(', ') +
      '.\n(Set RAPIDAPI_KEY in .env for live stats on any player.)'
    );
  }
  return `${base} Check the spelling, or try a surname (e.g. "Haaland").`;
}

// ---------------------------------------------------------------------------
// Discord command handler (Node 1: trigger, Node 5: reply)
// ---------------------------------------------------------------------------
async function handleInteraction(interaction) {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== COMMAND_NAME) return;

  let nameA = interaction.options.getString('player_a', true).trim();
  let nameB = interaction.options.getString('player_b', true).trim();

  // Safety net: if someone typed "Haaland vs Mbappe" into the first field.
  const crammed = parseMatchup(nameA);
  if (crammed && nameB) {
    // both fields given but A holds a matchup — trust the explicit two fields
  } else if (crammed) {
    ({ a: nameA, b: nameB } = crammed);
  }

  // Fetching + the LLM call can take a few seconds; defer so Discord waits.
  await interaction.deferReply();

  try {
    const result = await runComparison(nameA, nameB);
    if (result.missing) {
      await interaction.editReply(missingMessage(result.missing));
      return;
    }
    await interaction.editReply({
      embeds: [buildEmbed(result.a, result.b, result.verdict)],
    });
  } catch (err) {
    console.error('Comparison failed:', err.message);
    await interaction.editReply(
      `Sorry — something went wrong generating that comparison.\n\`${err.message}\``,
    );
  }
}

async function ensureCommandRegistered() {
  const rest = new REST({ version: '10' }).setToken(config.discord.token);
  const body = [compareCommand];
  if (config.discord.guildId) {
    await rest.put(
      Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId),
      { body },
    );
  } else {
    await rest.put(Routes.applicationCommands(config.discord.clientId), { body });
  }
}

async function startBot() {
  if (!config.discord.token || !config.discord.clientId) {
    console.error(
      'Missing DISCORD_BOT_TOKEN or DISCORD_CLIENT_ID. Copy .env.example to .env and fill them in.',
    );
    process.exit(1);
  }

  // Only the Guilds intent is needed for slash commands — no privileged intents.
  const client = new Client({ intents: [GatewayIntentBits.Guilds] });

  client.once('clientReady', async (c) => {
    console.log(`Logged in as ${c.user.tag}.`);
    console.log(`  model:  ${config.llm.model}`);
    console.log(`  stats:  ${config.stats.rapidApiKey ? 'API-Football (+demo fallback)' : 'demo dataset only'}`);
    try {
      await ensureCommandRegistered();
      console.log(
        `  /compare registered ${config.discord.guildId ? `to guild ${config.discord.guildId}` : 'globally'}.`,
      );
    } catch (err) {
      console.warn(`  could not auto-register /compare: ${err.message}`);
      console.warn('  run "npm run register" manually, or check the token/client id.');
    }
    console.log('Ready. Use /compare in your server. (Ctrl+C to stop)');
  });

  client.on('interactionCreate', handleInteraction);

  await client.login(config.discord.token);
}

// ---------------------------------------------------------------------------
// CLI test mode: run one comparison without Discord.
//   node src/index.js --compare "Haaland vs Mbappe"
//   node src/index.js --compare "Haaland" "Mbappe"
//   node src/index.js --dry-run --compare "Kane vs Salah"   (skips the LLM)
// ---------------------------------------------------------------------------
function resolveNames(operands) {
  if (operands.length === 0) return null;
  const joined = operands.join(' ');
  const parsed = parseMatchup(joined);
  if (parsed) return [parsed.a, parsed.b];
  if (operands.length >= 2) return [operands[0], operands[1]];
  return null;
}

async function runCli(operands, { dryRun }) {
  const names = resolveNames(operands);
  if (!names) {
    console.error('Usage: node src/index.js --compare "Player A vs Player B"');
    process.exit(1);
  }
  const [nameA, nameB] = names;
  console.log(`Comparing "${nameA}" vs "${nameB}"${dryRun ? ' (dry run)' : ''}…\n`);

  const result = await runComparison(nameA, nameB, { dryRun });
  if (result.missing) {
    console.log(missingMessage(result.missing).replace(/\*\*/g, ''));
    process.exit(1);
  }

  console.log(`A: ${formatStatLine(result.a)}   [${result.a.source}]`);
  console.log(`B: ${formatStatLine(result.b)}   [${result.b.source}]\n`);

  if (dryRun) {
    console.log('(dry run — skipped the LLM verdict)');
    return;
  }
  console.log('Verdict:');
  console.log(result.verdict);
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const compareIdx = args.indexOf('--compare');

if (compareIdx !== -1) {
  const operands = args.slice(compareIdx + 1).filter((a) => !a.startsWith('--'));
  runCli(operands, { dryRun }).catch((err) => {
    console.error('Failed:', err.message);
    process.exit(1);
  });
} else {
  startBot().catch((err) => {
    console.error('Bot failed to start:', err.message);
    process.exit(1);
  });
}
