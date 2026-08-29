// Node 2 of the brief: "Parse input". Split a free-text query like
// "Haaland vs Mbappe" into the two player names.
//
// With the /compare slash command the two names usually arrive as separate
// options, so this is mostly used by the CLI test mode and as a safety net for
// when someone crams both names into one field ("Haaland vs Mbappe").

// Separators people actually type between two names, longest first so "versus"
// wins over a bare "vs" inside it.
const SEPARATORS = [
  /\s+versus\s+/i,
  /\s+vs\.?\s+/i,
  /\s+v\.?\s+/i,
  /\s+against\s+/i,
  /\s+or\s+/i,
  /\s+and\s+/i,
];

function clean(name) {
  return name
    .replace(/^(compare|who is better[,:]?|who wins[,:]?)\s+/i, '')
    .replace(/[?!.]+$/, '')
    .trim();
}

// Returns { a, b } or null if two distinct names can't be found.
export function parseMatchup(text) {
  if (!text) return null;
  const query = String(text).trim();

  for (const sep of SEPARATORS) {
    if (sep.test(query)) {
      const [rawA, rawB] = query.split(sep);
      const a = clean(rawA || '');
      const b = clean(rawB || '');
      if (a && b) return { a, b };
    }
  }
  return null;
}
