import { config } from './config.js';
import { lookupMockPlayer } from './mockStats.js';

// Node 3 of the brief: "Fetch stats". Pull each player's season stats.
//
// Primary source: API-Football (via RapidAPI). If no RAPIDAPI_KEY is set, or
// the API errors / has no match, we fall back to the bundled demo dataset so
// the bot always returns something in a demo.
//
// The rest of the app only ever sees the normalized shape below, so swapping
// the data source never leaks past this file:
//   { name, team, league, season, position, appearances, minutes,
//     goals, assists, xg, xa, shots, dribbles, rating, source }

const API_TIMEOUT_MS = 10_000;

// Merge API-Football's per-competition "statistics" array into one season line.
// Counting stats are summed; descriptive fields come from the busiest comp.
function aggregate(player, statistics) {
  const stats = statistics || [];
  const primary = [...stats].sort(
    (a, b) => (b?.games?.minutes || 0) - (a?.games?.minutes || 0),
  )[0] || {};

  const sum = (pick) => stats.reduce((t, s) => t + (pick(s) || 0), 0);

  return {
    name: [player?.firstname, player?.lastname].filter(Boolean).join(' ') ||
      player?.name || 'Unknown',
    team: primary?.team?.name || '—',
    league: primary?.league?.name || '—',
    season: primary?.league?.season || config.stats.season,
    position: primary?.games?.position || '—',
    appearances: sum((s) => s?.games?.appearences), // (API spells it this way)
    minutes: sum((s) => s?.games?.minutes),
    goals: sum((s) => s?.goals?.total),
    assists: sum((s) => s?.goals?.assists),
    // API-Football's standard plan does not expose xG / xA.
    xg: null,
    xa: null,
    shots: sum((s) => s?.shots?.total),
    dribbles: sum((s) => s?.dribbles?.success),
    rating: primary?.games?.rating ? Number(primary.games.rating).toFixed(2) : null,
    source: 'API-Football',
  };
}

// Choose the response entry whose name best matches what the user asked for.
function bestMatch(response, query) {
  const q = query.toLowerCase();
  const scored = response.map((entry) => {
    const p = entry.player || {};
    const full = `${p.firstname || ''} ${p.lastname || ''}`.toLowerCase().trim();
    const last = (p.lastname || '').toLowerCase();
    let score = 0;
    if (full === q) score = 3;
    else if (last === q) score = 2;
    else if (full.includes(q) || q.includes(last)) score = 1;
    return { entry, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.entry || response[0];
}

// API-Football is reachable two ways, with different auth headers:
//   - via RapidAPI   (host *.rapidapi.com):  x-rapidapi-key + x-rapidapi-host
//   - direct API-Sports (v3.football.api-sports.io): x-apisports-key
// Pick the right headers from the configured host so either route works.
function authHeaders() {
  if (config.stats.host.includes('rapidapi')) {
    return {
      'x-rapidapi-key': config.stats.rapidApiKey,
      'x-rapidapi-host': config.stats.host,
    };
  }
  return { 'x-apisports-key': config.stats.rapidApiKey };
}

async function fetchFromApi(name) {
  const url = new URL(`https://${config.stats.host}/v3/players`);
  url.searchParams.set('search', name);
  url.searchParams.set('season', String(config.stats.season));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: authHeaders(),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`API-Football HTTP ${res.status} ${res.statusText}`);
    }
    const data = await res.json();
    const response = data.response || [];
    if (response.length === 0) return null;

    const match = bestMatch(response, name);
    return aggregate(match.player, match.statistics);
  } finally {
    clearTimeout(timer);
  }
}

// Public: get one player's normalized season stats. Never throws — returns
// null when the player can't be found in either source.
export async function getPlayerStats(name) {
  const query = String(name || '').trim();
  if (!query) return null;

  if (config.stats.rapidApiKey) {
    try {
      const fromApi = await fetchFromApi(query);
      if (fromApi) return fromApi;
      // Fall through to demo data if the API had no match.
    } catch (err) {
      console.warn(`  stats: API-Football failed for "${query}" — ${err.message}. Using demo data.`);
    }
  }

  return lookupMockPlayer(query);
}
