import { Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { HeaderAction } from '@/components/header-action';
import { Icon } from '@/components/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useAppearance } from '@/context/appearance';
import { useAuth } from '@/context/auth';
import { useChats } from '@/context/chats';
import { useNow } from '@/hooks/use-now';
import { useTheme } from '@/hooks/use-theme';
import { useUserProfile } from '@/hooks/use-user-profile';
import { chatIdFor, previewFor } from '@/lib/chat';
import { haptics } from '@/lib/haptics';
import { memoryForDay, type Memory } from '@/lib/memories';
import { goBack } from '@/lib/nav';
import { busiestDay, byMonth, loadUsStats, streaks, topEmojis, type UsStats } from '@/lib/us-stats';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(ms: number) {
  const d = new Date(ms);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDuration(ms: number) {
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
}

function formatHour(h: number) {
  return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * "You & them": the story of one chat in numbers — since when, who talks more, favourite
 * emojis, streaks, calls, the busiest day and month by month. Opened from their profile.
 */
export default function UsScreen() {
  const { id: otherId, name: nameParam } = useLocalSearchParams<{ id: string; name?: string }>();
  const { user } = useAuth();
  const myUid = user!.uid;
  const theme = useTheme();
  const { bubbleColor } = useAppearance();
  const { chats } = useChats();
  const chatId = chatIdFor(myUid, otherId);
  const chat = chats?.find((c) => c.id === chatId) ?? null;
  const hiddenBefore = chat?.hiddenAt?.[myUid]?.toMillis() ?? 0;
  const profile = useUserProfile(otherId);
  const me = useUserProfile(myUid);
  const name = profile?.name ?? nameParam ?? 'Them';

  const [stats, setStats] = useState<{ key: string; value: UsStats; done: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [memory, setMemory] = useState<{ key: string; value: Memory } | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const now = useNow(60 * 60_000);
  const key = `${chatId}:${hiddenBefore}`;
  const ready = !!chats;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    loadUsStats(
      chatId,
      hiddenBefore,
      (value) => !cancelled && setStats({ key, value, done: false }),
      () => cancelled
    ).then(
      (value) => !cancelled && setStats({ key, value, done: true }),
      (err) => {
        console.warn('Us stats failed', err);
        if (!cancelled) setFailed(true);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [ready, chatId, hiddenBefore, key]);

  const s = stats?.key === key ? stats.value : null;

  // Memory Lane: a random earlier day with a real conversation (≥ 3 messages).
  async function shuffle() {
    if (!s || shuffling) return;
    const recent = Date.now() - 7 * 86_400_000;
    const days = Object.entries(s.days)
      .filter(([k, n]) => n >= 3 && new Date(`${k}T00:00:00`).getTime() < recent && k !== memory?.key)
      .map(([k]) => k);
    if (!days.length) return;
    haptics.selection();
    setShuffling(true);
    try {
      for (let tries = 0; tries < 3; tries++) {
        const pick = days[Math.floor(Math.random() * days.length)];
        const value = await memoryForDay(chatId, pick, hiddenBefore);
        if (value) {
          setMemory({ key: pick, value });
          break;
        }
      }
    } catch {
      // offline: the button stays, try again later
    } finally {
      setShuffling(false);
    }
  }
  const loading = !stats || stats.key !== key || !stats.done;
  const card = [styles.card, { backgroundColor: theme.glassCard, borderColor: theme.glassBorder }];

  const header = (
    <>
      <Stack.Screen options={{ title: '' }} />
      <HeaderAction placement="right" label="Done" bold onPress={() => goBack()} />
    </>
  );

  if (!s) {
    return (
      <View style={[styles.center, { backgroundColor: theme.groupedBackground }]}>
        {header}
        {failed ? (
          <Text style={[styles.muted, { color: theme.textSecondary }]}>Could not count your messages. Check your connection.</Text>
        ) : (
          <>
            <ActivityIndicator />
            <Text style={[styles.muted, { color: theme.textSecondary }]}>Reading your story…</Text>
          </>
        )}
      </View>
    );
  }

  const mine = s.bySender[myUid] ?? 0;
  const theirs = s.bySender[otherId] ?? 0;
  const share = mine + theirs ? mine / (mine + theirs) : 0.5;
  const { longest, current } = streaks(s.days);
  const daysTalked = Object.keys(s.days).length;
  const emojis = topEmojis(s.emojis);
  const best = busiestDay(s.days);
  const peakHour = s.hours.indexOf(Math.max(...s.hours));
  const months = byMonth(s.days);
  const monthMax = Math.max(1, ...months.map(([, v]) => v));
  const sinceDays = s.first ? Math.max(1, Math.floor((now - s.first.at) / 86_400_000)) : 0;

  const tiles: { value: string; label: string }[] = [
    { value: s.total.toLocaleString(), label: 'Messages' },
    { value: s.photos.toLocaleString(), label: 'Photos' },
    { value: s.voice ? formatDuration(s.voiceMs) : '0', label: 'Voice' },
    { value: s.callMs ? formatDuration(s.callMs) : String(s.calls), label: s.callMs ? 'On calls' : 'Calls' },
    { value: daysTalked.toLocaleString(), label: 'Days talked' },
    { value: `${longest} 🔥`, label: 'Longest streak' },
  ];

  return (
    <ScrollView
      style={{ backgroundColor: theme.groupedBackground }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}>
      {header}

      <Animated.View entering={FadeInDown.springify().damping(16)} style={styles.hero}>
        <View style={styles.avatars}>
          <View style={[styles.avatarGap, { backgroundColor: theme.groupedBackground }]}>
            <Avatar id={myUid} name={me?.name ?? 'You'} size={72} uri={me?.avatarUrl} />
          </View>
          <Text style={styles.heroHeart}>💞</Text>
          <View style={[styles.avatarGap, { backgroundColor: theme.groupedBackground }]}>
            <Avatar id={otherId} name={name} size={72} uri={profile?.avatarUrl} />
          </View>
        </View>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          You & {name}
        </Text>
        <Text style={[styles.muted, { color: theme.textSecondary }]}>
          {s.first ? `Since ${formatDate(s.first.at)} · ${sinceDays.toLocaleString()} days` : 'Your story starts with the first message.'}
        </Text>
        {current > 1 ? (
          <Text style={[styles.streak, { color: bubbleColor }]}>🔥 {current}-day streak — keep it going!</Text>
        ) : null}
        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" />
            <Text style={[styles.small, { color: theme.textSecondary }]}>Counting… {s.total.toLocaleString()}</Text>
          </View>
        ) : null}
      </Animated.View>

      <View style={styles.grid}>
        {tiles.map((t) => (
          <View key={t.label} style={[card, styles.tile]}>
            <Text style={[styles.tileValue, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {t.value}
            </Text>
            <Text style={[styles.small, { color: theme.textSecondary }]}>{t.label}</Text>
          </View>
        ))}
      </View>

      {mine + theirs > 0 ? (
        <View style={card}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Who talks more</Text>
          <View style={[styles.bar, { backgroundColor: '#FF6CAB' }]}>
            <View style={{ width: `${Math.round(share * 100)}%`, backgroundColor: bubbleColor }} />
          </View>
          <View style={styles.barLabels}>
            <Text style={[styles.small, { color: bubbleColor }]}>You {Math.round(share * 100)}%</Text>
            <Text style={[styles.small, { color: '#FF6CAB' }]}>
              {name} {100 - Math.round(share * 100)}%
            </Text>
          </View>
        </View>
      ) : null}

      {emojis.length ? (
        <View style={card}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Your favourite emojis</Text>
          <View style={styles.emojiRow}>
            {emojis.map(([e, n]) => (
              <View key={e} style={styles.emojiCell}>
                <Text style={styles.emoji}>{e}</Text>
                <Text style={[styles.small, { color: theme.textSecondary }]}>{n.toLocaleString()}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {s.total ? (
        <View style={card}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>When you talk</Text>
          <Text style={[styles.line, { color: theme.text }]}>🕘 Most often around {formatHour(peakHour)}</Text>
          {best ? (
            <Text style={[styles.line, { color: theme.text }]}>
              📅 Busiest day: {formatDate(new Date(best[0] + 'T12:00:00').getTime())} ({best[1].toLocaleString()} messages)
            </Text>
          ) : null}
          {s.videoCalls ? <Text style={[styles.line, { color: theme.text }]}>🎥 {s.videoCalls} video calls</Text> : null}
          {s.locations ? <Text style={[styles.line, { color: theme.text }]}>📍 {s.locations} locations shared</Text> : null}
        </View>
      ) : null}

      {months.length > 1 ? (
        <View style={card}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Month by month</Text>
          <View style={styles.chart}>
            {months.map(([m, v]) => (
              <View key={m} style={styles.chartCol}>
                <View style={styles.chartBarArea}>
                  <View
                    accessibilityLabel={`${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}: ${v} messages`}
                    style={[styles.chartBar, { height: `${Math.max(4, (v / monthMax) * 100)}%`, backgroundColor: bubbleColor }]}
                  />
                </View>
                <Text style={[styles.chartLabel, { color: theme.textSecondary }]}>{MONTHS[Number(m.slice(5)) - 1][0]}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {Object.values(s.days).some((n) => n >= 3) && s.first && now - s.first.at > 7 * 86_400_000 ? (
        <View style={card}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Memory Lane</Text>
          {memory ? (
            <Animated.View key={memory.key} entering={FadeInDown.duration(220)} style={styles.memory}>
              <Text style={[styles.memoryDay, { color: bubbleColor }]}>✨ {memory.value.label}</Text>
              {memory.value.messages.some((m) => m.thumb) ? (
                <View style={styles.thumbs}>
                  {memory.value.messages
                    .filter((m) => m.type === 'image' && m.thumb)
                    .slice(0, 4)
                    .map((m) => (
                      <Image key={m.id} source={{ uri: `data:image/jpeg;base64,${m.thumb}` }} style={styles.thumb} contentFit="cover" />
                    ))}
                </View>
              ) : null}
              {memory.value.messages
                .filter((m) => m.type !== 'image')
                .slice(0, 6)
                .map((m) => (
                  <Text key={m.id} style={[styles.line, { color: theme.text }]} numberOfLines={2}>
                    <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>
                      {m.senderId === myUid ? 'You' : name}:{' '}
                    </Text>
                    {previewFor(m)}
                  </Text>
                ))}
            </Animated.View>
          ) : (
            <Text style={[styles.small, { color: theme.textSecondary }]}>Go back to a random day you two talked.</Text>
          )}
          <Pressable
            onPress={shuffle}
            disabled={shuffling}
            accessibilityRole="button"
            style={({ pressed }) => [styles.shuffle, { backgroundColor: `${bubbleColor}1F`, opacity: pressed || shuffling ? 0.7 : 1 }]}>
            {shuffling ? (
              <ActivityIndicator size="small" />
            ) : (
              <Icon name="shuffle" size={15} color={bubbleColor} fallback="🔀" />
            )}
            <Text style={[styles.shuffleText, { color: bubbleColor }]}>{memory ? 'Another Memory' : 'Shuffle a Memory'}</Text>
          </Pressable>
        </View>
      ) : null}

      {s.first ? (
        <View style={card}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Where it all started</Text>
          <View
            style={[
              styles.firstBubble,
              s.first.senderId === myUid
                ? { alignSelf: 'flex-end', backgroundColor: bubbleColor }
                : { alignSelf: 'flex-start', backgroundColor: theme.backgroundElement },
            ]}>
            <Text style={{ color: s.first.senderId === myUid ? '#fff' : theme.text, fontSize: 16 }} numberOfLines={6}>
              {s.first.text}
            </Text>
          </View>
          <Text style={[styles.small, { color: theme.textSecondary }]}>
            {s.first.senderId === myUid ? 'You' : name} · {formatDate(s.first.at)}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.footer, { color: theme.textSecondary }]}>
        Counted on this phone from your messages{hiddenBefore ? ' since you last cleared this chat' : ''}. Only you can see this page.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two, padding: Spacing.four },
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  hero: { alignItems: 'center', gap: 4, paddingVertical: Spacing.two },
  avatars: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.two },
  avatarGap: { padding: 3, borderRadius: 60 },
  heroHeart: { fontSize: 30, marginHorizontal: -6, zIndex: 1 },
  title: { fontSize: 26, fontWeight: '700' },
  streak: { fontSize: 15, fontWeight: '600', marginTop: 4 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  muted: { fontSize: 15, textAlign: 'center' },
  small: { fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: { width: '31%', flexGrow: 1, alignItems: 'center', paddingVertical: 14, gap: 2 },
  tileValue: { fontSize: 20, fontWeight: '700' },
  card: { borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: Spacing.three, gap: 8 },
  cardTitle: { fontSize: 17, fontWeight: '600' },
  bar: { height: 12, borderRadius: 6, overflow: 'hidden', flexDirection: 'row' },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  emojiRow: { flexDirection: 'row', justifyContent: 'space-around' },
  emojiCell: { alignItems: 'center', gap: 2 },
  emoji: { fontSize: 30 },
  line: { fontSize: 15, lineHeight: 22 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 110 },
  chartCol: { flex: 1, alignItems: 'center', gap: 4 },
  chartBarArea: { height: 90, width: '100%', justifyContent: 'flex-end' },
  chartBar: { width: '100%', borderRadius: 4 },
  chartLabel: { fontSize: 11 },
  memory: { gap: 6 },
  memoryDay: { fontSize: 13, fontWeight: '800' },
  thumbs: { flexDirection: 'row', gap: 4 },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  shuffle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: 12, marginTop: 4 },
  shuffleText: { fontSize: 15, fontWeight: '700' },
  firstBubble: { maxWidth: '85%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  footer: { fontSize: 13, lineHeight: 18, textAlign: 'center', marginHorizontal: Spacing.three },
});
