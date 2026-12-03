import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Page } from '@/components/page';
import { PlaceCard } from '@/components/place-card';
import { Icon, IconButton, Kicker, Muted } from '@/components/ui';
import { DESTINATIONS, findDestination, norm, placeId, townPlace, townsIn } from '@/lib/places';
import { useStore } from '@/lib/store';
import { C, F, R } from '@/lib/theme';
import type { Place } from '@/lib/types';
import { searchPlaces, type PlaceHit } from '@/lib/wiki';

/** "Where to?" — type any city, state or country, or pick a popular destination. */
export default function Where() {
  const insets = useSafeAreaInsets();
  const { gems, place: current, setPlace } = useStore();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<{ q: string; list: PlaceHit[] }>({ q: '', list: [] });
  const [error, setError] = useState<string | null>(null);

  const q = query.trim();

  // Ask Wikipedia for matching places a moment after typing stops.
  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      searchPlaces(q, ctrl.signal)
        .then((list) => {
          setHits({ q, list });
          setError(null);
        })
        .catch(() => !ctrl.signal.aborted && setError('Can’t search places right now. Check your connection.'));
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const curated = useMemo(
    () => (q ? DESTINATIONS.filter((d) => [d.name, d.country, ...(d.aliases ?? [])].some((n) => norm(n).includes(norm(q)))) : []),
    [q],
  );
  const live = hits.q === q ? hits.list.filter((h) => !curated.some((d) => norm(d.name) === norm(h.title))) : [];
  const searching = q.length >= 2 && hits.q !== q && !error;

  // Towns in your home region that already have gems, as quick picks.
  const home = DESTINATIONS.find((d) => d.id === 'connecticut');
  const towns = home ? townsIn(Object.values(gems), home).slice(0, 8) : [];

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const go = (p: Place) => {
    setPlace(p);
    close();
  };

  const pickHit = (h: PlaceHit) => {
    const known = findDestination(h.title) ?? findDestination(h.title.split(',')[0]);
    if (known) return go(known);
    const [name, ...rest] = h.title.split(',').map((s) => s.trim());
    go({
      id: placeId(h.title),
      name,
      // "Consolidated city-parish in Louisiana, United States" → "Louisiana, United States".
      country: rest.join(', ') || h.description?.match(/\b(?:in|of)\s+(?:the\s+)?([A-Z].*)$/)?.[1]?.replace(/United States( of America)?/, 'USA') || undefined,
      kind: /state|province|country|region|island/i.test(h.description ?? '') ? 'region' : 'city',
      lat: h.lat,
      lon: h.lon,
      wikiTitle: h.title,
    });
  };

  return (
    <Page>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 20 : insets.top + 12, paddingBottom: 60, gap: 22 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Kicker color={C.muted}>Plan your next adventure</Kicker>
            <IconButton icon="x" label="Close" onPress={close} />
          </View>

          <Text style={{ fontFamily: F.serif, fontSize: 52, lineHeight: 54, color: C.text, marginTop: -8 }}>
            Where <Text style={{ fontFamily: F.serifItalic, color: C.pink }}>to?</Text>
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 56, paddingHorizontal: 16, borderRadius: R.pill, backgroundColor: C.surface, borderWidth: 1, borderColor: q ? C.accent : C.line }}>
            <Icon name="search" size={18} color={C.muted} />
            <TextInput
              autoFocus
              value={query}
              onChangeText={setQuery}
              placeholder="Any city, state or country"
              placeholderTextColor={C.faint}
              accessibilityLabel="Search places"
              returnKeyType="search"
              onSubmitEditing={() => (curated[0] ? go(curated[0]) : live[0] ? pickHit(live[0]) : undefined)}
              autoCorrect={false}
              style={{ flex: 1, fontFamily: F.medium, fontSize: 16, color: C.text }}
            />
            {searching ? <ActivityIndicator color={C.muted} size="small" /> : null}
            {q ? <IconButton icon="x" label="Clear" size={32} onPress={() => setQuery('')} /> : null}
          </View>

          {q ? (
            <View style={{ gap: 4 }}>
              {curated.map((d) => (
                <ResultRow key={d.id} title={d.name} subtitle={d.tagline ?? d.country} thumb={d.image} badge="Popular" onPress={() => go(d)} />
              ))}
              {live.map((h) => (
                <ResultRow key={h.title} title={h.title} subtitle={h.description} thumb={h.thumb} onPress={() => pickHit(h)} />
              ))}
              {error ? <Muted style={{ paddingVertical: 12 }}>{error}</Muted> : null}
              {!searching && !error && q.length >= 2 && curated.length + live.length === 0 ? (
                <Muted style={{ paddingVertical: 12 }}>No places called “{q}”. Try a city or country name.</Muted>
              ) : null}
            </View>
          ) : (
            <>
              {towns.length > 0 && home ? (
                <View style={{ gap: 12 }}>
                  <Kicker color={C.muted}>Around Connecticut</Kicker>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {[home.name, ...towns].map((t) => (
                      <Pressable
                        key={t}
                        onPress={() => go(t === home.name ? home : townPlace(t, home))}
                        accessibilityRole="button"
                        style={({ pressed }) => [{ height: 38, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1, borderColor: norm(current.name) === norm(t) ? C.accent : C.line, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', gap: 6 }, pressed && { opacity: 0.8 }]}>
                        <Icon name="map-pin" size={13} color={C.sun} />
                        <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.text }}>{t}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={{ gap: 12 }}>
                <Kicker color={C.muted}>Popular destinations</Kicker>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
                  {DESTINATIONS.map((d) => (
                    <PlaceCard key={d.id} place={d} width="48.5%" height={190} onPress={() => go(d)} />
                  ))}
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}

function ResultRow({ title, subtitle, thumb, badge, onPress }: { title: string; subtitle?: string; thumb?: string; badge?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }, pressed && { opacity: 0.7 }]}>
      <View style={{ width: 52, height: 52, borderRadius: 14, overflow: 'hidden', backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
        {thumb ? <Image source={{ uri: thumb }} style={{ width: 52, height: 52 }} contentFit="cover" /> : <Icon name="map-pin" size={20} color={C.muted} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.semibold, fontSize: 16, color: C.text }}>
            {title}
          </Text>
          {badge ? (
            <View style={{ paddingHorizontal: 7, height: 20, borderRadius: 10, backgroundColor: C.surface3, justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 10, letterSpacing: 0.5, color: C.accent }}>{badge.toUpperCase()}</Text>
            </View>
          ) : null}
        </View>
        {subtitle ? (
          <Muted numberOfLines={1} style={{ fontSize: 13 }}>
            {subtitle}
          </Muted>
        ) : null}
      </View>
      <Icon name="arrow-up-right" size={18} color={C.faint} />
    </Pressable>
  );
}
