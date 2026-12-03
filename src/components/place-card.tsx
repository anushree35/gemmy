import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Kicker } from '@/components/ui';
import { C, F } from '@/lib/theme';
import type { Place } from '@/lib/types';

/** A destination as a postcard: photo, country in small caps, city name in the travel serif. */
export function PlaceCard({ place, width = 156, height = 200, onPress }: { place: Place; width?: number | `${number}%`; height?: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Explore ${place.name}`}
      style={({ pressed }) => [{ width, height, borderRadius: 20, overflow: 'hidden', backgroundColor: C.surface2 }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
      {place.image ? (
        <Image source={{ uri: place.image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} recyclingKey={place.id} />
      ) : (
        <LinearGradient colors={[C.surface3, '#3B2550']} style={StyleSheet.absoluteFill} />
      )}
      <LinearGradient colors={['rgba(10,6,16,0)', 'rgba(10,6,16,0.85)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 12, gap: 2 }}>
        {place.country ? <Kicker>{place.country}</Kicker> : null}
        <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 28, color: C.text }}>
          {place.name}
        </Text>
      </View>
    </Pressable>
  );
}
