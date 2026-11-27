import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

/**
 * Over-the-air updates (EAS Update, channel "production"). The JS part of iChat can be
 * replaced without a new .ipa / .apk; a native change bumps `version` in app.json, and
 * updates then only reach builds made from that version on.
 */
export const appUpdatesEnabled = Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled;

export type UpdateCheck = 'ready' | 'latest';

/** Looks for a newer update and downloads it; 'ready' means restart to use it. */
export async function downloadLatestUpdate(): Promise<UpdateCheck> {
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable && !check.isRollBackToEmbedded) return 'latest';
  const fetched = await Updates.fetchUpdateAsync();
  return fetched.isNew || fetched.isRollBackToEmbedded ? 'ready' : 'latest';
}

export function restartWithUpdate() {
  return Updates.reloadAsync();
}

/** "update 27 Nov 14:05" when running a downloaded update, null for the built-in code. */
export function updateLabel() {
  if (!appUpdatesEnabled || Updates.isEmbeddedLaunch || !Updates.createdAt) return null;
  const at = Updates.createdAt;
  return `update ${at.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${at.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}
