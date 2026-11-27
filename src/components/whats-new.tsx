import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { CHANGELOG, type ChangelogEntry } from '@/constants/changelog';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';

const SEEN_KEY = 'ichat.whatsNewSeen';
/** At most this many releases at once (someone who skipped several updates). */
const MAX_SHOWN = 3;

/** The card itself: newest release first, with its list of changes. */
export function WhatsNewSheet({ entries, onClose }: { entries: ChangelogEntry[]; onClose: () => void }) {
  const theme = useTheme();
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(180)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View
          entering={ZoomIn.duration(220)}
          style={[styles.card, { backgroundColor: theme.background, borderColor: theme.separator }]}>
          <Text style={styles.sparkle}>✨</Text>
          <Text style={[styles.heading, { color: theme.text }]}>What’s New in iChat</Text>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {entries.map((entry, i) => (
              <View key={entry.id} style={[styles.entry, i > 0 && { borderTopColor: theme.separator, borderTopWidth: StyleSheet.hairlineWidth }]}>
                <Text style={[styles.title, { color: theme.text }]}>{entry.title}</Text>
                <Text style={[styles.date, { color: theme.textSecondary }]}>{entry.date}</Text>
                {entry.items.map((item) => (
                  <View key={item.text} style={styles.item}>
                    <Text style={styles.icon}>{item.icon}</Text>
                    <Text style={[styles.text, { color: theme.text }]}>{item.text}</Text>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, { backgroundColor: theme.accent, opacity: pressed ? 0.85 : 1 }]}>
            <Text style={styles.buttonText}>Got it</Text>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

/**
 * Shows the card once after an update brings new changelog entries (only those not seen
 * yet). Mounted for signed-in people only.
 */
export function WhatsNewHost() {
  const [entries, setEntries] = useState<ChangelogEntry[] | null>(null);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SEEN_KEY)
      .then((seen) => {
        if (!active || seen === CHANGELOG[0]?.id) return;
        const index = seen ? CHANGELOG.findIndex((e) => e.id === seen) : -1;
        const fresh = (index === -1 ? CHANGELOG.slice(0, 1) : CHANGELOG.slice(0, index)).slice(0, MAX_SHOWN);
        if (fresh.length) setEntries(fresh);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!entries) return null;
  return (
    <WhatsNewSheet
      entries={entries}
      onClose={() => {
        haptics.light();
        AsyncStorage.setItem(SEEN_KEY, CHANGELOG[0].id).catch(() => {});
        setEntries(null);
      }}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '80%',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.four,
    alignItems: 'center',
    boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
  },
  sparkle: { fontSize: 38 },
  heading: { fontSize: 22, fontWeight: '800', marginTop: 6, marginBottom: Spacing.two, textAlign: 'center' },
  scroll: { alignSelf: 'stretch', flexGrow: 0 },
  scrollContent: { paddingBottom: Spacing.two },
  entry: { paddingVertical: Spacing.two, gap: 8 },
  title: { fontSize: 16, fontWeight: '700' },
  date: { fontSize: 12, marginTop: -6 },
  item: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  icon: { fontSize: 18, width: 26, textAlign: 'center' },
  text: { flex: 1, fontSize: 15, lineHeight: 21 },
  button: { alignSelf: 'stretch', height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.two },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
