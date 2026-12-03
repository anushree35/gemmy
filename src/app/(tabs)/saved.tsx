import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { GemRow } from '@/components/gem-row';
import { TabScroll } from '@/components/page';
import { Button, H1, Icon, Muted, ScoreChip } from '@/components/ui';
import { scoreOf } from '@/lib/ranking';
import { useStore } from '@/lib/store';
import { C, F, R } from '@/lib/theme';

export default function Saved() {
  const { gems, saved, ranks } = useStore();
  const list = saved.map((id) => gems[id]).filter(Boolean);

  return (
    <TabScroll>
      <View style={{ gap: 4 }}>
        <H1>Saved</H1>
        <Muted>Gems you want to try. Rank them once you go.</Muted>
      </View>

      {list.length === 0 ? (
        <View style={{ padding: 18, borderRadius: R.lg, backgroundColor: C.surface, gap: 12, alignItems: 'flex-start' }}>
          <Icon name="bookmark" size={22} color={C.accent} />
          <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.text }}>No saved gems yet</Text>
          <Muted>Tap the bookmark on any gem to keep it here for your next trip or weekend.</Muted>
          <Button label="Find gems" variant="outline" onPress={() => router.navigate('/')} style={{ height: 46 }} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {list.map((g) => (
            <GemRow key={g.id} gem={g} right={<ScoreChip score={g.communityScore ?? scoreOf(ranks, g.id)} size="sm" />} />
          ))}
        </View>
      )}
    </TabScroll>
  );
}
