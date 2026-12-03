import type { RankState, Sentiment } from './types';

/**
 * Head-to-head ranking.
 *
 * You first say how you felt (loved / fine / not for me), which picks a score
 * band. Then the new gem is compared against gems already in that band using
 * binary search, so placing it among N gems takes about log2(N) taps.
 * Scores come from position: the top of a band gets the band's max.
 */

export const BANDS: Record<Sentiment, { lo: number; hi: number; label: string; short: string }> = {
  loved: { lo: 6.7, hi: 10, label: 'Loved it', short: 'Loved' },
  fine: { lo: 3.4, hi: 6.6, label: 'It was fine', short: 'Fine' },
  disliked: { lo: 0, hi: 3.3, label: 'Not for me', short: 'Not for me' },
};

export const SENTIMENTS: Sentiment[] = ['loved', 'fine', 'disliked'];

export const emptyRanks = (): RankState => ({ loved: [], fine: [], disliked: [] });

export function bandScore(sentiment: Sentiment, index: number, size: number): number {
  const { lo, hi } = BANDS[sentiment];
  if (size <= 1) return hi;
  // Spread over at least 10 steps so a short list doesn't drop to the band's floor.
  const raw = hi - (index * (hi - lo)) / Math.max(size - 1, 10);
  return Math.round(raw * 10) / 10;
}

export function findRank(ranks: RankState, gemId: string) {
  for (const s of SENTIMENTS) {
    const i = ranks[s].indexOf(gemId);
    if (i !== -1) return { sentiment: s, index: i, size: ranks[s].length };
  }
  return undefined;
}

export function scoreOf(ranks: RankState, gemId: string): number | undefined {
  const r = findRank(ranks, gemId);
  return r ? bandScore(r.sentiment, r.index, r.size) : undefined;
}

/** Every ranked gem, best first, with its score and overall position (1-based). */
export function overall(ranks: RankState) {
  const out: { gemId: string; score: number; position: number; sentiment: Sentiment }[] = [];
  for (const s of SENTIMENTS) {
    ranks[s].forEach((gemId, i) => {
      out.push({ gemId, sentiment: s, score: bandScore(s, i, ranks[s].length), position: 0 });
    });
  }
  out.forEach((r, i) => (r.position = i + 1));
  return out;
}

export function removeGem(ranks: RankState, gemId: string): RankState {
  return {
    loved: ranks.loved.filter((x) => x !== gemId),
    fine: ranks.fine.filter((x) => x !== gemId),
    disliked: ranks.disliked.filter((x) => x !== gemId),
  };
}

export function insertGem(ranks: RankState, gemId: string, sentiment: Sentiment, index: number): RankState {
  const next = removeGem(ranks, gemId);
  const band = next[sentiment].slice();
  band.splice(Math.max(0, Math.min(index, band.length)), 0, gemId);
  return { ...next, [sentiment]: band };
}

// ---- Comparison session (binary insertion) ----

export type Session = {
  gemId: string;
  sentiment: Sentiment;
  /** The band without the gem being ranked. */
  band: string[];
  lo: number;
  hi: number;
  comparisons: number;
};

export function startSession(ranks: RankState, gemId: string, sentiment: Sentiment): Session {
  const band = removeGem(ranks, gemId)[sentiment];
  return { gemId, sentiment, band, lo: 0, hi: band.length, comparisons: 0 };
}

/** The gem to compare against next, or undefined when the position is settled. */
export function opponent(s: Session): string | undefined {
  if (s.lo >= s.hi) return undefined;
  return s.band[Math.floor((s.lo + s.hi) / 2)];
}

export type Answer = 'new' | 'old' | 'tie';

export function answer(s: Session, a: Answer): Session {
  const mid = Math.floor((s.lo + s.hi) / 2);
  const comparisons = s.comparisons + 1;
  if (a === 'new') return { ...s, hi: mid, comparisons };
  if (a === 'old') return { ...s, lo: mid + 1, comparisons };
  // Too close to call: sit right below the opponent.
  return { ...s, lo: mid + 1, hi: mid + 1, comparisons };
}

export function finalIndex(s: Session): number {
  return s.lo;
}

/** Upper bound on taps left, for the progress dots. */
export function estimatedTotal(s: Session): number {
  return s.comparisons + Math.ceil(Math.log2(Math.max(1, s.hi - s.lo) + 1));
}
