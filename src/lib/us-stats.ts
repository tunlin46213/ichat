import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
  type QueryConstraint,
} from 'firebase/firestore';

import type { Message } from '@/lib/chat';
import { db } from '@/lib/firebase';

/*
 * "Us" page: numbers about one chat (first message, who talks more, emojis, streaks…).
 * Counted on this phone and remembered, so each visit only reads the messages that
 * arrived since the last one (Firestore free-plan friendly).
 */

export type UsStats = {
  v: 1;
  /** messages before this (the chat was deleted for me) don't count */
  hiddenBefore: number;
  /** exact createdAt of the newest message counted (where to continue) */
  through: { s: number; n: number } | null;
  /** text, photo, voice and location messages */
  total: number;
  bySender: Record<string, number>;
  photos: number;
  voice: number;
  voiceMs: number;
  calls: number;
  videoCalls: number;
  callMs: number;
  locations: number;
  emojis: Record<string, number>;
  /** 'YYYY-MM-DD' → messages that day (local time) */
  days: Record<string, number>;
  /** messages per hour of the day (local time) */
  hours: number[];
  first: { text: string; senderId: string; at: number } | null;
};

const PAGE = 400;
const KEY = (chatId: string) => `ichat.us.v1.${chatId}`;

// Single code-point emoji (no `u` flag needed); skin-tone modifiers are left out. From the
// older symbol blocks only real emoji (☀️ ☺️ ♥️ ⚡ ❤️ ✨ ✅ ❌ ⭐), not marks like ✓ ✔ ★.
const EMOJI =
  /[☀-☄☎☔☕☺♈-♓♥⚡⚽⛄⛅⛳⛵✅✈✌✨❌❣❤⭐]|\uD83C[\uDF00-\uDFFA]|\uD83D[\uDC00-\uDEFF]|\uD83E[\uDD00-\uDEFF]/g;

function empty(hiddenBefore: number): UsStats {
  return {
    v: 1,
    hiddenBefore,
    through: null,
    total: 0,
    bySender: {},
    photos: 0,
    voice: 0,
    voiceMs: 0,
    calls: 0,
    videoCalls: 0,
    callMs: 0,
    locations: 0,
    emojis: {},
    days: {},
    hours: Array(24).fill(0),
    first: null,
  };
}

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function preview(m: Message) {
  switch (m.type ?? 'text') {
    case 'image':
      return '📷 Photo';
    case 'audio':
      return '🎤 Voice message';
    case 'location':
      return '📍 Location';
    default:
      return m.text.slice(0, 200);
  }
}

function count(stats: UsStats, m: Message) {
  const at = m.createdAt;
  if (!at) return;
  stats.through = { s: at.seconds, n: at.nanoseconds };
  // Delivered scheduled messages keep `scheduled: true`; future ones are outside the query.
  if (m.deleted) return;
  const type = m.type ?? 'text';
  const when = at.toDate();

  for (const emoji of Object.values(m.reactions ?? {})) {
    for (const e of emoji.match(EMOJI) ?? []) stats.emojis[e] = (stats.emojis[e] ?? 0) + 1;
  }
  if (type === 'call') {
    stats.calls += 1;
    if (m.callType === 'video') stats.videoCalls += 1;
    if (m.callStatus === 'answered') stats.callMs += m.durationMs ?? 0;
    return;
  }
  if (type === 'text' && !m.text) return;

  stats.total += 1;
  stats.bySender[m.senderId] = (stats.bySender[m.senderId] ?? 0) + 1;
  const day = dayKey(when);
  stats.days[day] = (stats.days[day] ?? 0) + 1;
  stats.hours[when.getHours()] += 1;
  if (type === 'image') stats.photos += 1;
  else if (type === 'audio') {
    stats.voice += 1;
    stats.voiceMs += m.durationMs ?? 0;
  } else if (type === 'location') stats.locations += 1;
  else for (const e of m.text.match(EMOJI) ?? []) stats.emojis[e] = (stats.emojis[e] ?? 0) + 1;
  stats.first ??= { text: preview(m), senderId: m.senderId, at: at.toMillis() };
}

export async function cachedUsStats(chatId: string, hiddenBefore: number) {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(KEY(chatId))) ?? 'null') as UsStats | null;
    return saved?.v === 1 && saved.hiddenBefore === hiddenBefore ? saved : null;
  } catch {
    return null;
  }
}

/**
 * Counts everything new since the last visit. `onProgress` gets the running totals after
 * each page. Offline it stops early with what it has (and doesn't remember the gap).
 */
export async function loadUsStats(
  chatId: string,
  hiddenBefore: number,
  onProgress: (stats: UsStats) => void,
  isCancelled: () => boolean
) {
  const stats = (await cachedUsStats(chatId, hiddenBefore)) ?? empty(hiddenBefore);
  const now = Timestamp.now();
  for (;;) {
    const from: QueryConstraint[] = stats.through
      ? [where('createdAt', '>', new Timestamp(stats.through.s, stats.through.n))]
      : hiddenBefore
        ? [where('createdAt', '>', Timestamp.fromMillis(hiddenBefore))]
        : [];
    const snap = await getDocs(
      query(
        collection(db, 'chats', chatId, 'messages'),
        ...from,
        // Scheduled messages carry a future time: they count once it has come.
        where('createdAt', '<=', now),
        orderBy('createdAt'),
        limit(PAGE)
      )
    );
    if (isCancelled() || snap.metadata.fromCache) break;
    for (const d of snap.docs) count(stats, { id: d.id, ...d.data() } as Message);
    await AsyncStorage.setItem(KEY(chatId), JSON.stringify(stats)).catch(() => {});
    onProgress({ ...stats });
    if (snap.size < PAGE) break;
  }
  return stats;
}

// ── Derived numbers for the page ──

function nextDay(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + 1));
}

/** Longest run of consecutive days with messages, and the run that reaches today. */
export function streaks(days: Record<string, number>) {
  const keys = Object.keys(days).sort();
  let longest = 0;
  let run = 0;
  let prev = '';
  for (const k of keys) {
    run = prev && nextDay(prev) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = k;
  }
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86_400_000));
  // A streak still counts today until midnight even if nobody has written yet.
  const current = prev === today || prev === yesterday ? run : 0;
  return { longest, current };
}

export function topEmojis(emojis: Record<string, number>, n = 5) {
  return Object.entries(emojis)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
}

export function busiestDay(days: Record<string, number>) {
  let best: [string, number] | null = null;
  for (const entry of Object.entries(days)) if (!best || entry[1] > best[1]) best = entry;
  return best;
}

/** 'YYYY-MM' → messages, oldest first, for the last `n` months that have any. */
export function byMonth(days: Record<string, number>, n = 12) {
  const months: Record<string, number> = {};
  for (const [k, v] of Object.entries(days)) months[k.slice(0, 7)] = (months[k.slice(0, 7)] ?? 0) + v;
  return Object.entries(months)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-n);
}
