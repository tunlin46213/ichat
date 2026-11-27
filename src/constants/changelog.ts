/**
 * "What's New" shown once after an update arrives (and any time from Settings → What's New).
 * Add a new entry at the TOP with every update that people would notice; `id` must be new.
 */
export type ChangelogEntry = {
  id: string;
  date: string;
  title: string;
  items: { icon: string; text: string }[];
};

export const CHANGELOG: ChangelogEntry[] = [
  {
    id: '2026-11-28',
    date: '28 Nov 2026',
    title: 'Smoother posting & voice messages',
    items: [
      { icon: '🚀', text: 'Posting a moment closes right away — it finishes uploading in the background.' },
      { icon: '📝', text: 'If a post fails, it is kept as a draft so nothing is lost.' },
      { icon: '🎧', text: 'Voice messages play one after another, like a playlist.' },
      { icon: '⏸️', text: 'Starting a voice message pauses the one that was playing.' },
      { icon: '✨', text: 'This "What’s New" card after every update.' },
    ],
  },
  {
    id: '2026-11-27',
    date: '27 Nov 2026',
    title: 'Updates over the air',
    items: [
      { icon: '⬇️', text: 'iChat now updates itself when you open it — no reinstall needed.' },
      { icon: '🔄', text: 'Settings → App → Check for Updates to get the newest version now.' },
    ],
  },
  {
    id: '2026-11-21',
    date: '21 Nov 2026',
    title: 'Moments & profiles',
    items: [
      { icon: '🖼️', text: 'New Moments design: photo layouts, double-tap to like, comments preview.' },
      { icon: '✈️', text: 'Share a moment into a chat.' },
      { icon: '💬', text: 'Reply to comments, like them, and @mention friends.' },
      { icon: '👤', text: 'New profiles with Moments, Photos, Voice and a short bio.' },
      { icon: '📌', text: 'Drafts, "On this day" memories and filters in Moments.' },
    ],
  },
];
