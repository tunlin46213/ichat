import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { notifyRecipient } from '@/lib/notify';

/** Push text for a nudge (the worker shows it on the lock screen even without previews). */
export const NUDGE_TEXT = '💗 Thinking of you';
/** A nudge older than this when it arrives (app was closed) doesn't play the animation. */
export const NUDGE_FRESH_MS = 2 * 60_000;
const MIN_GAP_MS = 15_000;

const lastSent = new Map<string, number>();

/**
 * "Thinking of you": no message, just my time in chat.nudges.{uid}. Their phone plays
 * hearts and a heartbeat buzz (components/nudge-watcher.tsx) and gets a push.
 * Returns false when I sent one to this chat a moment ago.
 */
export async function sendNudge(chatId: string, myUid: string) {
  const now = Date.now();
  if (now - (lastSent.get(chatId) ?? 0) < MIN_GAP_MS) return false;
  lastSent.set(chatId, now);
  try {
    await updateDoc(doc(db, 'chats', chatId), { [`nudges.${myUid}`]: serverTimestamp() });
  } catch (err) {
    lastSent.delete(chatId);
    throw err;
  }
  notifyRecipient(chatId, NUDGE_TEXT);
  return true;
}
