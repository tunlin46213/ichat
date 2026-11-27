import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { CHANGELOG, CURRENT_BUILD, type ChangelogEntry } from '@/constants/changelog';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { useDismissKeyboard } from '@/hooks/use-dismiss-keyboard';

const SEEN_KEY = 'ichat.whatsNewSeenBuild';

// iOS shows one modal at a time: the update check waits while this card is up.
let showing = false;
export const isWhatsNewShowing = () => showing;

export type SheetButton = { label: string; onPress: () => void; busy?: boolean };

/**
 * Release notes card: a header, the builds' changes with tinted icons, and one or two
 * buttons ("Got it" after an update; "Install Update" / "Later" before one).
 */
export function ReleaseNotesSheet({ eyebrow, heading, entries, primary, secondary, onClose }: {
  eyebrow?: string;
  heading: string;
  entries: ChangelogEntry[];
  primary: SheetButton;
  secondary?: SheetButton;
  onClose: () => void;
}) {
  useDismissKeyboard();
  const theme = useTheme();
  const busy = !!primary.busy;
  return (
    <Modal transparent visible animationType="none" onRequestClose={busy ? undefined : onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(180)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={busy ? undefined : onClose} accessibilityLabel="Close" />
        <Animated.View
          entering={ZoomIn.duration(220)}
          style={[styles.card, { backgroundColor: theme.background, borderColor: theme.separator }]}>
          <View style={[styles.badge, { backgroundColor: theme.accent, boxShadow: `0 8px 22px ${theme.accent}66` }]}>
            <Icon name="sparkles" size={26} color="#fff" fallback="✦" />
          </View>
          {eyebrow ? <Text style={[styles.eyebrow, { color: theme.accent }]}>{eyebrow}</Text> : null}
          <Text style={[styles.heading, { color: theme.text }]}>{heading}</Text>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {entries.length ? (
              entries.map((entry, i) => (
                <View
                  key={entry.build}
                  style={[styles.entry, i > 0 && { borderTopColor: theme.separator, borderTopWidth: StyleSheet.hairlineWidth }]}>
                  <View style={styles.entryHead}>
                    <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
                      {entry.title}
                    </Text>
                    <View style={[styles.buildPill, { backgroundColor: theme.backgroundElement }]}>
                      <Text style={[styles.buildText, { color: theme.textSecondary }]}>Build {entry.build}</Text>
                    </View>
                  </View>
                  {entry.items.map((item) => (
                    <View key={item.text} style={styles.item}>
                      <View style={[styles.itemIcon, { backgroundColor: `${item.color}22` }]}>
                        <Icon name={item.icon} size={15} color={item.color} fallback="•" />
                      </View>
                      <Text style={[styles.text, { color: theme.text }]}>{item.text}</Text>
                    </View>
                  ))}
                </View>
              ))
            ) : (
              <Text style={[styles.empty, { color: theme.textSecondary }]}>
                Improvements and fixes to make iChat run better.
              </Text>
            )}
          </ScrollView>

          <Pressable
            onPress={primary.onPress}
            disabled={busy}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 }]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{primary.label}</Text>}
          </Pressable>
          {secondary && !busy ? (
            <Pressable onPress={secondary.onPress} accessibilityRole="button" hitSlop={8} style={styles.secondary}>
              <Text style={[styles.secondaryText, { color: theme.textSecondary }]}>{secondary.label}</Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

/** After an update is installed: shows the builds not seen yet, once. Signed-in only. */
export function WhatsNewHost({ newAccount = false }: { newAccount?: boolean }) {
  const [entries, setEntries] = useState<ChangelogEntry[] | null>(null);
  useEffect(() => {
    if (newAccount) {
      AsyncStorage.setItem(SEEN_KEY, String(CURRENT_BUILD)).catch(() => {});
      return;
    }
    let active = true;
    AsyncStorage.getItem(SEEN_KEY)
      .then((raw) => {
        const seen = Number(raw) || 0;
        if (!active || seen >= CURRENT_BUILD) return;
        // Just the version now installed (even after skipping some builds).
        const fresh = CHANGELOG.slice(0, 1);
        if (!fresh.length) return;
        showing = true;
        setEntries(fresh);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [newAccount]);

  if (!entries) return null;
  const close = () => {
    haptics.light();
    AsyncStorage.setItem(SEEN_KEY, String(CURRENT_BUILD)).catch(() => {});
    showing = false;
    setEntries(null);
  };
  return (
    <ReleaseNotesSheet
      eyebrow="UPDATED"
      heading={`What’s New in Build ${CURRENT_BUILD}`}
      entries={entries}
      primary={{ label: 'Got it', onPress: close }}
      onClose={close}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '82%',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.four,
    paddingTop: Spacing.four + 4,
    alignItems: 'center',
    boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
  },
  badge: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 1, marginTop: Spacing.three },
  heading: { fontSize: 22, fontWeight: '800', marginTop: 4, marginBottom: Spacing.two, textAlign: 'center' },
  scroll: { alignSelf: 'stretch', flexGrow: 0 },
  scrollContent: { paddingBottom: Spacing.two },
  entry: { paddingVertical: Spacing.three, gap: 12 },
  entryHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '700' },
  buildPill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  buildText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  item: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  itemIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, fontSize: 15, lineHeight: 21, paddingTop: 4 },
  empty: { fontSize: 15, textAlign: 'center', paddingVertical: Spacing.three },
  button: { alignSelf: 'stretch', height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.two },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondary: { paddingTop: Spacing.three, paddingBottom: 2 },
  secondaryText: { fontSize: 15, fontWeight: '600' },
});
