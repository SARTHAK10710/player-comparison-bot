// Bundled demo dataset — a handful of star players with illustrative 2023/24
// season numbers. This is the fallback used when RAPIDAPI_KEY is not set, or
// when API-Football can't find/return a player. It keeps the bot fully
// demoable with zero external keys.
//
// Numbers are approximate and for demonstration only. xG / xA are the
// Understat-style expected-goals metrics the brief calls out; API-Football's
// free tier does not return them, so they live here for the demo path.
//
// Shape matches the normalized stat object produced by src/stats.js.
const PLAYERS = [
  {
    name: 'Erling Haaland',
    aliases: ['haaland', 'erling haaland'],
    team: 'Manchester City',
    league: 'Premier League',
    position: 'Attacker',
    appearances: 31,
    minutes: 2558,
    goals: 27,
    assists: 5,
    xg: 29.0,
    xa: 3.9,
    shots: 111,
    dribbles: 12,
    rating: 7.5,
  },
  {
    name: 'Kylian Mbappé',
    aliases: ['mbappe', 'mbappé', 'kylian mbappe', 'kylian mbappé'],
    team: 'Paris Saint-Germain',
    league: 'Ligue 1',
    position: 'Attacker',
    appearances: 29,
    minutes: 2287,
    goals: 27,
    assists: 7,
    xg: 24.6,
    xa: 6.8,
    shots: 121,
    dribbles: 79,
    rating: 7.9,
  },
  {
    name: 'Lionel Messi',
    aliases: ['messi', 'lionel messi', 'leo messi'],
    team: 'Inter Miami',
    league: 'MLS',
    position: 'Attacker',
    appearances: 19,
    minutes: 1546,
    goals: 20,
    assists: 9,
    xg: 14.2,
    xa: 8.1,
    shots: 78,
    dribbles: 65,
    rating: 8.1,
  },
  {
    name: 'Mohamed Salah',
    aliases: ['salah', 'mohamed salah', 'mo salah'],
    team: 'Liverpool',
    league: 'Premier League',
    position: 'Attacker',
    appearances: 32,
    minutes: 2621,
    goals: 18,
    assists: 10,
    xg: 19.7,
    xa: 9.4,
    shots: 98,
    dribbles: 51,
    rating: 7.6,
  },
  {
    name: 'Harry Kane',
    aliases: ['kane', 'harry kane'],
    team: 'Bayern Munich',
    league: 'Bundesliga',
    position: 'Attacker',
    appearances: 32,
    minutes: 2828,
    goals: 36,
    assists: 8,
    xg: 31.2,
    xa: 7.0,
    shots: 132,
    dribbles: 18,
    rating: 7.9,
  },
  {
    name: 'Jude Bellingham',
    aliases: ['bellingham', 'jude bellingham'],
    team: 'Real Madrid',
    league: 'La Liga',
    position: 'Midfielder',
    appearances: 28,
    minutes: 2400,
    goals: 19,
    assists: 6,
    xg: 13.9,
    xa: 5.5,
    shots: 74,
    dribbles: 55,
    rating: 7.9,
  },
  {
    name: 'Kevin De Bruyne',
    aliases: ['de bruyne', 'kevin de bruyne', 'kdb'],
    team: 'Manchester City',
    league: 'Premier League',
    position: 'Midfielder',
    appearances: 18,
    minutes: 1155,
    goals: 4,
    assists: 10,
    xg: 4.6,
    xa: 11.8,
    shots: 33,
    dribbles: 22,
    rating: 7.6,
  },
  {
    name: 'Vinícius Júnior',
    aliases: ['vinicius', 'vinícius', 'vinicius junior', 'vinícius júnior', 'vini'],
    team: 'Real Madrid',
    league: 'La Liga',
    position: 'Attacker',
    appearances: 26,
    minutes: 2019,
    goals: 15,
    assists: 6,
    xg: 14.1,
    xa: 7.2,
    shots: 84,
    dribbles: 98,
    rating: 7.7,
  },
  {
    name: 'Bukayo Saka',
    aliases: ['saka', 'bukayo saka'],
    team: 'Arsenal',
    league: 'Premier League',
    position: 'Attacker',
    appearances: 35,
    minutes: 3009,
    goals: 16,
    assists: 9,
    xg: 13.5,
    xa: 10.1,
    shots: 89,
    dribbles: 61,
    rating: 7.5,
  },
  {
    name: 'Lautaro Martínez',
    aliases: ['lautaro', 'martinez', 'lautaro martinez', 'lautaro martínez'],
    team: 'Inter',
    league: 'Serie A',
    position: 'Attacker',
    appearances: 33,
    minutes: 2721,
    goals: 24,
    assists: 2,
    xg: 21.3,
    xa: 4.4,
    shots: 104,
    dribbles: 25,
    rating: 7.7,
  },
];

function normalize(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .replace(/[^a-z\s]/g, '')
    .trim();
}

// The demo numbers are the 2023/24 season. Strip the alias list and stamp the
// normalized fields the rest of the app expects.
function withMeta(p) {
  const { aliases, ...rest } = p;
  return { ...rest, season: 2023, source: 'demo data' };
}

// Best-effort name match: exact alias, then last-name / substring match.
export function lookupMockPlayer(query) {
  const q = normalize(query);
  if (!q) return null;

  // 1. Exact alias or full-name match.
  for (const p of PLAYERS) {
    const names = [p.name, ...p.aliases].map(normalize);
    if (names.includes(q)) return withMeta(p);
  }

  // 2. Substring either way (handles "erling" or "kylian mbappe jr").
  for (const p of PLAYERS) {
    const names = [p.name, ...p.aliases].map(normalize);
    if (names.some((n) => n.includes(q) || q.includes(n))) {
      return withMeta(p);
    }
  }

  // 3. Last-word (surname) match.
  const surname = q.split(/\s+/).pop();
  for (const p of PLAYERS) {
    const names = [p.name, ...p.aliases].map(normalize);
    if (names.some((n) => n.split(/\s+/).includes(surname))) {
      return withMeta(p);
    }
  }

  return null;
}

// Exposed for the README / help text so users know what the demo covers.
export const mockPlayerNames = PLAYERS.map((p) => p.name);
