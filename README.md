# gemmy

Find the hidden gems, ranked by people like you. Post the things you did while traveling (or this weekend) with photos and short videos, then rank them head to head instead of giving stars.

Built with Expo (React Native) + Expo Router. iOS, Android and web from one codebase.

## Run it on your iPhone (no Xcode needed)

1. Install **Expo Go** from the App Store.
2. In this folder:

   ```bash
   npm install
   npx expo start
   ```

3. Scan the QR code in the terminal with your iPhone camera. Your phone and laptop need to be on the same Wi‑Fi. (If campus Wi‑Fi blocks it, run `npx expo start --tunnel`.)

To try it in a browser instead: `npx expo start --web`.

## How it works

| Screen | File |
| --- | --- |
| Discover (filters, search, top gems) | `src/app/(tabs)/index.tsx` |
| Rank queue + your top 5 | `src/app/(tabs)/rank.tsx` |
| Saved gems | `src/app/(tabs)/saved.tsx` |
| Your profile and full ranked list | `src/app/(tabs)/profile.tsx` |
| Gem detail (photos/videos, scores, tips, booking) | `src/app/gem/[id].tsx` |
| Drop a gem (pick photos/videos, details, vibes) | `src/app/add.tsx` |
| Head-to-head ranking flow | `src/app/rank/[id].tsx` |

**Ranking** (`src/lib/ranking.ts`): you pick *Loved it / It was fine / Not for me*, which sets a score band (6.7–10, 3.4–6.6, 0–3.3). The new gem is then compared against your existing gems in that band with binary search, so placing it among 20 gems takes about 4 taps. Scores come from position.

**Data** (`src/lib/store.tsx`): always saved on the phone with AsyncStorage, so the app works offline. When Supabase is set up and you're signed in, it also syncs to your account (`src/lib/api.ts`). Signed out, you see sample Lisbon gems and sample friends from `src/lib/seed.ts`.

**Look** (`src/lib/theme.ts`): dark plum, lilac accent, pink highlights, Bricolage Grotesque + Inter. Sample gems use drawn placeholder scenes (`src/components/scene.tsx`); gems you post use your real photos and videos.

## Turn on accounts and sync (Supabase)

Without this the app runs offline with sample data. With it you get sign-in, your rankings saved to your account, gems with photos and videos everyone can see, and real friends.

1. Create a free project at [supabase.com](https://supabase.com). Pick any name and a strong database password (save it in your password manager).
2. **Create the database:** in the dashboard open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates the tables, the security rules (people can only change their own stuff), the `gem-media` storage bucket and the sample Lisbon gems.
3. **Let the sign-in link come back to the app:** go to **Authentication → URL Configuration → Redirect URLs** and add `exp://**` (Expo Go), `gemmy://**` (the real app) and `http://localhost:8081/**` (web preview).

   Supabase's built-in email sends a sign-in *link*. Open it on the phone that has gemmy open and you're signed in. Once you add your own email provider (below) you can also edit **Authentication → Emails → Magic link** to include `{{ .Token }}`, and people can type the 6-digit code instead.

4. **Connect the app:** go to **Project Settings → API**, copy the **Project URL** and the **publishable key** (starts with `sb_publishable_`), then:

   ```bash
   cp .env.example .env.local
   ```

   Paste them into `.env.local`. This file is git-ignored. Never put the `service_role` / secret key in the app.
5. Restart with `npx expo start`. The **You** tab now shows **Sign in**.

Supabase's built-in email sender only sends a few emails per hour, which is fine for testing with friends. Before launch, add your own email provider under **Authentication → Emails → SMTP settings**.

**How sync works:** the first time you sign in on a phone, the gems you posted and your offline rankings and saves move into your account. After that, every rank, save and new gem is written to Supabase in order in the background. If you're offline, the You tab shows "Couldn't sync" with a retry button. Signing out puts the phone back on sample data.

**Friends:** add someone by their @handle on the You tab. Their rankings then show up on every gem ("Friends who went"), in the hero card on Discover and in the Friends filter.

## What's not built yet

- **Real-time updates.** Friends' new rankings show up the next time the app syncs (opening the app, adding a friend, or the retry button), not instantly.
- **Friend requests.** Following is one-way and doesn't need approval. All rankings are visible to signed-in users, like Beli.
- **Deleting gems you posted.** Not in the app yet. You can delete them in the Supabase dashboard.
- **Location.** The city is typed in; no map or "near me" yet.
- **Booking commissions.** "Book" opens a GetYourGuide search. Add an affiliate ID once you sign up for their partner program.
- **App icon and splash.** Still the Expo defaults.

## Ship to the App Store

You don't need Xcode: EAS builds in the cloud.

```bash
npx eas-cli@latest build --platform ios
npx eas-cli@latest submit --platform ios
```

You'll need an Apple Developer account ($99/year). To keep your name off the store listing, enroll as an organization (LLC) rather than an individual.
