import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { GemMedia } from '@/components/ui';
import { C, F } from '@/lib/theme';
import type { Gem } from '@/lib/types';

export function GemRow({ gem, left, right, onPress }: { gem: Gem; left?: ReactNode; right?: ReactNode; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(`/gem/${gem.id}`))}
      accessibilityRole="button"
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }, pressed && { opacity: 0.75 }]}>
      {left}
      <View style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden' }}>
        <GemMedia media={gem.media[0]} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.semibold, fontSize: 15, color: C.text }}>
          {gem.name}
        </Text>
        <Text numberOfLines={1} style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>
          {gem.city} · {gem.category}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}
