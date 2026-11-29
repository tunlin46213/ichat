import { doc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';

import { db } from '@/lib/firebase';

/*
 * Mood status: an emoji (and a few words) next to my name for a day — "😴 Sleepy",
 * "🤒 Sick". Lives on my public profile (users/{uid}.mood) and hides itself after
 * MOOD_MS, so nobody has to remember to clear it.
 */

export type Mood = { emoji: string; text: string; at: Timestamp | null };

export const MOOD_MS = 24 * 3600_000;
export const MOOD_TEXT_MAX = 40;

export const MOODS: { emoji: string; text: string }[] = [
  { emoji: '😊', text: 'Happy' },
  { emoji: '🥰', text: 'In love' },
  { emoji: '🎉', text: 'Excited' },
  { emoji: '😌', text: 'Chilling' },
  { emoji: '😴', text: 'Sleepy' },
  { emoji: '🥱', text: 'Tired' },
  { emoji: '😤', text: 'Stressed' },
  { emoji: '😢', text: 'Sad' },
  { emoji: '🤒', text: 'Sick' },
  { emoji: '🍜', text: 'Hungry' },
  { emoji: '💼', text: 'Busy' },
  { emoji: '📚', text: 'Studying' },
  { emoji: '🏃', text: 'Out & about' },
  { emoji: '✈️', text: 'Travelling' },
  { emoji: '🎮', text: 'Gaming' },
  { emoji: '🙏', text: 'Praying' },
];

/** The mood while it is still today's (a just-set one has no server time yet). */
export function currentMood(mood: Mood | null | undefined, now = Date.now()): Mood | null {
  if (!mood?.emoji) return null;
  const at = mood.at?.toMillis() ?? now;
  return now - at < MOOD_MS ? mood : null;
}

/** "😴 Sleepy" */
export function formatMood(mood: Mood | null | undefined, now = Date.now()) {
  const m = currentMood(mood, now);
  if (!m) return null;
  return m.text ? `${m.emoji} ${m.text}` : m.emoji;
}

export function setMood(uid: string, emoji: string, text: string) {
  return setDoc(
    doc(db, 'users', uid),
    { mood: { emoji, text: text.trim().slice(0, MOOD_TEXT_MAX), at: serverTimestamp() } },
    { merge: true }
  );
}

export function clearMood(uid: string) {
  return setDoc(doc(db, 'users', uid), { mood: null }, { merge: true });
}
