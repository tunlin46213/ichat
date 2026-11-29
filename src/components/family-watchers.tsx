import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { FullWindowOverlay } from 'react-native-screens';

import { ScreenEffect } from '@/components/chat/screen-effect';
import { toast } from '@/components/toast';
import { Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useBlocks } from '@/context/blocks';
import { useChats } from '@/context/chats';
import { useTheme } from '@/hooks/use-theme';
import { otherMemberId } from '@/lib/chat';
import { haptics } from '@/lib/haptics';
import { NUDGE_FRESH_MS, sendNudge } from '@/lib/nudge';
import { checkArrival } from '@/lib/safe-arrival';

const SEEN_KEY = 'ichat.nudges.seen.v1';
const SHOW_MS = 4500;
const ARRIVAL_EVERY_MS = 3 * 60_000;

type Nudge = { chatId: string; other: string; at: number; name: string };

/** Two double-taps, like a heartbeat. */
function heartbeat() {
  haptics.medium();
  setTimeout(haptics.medium, 160);
  setTimeout(haptics.medium, 900);
  setTimeout(haptics.medium, 1060);
}

/**
 * Plays an incoming "Thinking of you" (chat.nudges.{them}): hearts across the screen,
 * a heartbeat buzz and a card to open the chat or send one back. Each nudge plays once
 * per phone, and only while it is fresh (not hours later when the app is reopened).
 */
export function NudgeWatcher() {
  const { user } = useAuth();
  const { chats } = useChats();
  const { isBlocked } = useBlocks();
  const myUid = user?.uid ?? '';
  const [current, setCurrent] = useState<Nudge | null>(null);
  const seen = useRef<Promise<Record<string, number>> | null>(null);
  const blockedRef = useRef(isBlocked);
  const mounted = useRef(true);
  useEffect(() => {
    blockedRef.current = isBlocked;
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const incoming: Nudge[] = [];
  for (const c of chats ?? []) {
    const other = otherMemberId(c, myUid);
    const at = other !== myUid ? c.nudges?.[other]?.toMillis() : undefined;
    if (at) incoming.push({ chatId: c.id, other, at, name: c.names?.[other] ?? 'Someone' });
  }
  const key = incoming.length ? JSON.stringify(incoming) : '';

  useEffect(() => {
    if (!key) return;
    const list = JSON.parse(key) as Nudge[];
    seen.current ??= AsyncStorage.getItem(SEEN_KEY)
      .then((v) => JSON.parse(v ?? '{}') as Record<string, number>)
      .catch(() => ({}));
    seen.current.then((store) => {
      const now = Date.now();
      let fresh: Nudge | null = null;
      let changed = false;
      for (const n of list) {
        if (n.at <= (store[n.chatId] ?? 0)) continue;
        store[n.chatId] = n.at;
        changed = true;
        if (now - n.at < NUDGE_FRESH_MS && !blockedRef.current(n.other)) fresh = n;
      }
      if (changed) AsyncStorage.setItem(SEEN_KEY, JSON.stringify(store)).catch(() => {});
      if (fresh && mounted.current) {
        setCurrent(fresh);
        heartbeat();
      }
    });
  }, [key]);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [current]);

  if (!current) return null;
  const body = (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <ScreenEffect key={`${current.chatId}-${current.at}`} kind="hearts" seed={current.at % 997} onDone={() => {}} />
      <NudgeCard
        key={`card-${current.chatId}-${current.at}`}
        nudge={current}
        onOpen={() => {
          setCurrent(null);
          router.push({ pathname: '/chat/[id]', params: { id: current.chatId, otherId: current.other, name: current.name } });
        }}
        onSendBack={() => {
          setCurrent(null);
          sendNudge(current.chatId, myUid).then(
            (sent) => sent && toast.success(`💗 Sent to ${current.name}`),
            () => toast.error('Could not send. Check your connection.')
          );
        }}
      />
    </View>
  );
  // iOS: above native modal screens too (like the toasts).
  return Platform.OS === 'ios' ? <FullWindowOverlay>{body}</FullWindowOverlay> : body;
}

function NudgeCard({ nudge, onOpen, onSendBack }: { nudge: Nudge; onOpen: () => void; onSendBack: () => void }) {
  const theme = useTheme();
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    scale.set(
      withRepeat(
        withSequence(
          withTiming(1.18, { duration: 140, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 140 }),
          withTiming(1.12, { duration: 140, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 480 })
        ),
        -1
      )
    );
  }, [reduce, scale]);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={styles.center} pointerEvents="box-none">
      <Animated.View
        entering={FadeIn.duration(220)}
        exiting={FadeOut.duration(200)}
        style={[styles.card, { backgroundColor: theme.card, boxShadow: '0 12px 40px rgba(0,0,0,0.25)' }]}>
        <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${nudge.name} is thinking of you. Open chat`} style={styles.cardBody}>
          <Animated.Text style={[styles.heart, heartStyle]}>💗</Animated.Text>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {nudge.name}
          </Text>
          <Text style={[styles.sub, { color: theme.textSecondary }]}>is thinking of you</Text>
        </Pressable>
        <Pressable
          onPress={onSendBack}
          accessibilityRole="button"
          style={({ pressed }) => [styles.back, { backgroundColor: '#FF2D55', opacity: pressed ? 0.8 : 1 }]}>
          <Text style={styles.backText}>Send one back 💗</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * Safe Arrival (Settings → Safety): checks whether I just got home when iChat comes to
 * the foreground and every few minutes while it stays open. Phones only.
 */
export function SafeArrivalWatcher() {
  const { user } = useAuth();
  const { chats } = useChats();
  const { isBlocked } = useBlocks();
  const uid = user?.uid;
  const chatsRef = useRef(chats);
  const blockedRef = useRef(isBlocked);
  useEffect(() => {
    chatsRef.current = chats;
    blockedRef.current = isBlocked;
  });

  useEffect(() => {
    if (!uid || Platform.OS === 'web') return;
    const run = () => {
      const list = chatsRef.current;
      // Wait for the chat list: who I may message depends on it.
      if (AppState.currentState !== 'active' || !list) return;
      const chatWith = (other: string) => list.find((c) => c.members.includes(other) && c.members.includes(uid));
      checkArrival(
        uid,
        (other) => chatWith(other)?.names?.[other] ?? 'them',
        (other) => !!chatWith(other) && !blockedRef.current(other)
      ).then((told) => {
        if (told) toast.success(`🏠 Told ${told.join(', ')} you’re home`);
      });
    };
    // Give the chat list a moment on a cold start.
    const first = setTimeout(run, 5000);
    const timer = setInterval(run, ARRIVAL_EVERY_MS);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && run());
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      sub.remove();
    };
  }, [uid]);

  return null;
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  card: { width: 260, borderRadius: Radius.lg, padding: 20, alignItems: 'center', gap: 14 },
  cardBody: { alignItems: 'center', gap: 2 },
  heart: { fontSize: 56, marginBottom: 6 },
  name: { fontSize: 20, fontWeight: '700' },
  sub: { fontSize: 15 },
  back: { alignSelf: 'stretch', borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  backText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
