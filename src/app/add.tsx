import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Page } from '@/components/page';
import { Button, Chip, GemMedia, Icon, IconButton, Muted } from '@/components/ui';
import { findDestination } from '@/lib/places';
import { newId, useStore } from '@/lib/store';
import { C, F, R } from '@/lib/theme';
import type { Media } from '@/lib/types';

const VIBES = ['Golden hour', 'Free', 'Hidden', 'Date idea', 'With friends', 'Rainy day', 'Worth the hike', 'Food'];
const CATEGORIES = ['Viewpoint', 'Food', 'Hike', 'Activity', 'Nightlife', 'Market', 'Museum', 'Café'];
const MAX_MEDIA = 10;

export default function DropAGem() {
  const insets = useSafeAreaInsets();
  const { addGem, place } = useStore();
  const [media, setMedia] = useState<Media[]>([]);
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  // Start from the place you're exploring: a town fills the city, a state fills "State or country".
  const [city, setCity] = useState(place.kind === 'city' ? place.name : '');
  const [where, setWhere] = useState((place.kind === 'region' ? place.name : place.country) ?? '');
  const [category, setCategory] = useState('Viewpoint');
  const [tags, setTags] = useState<string[]>([]);
  const [tip, setTip] = useState('');

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Photos access needed', 'Allow access to your photos in Settings to add them to a gem.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_MEDIA - media.length,
      quality: 0.8,
      videoMaxDuration: 30,
    });
    if (result.canceled) return;
    const picked: Media[] = result.assets.map((a) =>
      a.type === 'video'
        ? { kind: 'video', uri: a.uri, durationMs: a.duration ?? undefined, mimeType: a.mimeType ?? undefined }
        : { kind: 'photo', uri: a.uri, mimeType: a.mimeType ?? undefined },
    );
    setMedia((m) => [...m, ...picked].slice(0, MAX_MEDIA));
  };

  const canSubmit = name.trim().length > 1 && city.trim().length > 1;

  const submit = () => {
    if (!canSubmit) return;
    const id = newId(name);
    addGem({
      id,
      name: name.trim(),
      area: area.trim() || city.trim(),
      city: city.trim(),
      region: where.trim() || undefined,
      country: findDestination(where)?.kind === 'region' ? (findDestination(where)?.country ?? '') : where.trim(),
      category,
      tags,
      tip: tip.trim() || undefined,
      media: media.length ? media : [{ kind: 'scene', scene: 'sunset' }],
      friends: [],
      createdByMe: true,
      createdAt: Date.now(),
    });
    router.replace(`/rank/${id}`);
  };

  const toggleTag = (t: string) => setTags((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));

  return (
    <Page>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ paddingTop: Platform.OS === 'ios' ? 16 : insets.top + 8, paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton icon="x" label="Close" onPress={() => router.back()} />
          <Text style={{ fontFamily: F.display, fontSize: 22, letterSpacing: -0.4, color: C.text }}>Drop a gem</Text>
          <Text style={{ width: 44, textAlign: 'right', fontFamily: F.body, fontSize: 13, color: C.muted }}>
            {media.length}/{MAX_MEDIA}
          </Text>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 120 }}>
          <View style={{ gap: 8 }}>
            <Label>Photos &amp; videos</Label>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Pressable
                onPress={pick}
                accessibilityRole="button"
                accessibilityLabel="Add photos and videos"
                style={({ pressed }) => [
                  { width: 104, height: 128, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center', gap: 6 },
                  pressed && { opacity: 0.7 },
                ]}>
                <Icon name="camera" size={22} color={C.accent} />
                <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.accent }}>Add</Text>
              </Pressable>
              {media.map((m, i) => (
                <View key={i} style={{ width: 104, height: 128, borderRadius: 14, overflow: 'hidden' }}>
                  <GemMedia media={m} />
                  {m.kind === 'video' ? (
                    <View style={{ position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: C.scrim }}>
                      <Icon name="play" size={10} />
                      <Text style={{ fontFamily: F.semibold, fontSize: 11, color: C.text }}>
                        {m.durationMs ? `0:${String(Math.round(m.durationMs / 1000)).padStart(2, '0')}` : 'Video'}
                      </Text>
                    </View>
                  ) : null}
                  <View style={{ position: 'absolute', top: 6, left: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: F.bold, fontSize: 11, color: C.onAccent }}>{i + 1}</Text>
                  </View>
                  <Pressable
                    onPress={() => setMedia((all) => all.filter((_, j) => j !== i))}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove item ${i + 1}`}
                    hitSlop={8}
                    style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: C.scrim, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="x" size={14} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
            {media.length === 0 ? <Muted style={{ fontSize: 13 }}>Short clips work great. Up to {MAX_MEDIA}, videos up to 30 seconds.</Muted> : null}
          </View>

          <Field label="What's the gem?" value={name} onChangeText={setName} placeholder="e.g. Sunset at the old fort" icon="star" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Neighborhood" value={area} onChangeText={setArea} placeholder="Optional" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Town or city" value={city} onChangeText={setCity} placeholder="e.g. Mystic" icon="map-pin" />
            </View>
          </View>
          <Field label="State or country" value={where} onChangeText={setWhere} placeholder="e.g. Connecticut" icon="globe" />

          <View style={{ gap: 8 }}>
            <Label>Type</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CATEGORIES.map((c) => (
                <Chip key={c} label={c} on={category === c} onPress={() => setCategory(c)} />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Label>What’s the vibe?</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {VIBES.map((t) => (
                <Chip key={t} label={t} on={tags.includes(t)} solid="accent" onPress={() => toggleTag(t)} />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Label>Tip for the next person</Label>
            <TextInput
              value={tip}
              onChangeText={setTip}
              multiline
              placeholder="When to go, what to bring, what to skip…"
              placeholderTextColor={C.faint}
              accessibilityLabel="Tip for the next person"
              style={{ minHeight: 84, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, color: C.text, padding: 14, fontFamily: F.body, fontSize: 15, textAlignVertical: 'top' }}
            />
          </View>
        </ScrollView>

        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 12 }}>
          <Button label="Next: rank it" icon="arrow-right" disabled={!canSubmit} onPress={submit} />
        </View>
      </KeyboardAvoidingView>
    </Page>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.muted }}>{children}</Text>;
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  icon?: 'star' | 'map-pin' | 'globe';
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Label>{label}</Label>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: focused ? C.accent : C.line }}>
        {icon ? <Icon name={icon} size={16} color={C.muted} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={C.faint}
          accessibilityLabel={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{ flex: 1, fontFamily: F.medium, fontSize: 15, color: C.text }}
        />
      </View>
    </View>
  );
}
