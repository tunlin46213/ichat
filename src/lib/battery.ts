import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { serverTimestamp, type FieldValue } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { SharedBattery } from '@/lib/chat';

/** At or under this level (0–1) people I chat with see my battery next to my name. */
export const LOW_BATTERY = 0.2;
/** Older than this, a shared low-battery reading is no longer shown. */
const SHOW_FOR_MS = 12 * 60 * 60_000;
const SHARE_KEY = 'ichat.battery.share.v1';

type BatteryModule = typeof import('expo-battery');
let batteryModule: BatteryModule | null | undefined;

/**
 * expo-battery, or null when this install has no native side for it. Phones installed
 * before it was added keep getting over-the-air updates: there the feature just stays
 * off instead of crashing on a missing native module.
 */
function battery(): BatteryModule | null {
  if (batteryModule === undefined) {
    batteryModule =
      Platform.OS !== 'web' && requireOptionalNativeModule('ExpoBattery')
        ? // eslint-disable-next-line @typescript-eslint/no-require-imports
          (require('expo-battery') as BatteryModule)
        : null;
  }
  return batteryModule;
}

export function batterySupported() {
  return !!battery();
}

// ── "Share Low Battery" (this device; on by default) ──

let shareOn: boolean | null = null;
const listeners = new Set<(on: boolean) => void>();

async function loadShare() {
  if (shareOn === null) {
    const saved = await AsyncStorage.getItem(SHARE_KEY).catch(() => null);
    shareOn = saved !== '0';
  }
  return shareOn;
}

export async function setShareLowBattery(on: boolean) {
  shareOn = on;
  listeners.forEach((l) => l(on));
  await AsyncStorage.setItem(SHARE_KEY, on ? '1' : '0').catch(() => {});
}

/** null while loading */
export function useShareLowBattery() {
  const [on, setOn] = useState<boolean | null>(shareOn);
  useEffect(() => {
    listeners.add(setOn);
    loadShare().then(setOn);
    return () => {
      listeners.delete(setOn);
    };
  }, []);
  return on;
}

/**
 * What the heartbeat writes to users/{uid}.battery: my level while it is low (and
 * sharing is on), null to clear it, or undefined when this phone can't tell.
 */
export async function batteryField(): Promise<
  { level: number; charging: boolean; at: FieldValue } | null | undefined
> {
  const mod = battery();
  if (!mod) return undefined;
  if (!(await loadShare())) return null;
  const power = await mod.getPowerStateAsync();
  const level = power.batteryLevel;
  if (level < 0) return undefined;
  const charging =
    power.batteryState === mod.BatteryState.CHARGING || power.batteryState === mod.BatteryState.FULL;
  if (level > LOW_BATTERY) return null;
  return { level: Math.round(level * 100) / 100, charging, at: serverTimestamp() };
}

/** "🪫 12% battery" (or "🔌 12%, charging") while their recent reading is low; else null. */
export function formatBattery(b: SharedBattery | null | undefined, now = Date.now()) {
  if (!b || typeof b.level !== 'number') return null;
  const at = b.at?.toMillis() ?? now;
  if (now - at > SHOW_FOR_MS) return null;
  const pct = `${Math.round(b.level * 100)}%`;
  return b.charging ? `🔌 ${pct}, charging` : `🪫 ${pct} battery`;
}
