import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Kicker } from '@/components/ui';
import { C, F } from '@/lib/theme';
import type { Place } from '@/lib/types';

const native = Platform.OS !== 'web';

/**
 * The moment you pick somewhere new: the place's photo slowly settles while
 * "Explore Kyoto!" rises in, then it all fades into the Explore page. Tap to skip.
 */
export function Arrival({ place, image, onDone }: { place: Place; image?: string; onDone: () => void }) {
  const [zoom] = useState(() => new Animated.Value(1.18));
  const [words] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const run = Animated.sequence([
      Animated.parallel([
        Animated.timing(zoom, { toValue: 1, duration: 2200, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
        Animated.sequence([
          Animated.delay(150),
          Animated.timing(words, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(1.4)), useNativeDriver: native }),
          Animated.delay(900),
        ]),
      ]),
      Animated.timing(fade, { toValue: 0, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]);
    run.start(({ finished }) => finished && onDone());
    return () => run.stop();
  }, [zoom, words, fade, onDone]);

  const rise = words.interpolate({ inputRange: [0, 1], outputRange: [28, 0] });

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onDone}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade, backgroundColor: C.bgDeep }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDone} accessibilityRole="button" accessibilityLabel={`Explore ${place.name}. Tap to continue`}>
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: zoom }] }]}>
            {image ? (
              <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <LinearGradient colors={['#3B2550', '#7A3E6A', '#E58FB4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            )}
          </Animated.View>
          <LinearGradient colors={['rgba(11,8,16,0.25)', 'rgba(11,8,16,0.1)', 'rgba(11,8,16,0.85)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />

          <Animated.View style={{ position: 'absolute', left: 28, right: 28, bottom: '16%', gap: 6, opacity: words, transform: [{ translateY: rise }] }}>
            {place.country ? <Kicker>{place.country}</Kicker> : null}
            <Text style={{ fontFamily: F.serifItalic, fontSize: 40, lineHeight: 42, color: C.cream }}>Explore</Text>
            <Text adjustsFontSizeToFit numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 76, lineHeight: 74, letterSpacing: -1, color: C.text }}>
              {place.name}
              <Text style={{ color: C.pink }}>!</Text>
            </Text>
            {place.tagline ? <Text style={{ fontFamily: F.medium, fontSize: 16, lineHeight: 22, color: C.textSoft, marginTop: 6 }}>{place.tagline}</Text> : null}
          </Animated.View>

          <View style={{ position: 'absolute', bottom: 40, alignSelf: 'center' }}>
            <Text style={{ fontFamily: F.medium, fontSize: 12, color: 'rgba(245,240,255,0.55)' }}>Tap to skip</Text>
          </View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}
