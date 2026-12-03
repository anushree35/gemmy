import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Share, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Page } from '@/components/page';
import { Avatar, Button, GemMedia, H1, H2, IconButton, Kicker, Muted, PhotoCredit, Tag } from '@/components/ui';
import { scoreOf } from '@/lib/ranking';
import { useStore } from '@/lib/store';
import { C, F, MaxWidth, R } from '@/lib/theme';
import type { Media } from '@/lib/types';

const MEDIA_HEIGHT = 380;

export default function GemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gems, ranks, saved, toggleSave, markBeen } = useStore();
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const width = Math.min(winW, MaxWidth);
  const [page, setPage] = useState(0);

  const gem = id ? gems[id] : undefined;
  if (!gem) {
    return (
      <Page>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Muted>That gem doesn’t exist anymore.</Muted>
          <Button label="Back" variant="outline" onPress={() => router.back()} />
        </View>
      </Page>
    );
  }

  const mine = scoreOf(ranks, gem.id);
  const community = gem.communityScore ?? mine;
  const friendsAvg = gem.friends.length
    ? Math.round((gem.friends.reduce((s, f) => s + f.score, 0) / gem.friends.length) * 10) / 10
    : undefined;
  const isSaved = saved.includes(gem.id);

  const openDirections = () => {
    const q = encodeURIComponent([gem.name, gem.area, gem.city, gem.region ?? gem.country].filter(Boolean).join(', '));
    const url = Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
    Linking.openURL(url);
  };

  const share = () => {
    const score = mine ?? community;
    Share.share({
      message: `${gem.name} (${gem.city || gem.region || gem.country})${score ? ` — ${score.toFixed(1)} on gemmy` : ''}. Hidden gem, go.`,
    });
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: MEDIA_HEIGHT }}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
            onScroll={Platform.OS === 'web' ? (e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width)) : undefined}
            scrollEventThrottle={64}>
            {gem.media.map((m, i) => (
              <View key={i} style={{ width, height: MEDIA_HEIGHT }}>
                {m.kind === 'video' ? <VideoSlide media={m} active={page === i} /> : <GemMedia media={m} />}
              </View>
            ))}
          </ScrollView>

          <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
            <IconButton icon="chevron-left" label="Back" translucent onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <IconButton icon="share" label="Share" translucent onPress={share} />
              <IconButton
                icon="bookmark"
                label={isSaved ? 'Remove from saved' : 'Save gem'}
                translucent
                color={isSaved ? C.pink : C.text}
                onPress={() => toggleSave(gem.id)}
              />
            </View>
          </View>

          {(() => {
            const m = gem.media[page];
            return m?.kind === 'photo' && m.credit ? <PhotoCredit credit={m.credit} style={{ position: 'absolute', left: 16, bottom: gem.media.length > 1 ? 34 : 14, maxWidth: '80%' }} /> : null;
          })()}

          {gem.media.length > 1 ? (
            <View pointerEvents="none" style={{ position: 'absolute', bottom: 16, alignSelf: 'center', flexDirection: 'row', gap: 5 }}>
              {gem.media.map((_, i) => (
                <View key={i} style={{ width: i === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? C.text : 'rgba(245,240,255,0.45)' }} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={{ padding: 16, gap: 18 }}>
          <View style={{ gap: 6 }}>
            <Kicker color={C.sun}>{[gem.area, gem.city, gem.region ?? gem.country].filter(Boolean).join(' · ')}</Kicker>
            <H1>{gem.name}</H1>
            <Muted>{gem.category}</Muted>
            {gem.wikiTitle ? (
              <Pressable onPress={() => router.push({ pathname: '/sight', params: { title: gem.wikiTitle!, place: gem.city || gem.region || '', country: gem.country } })} accessibilityRole="link">
                <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.accent }}>About this place ↗</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stat value={community} label="Gemmy score" strong />
            {mine !== undefined ? <Stat value={mine} label="Your score" /> : <Stat value={friendsAvg} label="Friends' avg" />}
            <Stat value={gem.friends.length} label={gem.friends.length === 1 ? 'Friend went' : 'Friends went'} integer />
          </View>

          {gem.tags.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {gem.tags.map((t) => (
                <Tag key={t} label={t} />
              ))}
            </View>
          ) : null}

          {gem.tip ? (
            <View style={{ padding: 14, borderRadius: R.md, backgroundColor: C.surface, gap: 6 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 12, letterSpacing: 0.6, color: C.pink }}>{gem.createdByMe ? 'YOUR TIP' : 'TIP FROM SOMEONE WHO WENT'}</Text>
              <Text style={{ fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.textSoft }}>{gem.tip}</Text>
            </View>
          ) : null}

          {gem.friends.length ? (
            <View style={{ gap: 12 }}>
              <H2 style={{ fontSize: 26 }}>Friends who went</H2>
              {gem.friends.map((f) => (
                <View key={f.name} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                  <Avatar name={f.name} color={f.color} size={36} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontFamily: F.body, fontSize: 14, color: C.muted }}>
                      <Text style={{ fontFamily: F.semibold, color: C.text }}>{f.name}</Text> {f.rankText} · {f.score.toFixed(1)}
                    </Text>
                    {f.quote ? <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.textSoft }}>“{f.quote}”</Text> : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {gem.pairWith ? (
            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(`https://www.getyourguide.com/s/?q=${encodeURIComponent(gem.pairWith!.bookQuery)}`)}
              accessibilityRole="link"
              style={({ pressed }) => [
                { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
                pressed && { opacity: 0.8 },
              ]}>
              <View style={{ width: 52, height: 52, borderRadius: 12, overflow: 'hidden' }}>
                <GemMedia media={{ kind: 'scene', scene: 'nightlights' }} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 11, letterSpacing: 0.6, color: C.muted }}>PAIR IT WITH · {gem.pairWith.distance.toUpperCase()}</Text>
                <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.text }}>{gem.pairWith.name}</Text>
              </View>
              <View style={{ height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: C.accent, justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.accent }}>Book</Text>
              </View>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: '#2A2238', flexDirection: 'row', gap: 10 }}>
        <Button label="Directions" icon="navigation" variant="outline" onPress={openDirections} style={{ flex: 1 }} />
        <Button
          label={mine !== undefined ? `Re-rank · ${mine.toFixed(1)}` : "I've been · Rank it"}
          onPress={() => {
            markBeen(gem.id);
            router.push(`/rank/${gem.id}`);
          }}
          style={{ flex: 1.4 }}
        />
      </View>
    </Page>
  );
}

function Stat({ value, label, strong, integer }: { value?: number; label: string; strong?: boolean; integer?: boolean }) {
  return (
    <View style={{ flex: 1, padding: 12, borderRadius: 18, gap: 2, backgroundColor: strong ? C.accent : C.surface, borderWidth: strong ? 0 : 1, borderColor: C.line }}>
      <Text style={{ fontFamily: F.display, fontSize: 28, letterSpacing: -0.5, color: strong ? C.onAccent : C.text }}>
        {value === undefined ? '—' : integer ? String(value) : value.toFixed(1)}
      </Text>
      <Text style={{ fontFamily: strong ? F.semibold : F.body, fontSize: 12, color: strong ? C.onAccent : C.muted }}>{label}</Text>
    </View>
  );
}

function VideoSlide({ media, active }: { media: Extract<Media, { kind: 'video' }>; active: boolean }) {
  const player = useVideoPlayer(media.uri, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (active) player.play();
    else player.pause();
  }, [active, player]);
  return <VideoView player={player} style={{ flex: 1 }} contentFit="cover" nativeControls={false} />;
}
