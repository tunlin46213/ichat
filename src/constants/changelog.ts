import type { IconName } from '@/components/icon';

import entries from './changelog.json';

/**
 * Release notes, newest first. Before publishing an update, add an entry at the TOP of
 * changelog.json with the next build number. app.config.js copies the newest entries
 * into the update itself, so phones can show them before downloading it.
 */
export type ChangelogItem = { icon: IconName; color: string; text: string };
export type ChangelogEntry = { build: number; title: string; items: ChangelogItem[] };

export const CHANGELOG = entries as ChangelogEntry[];

/** This code's build number (the newest changelog entry). */
export const CURRENT_BUILD = CHANGELOG[0]?.build ?? 0;

/** Notes for builds newer than this one, from an update's app config (`extra.changelog`). */
export function notesNewerThan(source: unknown, build = CURRENT_BUILD): ChangelogEntry[] {
  if (!Array.isArray(source)) return [];
  return (source as ChangelogEntry[])
    .filter((e) => e && typeof e.build === 'number' && e.build > build && Array.isArray(e.items))
    .sort((a, b) => b.build - a.build);
}
