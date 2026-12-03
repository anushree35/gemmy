import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Page } from '@/components/page';
import { Button, GemGlyph, IconButton, Muted } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { backendEnabled } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

type Step = 'email' | 'code' | 'handle';

export default function SignIn() {
  const insets = useSafeAreaInsets();
  const { session, profile, linkError, sendCode, verifyCode, createProfile } = useAuth();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [handle, setHandle] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Once you're signed in (code typed, or the emailed link opened) the only step left is your handle.
  const current: Step = session ? 'handle' : step;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(
        /fetch|network/i.test(msg)
          ? 'Can’t reach gemmy right now. Check your connection and try again.'
          : msg || 'Something went wrong. Try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());
  const validHandle = /^@?[a-z0-9_.]{3,24}$/i.test(handle.trim());

  if (!backendEnabled) {
    return (
      <Page>
        <View style={{ flex: 1, padding: 24, paddingTop: insets.top + 24, gap: 16 }}>
          <IconButton icon="x" label="Close" onPress={close} />
          <Text style={{ fontFamily: F.display, fontSize: 28, color: C.text }}>Sync isn’t set up yet</Text>
          <Muted>Add your Supabase project’s URL and key to .env.local (see README), then restart the app.</Muted>
        </View>
      </Page>
    );
  }

  return (
    <Page>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 20 : insets.top + 12, gap: 20 }}>
          <IconButton icon="x" label="Close" onPress={close} />

          <View style={{ gap: 10 }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
              <GemGlyph size={32} color={C.onAccent} />
            </View>
            <Text style={{ fontFamily: F.display, fontSize: 30, letterSpacing: -0.8, color: C.text }}>
              {current === 'email' ? 'Sign in to gemmy' : current === 'code' ? 'Check your email' : 'Pick your handle'}
            </Text>
            <Muted style={{ fontSize: 15, lineHeight: 21 }}>
              {current === 'email'
                ? 'Save your rankings to your account, see what friends rank, and keep everything when you switch phones. No password: we email you a sign-in link.'
                : current === 'code'
                  ? `We sent a sign-in link to ${email.trim()}. Open it on this phone and you’ll come right back here. It can take a minute.`
                  : 'This is how friends find you. You don’t have to use your real name.'}
            </Muted>
          </View>

          {current === 'email' ? (
            <>
              <Input value={email} onChangeText={setEmail} placeholder="you@example.com" label="Email" keyboardType="email-address" autoComplete="email" />
              <Button label={busy ? 'Sending…' : 'Email me a link'} disabled={!validEmail || busy} onPress={() => run(async () => { await sendCode(email); setStep('code'); })} />
            </>
          ) : null}

          {current === 'code' ? (
            <>
              <Input value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} placeholder="123456" label="Or type the code, if your email has one" keyboardType="number-pad" autoComplete="one-time-code" big />
              <Button
                label={busy ? 'Checking…' : 'Continue'}
                disabled={code.length !== 6 || busy}
                onPress={() =>
                  run(async () => {
                    await verifyCode(email, code);
                    // AuthProvider loads the profile; if there isn't one yet, ask for a handle.
                    setStep('handle');
                  })
                }
              />
              <Button label="Use a different email" variant="ghost" onPress={() => { setCode(''); setStep('email'); }} />
            </>
          ) : null}

          {current === 'handle' ? (
            profile ? (
              <>
                <Text style={{ fontFamily: F.semibold, fontSize: 17, color: C.text }}>Welcome back, @{profile.handle}.</Text>
                <Button label="Done" onPress={close} />
              </>
            ) : (
              <>
                <Input value={handle} onChangeText={(t) => setHandle(t.replace(/\s/g, '').toLowerCase())} placeholder="golden.hour.chaser" label="Handle" prefix="@" />
                <Input value={name} onChangeText={setName} placeholder="Optional" label="Display name" />
                <Button label={busy ? 'Saving…' : 'Start ranking'} disabled={!validHandle || busy} onPress={() => run(async () => { await createProfile(handle, name); close(); })} />
              </>
            )
          ) : null}

          {(error ?? linkError) ? (
            <View accessibilityLiveRegion="polite" style={{ padding: 12, borderRadius: R.md, backgroundColor: '#3A1630' }}>
              <Text style={{ fontFamily: F.medium, fontSize: 14, color: '#FFC2DD' }}>{error ?? `That link didn’t work: ${linkError}. Send a new one.`}</Text>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}

function Input({
  value,
  onChangeText,
  placeholder,
  label,
  keyboardType,
  autoComplete,
  prefix,
  big,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  label: string;
  keyboardType?: 'email-address' | 'number-pad';
  autoComplete?: 'email' | 'one-time-code';
  prefix?: string;
  big?: boolean;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.muted }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: big ? 64 : 52, paddingHorizontal: 16, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line }}>
        {prefix ? <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.muted }}>{prefix}</Text> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={C.faint}
          accessibilityLabel={label}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect={false}
          style={{ flex: 1, fontFamily: big ? F.display : F.medium, fontSize: big ? 30 : 16, letterSpacing: big ? 6 : 0, color: C.text }}
        />
      </View>
    </View>
  );
}
