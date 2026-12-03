import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Page } from '@/components/page';
import { Button, H1, IconButton, Kicker, Muted, PhotoCredit } from '@/components/ui';
import { findDestination } from '@/lib/places';
import { scoreOf } from '@/lib/ranking';
import { useStore } from '@/lib/store';
import { C, F, R } from '@/lib/theme';
import type { Gem } from '@/lib/types';
import { sightDetail, type SightDetail } from '@/lib/wiki';

/** "Buddhist temple in Kyoto, Japan" → "Buddhist temple". */
const categoryFrom = (d?: string) => {
  const c = (d ?? '').replace(/\s+(in|of|at|on|near)\s+.*$/i, '').trim();
  return c ? (c.charAt(0).toUpperCase() + c.slice(1)).slice(0, 32) : 'Sight';
};

/** A famous sight from Wikipedia. Save it or rank it, and it becomes a gem everyone can see. */
export default function SightPage() {
  const { title, place, country } = useLocalSearchParams<{ title: string; place?: string; country?: string }>();
  const insets = useSafeAreaInsets();
  const { gems, ranks, saved, addGem, toggleSave, markBeen } = useStore();
  const [data, setData] = useState<{ title: string; detail?: SightDetail; error?: boolean }>({ title: '' });

  useEffect(() => {
    if (!title) return;
    let alive = true;
    sightDetail(title)
      .then((detail) => alive && setData({ title, detail }))
      .catch(() => alive && setData({ title, error: true }));
    return () => {
      alive = false;
    };
  }, [title]);

  const d = data.title === title ? data.detail : undefined;
  const failed = data.title === title && data.error;
  const id = d ? `wiki-${d.pageId}` : '';
  const existing = id ? gems[id] : undefined;
  const mine = id ? scoreOf(ranks, id) : undefined;
  const isSaved = !!id && saved.includes(id);

  /** Turn the sight into a gem (once), so it can be saved, ranked and synced like any other. */
  const ensureGem = (queue: boolean): string => {
    if (!d) return '';
    if (existing) return id;
    const dest = place ? findDestination(place) : undefined;
    const isRegion = dest?.kind === 'region';
    const gem: Gem = {
      id,
      name: d.title,
      area: '',
      city: place && !isRegion ? place : '',
      region: isRegion ? place : findDestination(country ?? '')?.kind === 'region' ? country : undefined,
      country: (isRegion ? dest?.country : country) || '',
      category: categoryFrom(d.description),
      tags: ['Famous sight'],
      media: d.image ? [{ kind: 'photo', uri: d.image, credit: d.credit }] : [],
      friends: [],
      createdByMe: true,
      wikiTitle: d.title,
      createdAt: Date.now(),
    };
    addGem(gem, { queue });
    return id;
  };

  const directions = () => {
    if (!d) return;
    const q = d.lat ? `${d.lat},${d.lon}` : encodeURIComponent(`${d.title} ${place ?? ''}`);
    Linking.openURL(Platform.OS === 'ios' ? `https://maps.apple.com/?q=${encodeURIComponent(d.title)}&ll=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`);
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
        <View style={{ height: 440, backgroundColor: C.surface2 }}>
          {d?.image ? <Image source={{ uri: d.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} /> : null}
          <LinearGradient colors={['rgba(10,6,16,0.45)', 'rgba(10,6,16,0)', 'rgba(17,13,24,1)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
          {!d && !failed ? <ActivityIndicator color={C.text} style={{ position: 'absolute', top: '45%', alignSelf: 'center' }} /> : null}
          <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
            <IconButton icon="chevron-left" label="Back" translucent onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            {d ? (
              <IconButton
                icon="bookmark"
                label={isSaved ? 'Remove from saved' : 'Save'}
                translucent
                color={isSaved ? C.pink : C.text}
                onPress={() => toggleSave(ensureGem(false))}
              />
            ) : null}
          </View>
          <View style={{ position: 'absolute', left: 20, right: 20, bottom: 8, gap: 6 }}>
            {place ? <Kicker color={C.sun}>{[place, country].filter(Boolean).join(' · ')}</Kicker> : null}
            <H1 style={{ fontSize: 46, lineHeight: 46 }}>{d?.title ?? title}</H1>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 10, gap: 16 }}>
          {d?.image ? <PhotoCredit credit={d.credit} /> : null}
          {failed ? <Muted>Couldn’t load this sight. Check your connection and try again.</Muted> : null}
          {d?.description ? (
            <Text style={{ fontFamily: F.serifItalic, fontSize: 22, lineHeight: 27, color: C.cream }}>
              {d.description.charAt(0).toUpperCase() + d.description.slice(1)}
            </Text>
          ) : null}
          {d?.extract ? <Text style={{ fontFamily: F.body, fontSize: 16, lineHeight: 24, color: C.textSoft }}>{d.extract}</Text> : null}
          {d ? (
            <Pressable onPress={() => WebBrowser.openBrowserAsync(d.url)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.accent }}>Read more on Wikipedia ↗</Text>
            </Pressable>
          ) : null}
          {d ? (
            <View style={{ padding: 14, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, gap: 4 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 12, letterSpacing: 0.6, color: C.pink }}>BEEN HERE?</Text>
              <Text style={{ fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.textSoft }}>
                Rank it against the other places you’ve been. It’ll show up as a gem in {place || 'this place'} for everyone exploring.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {d ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: '#2A2238', flexDirection: 'row', gap: 10 }}>
          <Button label="Directions" icon="navigation" variant="outline" onPress={directions} style={{ flex: 1 }} />
          <Button
            label={mine !== undefined ? `Ranked · ${mine.toFixed(1)}` : "I've been · Rank it"}
            onPress={() => {
              const gemId = ensureGem(true);
              if (mine !== undefined) return router.push(`/gem/${gemId}`);
              markBeen(gemId);
              router.push(`/rank/${gemId}`);
            }}
            style={{ flex: 1.4 }}
          />
        </View>
      ) : null}
    </Page>
  );
}
