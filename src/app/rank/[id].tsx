import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Page } from '@/components/page';
import { Button, GemGlyph, GemMedia, Icon, IconButton, Muted } from '@/components/ui';
import {
  answer,
  BANDS,
  estimatedTotal,
  finalIndex,
  insertGem,
  opponent,
  overall,
  SENTIMENTS,
  startSession,
  type Answer,
  type Session,
} from '@/lib/ranking';
import { useStore } from '@/lib/store';
import { C, F, R } from '@/lib/theme';
import type { Gem, Sentiment } from '@/lib/types';

type Phase = { kind: 'feel' } | { kind: 'compare'; session: Session } | { kind: 'done'; sentiment: Sentiment; index: number };

const FEEL_STYLE: Record<Sentiment, { icon: 'heart' | 'thumbs-up' | 'thumbs-down'; color: string; sub: string }> = {
  loved: { icon: 'heart', color: C.pink, sub: "I'd tell everyone to go" },
  fine: { icon: 'thumbs-up', color: C.accent, sub: 'Glad I went, once was enough' },
  disliked: { icon: 'thumbs-down', color: C.sky, sub: "I'd skip it next time" },
};

export default function RankFlow() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gems, ranks, rank } = useStore();
  const insets = useSafeAreaInsets();
  const [phase, setPhase] = useState<Phase>({ kind: 'feel' });

  const gem = id ? gems[id] : undefined;
  if (!gem) {
    return (
      <Page>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Muted>Couldn’t find that gem.</Muted>
          <Button label="Close" variant="outline" onPress={() => router.back()} />
        </View>
      </Page>
    );
  }

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const finish = (sentiment: Sentiment, index: number) => {
    rank(gem.id, sentiment, index);
    setPhase({ kind: 'done', sentiment, index });
  };

  const advance = (s: Session) => {
    if (opponent(s) === undefined) finish(s.sentiment, finalIndex(s));
    else setPhase({ kind: 'compare', session: s });
  };

  const choose = (sentiment: Sentiment) => advance(startSession(ranks, gem.id, sentiment));

  const respond = (a: Answer) => {
    if (phase.kind !== 'compare') return;
    advance(answer(phase.session, a));
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, paddingHorizontal: 16, gap: 16 }}>
        {phase.kind === 'feel' ? (
          <>
            <TopBar onClose={close} />
            <View style={{ height: 180, borderRadius: R.xl, overflow: 'hidden' }}>
              <GemMedia media={gem.media[0]} scrim>
                <View style={{ position: 'absolute', left: 16, bottom: 14, right: 16 }}>
                  <Text style={{ fontFamily: F.displayBold, fontSize: 22, color: C.text }}>{gem.name}</Text>
                  <Text style={{ fontFamily: F.body, fontSize: 13, color: C.textSoft }}>
                    {gem.city} · {gem.category}
                  </Text>
                </View>
              </GemMedia>
            </View>
            <View style={{ gap: 4 }}>
              <Text style={{ fontFamily: F.display, fontSize: 28, letterSpacing: -0.8, color: C.text }}>How was it?</Text>
              <Muted>Gut feeling first. Then a few quick head-to-heads.</Muted>
            </View>
            {SENTIMENTS.map((s) => (
              <Pressable
                key={s}
                onPress={() => choose(s)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: R.lg, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
                  pressed && { borderColor: FEEL_STYLE[s].color, opacity: 0.9 },
                ]}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={FEEL_STYLE[s].icon} size={20} color={FEEL_STYLE[s].color} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: F.semibold, fontSize: 17, color: C.text }}>{BANDS[s].label}</Text>
                  <Muted style={{ fontSize: 13 }}>{FEEL_STYLE[s].sub}</Muted>
                </View>
                <Icon name="chevron-right" size={20} color={C.muted} />
              </Pressable>
            ))}
          </>
        ) : null}

        {phase.kind === 'compare' ? (
          <Compare gem={gem} other={gems[opponent(phase.session)!]} session={phase.session} onClose={close} onAnswer={respond} />
        ) : null}

        {phase.kind === 'done' ? <Done gem={gem} onClose={close} onAgain={() => setPhase({ kind: 'feel' })} /> : null}
      </ScrollView>
    </Page>
  );

  function Done({ gem, onClose, onAgain }: { gem: Gem; onClose: () => void; onAgain: () => void }) {
    // Store updates after dispatch; compute from the same inputs so this renders correctly immediately.
    const placed = phase.kind === 'done' ? insertGem(ranks, gem.id, phase.sentiment, phase.index) : ranks;
    const all = overall(placed);
    const me = all.find((r) => r.gemId === gem.id)!;
    const start = Math.max(0, Math.min(all.length - 3, me.position - 2));
    const neighbors = all.slice(start, start + 3);
    const score = me.score.toFixed(1);

    return (
      <View style={{ alignItems: 'center', gap: 18, paddingTop: 24 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <GemGlyph size={42} color={C.onAccent} />
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 13, letterSpacing: 0.8, color: C.muted }}>GEM RANKED</Text>
          <Text style={{ fontFamily: F.display, fontSize: 30, letterSpacing: -0.8, color: C.text, textAlign: 'center' }}>{gem.name}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: F.display, fontSize: 88, lineHeight: 92, letterSpacing: -3, color: C.accent }}>{score}</Text>
          <Text style={{ fontFamily: F.body, fontSize: 15, color: C.textSoft }}>
            #{me.position} of your {all.length} gems
          </Text>
        </View>

        <View style={{ width: '100%', gap: 6 }}>
          {neighbors.map((r) => {
            const isMe = r.gemId === gem.id;
            return (
              <View
                key={r.gemId}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 50, paddingHorizontal: 14, borderRadius: 14, backgroundColor: isMe ? C.surface3 : C.surface, borderWidth: isMe ? 1 : 0, borderColor: C.accent }}>
                <Text style={{ width: 32, fontFamily: F.bold, color: isMe ? C.accent : C.muted }}>#{r.position}</Text>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: isMe ? F.semibold : F.body, fontSize: 15, color: isMe ? C.text : C.textSoft }}>
                  {gems[r.gemId]?.name}
                </Text>
                <Text style={{ fontFamily: F.bold, color: isMe ? C.text : C.muted }}>{r.score.toFixed(1)}</Text>
              </View>
            );
          })}
        </View>

        <View style={{ width: '100%', gap: 10, marginTop: 4 }}>
          <Button
            label="Share it"
            icon="share"
            onPress={() => Share.share({ message: `Just ranked ${gem.name} a ${score} on gemmy. #${me.position} of my ${all.length} gems.` })}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Re-rank" variant="outline" onPress={onAgain} style={{ flex: 1 }} />
            <Button label="Done" variant="outline" onPress={onClose} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    );
  }
}

function TopBar({ onClose, dots }: { onClose: () => void; dots?: { done: number; total: number } }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton icon="x" label="Close" onPress={onClose} />
      {dots ? (
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Comparison ${dots.done + 1} of about ${dots.total}`}>
          {Array.from({ length: dots.total }).map((_, i) => (
            <View key={i} style={{ width: 24, height: 6, borderRadius: 3, backgroundColor: i <= dots.done ? C.accent : C.line }} />
          ))}
        </View>
      ) : null}
      <View style={{ width: 44 }} />
    </View>
  );
}

function Compare({
  gem,
  other,
  session,
  onClose,
  onAnswer,
}: {
  gem: Gem;
  other: Gem;
  session: Session;
  onClose: () => void;
  onAnswer: (a: Answer) => void;
}) {
  const existingIndex = session.band.indexOf(other.id);
  return (
    <>
      <TopBar onClose={onClose} dots={{ done: session.comparisons, total: Math.max(1, estimatedTotal(session)) }} />
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: F.display, fontSize: 28, letterSpacing: -0.8, color: C.text }}>Which did you love more?</Text>
        <Muted>Tap one. No stars, just gut feeling.</Muted>
      </View>
      <View style={{ gap: 12 }}>
        <CompareCard gem={gem} badge="NEW" onPress={() => onAnswer('new')} />
        <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', top: 228 - 22 + 6, zIndex: 2, width: 44, height: 44, borderRadius: 22, backgroundColor: C.bg, borderWidth: 1, borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.muted }}>OR</Text>
        </View>
        <CompareCard gem={other} badge={existingIndex >= 0 ? `Your ${BANDS[session.sentiment].short.toLowerCase()} #${existingIndex + 1}` : undefined} onPress={() => onAnswer('old')} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Too close to call" variant="outline" onPress={() => onAnswer('tie')} style={{ flex: 1 }} />
      </View>
    </>
  );
}

function CompareCard({ gem, badge, onPress }: { gem: Gem; badge?: string; onPress: () => void }) {
  const isNew = badge === 'NEW';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${gem.name} was better`}
      style={({ pressed }) => [{ height: 228, borderRadius: R.xl, overflow: 'hidden' }, pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 }]}>
      <GemMedia media={gem.media[0]} scrim>
        {badge ? (
          <View style={{ position: 'absolute', top: 14, left: 14, height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center', backgroundColor: isNew ? C.pink : C.scrim }}>
            <Text style={{ fontFamily: F.bold, fontSize: 12, color: isNew ? C.onAccent : C.text }}>{badge}</Text>
          </View>
        ) : null}
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 14 }}>
          <Text numberOfLines={2} style={{ fontFamily: F.displayBold, fontSize: 22, letterSpacing: -0.4, color: C.text }}>
            {gem.name}
          </Text>
          <Text style={{ fontFamily: F.body, fontSize: 13, color: C.textSoft }}>
            {gem.city} · {gem.category}
          </Text>
        </View>
      </GemMedia>
    </Pressable>
  );
}
