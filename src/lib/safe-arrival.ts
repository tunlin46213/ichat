import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { chatIdFor, sendMessage } from '@/lib/chat';

/*
 * Safe Arrival: when I get home after being out, iChat tells the people I picked
 * ("🏠 I got home safely"). Home stays on this phone only (never in Firestore).
 *
 * Foreground only: a free Apple ID build can't watch location in the background, so
 * the check runs when iChat is opened and every few minutes while it is open.
 */

export type ArrivalSettings = {
  on: boolean;
  home: { lat: number; lng: number } | null;
  /** metres */
  radius: number;
  /** uids to tell */
  notify: string[];
};

type ArrivalState = { away: boolean; awaySince: number; lastSentAt: number };

export const ARRIVAL_RADII = [100, 200, 500] as const;
export const ARRIVAL_TEXT = '🏠 I got home safely';
const SETTINGS_KEY = 'ichat.arrival.v1';
const STATE_KEY = 'ichat.arrival.state.v1';
/** Out at least this long before arriving counts (not a walk to the shop door). */
const MIN_AWAY_MS = 10 * 60_000;
/** At most one "home" message per this long. */
const MIN_GAP_MS = 60 * 60_000;
/** Readings less precise than this are ignored. */
const MAX_ACCURACY_M = 200;

const DEFAULTS: ArrivalSettings = { on: false, home: null, radius: 200, notify: [] };

let cached: ArrivalSettings | null = null;
const listeners = new Set<(s: ArrivalSettings) => void>();

export async function loadArrivalSettings(): Promise<ArrivalSettings> {
  if (!cached) {
    try {
      cached = { ...DEFAULTS, ...JSON.parse((await AsyncStorage.getItem(SETTINGS_KEY)) ?? '{}') };
    } catch {
      cached = { ...DEFAULTS };
    }
  }
  return cached!;
}

export async function saveArrivalSettings(next: ArrivalSettings) {
  const homeMoved =
    !!cached?.home && (!next.home || cached.home.lat !== next.home.lat || cached.home.lng !== next.home.lng);
  cached = next;
  listeners.forEach((l) => l(next));
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
  // A new home: start over (I'm there right now, so not "away").
  if (homeMoved || !next.home) await AsyncStorage.removeItem(STATE_KEY).catch(() => {});
}

/** null while loading */
export function useArrivalSettings() {
  const [settings, setSettings] = useState<ArrivalSettings | null>(cached);
  useEffect(() => {
    listeners.add(setSettings);
    loadArrivalSettings().then(setSettings);
    return () => {
      listeners.delete(setSettings);
    };
  }, []);
  return settings;
}

async function readState(): Promise<ArrivalState> {
  try {
    return { away: false, awaySince: 0, lastSentAt: 0, ...JSON.parse((await AsyncStorage.getItem(STATE_KEY)) ?? '{}') };
  } catch {
    return { away: false, awaySince: 0, lastSentAt: 0 };
  }
}

function writeState(state: ArrivalState) {
  return AsyncStorage.setItem(STATE_KEY, JSON.stringify(state)).catch(() => {});
}

/** Metres between two points (haversine). */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

let checking = false;

/**
 * Looks where I am once. Leaving home (well past the radius) marks me "away"; coming
 * back inside after ≥ 10 minutes sends the message to everyone picked. Returns the
 * names it told, or null when nothing was sent. Never asks for permission.
 */
export async function checkArrival(myUid: string, nameOf: (uid: string) => string, canMessage: (uid: string) => boolean) {
  if (checking) return null;
  checking = true;
  try {
    const settings = await loadArrivalSettings();
    if (!settings.on || !settings.home || !settings.notify.length) return null;
    const { granted } = await Location.getForegroundPermissionsAsync();
    if (!granted) return null;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    if ((pos.coords.accuracy ?? 0) > MAX_ACCURACY_M) return null;

    const d = distanceM(settings.home, { lat: pos.coords.latitude, lng: pos.coords.longitude });
    const awayAt = Math.max(settings.radius * 2, settings.radius + 300);
    const state = await readState();
    const now = Date.now();

    if (d > awayAt) {
      if (!state.away) await writeState({ ...state, away: true, awaySince: now });
      return null;
    }
    if (d > settings.radius || !state.away) return null;

    // Back home.
    await writeState({ ...state, away: false });
    if (now - state.awaySince < MIN_AWAY_MS || now - state.lastSentAt < MIN_GAP_MS) return null;

    const told: string[] = [];
    for (const uid of settings.notify) {
      if (!canMessage(uid)) continue;
      try {
        await sendMessage(chatIdFor(myUid, uid), myUid, uid, ARRIVAL_TEXT);
        told.push(nameOf(uid));
      } catch (err) {
        console.warn('Safe arrival: could not send', err);
      }
    }
    if (told.length) await writeState({ away: false, awaySince: 0, lastSentAt: now });
    return told.length ? told : null;
  } catch (err) {
    console.warn('Safe arrival check failed', err);
    return null;
  } finally {
    checking = false;
  }
}
