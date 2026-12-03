import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Share, Text, TextInput, View } from 'react-native';

import { GemRow } from '@/components/gem-row';
import { TabScroll } from '@/components/page';
import { Avatar, Button, GemGlyph, GemMedia, H1, H2, Icon, Muted, ScoreChip } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { BANDS, overall, SENTIMENTS } from '@/lib/ranking';
import { useStore } from '@/lib/store';
import { backendEnabled } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

export default function Profile() {
  const { gems, ranks, saved, reset, signedIn, sync, refresh } = useStore();
  const { session, profile, signOut } = useAuth();
  const all = overall(ranks).filter((r) => gems[r.gemId]);
  const cities = new Set(all.map((r) => gems[r.gemId].city));
  const top = all[0] ? gems[all[0].gemId] : undefined;
  const topCity = mostCommon(all.map((r) => gems[r.gemId].city));

  const confirm = (title: string, msg: string, action: string, onYes: () => void) => {
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(msg)) onYes();
      return;
    }
    Alert.alert(title, msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: action, style: 'destructive', onPress: onYes },
    ]);
  };
  const confirmReset = () =>
    confirm('Reset gemmy?', 'This clears your rankings and gems on this phone and brings back the sample data.', 'Reset', reset);
  const confirmSignOut = () =>
    confirm('Sign out?', 'Your rankings stay in your account. This phone goes back to sample data.', 'Sign out', () => void signOut());

  return (
    <TabScroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.pink }}>
          <GemGlyph size={34} color={C.onAccent} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <H1 style={{ fontSize: 26 }}>{profile ? profile.display_name || `@${profile.handle}` : 'Your gems'}</H1>
          <Muted>
            {profile ? `@${profile.handle} · ` : ''}
            {all.length ? `Mostly ${topCity}` : 'Start ranking to build your list'}
          </Muted>
        </View>
      </View>

      {backendEnabled && !signedIn ? (
        <View style={{ padding: 16, borderRadius: R.lg, backgroundColor: C.surface, borderWidth: 1, borderColor: C.lineStrong, gap: 10 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.text }}>
            {session ? 'Finish setting up your account' : 'Sign in to sync and add friends'}
          </Text>
          <Muted>Keep your rankings when you switch phones, and see what your friends think of every gem.</Muted>
          <Button label={session ? 'Pick a handle' : 'Sign in'} onPress={() => router.push('/sign-in')} style={{ height: 46 }} />
        </View>
      ) : null}

      {signedIn ? <SyncLine state={sync.state} message={sync.message} onRetry={() => void refresh()} /> : null}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat n={all.length} label="Ranked" />
        <Stat n={cities.size} label={cities.size === 1 ? 'City' : 'Cities'} />
        <Stat n={saved.length} label="Saved" />
      </View>

      {top ? (
        <Pressable
          onPress={() => Share.share({ message: `My #1 gem: ${top.name} (${top.city}) — ${all[0].score.toFixed(1)} on gemmy.` })}
          accessibilityRole="button"
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: R.lg, backgroundColor: C.surface, borderWidth: 1, borderColor: C.lineStrong },
            pressed && { opacity: 0.85 },
          ]}>
          <View style={{ width: 76, height: 76, borderRadius: 14, overflow: 'hidden' }}>
            <GemMedia media={top.media[0]} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 11, letterSpacing: 0.8, color: C.pink }}>YOUR #1 GEM</Text>
            <Text numberOfLines={2} style={{ fontFamily: F.displayBold, fontSize: 17, lineHeight: 21, color: C.text }}>
              {top.name}
            </Text>
            <Muted style={{ fontSize: 12 }}>Tap to share</Muted>
          </View>
          <Icon name="share" size={18} color={C.muted} />
        </Pressable>
      ) : null}

      {SENTIMENTS.map((s) => {
        const rows = all.filter((r) => r.sentiment === s);
        if (!rows.length) return null;
        return (
          <View key={s} style={{ gap: 8 }}>
            <H2 style={{ fontSize: 19 }}>
              {BANDS[s].label} <Text style={{ color: C.muted, fontFamily: F.medium, fontSize: 15 }}>· {rows.length}</Text>
            </H2>
            {rows.map((r) => (
              <GemRow
                key={r.gemId}
                gem={gems[r.gemId]}
                left={<Text style={{ width: 26, fontFamily: F.display, fontSize: 18, color: s === 'loved' ? C.accent : C.muted }}>{r.position}</Text>}
                right={<ScoreChip score={r.score} size="sm" quiet={s !== 'loved'} />}
              />
            ))}
          </View>
        );
      })}

      {signedIn ? <Friends /> : null}

      <Pressable onPress={signedIn ? confirmSignOut : confirmReset} accessibilityRole="button" style={{ alignSelf: 'center', padding: 12 }}>
        <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.muted }}>{signedIn ? 'Sign out' : 'Reset to sample data'}</Text>
      </Pressable>
    </TabScroll>
  );
}

function SyncLine({ state, message, onRetry }: { state: string; message?: string; onRetry: () => void }) {
  if (state === 'error') {
    return (
      <Pressable onPress={onRetry} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: R.md, backgroundColor: '#3A1630' }}>
        <Icon name="alert-circle" size={16} color="#FFC2DD" />
        <Text style={{ flex: 1, fontFamily: F.medium, fontSize: 13, color: '#FFC2DD' }}>Couldn’t sync: {message}. Tap to retry.</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {state === 'syncing' ? <ActivityIndicator size="small" color={C.muted} /> : <Icon name="check-circle" size={14} color={C.muted} />}
      <Muted style={{ fontSize: 13 }}>{state === 'syncing' ? 'Syncing…' : 'Saved to your account'}</Muted>
    </View>
  );
}

function Friends() {
  const { following, follow, unfollow } = useStore();
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    setBusy(true);
    setError(null);
    try {
      await follow(handle);
      setHandle('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t add them. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <H2 style={{ fontSize: 19 }}>
        Friends <Text style={{ color: C.muted, fontFamily: F.medium, fontSize: 15 }}>· {following.length}</Text>
      </H2>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, height: 46, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.muted }}>@</Text>
          <TextInput
            value={handle}
            onChangeText={(t) => setHandle(t.replace(/\s/g, '').toLowerCase())}
            placeholder="their handle"
            placeholderTextColor={C.faint}
            accessibilityLabel="Friend's handle"
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={add}
            style={{ flex: 1, fontFamily: F.medium, fontSize: 15, color: C.text }}
          />
        </View>
        <Button label={busy ? '…' : 'Add'} disabled={handle.length < 3 || busy} onPress={add} style={{ height: 46 }} />
      </View>
      {error ? <Text style={{ fontFamily: F.medium, fontSize: 13, color: '#FFC2DD' }}>{error}</Text> : null}
      {following.length === 0 ? (
        <Muted style={{ fontSize: 13 }}>Add friends by their handle to see their rankings on every gem.</Muted>
      ) : (
        following.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={f.display_name || f.handle} color={f.color} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.text }}>{f.display_name || `@${f.handle}`}</Text>
              {f.display_name ? <Muted style={{ fontSize: 13 }}>@{f.handle}</Muted> : null}
            </View>
            <Pressable onPress={() => void unfollow(f.id)} accessibilityRole="button" accessibilityLabel={`Remove ${f.handle}`} hitSlop={8}>
              <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.muted }}>Remove</Text>
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.surface, borderRadius: R.md, paddingVertical: 10, paddingHorizontal: 12 }}>
      <Text style={{ fontFamily: F.display, fontSize: 22, color: C.text }}>{n}</Text>
      <Text style={{ fontFamily: F.body, fontSize: 12, color: C.muted }}>{label}</Text>
    </View>
  );
}

function mostCommon(xs: string[]): string {
  const counts = new Map<string, number>();
  xs.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}
