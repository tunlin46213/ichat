/**
 * Voice messages in a chat play one at a time, and when one ends the next one after it
 * starts by itself (like a playlist). Each mounted voice bubble registers here.
 */
type Player = { chatId: string; at: number; play: () => void; pause: () => void };

const players = new Map<string, Player>();

export function registerVoice(id: string, player: Player) {
  players.set(id, player);
  return () => {
    if (players.get(id) === player) players.delete(id);
  };
}

/** Starting one pauses any other. */
export function voiceStarted(id: string) {
  for (const [other, p] of players) if (other !== id) p.pause();
}

/** Plays the next voice message in the same chat; false when there is none. */
export function playNextVoice(id: string) {
  const current = players.get(id);
  if (!current) return false;
  let next: Player | null = null;
  for (const [other, p] of players) {
    if (other === id || p.chatId !== current.chatId || p.at <= current.at) continue;
    if (!next || p.at < next.at) next = p;
  }
  next?.play();
  return !!next;
}
