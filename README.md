# ⚽ Player Comparison Bot

A conversational **Discord** bot: send it two footballer names and it pulls each
player's season stats, then uses an **LLM** (Google Gemini by default) to return
a short, no-hype verdict on who edges it and why.

```
/compare  player_a: Haaland   player_b: Mbappe
```
```
⚽ Erling Haaland vs Kylian Mbappé

Mbappé edges it on all-round threat; Haaland is the purer finisher.
• Goals: level (27 each), but Haaland does it on fewer shots — better finishing.
• Creation & carrying: Mbappé clears him on assists (7 v 5) and dribbles (79 v 12).
• Efficiency: Haaland's 29.0 xG vs 27 goals says elite volume, slight underperformance.
Caveat: different leagues and minutes — Ligue 1 vs Premier League isn't like-for-like.
```

The model call uses an **OpenAI-compatible endpoint**, so you can point it at
Gemini (free), Groq (free), OpenAI, or any compatible provider by changing three
env vars — no code changes.

This repo ships **two implementations of the same pipeline**:

1. **`src/` — a standalone Node.js bot.** A real Discord bot (discord.js) with a
   `/compare` slash command. This is the one you actually run and demo. It also
   has a **CLI test mode** so you can try comparisons without Discord at all.
2. **`n8n/player-comparison-bot.workflow.json` — an importable n8n workflow.** The
   same flow as a no-code n8n graph, matching the project brief's paradigm.

Both follow the node-by-node build from the brief:

| Brief step | Standalone (`src/`) | n8n node |
|---|---|---|
| 1. Trigger (message in) | `/compare` slash command in `index.js` | **Message In** (Webhook) |
| 2. Parse the two names | `parse.js` | **Parse matchup** (Code) |
| 3. Fetch stats (per player) | `stats.js` (API-Football + demo fallback) | **Stats · Player A / B** (HTTP) |
| 4. Compare (LLM verdict) | `compare.js` (OpenAI-compatible) | **Build comparison** + **LLM · verdict** |
| 5. Reply | embed reply in `index.js` | **Post to Discord** + **Reply** |

---

## How it works

```
/compare Haaland Mbappe
        │
        ▼
  parse names ──▶ fetch stats for each ──▶ build two stat lines
                  (API-Football, or the           │
                   bundled demo dataset)          ▼
                                          Gemini writes the verdict
                                                  │
                                                  ▼
                                       reply in the Discord channel
```

The bot only ever passes each player through one **normalized stat line**
(goals, assists, xG, xA, shots, dribbles, minutes, rating), so the LLM reasons
over the same metrics as the underlying analytics work — swapping the stats
source never touches the comparison logic.

---

## Prerequisites

- **Node.js 18+** (uses the built-in `fetch`).
- A **Discord bot** — create one at
  <https://discord.com/developers/applications> → *New Application* → *Bot*.
  Copy the **bot token** and the **Application ID**, then invite the bot to your
  server with the `applications.commands` scope (OAuth2 → URL Generator).
- An **LLM API key** — free from Google Gemini at
  <https://aistudio.google.com/apikey> (no card needed).
- *(Optional)* an **API-Football key** via RapidAPI at
  <https://rapidapi.com/api-sports/api/api-football> for live stats on any
  player. **Without it, the bot runs on a bundled demo dataset** of ~10 star
  players — enough to demo end-to-end with zero stats keys.

No **privileged intents** are required: the bot uses a slash command, so you do
*not* need to enable the Message Content intent.

---

## Setup

```bash
npm install
cp .env.example .env      # then fill in the values
```

Fill in `.env`:

- `DISCORD_BOT_TOKEN` and `DISCORD_CLIENT_ID` — required.
- `DISCORD_GUILD_ID` — optional but recommended while developing: the command
  appears **instantly** in that one server (global commands can take ~1 hour).
- `LLM_API_KEY` — your Gemini key.
- `RAPIDAPI_KEY` — optional; leave blank to use the demo dataset.

Register the slash command (the bot also does this automatically on startup):

```bash
npm run register
```

Start the bot:

```bash
npm start
```

Then in your server: `/compare player_a: Haaland player_b: Mbappe`.

---

## CLI test mode (no Discord needed)

Run a single comparison straight from the terminal — handy for testing the
stats + LLM pipeline before wiring up Discord:

```bash
# Full run (needs LLM_API_KEY):
node src/index.js --compare "Haaland vs Mbappe"
node src/index.js --compare "Salah" "Kane"

# Dry run — show the resolved stat lines but skip the LLM:
npm run dry-run -- "Bellingham vs De Bruyne"
```

The demo dataset covers: Haaland, Mbappé, Messi, Salah, Kane, Bellingham,
De Bruyne, Vinícius Júnior, Saka, and Lautaro Martínez. Set `RAPIDAPI_KEY` for
live stats on anyone else.

---

## Switching LLM provider

The comparison call in `compare.js` targets any OpenAI-compatible endpoint. To
switch providers, change three env vars — no code changes:

```bash
# Groq (free, fast)
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=llama-3.3-70b-versatile

# OpenAI (paid)
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```

---

## The n8n workflow

Import `n8n/player-comparison-bot.workflow.json` into any n8n instance
(*Workflows → Import from File*). It mirrors the standalone flow as a webhook
bot. Set these as n8n **environment variables**: `LLM_API_KEY`,
`DISCORD_WEBHOOK_URL`, and (for live stats) `RAPIDAPI_KEY`, `API_FOOTBALL_HOST`,
`SEASON`.

Trigger it by POSTing to the webhook URL:

```bash
curl -X POST "<your-n8n-webhook-url>" \
  -H "Content-Type: application/json" \
  -d '{ "message": "Haaland vs Mbappe" }'
```

It parses the two names, fetches each player's stats from API-Football, asks the
LLM for a verdict, posts it to a Discord channel webhook, and returns the verdict
in the HTTP response.

---

## Notes

- The bundled demo numbers are the 2023/24 season and are **illustrative** — for
  live, current data set `RAPIDAPI_KEY`.
- API-Football's standard plan doesn't expose xG / xA, so those show as `n/a` on
  the live path; the demo dataset includes them (the Understat-style metrics the
  brief calls out).

## Framing it in an interview

> "I already had a football analytics project on player performance. I wrapped it
> in a conversational Discord bot so anyone can query a comparison in plain
> language: message in, stats API out, LLM verdict back. Same pattern as any
> internal tool that turns data into an answer a non-technical teammate can use."
