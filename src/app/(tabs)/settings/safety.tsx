import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';

import { Icon } from '@/components/icon';
import { toast } from '@/components/toast';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useBlocks } from '@/context/blocks';
import { useChats } from '@/context/chats';
import { useTheme } from '@/hooks/use-theme';
import { batterySupported, LOW_BATTERY, setShareLowBattery, useShareLowBattery } from '@/lib/battery';
import { otherMemberId } from '@/lib/chat';
import { db } from '@/lib/firebase';
import { haptics } from '@/lib/haptics';
import { getCurrentCoords, locationErrorMessage } from '@/lib/location';
import {
  ARRIVAL_RADII,
  ARRIVAL_TEXT,
  saveArrivalSettings,
  useArrivalSettings,
  type ArrivalSettings,
} from '@/lib/safe-arrival';

/**
 * Settings → Safety: Safe Arrival (tell people when I get home) and Share Low Battery
 * (people see it next to my name while my battery is low).
 */
export default function SafetyScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const uid = user!.uid;
  const { chats } = useChats();
  const { isBlocked } = useBlocks();
  const arrival = useArrivalSettings();
  const shareBattery = useShareLowBattery();
  const [locating, setLocating] = useState(false);

  const people = (chats ?? [])
    .map((c) => {
      const other = otherMemberId(c, uid);
      return { uid: other, name: c.names?.[other] ?? 'Someone' };
    })
    .filter((p) => p.uid !== uid && !isBlocked(p.uid));

  function save(next: ArrivalSettings) {
    haptics.selection();
    saveArrivalSettings(next);
  }

  async function setHome() {
    if (!arrival) return;
    setLocating(true);
    try {
      const home = await getCurrentCoords();
      await saveArrivalSettings({ ...arrival, home });
      toast.success('Home saved on this phone');
    } catch (err) {
      toast.error(locationErrorMessage(err));
    } finally {
      setLocating(false);
    }
  }

  function toggleBattery(on: boolean) {
    haptics.selection();
    setShareLowBattery(on);
    // Clear what people see right away (the heartbeat adds it back when it is on).
    if (!on) setDoc(doc(db, 'users', uid), { battery: null }, { merge: true }).catch(() => {});
  }

  if (!arrival || shareBattery === null) return <ActivityIndicator style={styles.loading} />;
  const card = [styles.card, { backgroundColor: theme.card }];
  const sep = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.separator };
  const track = { false: theme.backgroundSelected, true: theme.accent };

  return (
    <ScrollView
      style={{ backgroundColor: theme.groupedBackground }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}>
      <Text style={[styles.header, { color: theme.textSecondary }]}>SAFE ARRIVAL</Text>
      <View style={card}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: theme.text }]}>Tell people when I get home</Text>
          <Switch value={arrival.on} onValueChange={(on) => save({ ...arrival, on })} trackColor={track} />
        </View>
        {arrival.on ? (
          <Pressable
            onPress={setHome}
            disabled={locating}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, sep, pressed && { backgroundColor: theme.backgroundSelected }]}>
            <Text style={[styles.label, { color: theme.accent }]}>
              {arrival.home ? 'Update Home to Where I Am Now' : 'Set Home to Where I Am Now'}
            </Text>
            {locating ? (
              <ActivityIndicator />
            ) : arrival.home ? (
              <Icon name="checkmark.circle.fill" size={20} color={theme.success} fallback="✓" />
            ) : null}
          </Pressable>
        ) : null}
      </View>
      <Text style={[styles.footer, { color: theme.textSecondary }]}>
        {arrival.on
          ? `When you come back home after being out, iChat sends “${ARRIVAL_TEXT}” to the people below. Your home location stays on this phone. iChat checks when you open it (it can’t check in the background).`
          : 'iChat can tell the people you choose when you get home safely.'}
      </Text>

      {arrival.on ? (
        <>
          <Text style={[styles.header, { color: theme.textSecondary }]}>HOME AREA</Text>
          <View style={styles.chips}>
            {ARRIVAL_RADII.map((r) => {
              const selected = r === arrival.radius;
              return (
                <Pressable
                  key={r}
                  onPress={() => save({ ...arrival, radius: r })}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={[styles.chip, { backgroundColor: selected ? theme.accent : theme.card }]}>
                  <Text style={[styles.chipText, { color: selected ? '#fff' : theme.text }]}>{r} m</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.header, { color: theme.textSecondary }]}>TELL</Text>
          <View style={card}>
            {people.length ? (
              people.map((p, i) => {
                const on = arrival.notify.includes(p.uid);
                return (
                  <Pressable
                    key={p.uid}
                    onPress={() =>
                      save({
                        ...arrival,
                        notify: on ? arrival.notify.filter((x) => x !== p.uid) : [...arrival.notify, p.uid],
                      })
                    }
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    style={({ pressed }) => [styles.row, i > 0 && sep, pressed && { backgroundColor: theme.backgroundSelected }]}>
                    <Text style={[styles.label, { color: theme.text }]} numberOfLines={1}>
                      {p.name}
                    </Text>
                    {on ? <Icon name="checkmark" size={17} color={theme.accent} fallback="✓" /> : null}
                  </Pressable>
                );
              })
            ) : (
              <View style={styles.row}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>Start a chat first.</Text>
              </View>
            )}
          </View>
        </>
      ) : null}

      <Text style={[styles.header, { color: theme.textSecondary }]}>BATTERY</Text>
      <View style={card}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: theme.text }]}>Share Low Battery</Text>
          <Switch
            value={shareBattery && batterySupported()}
            disabled={!batterySupported()}
            onValueChange={toggleBattery}
            trackColor={track}
          />
        </View>
      </View>
      <Text style={[styles.footer, { color: theme.textSecondary }]}>
        {batterySupported()
          ? `When your battery is under ${Math.round(LOW_BATTERY * 100)}%, people you chat with see it next to your name, so they know why you might not answer.`
          : 'Needs the newest iChat install on this phone (not just an update).'}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: Spacing.five },
  content: { padding: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.six },
  card: { borderRadius: Radius.lg, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 50, paddingHorizontal: Spacing.three },
  label: { flex: 1, fontSize: 17 },
  header: { fontSize: 13, marginTop: Spacing.two, marginHorizontal: Spacing.three },
  footer: { fontSize: 13, lineHeight: 18, marginHorizontal: Spacing.three },
  chips: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: Spacing.one },
  chip: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 8 },
  chipText: { fontSize: 15, fontWeight: '500' },
});
