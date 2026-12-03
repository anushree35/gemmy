import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import type { SceneKey } from '@/lib/types';

// Drawn stand-ins for photos on sample gems. Real gems use the user's own photos and videos.

const SKYLINE: [number, number, number][] = [
  // [left %, width %, height %]
  [0, 9, 22], [8, 9, 30], [16, 9, 20], [24, 7, 40], [30, 11, 22], [40, 12, 28],
  [52, 10, 18], [62, 9, 36], [70, 11, 24], [80, 10, 30], [90, 10, 20],
];

function Skyline({ color = '#1A1022', height = '48%' }: { color?: string; height?: `${number}%` }) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }} pointerEvents="none">
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%', backgroundColor: color }} />
      {SKYLINE.map(([l, w, h], i) => (
        <View
          key={i}
          style={{ position: 'absolute', left: `${l}%`, width: `${w}%`, bottom: '55%', height: `${h}%`, backgroundColor: color }}
        />
      ))}
    </View>
  );
}

function Dot({ x, y, size, color }: { x: `${number}%`; y: `${number}%`; size: number; color: string }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: color }}
    />
  );
}

export function Scene({ scene, style }: { scene: SceneKey; style?: ViewStyle }) {
  const fill = [StyleSheet.absoluteFill, { overflow: 'hidden' as const }, style];
  switch (scene) {
    case 'sunset':
      return (
        <View style={fill}>
          <LinearGradient colors={['#3A2160', '#9B4D86', '#F0957E', '#FBC98A']} locations={[0, 0.46, 0.76, 1]} style={StyleSheet.absoluteFill} />
          <Dot x="56%" y="34%" size={64} color="#FFE2B0" />
          <Skyline />
        </View>
      );
    case 'coast':
      return (
        <View style={fill}>
          <LinearGradient colors={['#8EC5E8', '#BFE0F0', '#2E7FA6', '#174E6E']} locations={[0, 0.44, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: '50%', height: '66%', backgroundColor: '#4A3B33', borderTopLeftRadius: 120 }} />
        </View>
      );
    case 'pastry':
      return (
        <View style={[fill, { alignItems: 'center', justifyContent: 'center' }]}>
          <LinearGradient colors={['#3B2620', '#22160F']} style={StyleSheet.absoluteFill} />
          <View style={{ width: '62%', aspectRatio: 1, maxWidth: 220, borderRadius: 999, backgroundColor: '#C9772F', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: '76%', height: '76%', borderRadius: 999, backgroundColor: '#F6C36B' }}>
              <Dot x="30%" y="28%" size={14} color="#7A3E14" />
              <Dot x="58%" y="50%" size={10} color="#7A3E14" />
            </View>
          </View>
        </View>
      );
    case 'nightlights':
      return (
        <View style={fill}>
          <LinearGradient colors={['#1E1530', '#4A2860', '#22182F']} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
          <Dot x="14%" y="22%" size={22} color="#FFB86B" />
          <Dot x="44%" y="14%" size={18} color="#FF8FC7" />
          <Dot x="74%" y="26%" size={22} color="#FFD27A" />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '36%', backgroundColor: '#F06BAE', opacity: 0.55 }} />
        </View>
      );
    case 'garden':
      return (
        <View style={fill}>
          <LinearGradient colors={['#2F5D50', '#6FA37A', '#24433A']} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', left: '10%', right: '10%', top: '18%', bottom: 0, borderWidth: 2, borderBottomWidth: 0, borderColor: 'rgba(245,240,255,0.25)', borderTopLeftRadius: 400, borderTopRightRadius: 400 }} />
        </View>
      );
    case 'tram':
      return (
        <View style={fill}>
          <LinearGradient colors={['#F4D35E', '#E9A23B', '#7B4B2A']} locations={[0, 0.6, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', left: '18%', width: '58%', bottom: '18%', height: '34%', backgroundColor: '#F2C230', borderRadius: 10, borderWidth: 3, borderColor: '#5A3A1E' }} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '18%', backgroundColor: '#3E2A1A' }} />
        </View>
      );
    case 'river':
      return (
        <View style={fill}>
          <LinearGradient colors={['#F7C98B', '#F0957E', '#2E7FA6', '#123C55']} locations={[0, 0.4, 0.41, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', left: '-5%', right: '-5%', top: '30%', height: 6, backgroundColor: '#7A2E2E' }} />
        </View>
      );
    case 'market':
      return (
        <View style={fill}>
          <LinearGradient colors={['#2B1B3A', '#5C3355', '#C97B5A']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
          {[10, 32, 54, 76].map((l, i) => (
            <View key={l} style={{ position: 'absolute', left: `${l}%`, width: '18%', top: '42%', height: '22%', backgroundColor: ['#FF9ACB', '#BFA6FF', '#FFD27A', '#9FD8F0'][i], borderTopLeftRadius: 40, borderTopRightRadius: 40 }} />
          ))}
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '36%', backgroundColor: '#20142A' }} />
        </View>
      );
  }
}
