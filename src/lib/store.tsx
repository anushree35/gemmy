import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import type React from 'react';

import * as api from './api';
import { useAuth } from './auth';
import { DEFAULT_PLACE, DESTINATIONS } from './places';
import { insertGem } from './ranking';
import { SEED_GEMS, SEED_RANKS } from './seed';
import type { Gem, Place, RankState, Sentiment } from './types';

const STORAGE_KEY = 'gemmy:v1';

export type Friend = api.RemoteSnapshot['following'][number];
export type SyncStatus = { state: 'offline' | 'syncing' | 'synced' | 'error'; message?: string };

type State = {
  hydrated: boolean;
  gems: Record<string, Gem>;
  ranks: RankState;
  saved: string[];
  /** Gems you've been to but haven't ranked yet. */
  toRank: string[];
  following: Friend[];
  /** The place you're exploring on the Discover tab. */
  place: Place;
  /** Goes up each time you pick a new place, so Discover can play its "Explore ___!" arrival. Not saved. */
  arrivals: number;
  sync: SyncStatus;
};

type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'remote'; snap: api.RemoteSnapshot }
  | { type: 'addGem'; gem: Gem; queue: boolean }
  | { type: 'updateGem'; gem: Gem }
  | { type: 'rank'; gemId: string; sentiment: Sentiment; index: number }
  | { type: 'toggleSave'; gemId: string }
  | { type: 'markBeen'; gemId: string }
  | { type: 'sync'; sync: SyncStatus }
  | { type: 'setPlace'; place: Place }
  | { type: 'reset' };

function initial(): State {
  return {
    hydrated: false,
    gems: Object.fromEntries(SEED_GEMS.map((g) => [g.id, g])),
    ranks: SEED_RANKS,
    saved: ['thimble-islands', 'kent-falls'],
    toRank: ['mystic-seaport'],
    following: [],
    place: DEFAULT_PLACE,
    arrivals: 0,
    sync: { state: 'offline' },
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate': {
      // A saved curated destination picks up its latest photo and tagline.
      const saved = action.state.place;
      const place = saved ? (DESTINATIONS.find((d) => d.id === saved.id) ?? saved) : state.place;
      return { ...state, ...action.state, place, gems: { ...state.gems, ...action.state.gems }, sync: state.sync, arrivals: state.arrivals, hydrated: true };
    }
    case 'remote': {
      const { snap } = action;
      const ranked = new Set(Object.values(snap.ranks).flat());
      return {
        ...state,
        gems: snap.gems,
        ranks: snap.ranks,
        saved: snap.saved,
        following: snap.following,
        toRank: state.toRank.filter((id) => snap.gems[id] && !ranked.has(id)),
      };
    }
    case 'addGem':
      return {
        ...state,
        gems: { ...state.gems, [action.gem.id]: action.gem },
        toRank: action.queue ? [action.gem.id, ...state.toRank.filter((x) => x !== action.gem.id)] : state.toRank,
      };
    case 'updateGem':
      return { ...state, gems: { ...state.gems, [action.gem.id]: action.gem } };
    case 'rank':
      return {
        ...state,
        ranks: insertGem(state.ranks, action.gemId, action.sentiment, action.index),
        toRank: state.toRank.filter((x) => x !== action.gemId),
      };
    case 'toggleSave':
      return {
        ...state,
        saved: state.saved.includes(action.gemId) ? state.saved.filter((x) => x !== action.gemId) : [action.gemId, ...state.saved],
      };
    case 'markBeen':
      return state.toRank.includes(action.gemId) ? state : { ...state, toRank: [action.gemId, ...state.toRank] };
    case 'sync':
      return { ...state, sync: action.sync };
    case 'setPlace':
      return { ...state, place: action.place, arrivals: state.arrivals + 1 };
    case 'reset':
      return { ...initial(), place: state.place, arrivals: state.arrivals, hydrated: true };
  }
}

type Store = State & {
  signedIn: boolean;
  /** Adds a gem (yours, or a famous sight). By default it also goes into your to-rank queue. */
  addGem: (gem: Gem, opts?: { queue?: boolean }) => void;
  rank: (gemId: string, sentiment: Sentiment, index: number) => void;
  toggleSave: (gemId: string) => void;
  markBeen: (gemId: string) => void;
  setPlace: (place: Place) => void;
  follow: (handle: string) => Promise<void>;
  unfollow: (userId: string) => Promise<void>;
  refresh: () => Promise<void>;
  reset: () => void;
};

// Kept on globalThis so editing other files during development (Fast Refresh)
// doesn't create a second context and break screens that are already open.
const g = globalThis as { __gemmyStoreCtx?: React.Context<Store | null> };
const Ctx = (g.__gemmyStoreCtx ??= createContext<Store | null>(null));

const errorText = (e: unknown) => {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : '';
  return /fetch|network/i.test(msg) ? 'you look offline' : msg || 'something went wrong';
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const me = profile?.id ?? null;
  const [state, dispatch] = useReducer(reducer, undefined, initial);

  // Latest state for async work, and a queue so server writes happen in order.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback((job: () => Promise<unknown>) => {
    queue.current = queue.current
      .then(job)
      .then(() => dispatch({ type: 'sync', sync: { state: 'synced' } }))
      .catch((e) => dispatch({ type: 'sync', sync: { state: 'error', message: errorText(e) } }));
    return queue.current;
  }, []);

  // Load what's saved on this device.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => dispatch({ type: 'hydrate', state: raw ? JSON.parse(raw) : {} }))
      .catch(() => dispatch({ type: 'hydrate', state: {} }));
  }, []);

  // Save to this device.
  useEffect(() => {
    if (!state.hydrated) return;
    const { hydrated: _h, sync: _s, arrivals: _a, ...rest } = state;
    const mine = Object.fromEntries(Object.entries(rest.gems).filter(([, gem]) => gem.createdByMe));
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...rest, gems: mine })).catch(() => {});
  }, [state]);

  const pull = useCallback(async (userId: string) => {
    let snap = await api.fetchSnapshot(userId);

    const local = stateRef.current;
    const known = new Set(Object.keys(snap.gems));

    // Upload any gem you made that isn't on the server yet (made offline, or an upload failed).
    let uploaded = false;
    for (const gem of Object.values(local.gems)) {
      if (gem.createdByMe && !known.has(gem.id)) {
        await api.createGem(userId, gem);
        known.add(gem.id);
        uploaded = true;
      }
    }

    // First sign-in on this phone: move your offline rankings and saves into your account.
    const serverEmpty = Object.values(snap.ranks).every((b) => b.length === 0) && snap.saved.length === 0;
    if (serverEmpty) {
      const keep = (ids: string[]) => ids.filter((id) => known.has(id));
      const ranks: RankState = { loved: keep(local.ranks.loved), fine: keep(local.ranks.fine), disliked: keep(local.ranks.disliked) };
      await api.pushRanks(userId, ranks);
      for (const id of keep(local.saved)) await api.pushSave(userId, id, true);
    } else {
      // Your account already has rankings; keep any you made on this phone that it doesn't know about.
      const remoteRanked = new Set(Object.values(snap.ranks).flat());
      let merged = snap.ranks;
      let changed = false;
      for (const [sent, ids] of Object.entries(local.ranks) as [Sentiment, string[]][]) {
        ids.forEach((id, i) => {
          if (known.has(id) && !remoteRanked.has(id) && local.gems[id]?.createdByMe) {
            merged = insertGem(merged, id, sent, i);
            changed = true;
          }
        });
      }
      if (changed) await api.pushRanks(userId, merged);
      uploaded = uploaded || changed;
    }
    if (serverEmpty || uploaded) snap = await api.fetchSnapshot(userId);
    dispatch({ type: 'remote', snap });
  }, []);

  // Sync whenever you sign in (with a profile).
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (!state.hydrated) return;
    if (me) {
      wasSignedIn.current = true;
      dispatch({ type: 'sync', sync: { state: 'syncing' } });
      enqueue(() => pull(me));
    } else if (wasSignedIn.current) {
      // Signed out: don't leave someone's account data on a shared phone.
      wasSignedIn.current = false;
      dispatch({ type: 'reset' });
    }
  }, [me, state.hydrated, enqueue, pull]);

  const value = useMemo<Store>(
    () => ({
      ...state,
      signedIn: !!me,
      addGem: (gem, opts) => {
        dispatch({ type: 'addGem', gem, queue: opts?.queue ?? true });
        if (me) {
          dispatch({ type: 'sync', sync: { state: 'syncing' } });
          enqueue(async () => dispatch({ type: 'updateGem', gem: await api.createGem(me, gem) }));
        }
      },
      rank: (gemId, sentiment, index) => {
        const next = insertGem(stateRef.current.ranks, gemId, sentiment, index);
        dispatch({ type: 'rank', gemId, sentiment, index });
        if (me) enqueue(() => api.pushRanks(me, next));
      },
      toggleSave: (gemId) => {
        const on = !stateRef.current.saved.includes(gemId);
        dispatch({ type: 'toggleSave', gemId });
        if (me) enqueue(() => api.pushSave(me, gemId, on));
      },
      markBeen: (gemId) => dispatch({ type: 'markBeen', gemId }),
      setPlace: (place) => dispatch({ type: 'setPlace', place }),
      follow: async (handle) => {
        if (!me) throw new Error('Sign in to add friends.');
        await api.follow(me, handle);
        await enqueue(() => pull(me));
      },
      unfollow: async (userId) => {
        if (!me) return;
        await api.unfollow(me, userId);
        await enqueue(() => pull(me));
      },
      refresh: async () => {
        if (!me) return;
        dispatch({ type: 'sync', sync: { state: 'syncing' } });
        await enqueue(() => pull(me));
      },
      reset: () => dispatch({ type: 'reset' }),
    }),
    [state, me, enqueue, pull],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

export function newId(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
  return `${slug || 'gem'}-${Date.now().toString(36)}`;
}
