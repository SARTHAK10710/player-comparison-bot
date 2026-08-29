import 'dotenv/config';

export const config = {
  discord: {
    token: process.env.DISCORD_BOT_TOKEN || '',
    clientId: process.env.DISCORD_CLIENT_ID || '',
    // Optional. When set, the slash command is registered to this one server
    // and shows up instantly. Blank => register globally (can take ~1 hour).
    guildId: process.env.DISCORD_GUILD_ID || '',
  },

  // Any OpenAI-compatible LLM endpoint. Defaults to Google Gemini's
  // OpenAI-compatible API. Swap providers by changing these three env vars:
  //   Groq:   LLM_BASE_URL=https://api.groq.com/openai/v1
  //           LLM_MODEL=llama-3.3-70b-versatile
  //   OpenAI: LLM_BASE_URL=https://api.openai.com/v1
  //           LLM_MODEL=gpt-4o-mini
  llm: {
    apiKey: process.env.LLM_API_KEY || '',
    baseUrl:
      process.env.LLM_BASE_URL ||
      'https://generativelanguage.googleapis.com/v1beta/openai/',
    model: process.env.LLM_MODEL || 'gemini-3.6-flash',
  },

  // Stats source. When rapidApiKey is blank the bot falls back to the bundled
  // demo dataset (src/mockStats.js), so it still runs with no stats key.
  stats: {
    rapidApiKey: process.env.RAPIDAPI_KEY || '',
    host: process.env.API_FOOTBALL_HOST || 'api-football-v1.p.rapidapi.com',
    season: Number(process.env.SEASON) || 2023,
  },
};
