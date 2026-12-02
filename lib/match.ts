const ROMAN: Record<string, string> = {
  ii: "2",
  iii: "3",
  iv: "4",
  v: "5",
  vi: "6",
  vii: "7",
  viii: "8",
  ix: "9",
  x: "10",
  xi: "11",
  xii: "12",
};

/**
 * Normalise a title or guess so small spelling differences do not matter:
 * accents, punctuation, "&", articles and a trailing year are all removed.
 */
export function normalizeTitle(input: string): string {
  let s = input.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  s = s.toLowerCase();
  s = s.replace(/&/g, " and ");
  s = s.replace(/['\u2019`]/g, "");
  s = s.replace(/[^a-z0-9\s]/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/^(the|a|an)\s+/, "");
  s = s.replace(/\s+(19|20)\d{2}$/, "").trim();
  s = s
    .split(" ")
    .map((token) => ROMAN[token] ?? token)
    .join(" ");
  return s.trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const cur = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    prev = cur.slice();
  }
  return prev[b.length];
}

/**
 * True when every word of the title can be matched to a distinct guessed word
 * either exactly or with a one-character slip, allowing a single short extra
 * word (a mistyped or misplaced article such as "teh").
 */
function tokenMatch(gTokens: string[], tTokens: string[]): boolean {
  if (tTokens.length === 0) return false;
  const used = new Set<number>();

  for (const target of tTokens) {
    let best = -1;
    let bestDistance = Infinity;
    for (let i = 0; i < gTokens.length; i++) {
      if (used.has(i)) continue;
      const guess = gTokens[i];
      const distance =
        guess === target
          ? 0
          : guess.length <= 4 && target.length <= 4
            ? levenshtein(guess, target)
            : Infinity;
      if (distance <= 1 && distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    if (best === -1) return false;
    used.add(best);
  }

  const leftover = gTokens.filter((_, index) => !used.has(index));
  return leftover.length <= 1 && leftover.every((token) => token.length <= 4);
}

/** Should this typed guess count as the movie title? */
export function isCorrectGuess(guess: string, title: string): boolean {
  const g = normalizeTitle(guess);
  const t = normalizeTitle(title);
  if (!g || !t) return false;
  if (g === t) return true;

  const limit = t.length <= 6 ? 1 : t.length <= 12 ? 2 : 3;
  if (levenshtein(g, t) <= limit) return true;

  // A distinctive fragment of the title, e.g. "dark knight" for
  // "The Dark Knight" or "return of the king" for the full LOTR title.
  if (g.length >= 4 && ` ${t} `.includes(` ${g} `)) return true;

  const gt = g.split(" ");
  const tt = t.split(" ");

  // All guessed words appear somewhere in the title.
  const titleWords = new Set(tt);
  if (gt.length >= 2 && gt.every((token) => titleWords.has(token))) return true;

  // Tolerant word-for-word match (handles "teh dark knight", "dark knigth").
  return tokenMatch(gt, tt);
}