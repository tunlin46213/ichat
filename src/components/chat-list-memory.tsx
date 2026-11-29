import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { MemoryCard, MemorySheet } from '@/components/chat/memory-card';
import { useAuth } from '@/context/auth';
import { haptics } from '@/lib/haptics';
import { isArchivedFor, otherMemberId, type Chat } from '@/lib/chat';
import { dismissMemory, findMemory, type Memory } from '@/lib/memories';

/**
 * Memory Lane on the chat list: today's "On this day" from any chat (the same one the
 * chat itself shows at its top). Looked up once a day per chat and remembered.
 */
export function ChatListMemory({ chats, myUid, nameOf }: {
  chats: Chat[] | null;
  myUid: string;
  nameOf: (chat: Chat) => string;
}) {
  const { displayName } = useAuth();
  const [found, setFound] = useState<{ chatId: string; memory: Memory } | null>(null);
  const [open, setOpen] = useState(false);

  // Stable while messages come and go: only which chats there are (and their clear time).
  const key = (chats ?? [])
    .filter((c) => !isArchivedFor(c, myUid))
    .map((c) => `${c.id}|${c.hiddenAt?.[myUid]?.toMillis() ?? 0}`)
    .sort()
    .join(',');

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    (async () => {
      for (const part of key.split(',')) {
        const [chatId, hidden] = part.split('|');
        try {
          const memory = await findMemory(chatId, Number(hidden) || 0);
          if (cancelled) return;
          if (memory) return setFound({ chatId, memory });
        } catch {
          return; // offline: try again next time the list changes
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [key]);

  const chat = found ? chats?.find((c) => c.id === found.chatId) : null;
  if (!found || !chat) return null;
  const otherId = otherMemberId(chat, myUid);
  const name = nameOf(chat);

  return (
    <>
      <MemoryCard
        memory={found.memory}
        withName={name}
        onOpen={() => {
          haptics.selection();
          setOpen(true);
        }}
        onDismiss={() => {
          haptics.light();
          dismissMemory(found.chatId).catch(() => {});
          setFound(null);
        }}
      />
      {open ? (
        <MemorySheet
          chatId={found.chatId}
          memory={found.memory}
          nameOf={(uid) => (uid === myUid ? (displayName ?? 'You') : name)}
          onClose={() => setOpen(false)}
          onOpenChat={() => {
            setOpen(false);
            router.push({ pathname: '/chat/[id]', params: { id: chat.id, otherId, name } });
          }}
        />
      ) : null}
    </>
  );
}
