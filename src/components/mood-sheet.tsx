import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScalePressable } from '@/components/scale-pressable';
import { toast } from '@/components/toast';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';
import { clearMood, currentMood, MOOD_TEXT_MAX, MOODS, setMood, type Mood } from '@/lib/mood';

/** Pick today's mood: a preset, or any emoji chip plus my own few words. */
export function MoodSheet({ uid, mood, onClose }: { uid: string; mood: Mood | null | undefined; onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const now = currentMood(mood);
  const [emoji, setEmoji] = useState(now?.emoji ?? MOODS[0].emoji);
  const [text, setText] = useState(now?.text ?? MOODS[0].text);
  const [busy, setBusy] = useState(false);

  async function save(e = emoji, t = text) {
    setBusy(true);
    try {
      await setMood(uid, e, t);
      haptics.success();
      toast.success(`Mood set: ${e} ${t.trim()}`.trim());
      onClose();
    } catch {
      toast.error('Could not set your mood. Check your connection.');
      setBusy(false);
    }
  }

  async function clear() {
    setBusy(true);
    try {
      await clearMood(uid);
      toast.success('Mood cleared');
      onClose();
    } catch {
      toast.error('Could not clear your mood.');
      setBusy(false);
    }
  }

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(150)} style={StyleSheet.absoluteFill}>
        <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        style={styles.kav}
        pointerEvents="box-none">
        <Animated.View
          entering={FadeIn.duration(180)}
          style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={[styles.grabber, { backgroundColor: theme.separator }]} />
          <Text style={[styles.title, { color: theme.text }]}>How are you feeling?</Text>
          <Text style={[styles.sub, { color: theme.textSecondary }]}>
            People you chat with see it next to your name for 24 hours.
          </Text>
          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.grid}>
            {MOODS.map((m) => {
              const selected = m.emoji === emoji && m.text === text.trim();
              return (
                <Pressable
                  key={m.emoji}
                  onPress={() => {
                    haptics.selection();
                    setEmoji(m.emoji);
                    setText(m.text);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={m.text}
                  style={[
                    styles.mood,
                    { backgroundColor: selected ? `${theme.accent}26` : theme.backgroundElement, borderColor: selected ? theme.accent : 'transparent' },
                  ]}>
                  <Text style={styles.moodEmoji}>{m.emoji}</Text>
                  <Text style={[styles.moodText, { color: theme.text }]} numberOfLines={1}>
                    {m.text}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={[styles.inputRow, { backgroundColor: theme.backgroundElement }]}>
            <Text style={styles.inputEmoji}>{emoji}</Text>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Say a few words (optional)"
              placeholderTextColor={theme.textSecondary}
              maxLength={MOOD_TEXT_MAX}
              returnKeyType="done"
              onSubmitEditing={() => save()}
              style={[styles.input, { color: theme.text }]}
            />
          </View>
          <ScalePressable
            onPress={() => save()}
            disabled={busy}
            accessibilityRole="button"
            style={[styles.confirm, { backgroundColor: theme.accent, opacity: busy ? 0.6 : 1 }]}>
            <Text style={styles.confirmText}>Set Mood</Text>
          </ScalePressable>
          {now ? (
            <Pressable onPress={clear} disabled={busy} accessibilityRole="button" style={styles.clear}>
              <Text style={[styles.clearText, { color: theme.danger }]}>Clear Mood</Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.4)' },
  kav: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
    maxHeight: '85%',
  },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3 },
  title: { fontSize: 20, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: -8 },
  scroll: { flexGrow: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mood: {
    width: '23.5%',
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1.5,
  },
  moodEmoji: { fontSize: 26 },
  moodText: { fontSize: 11, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: Radius.md, paddingHorizontal: 12 },
  inputEmoji: { fontSize: 22 },
  input: {
    flex: 1,
    fontSize: 16,
    height: 48,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  confirm: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  clear: { alignItems: 'center', paddingVertical: 4 },
  clearText: { fontSize: 15, fontWeight: '600' },
});
