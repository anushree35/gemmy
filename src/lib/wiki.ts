// Live place info from Wikipedia, so every city or destination someone types gets an
// "Explore ___!" page with a real cover photo and famous sights, even before anyone has posted gems there.
// Photos are only used when they're hosted on Wikimedia Commons (freely licensed), never fair-use images.

import type { Credit } from './types';

const API = 'https://en.wikipedia.org/w/api.php';
const REST = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const HEADERS = { 'Api-User-Agent': 'gemmy-app/0.1' };

export type PlaceHit = {
  title: string;
  description?: string;
  thumb?: string;
  lat?: number;
  lon?: number;
};

export type Sight = {
  pageId: number;
  title: string;
  description?: string;
  image: string;
  credit: Credit;
  lat: number;
  lon: number;
  views: number;
};

export type SightDetail = Sight & { extract?: string; url: string };

const isCommons = (src?: string) => !!src && src.includes('/wikipedia/commons/');
const commonsCredit = (file?: string): Credit => ({
  text: 'Photo via Wikimedia Commons',
  url: file ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}` : undefined,
});

async function query(params: Record<string, string>) {
  const url = `${API}?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...params })}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
  return res.json();
}

type Page = {
  pageid: number;
  title: string;
  index?: number;
  description?: string;
  extract?: string;
  thumbnail?: { source: string };
  pageimage?: string;
  coordinates?: { lat: number; lon: number }[];
  pageviews?: Record<string, number | null>;
};

// Search also finds events that happened in a place ("Battle of New Orleans"); keep only places.
const PLACE_WORDS =
  /\b(city|cities|town|village|capital|state|country|nation|province|region|island|islands|archipelago|peninsula|coast|municipality|county|parish|neighbou?rhood|district|borough|section|area|commune|prefecture|metropolis|resort|valley|national park|lake|mountain|desert|emirate|territory|kingdom|republic|principality)\b/i;
const EVENT_WORDS =
  /\b(battle|attack|lynching|massacre|war|riot|shooting|bombing|disaster|hurricane|earthquake|fire|election|murder|crash|flood|pandemic|siege|protest|incident|treaty|uprising|explosion|killings?|terrorist|accident|film|song|album|band|novel|team|club|company)\b/i;
const isPlace = (d?: string) => !!d && PLACE_WORDS.test(d) && !EVENT_WORDS.test(d);

/** Places matching what someone is typing ("kyo" → Kyoto, Kyoto Prefecture…). Only results with a location. */
export async function searchPlaces(text: string, signal?: AbortSignal): Promise<PlaceHit[]> {
  const q = text.trim();
  if (q.length < 2) return [];
  const data = await query({
    generator: 'prefixsearch',
    gpssearch: q,
    gpslimit: '20',
    prop: 'coordinates|description|pageimages',
    piprop: 'thumbnail',
    pithumbsize: '240',
    redirects: '1',
  });
  if (signal?.aborted) return [];
  const pages: Page[] = data.query?.pages ?? [];
  return pages
    .filter((p) => p.coordinates?.length && isPlace(p.description))
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .slice(0, 8)
    .map((p) => ({
      title: p.title,
      description: p.description,
      thumb: isCommons(p.thumbnail?.source) ? p.thumbnail?.source : undefined,
      lat: p.coordinates?.[0].lat,
      lon: p.coordinates?.[0].lon,
    }));
}

/** Cover photo, one-line description and location for a place someone picked. */
export async function placeInfo(title: string): Promise<PlaceHit & { image?: string; credit?: Credit }> {
  const data = await query({
    titles: title,
    prop: 'coordinates|description|pageimages',
    piprop: 'thumbnail|name',
    pithumbsize: '1280',
    redirects: '1',
  });
  const p: Page | undefined = data.query?.pages?.[0];
  if (!p || (p as { missing?: boolean }).missing) return { title };
  const image = isCommons(p.thumbnail?.source) ? p.thumbnail?.source : undefined;
  return {
    title: p.title,
    description: p.description,
    lat: p.coordinates?.[0].lat,
    lon: p.coordinates?.[0].lon,
    image,
    credit: image ? commonsCredit(p.pageimage) : undefined,
  };
}

// Wikipedia articles near a city include stations, schools and offices; keep the things people visit.
// Famous streets, squares and neighborhoods (Bourbon Street, the French Quarter) stay in.
const NOT_A_SIGHT =
  /station|census|municipality|county|constituency|\bward\b|school|college|university|company|corporation|\bbank\b|hospital|embassy|consulate|office|headquarters|metro|subway|railway|rail line|line of|highway|motorway|interstate|interchange|apartment|residential|condominium|demolished|defunct|\bformer\b|parish|diocese|prison|courthouse|\bcourt\b|ministry|government|agency|newspaper|radio|television|\bclub\b|\bteam\b|league|election|airport|terminal|tunnel|office building|skyscraper|neighborhood of|census-designated|unincorporated|electoral|police|fire station|power station|historic district/i;

/** Famous things to see around a place, most-visited Wikipedia articles first, each with a free photo. */
export async function sightsNear(lat: number, lon: number, exclude?: string): Promise<Sight[]> {
  // 1. Up to 200 articles within 10 km, nearest first.
  const near = await query({ list: 'geosearch', gscoord: `${lat}|${lon}`, gsradius: '10000', gslimit: '200', gsnamespace: '0' });
  const ids: number[] = (near.query?.geosearch ?? []).map((g: { pageid: number }) => g.pageid);
  // 2. Photos, descriptions and last month's views, 50 at a time.
  const chunks = Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) => ids.slice(i * 50, i * 50 + 50));
  const results = await Promise.all(
    chunks.map((c) =>
      query({
        pageids: c.join('|'),
        prop: 'coordinates|description|pageimages|pageviews',
        piprop: 'thumbnail|name',
        pithumbsize: '1000',
        pilimit: '50',
        pvipdays: '30',
      }).catch(() => null),
    ),
  );
  const pages: Page[] = results.flatMap((r) => r?.query?.pages ?? []);
  return pages
    .filter((p) => p.title !== exclude && isCommons(p.thumbnail?.source) && p.coordinates?.length)
    .filter((p) => !NOT_A_SIGHT.test(p.description ?? '') && !NOT_A_SIGHT.test(p.title))
    .map((p) => ({
      pageId: p.pageid,
      title: p.title,
      description: p.description,
      image: p.thumbnail!.source,
      credit: commonsCredit(p.pageimage),
      lat: p.coordinates![0].lat,
      lon: p.coordinates![0].lon,
      views: Object.values(p.pageviews ?? {}).reduce<number>((a, v) => a + (v ?? 0), 0),
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 16);
}

/** Everything the sight page shows: photo, a short intro and a link back to Wikipedia. */
export async function sightDetail(title: string): Promise<SightDetail> {
  const res = await fetch(REST + encodeURIComponent(title.replace(/ /g, '_')), { headers: HEADERS });
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`);
  const s = await res.json();
  const src: string | undefined = s.originalimage?.source ?? s.thumbnail?.source;
  // REST gives the original; ask for a phone-sized version of the same Commons file.
  const image = isCommons(src) ? (s.thumbnail?.source ?? src).replace(/\/(\d+)px-/, '/1280px-') : '';
  const file = src ? decodeURIComponent(src.split('/').pop() ?? '') : undefined;
  return {
    pageId: s.pageid,
    title: s.title,
    description: s.description,
    extract: s.extract,
    image,
    credit: commonsCredit(file),
    lat: s.coordinates?.lat ?? 0,
    lon: s.coordinates?.lon ?? 0,
    views: 0,
    url: s.content_urls?.mobile?.page ?? `https://en.m.wikipedia.org/wiki/${encodeURIComponent(title)}`,
  };
}
