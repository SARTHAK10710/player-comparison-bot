import OpenAI from 'openai';
import { config } from './config.js';

// The comparison prompt from the brief, verbatim.
const SYSTEM_PROMPT = `You compare two footballers from their stat lines. Be concise.
Output: 1 line verdict, then 2-3 bullets on the dimensions that decide it,
then 1 caveat (minutes, position, or sample size). No hype, no filler.`;

function seasonLabel(startYear) {
  const y = Number(startYear);
  if (!y) return '';
  return `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
}

const num = (v) => (v === null || v === undefined ? 'n/a' : v);

// A compact, model-friendly (and human-readable) one-liner for a player.
export function formatStatLine(p) {
  const season = seasonLabel(p.season);
  const head = `${p.name} — ${p.team} (${p.league}), ${p.position}${season ? `, ${season}` : ''}`;
  const line = [
    `${num(p.appearances)} apps`,
    `${num(p.minutes)} min`,
    `${num(p.goals)} goals`,
    `${num(p.assists)} assists`,
    `${num(p.xg)} xG`,
    `${num(p.xa)} xA`,
    `${num(p.shots)} shots`,
    `${num(p.dribbles)} dribbles`,
    `${num(p.rating)} rating`,
  ].join(', ');
  return `${head}: ${line}`;
}

// Node 4 of the brief: the LLM node. Feed both stat lines in, get a verdict.
// Uses any OpenAI-compatible endpoint (Gemini by default — see config.js).
export async function compareStats(playerA, playerB) {
  if (!config.llm.apiKey) {
    throw new Error('LLM_API_KEY is not set — cannot generate a verdict.');
  }

  const client = new OpenAI({
    apiKey: config.llm.apiKey,
    baseURL: config.llm.baseUrl,
  });

  const userContent =
    `Player A: ${formatStatLine(playerA)}\n` +
    `Player B: ${formatStatLine(playerB)}`;

  const response = await client.chat.completions.create({
    model: config.llm.model,
    // Headroom: "thinking" models (e.g. Gemini 3.x) spend part of this budget
    // on internal reasoning, so a low cap can truncate the visible verdict.
    max_tokens: 4096,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
  });

  return (response.choices?.[0]?.message?.content || '').trim();
}
