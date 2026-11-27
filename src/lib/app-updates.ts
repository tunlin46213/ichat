import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { CURRENT_BUILD, notesNewerThan, type ChangelogEntry } from '@/constants/changelog';

/**
 * Over-the-air updates (EAS Update, channel "production"). The JS part of iChat can be
 * replaced without a new .ipa / .apk; a native change bumps `version` in app.json, and
 * updates then only reach builds made from that version on.
 *
 * Nothing installs by itself: "Check for Updates" (or the update card) shows the new
 * build's notes first, and the person chooses to install it.
 */
export const appUpdatesEnabled = Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled;

export type NewBuild = {
  /** build number of the update, when it says (updates published before build 3 don't) */
  build: number | null;
  /** release notes for every build newer than this one, newest first */
  notes: ChangelogEntry[];
};

/** Asks the server about a newer update without downloading it; null when up to date. */
export async function checkForNewBuild(): Promise<NewBuild | null> {
  const check = await Updates.checkForUpdateAsync();
  if (check.isRollBackToEmbedded) return { build: null, notes: [] };
  if (!check.isAvailable) return null;
  const extra = (check.manifest as { extra?: { expoClient?: { extra?: { build?: unknown; changelog?: unknown } } } })
    .extra?.expoClient?.extra;
  // Still offered when the build number wasn't bumped (forgotten in changelog.json):
  // otherwise, with downloads only on request, the update could never reach anyone.
  const build = typeof extra?.build === 'number' && extra.build > CURRENT_BUILD ? extra.build : null;
  // Only the version being offered, not every build in between.
  return { build, notes: notesNewerThan(extra?.changelog).slice(0, 1) };
}

/** Downloads the update and restarts iChat with it. */
export async function installUpdate() {
  const fetched = await Updates.fetchUpdateAsync();
  if (!fetched.isNew && !fetched.isRollBackToEmbedded) throw new Error('update/nothing-new');
  await Updates.reloadAsync();
}

/** "updated 28 Nov" when running a downloaded update, null for the code inside the app. */
export function updatedLabel() {
  if (!appUpdatesEnabled || Updates.isEmbeddedLaunch || !Updates.createdAt) return null;
  return `updated ${Updates.createdAt.toLocaleDateString([], { day: 'numeric', month: 'short' })}`;
}
