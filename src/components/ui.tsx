import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Scene } from '@/components/scene';
import { C, F, R } from '@/lib/theme';
import type { Credit, Media } from '@/lib/types';

export type IconName = ComponentProps<typeof Feather>['name'];

export function Icon({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) {
  return <Feather name={name} size={size} color={color} />;
}

/** A gem's first photo, video or drawn scene, filling its parent. */
export function GemMedia({ media, children, scrim }: { media?: Media; children?: ReactNode; scrim?: boolean }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      {!media || media.kind === 'scene' ? (
        <Scene scene={media?.kind === 'scene' ? media.scene : 'sunset'} />
      ) : media.kind === 'photo' ? (
        <Image source={{ uri: media.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#1E1530', alignItems: 'center', justifyContent: 'center' }]}>
          <Icon name="film" size={28} color={C.muted} />
        </View>
      )}
      {scrim ? (
        <LinearGradient
          colors={['rgba(10,6,16,0)', 'rgba(10,6,16,0.88)']}
          locations={[0.45, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
      {children}
    </View>
  );
}

export function ScoreChip({ score, size = 'md', quiet }: { score?: number; size?: 'sm' | 'md' | 'lg'; quiet?: boolean }) {
  const dims = { sm: { h: 26, f: 13, px: 9 }, md: { h: 32, f: 15, px: 10 }, lg: { h: 38, f: 18, px: 12 } }[size];
  return (
    <View
      style={{
        height: dims.h,
        minWidth: dims.h + 12,
        paddingHorizontal: dims.px,
        borderRadius: R.pill,
        backgroundColor: quiet ? C.surface3 : C.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontFamily: F.bold, fontSize: dims.f, color: quiet ? C.text : C.onAccent }}>
        {score === undefined ? '—' : score.toFixed(1)}
      </Text>
    </View>
  );
}

export function Avatar({ name, color, size = 32, ring }: { name: string; color: string; size?: number; ring?: string }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 2 : 0,
        borderColor: ring,
      }}>
      <Text style={{ fontFamily: F.bold, fontSize: size * 0.42, color: C.onAccent }}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export function Chip({ label, on, onPress, solid }: { label: string; on?: boolean; onPress?: () => void; solid?: 'light' | 'accent' }) {
  const onBg = solid === 'accent' ? C.accent : C.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!on }}
      style={({ pressed }) => [
        styles.chip,
        on ? { backgroundColor: onBg, borderColor: onBg } : { backgroundColor: 'transparent', borderColor: C.lineStrong },
        pressed && { opacity: 0.75 },
      ]}>
      <Text style={{ fontFamily: on ? F.semibold : F.medium, fontSize: 14, color: on ? C.onAccent : C.textSoft }}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label }: { label: string }) {
  return (
    <View style={{ height: 30, paddingHorizontal: 12, borderRadius: R.pill, backgroundColor: C.surface2, justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.body, fontSize: 13, color: C.textSoft }}>{label}</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'ghost';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = variant === 'primary';
  const fg = primary ? C.onAccent : C.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: C.accent },
        variant === 'outline' && { borderWidth: 1, borderColor: C.lineStrong },
        disabled && { opacity: 0.4 },
        pressed && { opacity: 0.8 },
        style,
      ]}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={{ fontFamily: primary ? F.bold : F.semibold, fontSize: 16, color: fg }}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  translucent,
  color = C.text,
  size,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  translucent?: boolean;
  color?: string;
  /** Button diameter; defaults to the standard 44. */
  size?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [
        styles.iconButton,
        translucent ? { backgroundColor: C.scrim } : { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
        size ? { width: size, height: size, borderRadius: size / 2 } : null,
        pressed && { opacity: 0.75 },
      ]}>
      <Icon name={icon} size={size ? Math.round(size * 0.45) : 20} color={color} />
    </Pressable>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h1, style]}>{children}</Text>;
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h2, style]}>{children}</Text>;
}

export function Muted({ children, style, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return (
    <Text numberOfLines={numberOfLines} style={[styles.muted, style]}>
      {children}
    </Text>
  );
}

export function Wordmark({ size = 28 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <GemGlyph size={size * 0.8} />
      <Text style={{ fontFamily: F.display, fontSize: size, color: C.text, letterSpacing: -size * 0.03 }}>gemmy</Text>
    </View>
  );
}

/** The gem mark: the faceted diamond from the design. */
export function GemGlyph({ size = 22, color = C.accent, strokeWidth = 2 }: { size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 3h12l4 6-10 12L2 9z" />
      <Path d="M2 9h20" />
      <Path d="M12 21 8 9l4-6 4 6z" />
    </Svg>
  );
}

export const styles = StyleSheet.create({
  chip: { height: 36, paddingHorizontal: 16, borderRadius: R.pill, borderWidth: 1, justifyContent: 'center' },
  button: {
    height: 54,
    borderRadius: R.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  h1: { fontFamily: F.serif, fontSize: 40, lineHeight: 42, letterSpacing: -0.6, color: C.text },
  h2: { fontFamily: F.serif, fontSize: 30, lineHeight: 33, letterSpacing: -0.3, color: C.text },
  muted: { fontFamily: F.body, fontSize: 14, color: C.muted },
});

/** "Photo via Wikimedia Commons" line under borrowed photos; taps through to the photographer's page. */
export function PhotoCredit({ credit, style }: { credit?: Credit; style?: StyleProp<ViewStyle> }) {
  if (!credit) return null;
  return (
    <Pressable
      disabled={!credit.url}
      onPress={() => credit.url && Linking.openURL(credit.url)}
      accessibilityRole={credit.url ? 'link' : undefined}
      hitSlop={8}
      style={style}>
      <Text numberOfLines={1} style={{ fontFamily: F.medium, fontSize: 10, color: 'rgba(245,240,255,0.7)' }}>
        {credit.text}
      </Text>
    </Pressable>
  );
}

/** Small uppercase label with letter spacing, like a postcard caption. */
export function Kicker({ children, color = C.cream }: { children: ReactNode; color?: string }) {
  return <Text style={{ fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.2, textTransform: 'uppercase', color }}>{children}</Text>;
}
