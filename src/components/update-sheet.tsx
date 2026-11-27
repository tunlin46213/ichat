import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { toast } from '@/components/toast';
import { isWhatsNewShowing, ReleaseNotesSheet } from '@/components/whats-new';
import { CURRENT_BUILD } from '@/constants/changelog';
import { appUpdatesEnabled, checkForNewBuild, installUpdate, type NewBuild } from '@/lib/app-updates';
import { haptics } from '@/lib/haptics';

const DISMISSED_KEY = 'ichat.updateDismissedBuild';

// "Update available" alert tapped: check now and show the card even if put off before.
// Kept as a flag too, for a tap that starts iChat before the notifier is mounted.
let pendingCheck = false;
const checkListeners = new Set<() => void>();
export function requestUpdateCheck() {
  pendingCheck = true;
  checkListeners.forEach((l) => l());
}

/**
 * Check → show the new build's notes → install only if the person taps Install.
 * `check({ quiet: true })` is the background check: no toasts, and a build the person
 * already put off with "Not Now" isn't offered again (Settings still shows it).
 */
export function useAppUpdate() {
  const [state, setState] = useState<'idle' | 'checking' | 'latest'>('idle');
  // Builds from before Build 5 still download updates by themselves on launch: one may be
  // waiting for a restart. Offer that restart instead of reporting "up to date".
  const { isUpdatePending } = Updates.useUpdates();
  const pending = appUpdatesEnabled && isUpdatePending;
  const [found, setFound] = useState<NewBuild | null>(null);
  const [installing, setInstalling] = useState(false);

  async function check({ quiet = false } = {}) {
    if (!appUpdatesEnabled || state === 'checking') return;
    setState('checking');
    try {
      const next = await checkForNewBuild();
      if (!next) {
        setState('latest');
        if (!quiet) toast.success(`You’re on Build ${CURRENT_BUILD}, the latest version.`, 'checkmark.circle.fill');
        return;
      }
      setState('idle');
      if (quiet) {
        const dismissed = Number(await AsyncStorage.getItem(DISMISSED_KEY).catch(() => null)) || 0;
        if (next.build !== null && next.build <= dismissed) return;
      }
      haptics.light();
      setFound(next);
    } catch {
      setState('idle');
      if (!quiet) toast.error('Could not check for updates. Check your connection.');
    }
  }

  function later() {
    if (found?.build) AsyncStorage.setItem(DISMISSED_KEY, String(found.build)).catch(() => {});
    setFound(null);
    toast.info('You can install it any time in Settings › Check for Updates.');
  }

  /** An update already downloaded in the background: restart into it. */
  function restart() {
    Updates.reloadAsync().catch(() => toast.error('Could not restart. Close iChat and open it again.'));
  }

  function install() {
    setInstalling(true);
    installUpdate().catch(() => {
      setInstalling(false);
      toast.error('Could not install the update. Check your connection and try again.');
    });
  }

  const sheet = found ? (
    <ReleaseNotesSheet
      eyebrow="UPDATE AVAILABLE"
      heading={found.build ? `Build ${found.build} is ready` : 'A new version is ready'}
      entries={found.notes}
      primary={{ label: installing ? 'Installing…' : 'Install Update', onPress: install, busy: installing }}
      secondary={{ label: 'Not Now', onPress: later }}
      onClose={later}
    />
  ) : null;

  return { state, check, sheet, pending, restart };
}

/** Looks for an update when iChat opens and comes back to the front (at most hourly). */
export function UpdateNotifier() {
  const { check, sheet } = useAppUpdate();
  const last = useRef(0);
  const checkRef = useRef(check);
  useEffect(() => {
    checkRef.current = check;
  });
  useEffect(() => {
    if (!appUpdatesEnabled) return;
    const run = () => {
      // Not over the What's New card (one modal at a time); the next foreground retries.
      if (isWhatsNewShowing() || Date.now() - last.current < 60 * 60_000) return;
      last.current = Date.now();
      checkRef.current({ quiet: true });
    };
    // A moment after launch, once the What's New card (if any) has decided to show.
    const first = setTimeout(run, 4000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, []);

  // From an "update available" alert: right away, no hourly limit, even a dismissed build.
  useEffect(() => {
    const onRequest = () => {
      if (!pendingCheck) return;
      pendingCheck = false;
      last.current = Date.now();
      checkRef.current();
    };
    checkListeners.add(onRequest);
    onRequest();
    return () => {
      checkListeners.delete(onRequest);
    };
  }, []);
  return sheet;
}
