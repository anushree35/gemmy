import { useEffect, useState } from 'react';

import type { Credit, Place } from './types';
import { placeInfo, sightsNear, type Sight } from './wiki';

export type PlaceLive = {
  /** Still asking Wikipedia. */
  loading: boolean;
  image?: string;
  credit?: Credit;
  description?: string;
  sights: Sight[];
  failed?: boolean;
};

// Kept for the whole app session so switching back to a place is instant.
const cache = new Map<string, PlaceLive>();

/** Cover photo and famous sights for a place, from Wikipedia. Regions (like a whole state) skip sights. */
export function usePlaceLive(place: Place): PlaceLive {
  const [, bump] = useState(0);
  const hit = cache.get(place.id);

  useEffect(() => {
    if (cache.has(place.id)) return;
    let alive = true;
    cache.set(place.id, { loading: true, sights: [] });

    (async () => {
      let { lat, lon, image, credit } = place;
      let description: string | undefined;
      // Places picked from search (or towns) need a lookup for their photo and location.
      if (!image || lat === undefined) {
        const title = place.wikiTitle ?? (place.country ? `${place.name}, ${place.country}` : place.name);
        let info = await placeInfo(title).catch(() => null);
        if (!info?.lat && title !== place.name) info = await placeInfo(place.name).catch(() => null);
        if (info) {
          lat ??= info.lat;
          lon ??= info.lon;
          image ??= info.image;
          credit ??= info.credit;
          description = info.description;
        }
      }
      const sights = place.kind === 'city' && lat !== undefined && lon !== undefined ? await sightsNear(lat, lon, place.wikiTitle ?? place.name).catch(() => null) : [];
      cache.set(place.id, { loading: false, image, credit, description, sights: sights ?? [], failed: sights === null });
      if (alive) bump((n) => n + 1);
    })();

    return () => {
      alive = false;
      // Let a later visit retry if we left before it finished.
      if (cache.get(place.id)?.loading) cache.delete(place.id);
    };
  }, [place]);

  return hit ?? { loading: true, sights: [] };
}
