import { DESTINATIONS } from './destinations';
import type { Gem, Place } from './types';

export { DESTINATIONS };

export const DEFAULT_PLACE: Place = DESTINATIONS.find((d) => d.id === 'connecticut') ?? DESTINATIONS[0];

/** Lowercase, no accents, so "Montréal" matches "Montreal". */
export const norm = (s?: string) =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();

export const placeId = (name: string) => norm(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Is this gem in the place you're exploring? Matches the town, the state/region or the neighborhood. */
export function inPlace(gem: Gem, place: Place): boolean {
  const names = [place.name, ...(place.aliases ?? [])].map(norm);
  return [gem.city, gem.region, gem.area].some((x) => !!x && names.includes(norm(x)));
}

/** A curated destination with this name (or alias), if there is one. */
export function findDestination(name: string): Place | undefined {
  const n = norm(name);
  return DESTINATIONS.find((d) => norm(d.name) === n || d.aliases?.some((a) => norm(a) === n));
}

/** Towns inside a region that have gems, busiest first (e.g. New Haven, Mystic… in Connecticut). */
export function townsIn(gems: Gem[], place: Place): string[] {
  if (place.kind !== 'region') return [];
  const counts = new Map<string, number>();
  for (const g of gems) if (norm(g.region) === norm(place.name) && g.city) counts.set(g.city, (counts.get(g.city) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/** A town inside a curated region becomes its own place; its cover is its best gem's photo. */
export function townPlace(town: string, region: Place): Place {
  return { id: placeId(`${town}-${region.name}`), name: town, country: region.name, kind: 'city' };
}
