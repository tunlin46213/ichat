import { deleteField, doc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';

import type { Chat } from '@/lib/chat';
import { db } from '@/lib/firebase';

/*
 * Shared lists in a chat (groceries, places to go, films to watch). Both people add,
 * tick and remove items. Stored on the chat doc (chats/{id}.lists, like countdowns) and
 * written field by field, so two phones editing at once don't overwrite each other.
 */

export type ListItem = {
  text: string;
  by: string;
  at: Timestamp | null;
  /** who ticked it (null / missing = still to do) */
  doneBy?: string | null;
  doneAt?: Timestamp | null;
};

export type SharedList = {
  title: string;
  emoji: string;
  by: string;
  at: Timestamp | null;
  items?: Record<string, ListItem | null>;
};

export type ListView = SharedList & { id: string; open: ListItemView[]; done: ListItemView[] };
export type ListItemView = ListItem & { id: string };

export const LIST_EMOJIS = ['🛒', '✅', '📍', '✈️', '🎬', '🍽️', '🎁', '📚', '🏠', '💡'];
export const MAX_LIST_ITEMS = 200;
export const ITEM_MAX = 120;

const chatRef = (chatId: string) => doc(db, 'chats', chatId);
const newId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const millis = (t: Timestamp | null | undefined) => t?.toMillis() ?? Number.MAX_SAFE_INTEGER;

/** Lists with their items split into to-do (oldest first) and done (latest first). */
export function chatLists(chat: Pick<Chat, 'lists'> | null | undefined): ListView[] {
  return Object.entries(chat?.lists ?? {})
    .filter((e): e is [string, SharedList] => !!e[1]?.title)
    .map(([id, list]) => {
      const items = Object.entries(list.items ?? {})
        .filter((e): e is [string, ListItem] => !!e[1]?.text)
        .map(([itemId, item]) => ({ id: itemId, ...item }));
      return {
        id,
        ...list,
        open: items.filter((i) => !i.doneBy).sort((a, b) => millis(a.at) - millis(b.at)),
        done: items.filter((i) => i.doneBy).sort((a, b) => millis(b.doneAt) - millis(a.doneAt)),
      };
    })
    .sort((a, b) => millis(a.at) - millis(b.at));
}

export async function addList(chatId: string, by: string, title: string, emoji: string) {
  const id = newId();
  await updateDoc(chatRef(chatId), {
    [`lists.${id}`]: { title: title.trim().slice(0, 40), emoji, by, at: serverTimestamp(), items: {} },
  });
  return id;
}

export function removeList(chatId: string, listId: string) {
  return updateDoc(chatRef(chatId), { [`lists.${listId}`]: deleteField() });
}

export function renameList(chatId: string, listId: string, title: string, emoji: string) {
  return updateDoc(chatRef(chatId), {
    [`lists.${listId}.title`]: title.trim().slice(0, 40),
    [`lists.${listId}.emoji`]: emoji,
  });
}

export function addItem(chatId: string, listId: string, by: string, text: string) {
  return updateDoc(chatRef(chatId), {
    [`lists.${listId}.items.${newId()}`]: { text: text.trim().slice(0, ITEM_MAX), by, at: serverTimestamp() },
  });
}

export function setItemDone(chatId: string, listId: string, itemId: string, uid: string | null) {
  return updateDoc(chatRef(chatId), {
    [`lists.${listId}.items.${itemId}.doneBy`]: uid,
    [`lists.${listId}.items.${itemId}.doneAt`]: uid ? serverTimestamp() : null,
  });
}

export function removeItem(chatId: string, listId: string, itemId: string) {
  return updateDoc(chatRef(chatId), { [`lists.${listId}.items.${itemId}`]: deleteField() });
}

/** Removes every ticked item of a list. */
export function clearDone(chatId: string, list: ListView) {
  if (!list.done.length) return Promise.resolve();
  return updateDoc(
    chatRef(chatId),
    Object.fromEntries(list.done.map((i) => [`lists.${list.id}.items.${i.id}`, deleteField()]))
  );
}
