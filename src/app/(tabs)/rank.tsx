import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { GemRow } from '@/components/gem-row';
import { TabScroll } from '@/components/page';
import { Button, H1, H2, Icon, Muted, ScoreChip } from '@/components/ui';
import { overall } from '@/lib/ranking';
import { useStore } from '@/lib/store';
import { C, F, R } from '@/lib/theme';

export default function RankTab() {
  const { gems, toRank, ranks } = useStore();
  const queue = toRank.map((id) => gems[id]).filter(Boolean);
  const recent = overall(ranks).slice(0, 5);

  return (
    <TabScroll>
      <View style={{ gap: 4 }}>
        <H1>Rank</H1>
        <Muted>Head-to-head beats stars. A few taps per gem.</Muted>
      </View>

      <View style={{ gap: 10 }}>
        <H2>Waiting for you</H2>
        {queue.length === 0 ? (
          <View style={{ padding: 18, borderRadius: R.lg, backgroundColor: C.surface, gap: 12, alignItems: 'flex-start' }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.text }}>Nothing to rank right now</Text>
            <Muted>Drop a gem from your camera roll, or tap “I’ve been” on any gem you’ve visited.</Muted>
            <Button label="Drop a gem" icon="plus" onPress={() => router.push('/add')} style={{ height: 46 }} />
          </View>
        ) : (
          queue.map((g) => (
            <GemRow
              key={g.id}
              gem={g}
              onPress={() => router.push(`/rank/${g.id}`)}
              right={
                <View style={{ height: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: C.accent, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name="bar-chart-2" size={14} color={C.onAccent} />
                  <Text style={{ fontFamily: F.bold, fontSize: 14, color: C.onAccent }}>Rank</Text>
                </View>
              }
            />
          ))
        )}
      </View>

      {recent.length ? (
        <View style={{ gap: 8 }}>
          <H2>Your top {recent.length}</H2>
          {recent.map((r) =>
            gems[r.gemId] ? (
              <GemRow
                key={r.gemId}
                gem={gems[r.gemId]}
                left={<Text style={{ width: 22, fontFamily: F.display, fontSize: 18, color: C.accent }}>{r.position}</Text>}
                right={<ScoreChip score={r.score} size="sm" quiet={r.sentiment !== 'loved'} />}
              />
            ) : null,
          )}
        </View>
      ) : null}
    </TabScroll>
  );
}
