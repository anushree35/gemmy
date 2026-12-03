// Everything that talks to Supabase. Only called when the backend is configured and you're signed in.
import { bandScore, emptyRanks, SENTIMENTS } from './ranking';
import { MEDIA_BUCKET, supabase } from './supabase';
import type { FriendTake, Gem, Media, RankState, SceneKey, Sentiment } from './types';

function db() {
  if (!supabase) throw new Error('Backend not configured');
  return supabase;
}

type GemRow = {
  id: string;
  name: string;
  area: string;
  city: string;
  region: string | null;
  country: string;
  category: string;
  tags: string[];
  tip: string | null;
  wiki_title: string | null;
  base_score: number | null;
  pair_name: string | null;
  pair_distance: string | null;
  pair_query: string | null;
  created_by: string | null;
  created_at: string;
  gem_media: MediaRow[];
};

type MediaRow = {
  position: number;
  kind: 'scene' | 'photo' | 'video';
  scene: string | null;
  /** Our own storage (photos people upload). */
  path: string | null;
  /** Or a Wikimedia Commons photo, with its credit. */
  url: string | null;
  credit_text: string | null;
  credit_url: string | null;
  duration_ms: number | null;
};

const publicUrl = (path: string) => db().storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;

function toGem(row: GemRow, score: number | undefined, me: string): Gem {
  const media: Media[] = [...row.gem_media]
    .sort((a, b) => a.position - b.position)
    .map((m): Media =>
      m.kind === 'scene'
        ? { kind: 'scene', scene: (m.scene ?? 'sunset') as SceneKey }
        : m.kind === 'video'
          ? { kind: 'video', uri: publicUrl(m.path ?? ''), durationMs: m.duration_ms ?? undefined }
          : m.url
            ? { kind: 'photo', uri: m.url, credit: m.credit_text ? { text: m.credit_text, url: m.credit_url ?? undefined } : undefined }
            : { kind: 'photo', uri: publicUrl(m.path ?? '') },
    );
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    city: row.city,
    region: row.region ?? undefined,
    country: row.country,
    category: row.category,
    tags: row.tags,
    tip: row.tip ?? undefined,
    media: media.length ? media : [{ kind: 'scene', scene: 'sunset' }],
    communityScore: score,
    friends: [],
    pairWith: row.pair_name ? { name: row.pair_name, distance: row.pair_distance ?? '', bookQuery: row.pair_query ?? row.pair_name } : undefined,
    createdByMe: row.created_by === me,
    wikiTitle: row.wiki_title ?? undefined,
    createdAt: Date.parse(row.created_at),
  };
}

const TAKE_TEXT: Record<Sentiment, string> = { loved: 'loved it', fine: 'thought it was fine', disliked: 'wasn’t into it' };

export type RemoteSnapshot = {
  gems: Record<string, Gem>;
  ranks: RankState;
  saved: string[];
  following: { id: string; handle: string; display_name: string | null; color: string }[];
};

/** Pull everything the app needs in one go. */
export async function fetchSnapshot(me: string): Promise<RemoteSnapshot> {
  const s = db();
  const [gemsRes, statsRes, mineRes, savesRes, followsRes] = await Promise.all([
    s.from('gems').select('*, gem_media(position, kind, scene, path, url, credit_text, credit_url, duration_ms)').order('created_at', { ascending: false }).limit(500),
    s.from('gem_stats').select('gem_id, score'),
    s.from('rankings').select('gem_id, sentiment, position').eq('user_id', me),
    s.from('saves').select('gem_id').eq('user_id', me).order('created_at', { ascending: false }),
    s.from('follows').select('followee, profiles!follows_followee_fkey(id, handle, display_name, color)').eq('follower', me),
  ]);
  for (const r of [gemsRes, statsRes, mineRes, savesRes, followsRes]) if (r.error) throw r.error;

  const stats = new Map((statsRes.data ?? []).map((r: { gem_id: string; score: number | null }) => [r.gem_id, r.score ?? undefined]));
  const gems: Record<string, Gem> = {};
  for (const row of (gemsRes.data ?? []) as GemRow[]) gems[row.id] = toGem(row, stats.get(row.id), me);

  const ranks = emptyRanks();
  const mine = (mineRes.data ?? []) as { gem_id: string; sentiment: Sentiment; position: number }[];
  for (const sent of SENTIMENTS) {
    ranks[sent] = mine.filter((r) => r.sentiment === sent).sort((a, b) => a.position - b.position).map((r) => r.gem_id);
  }

  type FollowRow = { followee: string; profiles: RemoteSnapshot['following'][number] | null };
  const following = ((followsRes.data ?? []) as unknown as FollowRow[]).map((f) => f.profiles).filter((p): p is RemoteSnapshot['following'][number] => !!p);

  // Friends' rankings, attached to each gem.
  if (following.length) {
    const ids = following.map((f) => f.id);
    const { data, error } = await s.from('rankings').select('user_id, gem_id, sentiment, score').in('user_id', ids).limit(2000);
    if (error) throw error;
    const byId = new Map(following.map((f) => [f.id, f]));
    for (const r of (data ?? []) as { user_id: string; gem_id: string; sentiment: Sentiment; score: number }[]) {
      const gem = gems[r.gem_id];
      const who = byId.get(r.user_id);
      if (!gem || !who) continue;
      const take: FriendTake = {
        userId: who.id,
        name: who.display_name || `@${who.handle}`,
        color: who.color,
        rankText: TAKE_TEXT[r.sentiment],
        score: Number(r.score),
      };
      gem.friends.push(take);
    }
    for (const gem of Object.values(gems)) gem.friends.sort((a, b) => b.score - a.score);
  }

  return { gems, ranks, saved: (savesRes.data ?? []).map((r: { gem_id: string }) => r.gem_id), following };
}

/** Write the whole ranked list (it's small) so positions and scores stay consistent. */
export async function pushRanks(me: string, ranks: RankState) {
  const s = db();
  const rows = SENTIMENTS.flatMap((sent) =>
    ranks[sent].map((gem_id, i) => ({
      user_id: me,
      gem_id,
      sentiment: sent,
      position: i,
      score: bandScore(sent, i, ranks[sent].length),
      updated_at: new Date().toISOString(),
    })),
  );
  if (rows.length) {
    const { error } = await s.from('rankings').upsert(rows, { onConflict: 'user_id,gem_id' });
    if (error) throw error;
  }
  const keep = rows.map((r) => r.gem_id);
  let del = s.from('rankings').delete().eq('user_id', me);
  if (keep.length) del = del.not('gem_id', 'in', `(${keep.map((k) => `"${k}"`).join(',')})`);
  const { error } = await del;
  if (error) throw error;
}

export async function pushSave(me: string, gemId: string, on: boolean) {
  const s = db();
  const { error } = on
    ? await s.from('saves').upsert({ user_id: me, gem_id: gemId }, { onConflict: 'user_id,gem_id' })
    : await s.from('saves').delete().eq('user_id', me).eq('gem_id', gemId);
  if (error) throw error;
}

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/heic': 'heic',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
};

function guessType(m: Extract<Media, { kind: 'photo' | 'video' }>): string {
  if (m.mimeType && EXT[m.mimeType]) return m.mimeType;
  const ext = m.uri.split('?')[0].split('.').pop()?.toLowerCase();
  const found = Object.entries(EXT).find(([, e]) => e === ext || (ext === 'jpeg' && e === 'jpg'));
  if (found) return found[0];
  return m.kind === 'video' ? 'video/mp4' : 'image/jpeg';
}

/** Upload a new gem's photos/videos, then create the gem. Returns the gem with hosted media URLs. */
export async function createGem(me: string, gem: Gem): Promise<Gem> {
  const s = db();
  const uploaded: { media: Media; row: Omit<MediaRow, 'kind'> & { gem_id: string; kind: Media['kind'] } }[] = [];
  const blank = { scene: null, path: null, url: null, credit_text: null, credit_url: null, duration_ms: null };

  for (const [i, m] of gem.media.entries()) {
    if (m.kind === 'scene') {
      uploaded.push({ media: m, row: { ...blank, gem_id: gem.id, position: i, kind: 'scene', scene: m.scene } });
      continue;
    }
    // Famous-sight photos stay on Wikimedia Commons; we just keep the link and the credit.
    if (m.kind === 'photo' && /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(m.uri)) {
      uploaded.push({
        media: m,
        row: { ...blank, gem_id: gem.id, position: i, kind: 'photo', url: m.uri, credit_text: m.credit?.text ?? null, credit_url: m.credit?.url ?? null },
      });
      continue;
    }
    const contentType = guessType(m);
    const path = `${me}/${gem.id}/${i}.${EXT[contentType]}`;
    const body = await fetch(m.uri).then((r) => r.arrayBuffer());
    const { error } = await s.storage.from(MEDIA_BUCKET).upload(path, body, { contentType, upsert: true });
    if (error) throw error;
    const hosted: Media = m.kind === 'video' ? { kind: 'video', uri: publicUrl(path), durationMs: m.durationMs } : { kind: 'photo', uri: publicUrl(path) };
    uploaded.push({ media: hosted, row: { ...blank, gem_id: gem.id, position: i, kind: m.kind, path, duration_ms: m.kind === 'video' ? (m.durationMs ?? null) : null } });
  }

  const { error: gemErr } = await s.from('gems').insert({
    id: gem.id,
    name: gem.name,
    area: gem.area,
    city: gem.city,
    region: gem.region ?? null,
    country: gem.country,
    category: gem.category,
    tags: gem.tags,
    tip: gem.tip ?? null,
    wiki_title: gem.wikiTitle ?? null,
    created_by: me,
  });
  if (gemErr && gemErr.code !== '23505') throw gemErr; // 23505: already uploaded on an earlier try

  if (uploaded.length) {
    const { error: mediaErr } = await s.from('gem_media').upsert(
      uploaded.map((u) => u.row),
      { onConflict: 'gem_id,position' },
    );
    // A famous sight someone else already added keeps their photos (the database only lets
    // creators change a gem's media), so that refusal is fine.
    const someoneElses = gemErr?.code === '23505' && mediaErr?.code === '42501';
    if (mediaErr && !someoneElses) throw mediaErr;
  }

  return { ...gem, media: uploaded.map((u) => u.media) };
}

export async function follow(me: string, handle: string) {
  const s = db();
  const clean = handle.trim().toLowerCase().replace(/^@/, '');
  const { data, error } = await s.from('profiles').select('id').eq('handle', clean).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error(`No one is called @${clean} yet.`);
  if (data.id === me) throw new Error('That’s you!');
  const { error: e2 } = await s.from('follows').upsert({ follower: me, followee: data.id }, { onConflict: 'follower,followee' });
  if (e2) throw e2;
}

export async function unfollow(me: string, userId: string) {
  const { error } = await db().from('follows').delete().eq('follower', me).eq('followee', userId);
  if (error) throw error;
}
