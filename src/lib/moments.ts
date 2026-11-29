import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Query,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { ensureChat, sendMessage, type SharedMoment } from '@/lib/chat';
import { auth, db } from '@/lib/firebase';
import type { PickedImage } from '@/lib/media';
import { submitReport, type ReportReason } from '@/lib/moderation';
import { post } from '@/lib/notify';

/*
 * Moments: a feed of posts (text + up to 9 photos) that stay, with likes and comments.
 *   moments/{id}                 authorId, text, photos[{id, width, height, thumb}],
 *                                likes{uid: ts}, commentCount, createdAt
 *   moments/{id}/comments/{id}   authorId, text, createdAt
 *   momentMedia/{photoId}        ownerId, data (base64 JPEG ≤ 1080 px), mime, visibleTo
 * `visibleTo` is who may see it: ['*'] for everyone on iChat, or the author plus the
 * people picked. Old posts without it count as everyone's (the rules agree).
 * Photos live in their own docs (like chat media) so the feed stays light; each one is
 * loaded only when its card is on screen.
 */

export const MAX_MOMENT_PHOTOS = 9;
export const MAX_MOMENT_TEXT = 1000;
export const MAX_COMMENT_TEXT = 500;

/** `size`: bytes of the stored JPEG (posts from Build 9 on; older ones are estimated). */
export type MomentPhoto = { id: string; width: number; height: number; thumb?: string; size?: number };

export type Moment = {
  id: string;
  authorId: string;
  text?: string;
  photos?: MomentPhoto[];
  likes?: Record<string, Timestamp | null>;
  commentCount?: number;
  /** ['*'] = everyone; else the author + the people picked (missing on old posts = everyone) */
  visibleTo?: string[];
  createdAt: Timestamp | null;
};

export const EVERYONE = '*';
/** Most people one moment can be shown to (the rules allow 20 entries incl. the author). */
export const MAX_AUDIENCE = 19;

export function isPublicMoment(m: Pick<Moment, 'visibleTo'>) {
  return !m.visibleTo || m.visibleTo.includes(EVERYONE);
}

/** The uids a private moment is shown to, besides its author ([] = everyone). */
export function audienceOf(m: Pick<Moment, 'visibleTo' | 'authorId'>) {
  return isPublicMoment(m) ? [] : (m.visibleTo ?? []).filter((u) => u !== m.authorId);
}

/** The comment a reply answers (name kept so it shows even if that comment is deleted). */
export type CommentReplyTo = { id: string; authorId: string; name: string };

export type MomentComment = {
  id: string;
  authorId: string;
  text: string;
  replyTo?: CommentReplyTo;
  /** uids @mentioned in the text */
  mentions?: string[];
  likes?: Record<string, Timestamp | null>;
  createdAt: Timestamp | null;
};

const momentRef = (id: string) => doc(db, 'moments', id);

/** `audience`: uids to show it to; empty = everyone on iChat. */
export async function postMoment(uid: string, text: string, photos: PickedImage[], audience: string[] = []) {
  const people = [...new Set(audience)].filter((u) => u && u !== uid).slice(0, MAX_AUDIENCE);
  const visibleTo = people.length ? [uid, ...people] : [EVERYONE];
  const batch = writeBatch(db);
  const ref = doc(collection(db, 'moments'));
  const stored: MomentPhoto[] = photos.slice(0, MAX_MOMENT_PHOTOS).map((p) => {
    const media = doc(collection(db, 'momentMedia'));
    batch.set(media, { ownerId: uid, data: p.base64, mime: 'image/jpeg', visibleTo });
    return {
      id: media.id,
      width: p.width,
      height: p.height,
      size: Math.round((p.base64.length * 3) / 4),
      ...(p.thumb ? { thumb: p.thumb } : {}),
    };
  });
  batch.set(ref, {
    authorId: uid,
    ...(text.trim() ? { text: text.trim().slice(0, MAX_MOMENT_TEXT) } : {}),
    photos: stored,
    commentCount: 0,
    visibleTo,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  return ref.id;
}

// Moments deleted from this phone (their page then leaves without "no longer available").
const deletedHere = new Set<string>();
export const wasDeletedHere = (id: string) => deletedHere.has(id);

export async function deleteMoment(moment: Moment) {
  deletedHere.add(moment.id);
  // Comments first (rules let the author delete them while the moment still exists).
  const comments = await getDocs(collection(db, 'moments', moment.id, 'comments'));
  const batch = writeBatch(db);
  for (const c of comments.docs.slice(0, 400)) batch.delete(c.ref);
  for (const p of moment.photos ?? []) batch.delete(doc(db, 'momentMedia', p.id));
  batch.delete(momentRef(moment.id));
  await batch.commit().catch((err) => {
    deletedHere.delete(moment.id);
    throw err;
  });
}

export function isLiked(moment: Moment, uid: string) {
  return !!moment.likes?.[uid];
}

export async function toggleLike(moment: Moment, uid: string) {
  const liked = isLiked(moment, uid);
  await updateDoc(momentRef(moment.id), { [`likes.${uid}`]: liked ? deleteField() : serverTimestamp() });
  if (!liked && moment.authorId !== uid) notifyMomentActivity(moment.id, 'like');
}

export async function addComment(
  momentId: string,
  authorId: string,
  text: string,
  replyTo?: CommentReplyTo,
  mentions: string[] = []
) {
  const clean = text.trim().slice(0, MAX_COMMENT_TEXT);
  if (!clean) return;
  // Comment and counter together, so the count never drifts from the comments.
  const batch = writeBatch(db);
  const ref = doc(collection(db, 'moments', momentId, 'comments'));
  const mentioned = [...new Set(mentions)].filter((uid) => uid !== authorId).slice(0, 10);
  batch.set(ref, {
    authorId,
    text: clean,
    ...(mentioned.length ? { mentions: mentioned } : {}),
    ...(replyTo ? { replyTo: { id: replyTo.id, authorId: replyTo.authorId, name: replyTo.name.slice(0, 60) } } : {}),
    createdAt: serverTimestamp(),
  });
  batch.update(momentRef(momentId), { commentCount: increment(1) });
  await batch.commit();
  notifyMomentActivity(momentId, 'comment', clean, replyTo?.id, ref.id);
}

export async function deleteComment(momentId: string, commentId: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'moments', momentId, 'comments', commentId));
  batch.update(momentRef(momentId), { commentCount: increment(-1) });
  await batch.commit();
}

export async function toggleCommentLike(momentId: string, comment: MomentComment, uid: string) {
  const liked = !!comment.likes?.[uid];
  await updateDoc(doc(db, 'moments', momentId, 'comments', comment.id), {
    [`likes.${uid}`]: liked ? deleteField() : serverTimestamp(),
  });
}

/** Report a moment to the admin (shows in the dashboard's Reports). */
export function reportMoment(moment: Moment, reporterId: string, reason: ReportReason) {
  return submitReport({
    reporterId,
    reportedUserId: moment.authorId,
    reason,
    messageId: `moment:${moment.id}`,
    messageText: moment.text ?? (moment.photos?.length ? `[${moment.photos.length} photo moment]` : ''),
  });
}

/** Sends a moment into a 1:1 chat as a preview card; returns the chat id. */
export async function shareMomentToChat(
  momentId: string,
  me: { uid: string; name: string },
  to: { uid: string; name: string },
  authorName: string
) {
  const snap = await getDoc(momentRef(momentId));
  if (!snap.exists()) throw new Error('moment/missing');
  const m = { id: snap.id, ...snap.data() } as Moment;
  const first = m.photos?.[0];
  const card: SharedMoment = {
    id: m.id,
    authorId: m.authorId,
    authorName: authorName.slice(0, 60),
    ...(m.text ? { text: m.text.slice(0, 200) } : {}),
    ...(first ? { photoId: first.id, ...(first.thumb ? { thumb: first.thumb } : {}), photoCount: m.photos!.length } : {}),
  };
  const who = m.authorId === me.uid ? 'my' : `${authorName.split(' ')[0]}'s`;
  const chatId = await ensureChat(me, to);
  await sendMessage(chatId, me.uid, to.uid, `Shared ${who} moment${m.text ? `: ${m.text.slice(0, 80)}` : ''}`, null, {
    moment: card,
  });
  return chatId;
}

/** Account deletion: remove my moments (with their photos and comments). */
export async function deleteMyMoments(uid: string) {
  const mine = await getDocs(query(collection(db, 'moments'), where('authorId', '==', uid), limit(200)));
  for (const d of mine.docs) await deleteMoment({ id: d.id, ...d.data() } as Moment).catch(() => {});
}

/** "Bae liked / commented on your moment" on the author's phone (push worker). */
function notifyMomentActivity(
  momentId: string,
  kind: 'like' | 'comment',
  text?: string,
  replyTo?: string,
  commentId?: string
) {
  post('/moment-activity', {
    momentId,
    kind,
    ...(text ? { text: text.slice(0, 120) } : {}),
    ...(replyTo ? { replyTo } : {}),
    // The worker reads @mentions from the saved comment itself.
    ...(commentId ? { commentId } : {}),
  }).catch(() => {});
}

// ── The moments I may see ──
//
// The rules only let me read public moments, ones shared with me, and my own, so the
// feed is three queries merged here: no composite index needed (sorted on the phone),
// and fine for a small circle of friends.

type Visible = { moments: Moment[]; error: string | null };
type Part = 'public' | 'shared' | 'mine' | 'legacy';

function canSee(m: Moment, myUid: string) {
  return m.authorId === myUid || isPublicMoment(m) || !!m.visibleTo?.includes(myUid);
}

function useVisibleMoments(myUid: string | undefined, reload = 0): Visible | null {
  const [state, setState] = useState<{ key: string; parts: Partial<Record<Part, Moment[]>>; error: string | null } | null>(null);
  const key = `${myUid ?? ''}:${reload}`;
  useEffect(() => {
    if (!myUid) return;
    const col = collection(db, 'moments');
    const queries: Record<Part, Query> = {
      public: query(col, where('visibleTo', 'array-contains', EVERYONE), limit(500)),
      shared: query(col, where('visibleTo', 'array-contains', myUid), limit(500)),
      mine: query(col, where('authorId', '==', myUid), limit(500)),
      // The old unfiltered feed: still works until the audience rules are published (and
      // keeps not-yet-backfilled old posts in view meanwhile); refused afterwards.
      legacy: query(col, orderBy('createdAt', 'desc'), limit(200)),
    };
    const unsubs = (Object.keys(queries) as Part[]).map((part) =>
      onSnapshot(
        queries[part],
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as Moment);
          if (part === 'mine') backfillAudience(list);
          setState((prev) => ({
            key,
            parts: { ...(prev?.key === key ? prev.parts : {}), [part]: list },
            error: prev?.key === key ? prev.error : null,
          }));
        },
        (err) =>
          setState((prev) => {
            const parts = prev?.key === key ? prev.parts : {};
            const error = prev?.key === key ? prev.error : null;
            // Refused once the audience rules are live: expected, not an error.
            if (part === 'legacy') return { key, parts: { ...parts, legacy: [] }, error };
            return { key, parts: { ...parts, [part]: parts[part] ?? [] }, error: err.code };
          })
      )
    );
    return () => unsubs.forEach((u) => u());
  }, [myUid, key]);

  if (!myUid || state?.key !== key) return null;
  const { parts } = state;
  if (!parts.public || !parts.shared || !parts.mine) return null;
  const byId = new Map<string, Moment>();
  for (const m of [...(parts.legacy ?? []).filter((m) => canSee(m, myUid)), ...parts.public, ...parts.shared, ...parts.mine]) {
    byId.set(m.id, m);
  }
  const moments = [...byId.values()].sort(
    (a, b) => (b.createdAt?.toMillis() ?? Infinity) - (a.createdAt?.toMillis() ?? Infinity)
  );
  return { moments, error: state.error };
}

/**
 * Posts from before audiences existed have no `visibleTo`, so the "public" query misses
 * them. Their author's phone marks them public once (the rules let only the author).
 */
const backfilled = new Set<string>();
function backfillAudience(mine: Moment[]) {
  const old = mine.filter((m) => !m.visibleTo && !backfilled.has(m.id));
  if (!old.length) return;
  const batch = writeBatch(db);
  for (const m of old.slice(0, 400)) {
    backfilled.add(m.id);
    batch.update(momentRef(m.id), { visibleTo: [EVERYONE] });
  }
  batch.commit().catch((err) => {
    old.forEach((m) => backfilled.delete(m.id));
    console.warn('Could not update old moments', err);
  });
}

/** Newest first; `count` grows as the feed scrolls; a new `reload` re-subscribes (pull to refresh). */
export function useMomentsFeed(enabled: boolean, count: number, reload = 0) {
  const state = useVisibleMoments(enabled ? auth.currentUser?.uid : undefined, reload);
  return state ? { moments: state.moments.slice(0, count), error: state.error } : null;
}

export function useMoment(id: string | undefined) {
  const [moment, setMoment] = useState<Moment | null | undefined>(undefined);
  useEffect(() => {
    if (!id) return;
    return onSnapshot(
      momentRef(id),
      (snap) => setMoment(snap.exists() ? ({ id: snap.id, ...snap.data({ serverTimestamps: 'estimate' }) } as Moment) : null),
      () => setMoment(null)
    );
  }, [id]);
  return moment;
}

export function useComments(momentId: string | undefined) {
  const [comments, setComments] = useState<MomentComment[] | null>(null);
  useEffect(() => {
    if (!momentId) return;
    return onSnapshot(
      query(collection(db, 'moments', momentId, 'comments'), orderBy('createdAt', 'asc'), limit(300)),
      (snap) =>
        setComments(
          snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as MomentComment)
        ),
      () => setComments([])
    );
  }, [momentId]);
  return comments;
}

/** The newest `count` comments, oldest first (the preview under a card in the feed). */
export function useRecentComments(momentId: string, enabled: boolean, count = 2) {
  const [state, setState] = useState<{ id: string; comments: MomentComment[] } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(
      query(collection(db, 'moments', momentId, 'comments'), orderBy('createdAt', 'desc'), limit(count)),
      (snap) =>
        setState({
          id: momentId,
          comments: snap.docs
            .map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as MomentComment)
            .reverse(),
        }),
      () => setState({ id: momentId, comments: [] })
    );
  }, [momentId, enabled, count]);
  return enabled && state?.id === momentId ? state.comments : [];
}

// Photos never change: keep them for the session.
const photoCache = new Map<string, Promise<string>>();

/** data: URI of a moment photo. */
export function loadMomentPhoto(photoId: string) {
  let pending = photoCache.get(photoId);
  if (!pending) {
    const ref = doc(db, 'momentMedia', photoId);
    // My own just-posted photo is in the local cache before the server has it (the feed
    // shows the post right away), so look there first.
    pending = getDocFromCache(ref)
      .then((snap) => (snap.exists() ? snap : getDoc(ref)))
      .catch(() => getDoc(ref))
      .then((snap) => {
        const data = snap.get('data') as string | undefined;
        if (!data) throw new Error('moment/missing');
        return `data:image/jpeg;base64,${data}`;
      });
    pending.catch(() => photoCache.delete(photoId));
    photoCache.set(photoId, pending);
  }
  return pending;
}

const RETRY_MS = [1500, 4000, 10_000];

export function useMomentPhoto(photoId: string) {
  const [state, setState] = useState<{ id: string; uri: string | null; failed: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A post can show up a moment before its photos reach the server: try again a few times.
    const attempt = (n: number) => {
      loadMomentPhoto(photoId).then(
        (uri) => active && setState({ id: photoId, uri, failed: false }),
        () => {
          if (!active) return;
          if (n < RETRY_MS.length) timer = setTimeout(() => attempt(n + 1), RETRY_MS[n]);
          else setState({ id: photoId, uri: null, failed: true });
        }
      );
    };
    attempt(0);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [photoId]);
  return state?.id === photoId ? state : { uri: null, failed: false };
}

// ── "New moments" dot on the tab ──

const SEEN_KEY = 'ichat.momentsSeenAt';
let seenAt = 0;
const seenListeners = new Set<() => void>();
AsyncStorage.getItem(SEEN_KEY)
  .then((v) => {
    seenAt = Number(v) || 0;
    seenListeners.forEach((l) => l());
  })
  .catch(() => {});

/** When I last looked at the feed (0 = never): posts after it are "new". */
export function getMomentsSeenAt() {
  return seenAt;
}

/** Opening the feed marks everything up to now as seen. */
export function markMomentsSeen() {
  seenAt = Date.now();
  seenListeners.forEach((l) => l());
  AsyncStorage.setItem(SEEN_KEY, String(seenAt)).catch(() => {});
}

/** Someone else posted after I last opened Moments. */
export function useNewMoments(myUid: string | undefined) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const l = () => setTick((n) => n + 1);
    seenListeners.add(l);
    return () => {
      seenListeners.delete(l);
    };
  }, []);
  const latest = useVisibleMoments(myUid)?.moments.find((m) => m.authorId !== myUid);
  const at = latest?.createdAt?.toMillis() ?? 0;
  return !!latest && at > seenAt && seenAt > 0;
}

// ── Someone's moments (contact profile grid, "On this day") ──

/** A person's moments that I may see, newest first. */
export function useUserMoments(uid: string | undefined, max = 60) {
  const state = useVisibleMoments(uid ? auth.currentUser?.uid : undefined);
  if (!uid || !state) return null;
  return state.moments.filter((m) => m.authorId === uid).slice(0, max);
}

export type MomentMemory = { moment: Moment; label: string };

/** My moment from this day a year (or more) ago, or a month ago. */
export function findMomentMemory(mine: Moment[], now = new Date()): MomentMemory | null {
  const sameDay = (d: Date) => d.getDate() === now.getDate();
  for (const m of mine) {
    const at = m.createdAt?.toDate();
    if (!at || !sameDay(at)) continue;
    const years = now.getFullYear() - at.getFullYear();
    if (years >= 1 && at.getMonth() === now.getMonth()) {
      return { moment: m, label: years === 1 ? '1 year ago today' : `${years} years ago today` };
    }
  }
  for (const m of mine) {
    const at = m.createdAt?.toDate();
    if (!at || !sameDay(at)) continue;
    const months = (now.getFullYear() - at.getFullYear()) * 12 + now.getMonth() - at.getMonth();
    if (months === 1) return { moment: m, label: '1 month ago today' };
  }
  return null;
}

const MEMORY_KEY = 'ichat.momentMemoryHidden';

/** "Not today" for the On this day card. */
export async function isMemoryHiddenToday() {
  return (await AsyncStorage.getItem(MEMORY_KEY).catch(() => null)) === new Date().toDateString();
}

export function hideMemoryToday() {
  AsyncStorage.setItem(MEMORY_KEY, new Date().toDateString()).catch(() => {});
}

// ── Draft of an unfinished moment ──

const DRAFT_KEY = 'ichat.momentDraft';
/** AsyncStorage is small on Android (≈ 6 MB in all): only keep photos if they fit. */
const DRAFT_PHOTO_BUDGET = 2_500_000;

export type MomentDraft = { text: string; photos: PickedImage[] };

export async function loadMomentDraft(): Promise<MomentDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    const draft = raw ? (JSON.parse(raw) as MomentDraft) : null;
    return draft && (draft.text?.trim() || draft.photos?.length) ? draft : null;
  } catch {
    return null;
  }
}

/** Returns false when the photos were too big to keep (the text is still saved). */
export async function saveMomentDraft(draft: MomentDraft) {
  if (!draft.text.trim() && !draft.photos.length) {
    await clearMomentDraft();
    return true;
  }
  const size = draft.photos.reduce((n, p) => n + p.base64.length, 0);
  const keepPhotos = size <= DRAFT_PHOTO_BUDGET;
  await AsyncStorage.setItem(
    DRAFT_KEY,
    JSON.stringify({ text: draft.text, photos: keepPhotos ? draft.photos : [] })
  ).catch(() => {});
  return keepPhotos;
}

export function clearMomentDraft() {
  return AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
}
