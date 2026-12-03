export type SceneKey =
  | 'sunset'
  | 'coast'
  | 'pastry'
  | 'nightlights'
  | 'garden'
  | 'tram'
  | 'river'
  | 'market';

export type Media =
  | { kind: 'scene'; scene: SceneKey }
  | { kind: 'photo'; uri: string; mimeType?: string; credit?: Credit }
  | { kind: 'video'; uri: string; durationMs?: number; mimeType?: string };

/** Who took a photo we didn't (e.g. Wikimedia Commons), shown under it. */
export type Credit = { text: string; url?: string };

export type FriendTake = {
  /** Profile id when it comes from the backend. */
  userId?: string;
  name: string;
  color: string;
  /** e.g. "ranked it #1 of her Lisbon gems" */
  rankText: string;
  score: number;
  quote?: string;
};

export type Gem = {
  id: string;
  name: string;
  area: string;
  city: string;
  /** State, province or wider area, e.g. "Connecticut". */
  region?: string;
  country: string;
  category: string;
  tags: string[];
  tip?: string;
  media: Media[];
  /** Average score from the whole community (seeded gems only, for now). */
  communityScore?: number;
  friends: FriendTake[];
  pairWith?: { name: string; distance: string; bookQuery: string };
  createdByMe?: boolean;
  /** Set when the gem started as a famous sight from Wikipedia. */
  wikiTitle?: string;
  createdAt: number;
};

export type Sentiment = 'loved' | 'fine' | 'disliked';

/** Each bucket is ordered best → worst. */
export type RankState = Record<Sentiment, string[]>;

/** Somewhere you can explore: a curated destination or any place picked from search. */
export type Place = {
  id: string;
  name: string;
  /** Country, or the state for towns. */
  country?: string;
  kind: 'city' | 'region';
  tagline?: string;
  image?: string;
  credit?: Credit;
  lat?: number;
  lon?: number;
  /** Other names gems might use for this place, e.g. "NYC", "Brooklyn". */
  aliases?: string[];
  /** Wikipedia article, for places picked from search. */
  wikiTitle?: string;
};
