import { router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_HEIGHT } from '@/components/page';
import { Icon, type IconName } from '@/components/ui';
import { useStore } from '@/lib/store';
import { C, F, MaxWidth } from '@/lib/theme';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Discover', icon: 'compass' },
  rank: { label: 'Rank', icon: 'bar-chart-2' },
  saved: { label: 'Saved', icon: 'bookmark' },
  profile: { label: 'You', icon: 'user' },
};

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { toRank } = useStore();

  const item = (route: (typeof state.routes)[number], index: number) => {
    const meta = TABS[route.name];
    if (!meta) return null;
    const focused = state.index === index;
    const color = focused ? C.accent : C.muted;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={meta.label}
        onPress={() => {
          if (!focused) navigateToTab(route.key);
        }}
        style={{ minWidth: 64, minHeight: 48, alignItems: 'center', gap: 4 }}>
        <View>
          <Icon name={meta.icon} size={22} color={color} />
          {route.name === 'rank' && toRank.length > 0 ? (
            <View style={{ position: 'absolute', top: -4, right: -10, minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: 8, backgroundColor: C.pink, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 10, color: C.onAccent }}>{toRank.length}</Text>
            </View>
          ) : null}
        </View>
        <Text style={{ fontFamily: focused ? F.semibold : F.medium, fontSize: 11, color }}>{meta.label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' }}>
      <View
        style={{
          width: '100%',
          maxWidth: MaxWidth,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 8,
          backgroundColor: C.bg,
          borderTopWidth: 1,
          borderTopColor: '#2A2238',
          flexDirection: 'row',
          justifyContent: 'space-around',
          alignItems: 'flex-start',
        }}>
        {state.routes.slice(0, 2).map((r, i) => item(r, i))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Drop a gem"
          onPress={() => router.push('/add')}
          style={({ pressed }) => [{ minWidth: 64, minHeight: 48, alignItems: 'center' }, pressed && { opacity: 0.8 }]}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', marginTop: -4 }}>
            <Icon name="plus" size={26} color={C.onAccent} />
          </View>
        </Pressable>
        {state.routes.slice(2).map((r, i) => item(r, i + 2))}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Discover' }} />
      <Tabs.Screen name="rank" options={{ title: 'Rank' }} />
      <Tabs.Screen name="saved" options={{ title: 'Saved' }} />
      <Tabs.Screen name="profile" options={{ title: 'You' }} />
    </Tabs>
  );
}
