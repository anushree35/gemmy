import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Arrival } from '@/components/arrival';
import { GemRow } from '@/components/gem-row';
import { TabScroll } from '@/components/page';
import { PlaceCard } from '@/components/place-card';
import { Avatar, Button, Chip, GemMedia, H2, Icon, IconButton, Kicker, Muted, PhotoCredit, ScoreChip, Wordmark } from '@/components/ui';
import { DESTINATIONS, inPlace, townPlace, townsIn } from '@/lib/places';
import { scoreOf } from '@/lib/ranking';
import { useStore } from '@/lib/store';
import { C, F, R } from '@/lib/theme';
import type { Credit, Gem, Media } from '@/lib/types';
import { usePlaceLive } from '@/lib/use-place-live';
import type { Sight } from '@/lib/wiki';

const firstPhoto = (g?: Gem) => g?.media.find((m): m is Extract<Media, { kind: 'photo' }> => m.kind === 'photo');

export default function Discover() {
  const { gems, ranks, place, setPlace, arrivals } = useStore();
  const live = usePlaceLive(place);
  const [filter, setFilter] = useState('For you');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  // The arrival plays once for each new place you pick.
  const [seenArrival, setSeenArrival] = useState(arrivals);
  const finishArrival = useCallback(() => setSeenArrival(arrivals), [arrivals]);

  const scoreFor = (g: Gem) => g.communityScore ?? scoreOf(ranks, g.id);
  const all = Object.values(gems);
  const here = all.filter((g) => inPlace(g, place)).sort((a, b) => (scoreFor(b) ?? 0) - (scoreFor(a) ?? 0));

  // Filter chips come from what this place's gems are actually tagged with.
  const filters = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of here) for (const t of g.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    const top = [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t);
    return ['For you', ...(here.some((g) => g.friends.length) ? ['Friends'] : []), ...top];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gems, place]);
  const activeFilter = filters.includes(filter) ? filter : 'For you';

  const q = query.trim().toLowerCase();
  const list = here.filter((g) => {
    if (q && !`${g.name} ${g.area} ${g.city} ${g.category} ${g.tags.join(' ')}`.toLowerCase().includes(q)) return false;
    if (activeFilter === 'Friends') return g.friends.length > 0;
    if (activeFilter === 'For you') return true;
    return g.tags.includes(activeFilter);
  });

  const top = list.slice(0, 5);
  const rest = list.slice(5);
  const friendsRow = activeFilter === 'For you' && !q ? rest.filter((g) => g.friends.length > 0) : [];
  const more = rest.filter((g) => !friendsRow.includes(g));
  const towns = townsIn(all, place);
  const parent = place.kind === 'city' ? DESTINATIONS.find((d) => d.kind === 'region' && d.name === place.country) : undefined;

  const coverPhoto = firstPhoto(here[0]);
  const cover = place.image ?? live.image ?? coverPhoto?.uri;
  const credit = place.image ? place.credit : live.image ? live.credit : coverPhoto?.credit;
  const friendCount = new Set(here.flatMap((g) => g.friends.map((f) => f.name))).size;
  const sights = live.sights.filter((s) => !gems[`wiki-${s.pageId}`]);

  return (
    <>
      <TabScroll keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Wordmark />
          <IconButton
            icon={searching ? 'x' : 'search'}
            label={searching ? 'Close search' : `Search gems in ${place.name}`}
            onPress={() => {
              setSearching(!searching);
              setQuery('');
            }}
          />
        </View>

        <Pressable
          onPress={() => router.push('/where')}
          accessibilityRole="button"
          accessibilityLabel={`Exploring ${place.name}. Change place`}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingLeft: 16, paddingRight: 8, borderRadius: R.pill, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line }, pressed && { opacity: 0.85 }]}>
          <Icon name="navigation" size={16} color={C.sun} />
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.text }}>
            {place.name}
            {place.country ? <Text style={{ color: C.muted, fontFamily: F.medium }}>{`  ·  ${place.country}`}</Text> : null}
          </Text>
          <View style={{ height: 36, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.onAccent }}>Where to?</Text>
          </View>
        </Pressable>

        {searching ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.accent }}>
            <Icon name="search" size={18} color={C.muted} />
            <TextInput
              autoFocus
              value={query}
              onChangeText={setQuery}
              placeholder={`Search gems in ${place.name}`}
              placeholderTextColor={C.faint}
              accessibilityLabel="Search gems"
              style={{ flex: 1, fontFamily: F.medium, fontSize: 15, color: C.text }}
            />
          </View>
        ) : (
          <Cover
            name={place.name}
            country={place.country}
            tagline={place.tagline ?? live.description}
            image={cover}
            loading={!cover && live.loading}
            credit={credit}
            stats={[here.length ? `${here.length} gem${here.length === 1 ? '' : 's'}` : null, friendCount ? `${friendCount} friend${friendCount === 1 ? '' : 's'} ranking` : null, sights.length ? `${sights.length} famous sights` : null].filter(Boolean).join('  ·  ')}
          />
        )}

        {parent || towns.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
            {parent ? <Chip label={`← All of ${parent.name}`} onPress={() => setPlace(parent)} /> : null}
            {towns.map((t) => (
              <Chip key={t} label={t} onPress={() => setPlace(townPlace(t, place))} />
            ))}
          </ScrollView>
        ) : null}

        {here.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
            {filters.map((f) => (
              <Chip key={f} label={f} on={activeFilter === f} onPress={() => setFilter(f)} />
            ))}
          </ScrollView>
        ) : null}

        {top.length > 0 ? (
          <View style={{ gap: 14 }}>
            <SectionTitle kicker={q ? 'Results' : 'Ranked by people like you'} title={q ? `Gems matching “${query.trim()}”` : `The best of ${place.name}`} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={262} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
              {top.map((g, i) => (
                <TopCard key={g.id} gem={g} rank={i + 1} score={scoreFor(g)} />
              ))}
            </ScrollView>
          </View>
        ) : q ? (
          <View style={{ paddingVertical: 32, alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.text }}>No gems match that yet</Text>
            <Muted>Try another word, or drop one yourself.</Muted>
          </View>
        ) : !live.loading ? (
          <FirstGem place={place.name} hasSights={sights.length > 0} />
        ) : null}

        {friendsRow.length > 0 ? (
          <View style={{ gap: 12 }}>
            <SectionTitle kicker="Your people" title="Friends are ranking" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
              {friendsRow.map((g) => (
                <SmallCard key={g.id} gem={g} score={scoreFor(g)} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {!q && (sights.length > 0 || (live.loading && place.kind === 'city')) ? (
          <View style={{ gap: 12 }}>
            <SectionTitle kicker="Been to any? Rank them" title="Famous sights" />
            {sights.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
                {sights.map((s) => (
                  <SightCard key={s.pageId} sight={s} place={place.name} country={place.country} />
                ))}
              </ScrollView>
            ) : (
              <View style={{ height: 120, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color={C.muted} />
              </View>
            )}
            <Muted style={{ fontSize: 11 }}>Sights and photos from Wikipedia and Wikimedia Commons.</Muted>
          </View>
        ) : null}

        {more.length > 0 ? (
          <View style={{ gap: 8 }}>
            <SectionTitle kicker="Keep going" title="More to explore" />
            {more.map((g) => (
              <GemRow key={g.id} gem={g} right={<ScoreChip score={scoreFor(g)} size="sm" />} />
            ))}
          </View>
        ) : null}

        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <SectionTitle kicker="Your next trip" title="Where next?" />
            <Pressable onPress={() => router.push('/where')} accessibilityRole="button" hitSlop={8}>
              <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.accent }}>See all</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} style={{ marginHorizontal: -16 }}>
            {DESTINATIONS.filter((d) => d.id !== place.id).map((d) => (
              <PlaceCard key={d.id} place={d} onPress={() => setPlace(d)} />
            ))}
          </ScrollView>
        </View>
      </TabScroll>

      {arrivals !== seenArrival ? <Arrival key={arrivals} place={place} image={cover} onDone={finishArrival} /> : null}
    </>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <View style={{ gap: 2, flexShrink: 1 }}>
      <Kicker color={C.sun}>{kicker}</Kicker>
      <H2>{title}</H2>
    </View>
  );
}

/** The big postcard at the top: "Explore Connecticut!" over the place's photo. */
function Cover({ name, country, tagline, image, loading, credit, stats }: { name: string; country?: string; tagline?: string; image?: string; loading: boolean; credit?: Credit; stats: string }) {
  return (
    <View style={{ height: 400, borderRadius: 28, overflow: 'hidden', backgroundColor: C.surface2 }}>
      {image ? (
        <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      ) : (
        <LinearGradient colors={['#3B2550', '#7A3E6A', '#E58FB4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      )}
      <LinearGradient colors={['rgba(10,6,16,0.35)', 'rgba(10,6,16,0)', 'rgba(10,6,16,0.9)']} locations={[0, 0.3, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {loading ? <ActivityIndicator color={C.text} style={{ position: 'absolute', top: 18, right: 18 }} /> : null}
      <View style={{ position: 'absolute', top: 16, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <Stamp label={country?.split(',').pop()?.trim() || 'Explore'} />
        <PhotoCredit credit={credit} style={{ flexShrink: 1, marginTop: 6 }} />
      </View>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 18, gap: 4 }}>
        <Text style={{ fontFamily: F.serifItalic, fontSize: 30, lineHeight: 32, color: C.cream }}>Explore</Text>
        <Text adjustsFontSizeToFit numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 60, lineHeight: 58, letterSpacing: -0.8, color: C.text }}>
          {name}
          <Text style={{ color: C.pink }}>!</Text>
        </Text>
        {tagline ? (
          <Text numberOfLines={2} style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: C.textSoft }}>
            {tagline.charAt(0).toUpperCase() + tagline.slice(1)}
          </Text>
        ) : null}
        {stats ? <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.cream, marginTop: 6 }}>{stats}</Text> : null}
      </View>
    </View>
  );
}

/** A little passport stamp. */
function Stamp({ label }: { label: string }) {
  return (
    <View style={{ paddingHorizontal: 10, height: 28, borderRadius: 6, borderWidth: 1.5, borderColor: 'rgba(246,235,221,0.85)', borderStyle: 'dashed', justifyContent: 'center', transform: [{ rotate: '-4deg' }], backgroundColor: 'rgba(17,13,24,0.25)' }}>
      <Text numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 11, letterSpacing: 2, color: C.cream, maxWidth: 220 }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

function TopCard({ gem, rank, score }: { gem: Gem; rank: number; score?: number }) {
  const f = gem.friends;
  return (
    <Pressable
      onPress={() => router.push(`/gem/${gem.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`Number ${rank}: ${gem.name}, score ${score?.toFixed(1) ?? 'not rated'}`}
      style={({ pressed }) => [{ width: 250, height: 330, borderRadius: 24, overflow: 'hidden' }, pressed && { opacity: 0.9 }]}>
      <GemMedia media={gem.media[0]} scrim>
        <View style={{ position: 'absolute', top: 12, left: 14, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text style={{ fontFamily: F.serif, fontSize: 44, lineHeight: 46, color: C.text, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8 }}>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 26 }}>№</Text>
            {rank}
          </Text>
          <ScoreChip score={score} />
        </View>
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 14, gap: 4 }}>
          <Kicker>{[gem.category, gem.city].filter(Boolean).join(' · ')}</Kicker>
          <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 28, lineHeight: 30, color: C.text }}>
            {gem.name}
          </Text>
          {f.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <View style={{ flexDirection: 'row' }}>
                {f.slice(0, 3).map((p, i) => (
                  <View key={p.name} style={{ marginLeft: i === 0 ? 0 : -8 }}>
                    <Avatar name={p.name} color={p.color} size={22} ring="#1A1022" />
                  </View>
                ))}
              </View>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.body, fontSize: 12, color: C.textSoft }}>
                {f[0].name}
                {f.length > 1 ? ` + ${f.length - 1}` : ''} ranked this
              </Text>
            </View>
          ) : gem.tip ? (
            <Text numberOfLines={2} style={{ fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.textSoft }}>
              {gem.tip}
            </Text>
          ) : null}
        </View>
      </GemMedia>
    </Pressable>
  );
}

function SmallCard({ gem, score }: { gem: Gem; score?: number }) {
  return (
    <Pressable onPress={() => router.push(`/gem/${gem.id}`)} accessibilityRole="button" style={({ pressed }) => [{ width: 168, gap: 8 }, pressed && { opacity: 0.85 }]}>
      <View style={{ height: 140, borderRadius: 18, overflow: 'hidden' }}>
        <GemMedia media={gem.media[0]}>
          <View style={{ position: 'absolute', top: 10, right: 10 }}>
            <ScoreChip score={score} size="sm" />
          </View>
        </GemMedia>
      </View>
      <Text numberOfLines={1} style={{ fontFamily: F.semibold, fontSize: 14, color: C.text }}>
        {gem.name}
      </Text>
      <Muted style={{ fontSize: 12 }}>
        {gem.friends[0].name} {gem.friends[0].rankText.replace(/ of (her|his|their) .*$/, '')}
      </Muted>
    </Pressable>
  );
}

function SightCard({ sight, place, country }: { sight: Sight; place: string; country?: string }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/sight', params: { title: sight.title, place, country: country ?? '' } })}
      accessibilityRole="button"
      accessibilityLabel={`${sight.title}. ${sight.description ?? ''}`}
      style={({ pressed }) => [{ width: 190, gap: 8 }, pressed && { opacity: 0.85 }]}>
      <View style={{ height: 220, borderRadius: 18, overflow: 'hidden', backgroundColor: C.surface2 }}>
        <Image source={{ uri: sight.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={String(sight.pageId)} />
        <View style={{ position: 'absolute', top: 10, right: 10, height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: C.scrim, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="plus" size={13} />
          <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.text }}>Rank</Text>
        </View>
      </View>
      <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 22, lineHeight: 24, color: C.text }}>
        {sight.title}
      </Text>
      {sight.description ? (
        <Muted numberOfLines={1} style={{ fontSize: 12, marginTop: -4 }}>
          {sight.description.charAt(0).toUpperCase() + sight.description.slice(1)}
        </Muted>
      ) : null}
    </Pressable>
  );
}

function FirstGem({ place, hasSights }: { place: string; hasSights: boolean }) {
  return (
    <View style={{ padding: 20, borderRadius: R.xl, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, gap: 10 }}>
      <Kicker color={C.sun}>Uncharted</Kicker>
      <Text style={{ fontFamily: F.serif, fontSize: 30, lineHeight: 32, color: C.text }}>No gems in {place} yet</Text>
      <Muted style={{ lineHeight: 20 }}>
        {hasSights ? 'Been here? Rank a famous sight below, or drop a hidden gem only locals know.' : 'Been here? Drop the first gem: a view, a bakery, a walk worth doing.'}
      </Muted>
      <Button label="Drop a gem" icon="plus" onPress={() => router.push('/add')} />
    </View>
  );
}
