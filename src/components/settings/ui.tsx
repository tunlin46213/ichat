import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { showPrompt } from '@/components/prompt';
import { Elevation, Radius, Spacing, Type } from '@/constants/theme';
import { authErrorMessage } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '@/lib/haptics';

/** Text prompt: native iOS alert with a field, Android's in-app prompt, or the browser's. */
export function promptText(opts: {
  title: string;
  message: string;
  defaultValue?: string;
  secure?: boolean;
  confirmLabel: string;
  onSubmit: (value: string) => void;
}) {
  if (Platform.OS === 'android') {
    // No Alert.prompt on Android.
    showPrompt(opts);
    return;
  }
  if (Platform.OS === 'web') {
    const value = window.prompt(`${opts.title}\n\n${opts.message}`, opts.defaultValue ?? '');
    if (value != null) opts.onSubmit(value);
    return;
  }
  Alert.prompt(
    opts.title,
    opts.message,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: opts.confirmLabel, onPress: (value?: string) => opts.onSubmit(value ?? '') },
    ],
    opts.secure ? 'secure-text' : 'plain-text',
    opts.defaultValue
  );
}

export function showError(err: unknown) {
  haptics.error();
  const message = authErrorMessage(err);
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert('Something went wrong', message);
}

/** A titled group of rows on a glass card, with an optional explanation underneath. */
export function Section({ title, footer, children }: {
  title?: string;
  footer?: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View>
      {title ? <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>{title}</Text> : null}
      <View style={[styles.card, { backgroundColor: theme.glassCard, borderColor: theme.glassBorder }]}>
        {/* Pulled 1pt under the card's clipped edge: hides the last row's separator. */}
        <View style={styles.lastRowClip}>{children}</View>
      </View>
      {footer ? <Text style={[styles.sectionFooter, { color: theme.textSecondary }]}>{footer}</Text> : null}
    </View>
  );
}

/** iOS-style settings row: tinted icon tile, label (+ optional subtitle), current value, chevron. */
export function Row({ icon, iconBg, label, subtitle, value, destructive, onPress, accessory }: {
  icon: IconName;
  iconBg: string;
  label: string;
  subtitle?: string;
  value?: string;
  destructive?: boolean;
  onPress?: () => void;
  /** replaces the value + chevron (e.g. a status dot) */
  accessory?: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      style={({ pressed }) => [styles.cell, pressed && { backgroundColor: theme.backgroundSelected }]}>
      <View
        style={[
          styles.cellIcon,
          { backgroundColor: iconBg, backgroundImage: `linear-gradient(160deg, ${iconBg}CC 0%, ${iconBg} 70%)` },
        ]}>
        <Icon name={icon} size={15} color="#fff" fallback="•" />
      </View>
      <View style={[styles.cellBody, { borderBottomColor: theme.separator }]}>
        <View style={styles.cellLabels}>
          <Text style={[styles.cellText, { color: destructive ? '#FF3B30' : theme.text }]} numberOfLines={1}>
            {label}
          </Text>
          {subtitle ? (
            <Text style={[styles.cellSubtitle, { color: theme.textSecondary }]} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {accessory ?? (
          <>
            {value ? (
              <Text style={[styles.cellValue, { color: theme.textSecondary }]} numberOfLines={1}>
                {value}
              </Text>
            ) : null}
            {onPress && !destructive ? (
              <Icon name="chevron.right" size={13} color={theme.textSecondary} fallback="" />
            ) : null}
          </>
        )}
      </View>
    </Pressable>
  );
}

export const settingsStyles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two, paddingBottom: Spacing.six },
  card: { borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, boxShadow: Elevation.card, overflow: 'hidden' },
});

const styles = StyleSheet.create({
  card: settingsStyles.card,
  lastRowClip: { marginBottom: -1 },
  sectionHeader: { ...Type.footnote, letterSpacing: 0.4, fontWeight: '600', marginTop: Spacing.three, marginBottom: 6, marginLeft: Spacing.three },
  sectionFooter: { fontSize: 13, lineHeight: 18, marginTop: 6, marginHorizontal: Spacing.three },
  cell: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.three, gap: 12 },
  cellIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  cellBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 50,
    paddingVertical: 8,
    paddingRight: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cellLabels: { flex: 1, gap: 2 },
  cellText: { fontSize: 17 },
  cellSubtitle: { fontSize: 13, lineHeight: 17 },
  cellValue: { fontSize: 16, maxWidth: 170 },
});
