import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AuroraBackground } from '@/components/aurora';
import { Avatar } from '@/components/avatar';
import { openBatterySettings } from '@/components/banners';
import { Icon, type IconName } from '@/components/icon';
import { MoodSheet } from '@/components/mood-sheet';
import { Row, Section, settingsStyles } from '@/components/settings/ui';
import { toast } from '@/components/toast';
import { useAppUpdate } from '@/components/update-sheet';
import { LargeTitleHeader } from '@/components/web-header';
import { ReleaseNotesSheet } from '@/components/whats-new';
import { CHANGELOG, CURRENT_BUILD } from '@/constants/changelog';
import { Spacing } from '@/constants/theme';
import { BUBBLE_COLORS, useAppearance } from '@/context/appearance';
import { useAuth } from '@/context/auth';
import { useBlocks } from '@/context/blocks';
import { useChats } from '@/context/chats';
import { useTheme } from '@/hooks/use-theme';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useIsAdmin } from '@/lib/admin';
import { appUpdatesEnabled, updatedLabel } from '@/lib/app-updates';
import { confirmDestructive } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { getBarkStatus } from '@/lib/notify';
import { enableWebPush, getWebPushState, type WebPushState } from '@/lib/push';
import { formatHour, useQuietHours } from '@/lib/quiet-hours';
import { buildLabel } from '@/lib/runtime';
import { useArrivalSettings } from '@/lib/safe-arrival';
import { useStarred } from '@/lib/starred';
import { formatMood } from '@/lib/mood';
import { formatBytes, FREE_STORAGE_BYTES, momentsUsage, useStorageTotal } from '@/lib/storage-usage';
import { useUserMoments } from '@/lib/moments';

const appIcon = require('../../../../assets/images/icon.png');

/** One settings row; `keywords` make it findable from the search field. */
type Item = {
  key: string;
  section: string;
  icon: IconName;
  iconBg: string;
  label: string;
  value?: string;
  subtitle?: string;
  keywords?: string;
  onPress?: () => void;
};

const MODE_LABEL = { system: 'Automatic', light: 'Light', dark: 'Dark' } as const;

export default function SettingsScreen() {
  const theme = useTheme();
  const { user, displayName, logout } = useAuth();
  const uid = user?.uid;
  const profile = useUserProfile(uid);
  const isAdmin = useIsAdmin(uid);
  const { blocked } = useBlocks();
  const { chats } = useChats();
  const { bubble, colorMode } = useAppearance();
  const starred = useStarred(uid);
  const quiet = useQuietHours(uid);
  const chatStorage = useStorageTotal((chats ?? []).map((c) => c.id));
  const myMoments = useUserMoments(uid);
  // Chats (counted once per session) + my moments' photos (from the moment docs).
  const storage = chatStorage === null ? null : chatStorage + momentsUsage(myMoments).bytes;
  const update = useAppUpdate();
  const [whatsNew, setWhatsNew] = useState(false);
  const [moodOpen, setMoodOpen] = useState(false);
  const mood = formatMood(profile?.mood);
  const [search, setSearch] = useState('');
  const [pushState, setPushState] = useState<WebPushState>(() => getWebPushState());
  const name = displayName ?? 'You';

  // iPhone lock-screen alerts (Bark): connected or not, for the row and the tile.
  const [bark, setBark] = useState<boolean | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let active = true;
    getBarkStatus().then(
      (s) => active && setBark(s.enabled),
      () => {}
    );
    return () => {
      active = false;
    };
  }, []);

  // Must run from a tap: iOS only shows the permission prompt for a user gesture.
  async function turnOnPush() {
    if (!uid) return;
    try {
      const state = await enableWebPush(uid);
      setPushState(state);
      if (state === 'on') haptics.success();
    } catch {
      haptics.error();
      setPushState(getWebPushState());
    }
  }

  function confirmLogout() {
    haptics.warning();
    confirmDestructive({
      title: 'Log out?',
      message: 'You can log back in with your email and password.',
      confirmLabel: 'Log Out',
      onConfirm: () => logout(),
    });
  }

  const go = (path: string) => () => router.push(path as Href);
  const accentName = BUBBLE_COLORS.find((c) => c.id === bubble)?.name ?? 'Blue';
  const arrival = useArrivalSettings();
  const safetyValue = arrival?.on && arrival.home ? 'Safe Arrival on' : undefined;
  const quietValue = quiet ? (quiet.on ? `${formatHour(quiet.start)}–${formatHour(quiet.end)}` : 'Off') : undefined;
  const updateValue =
    update.pending ? 'Ready' : update.state === 'checking' ? 'Checking…' : update.state === 'latest' ? 'Up to date' : `Build ${CURRENT_BUILD}`;

  const items: Item[] = [
    // Chats
    { key: 'appearance', section: 'CHATS', icon: 'paintbrush.fill', iconBg: '#AF52DE', label: 'Appearance', value: `${MODE_LABEL[colorMode]} · ${accentName}`, keywords: 'theme dark light color accent wallpaper text size font', onPress: go('/settings/appearance') },
    { key: 'starred', section: 'CHATS', icon: 'star.fill', iconBg: '#FFCC00', label: 'Starred Messages', value: starred?.length ? String(starred.length) : undefined, keywords: 'saved favourite favorite', onPress: go('/settings/starred') },
    { key: 'archive', section: 'CHATS', icon: 'clock.arrow.circlepath', iconBg: '#FF9500', label: 'Story Archive', keywords: 'stories old', onPress: go('/settings/story-archive') },
    { key: 'storage', section: 'CHATS', icon: 'internaldrive.fill', iconBg: '#5856D6', label: 'Storage', value: storage !== null ? formatBytes(storage) : undefined, keywords: 'space data clear photos voice', onPress: go('/settings/storage') },
    // Notifications (per platform)
    ...(Platform.OS === 'ios'
      ? [
          { key: 'lock', section: 'NOTIFICATIONS', icon: 'bell.badge.fill', iconBg: '#FF3B30', label: 'Lock-Screen Alerts', value: bark === null ? undefined : bark ? 'Connected' : 'Off', keywords: 'bark push notification', onPress: go('/settings/notifications') },
        ] as Item[]
      : []),
    ...(Platform.OS === 'android'
      ? [
          { key: 'notif', section: 'NOTIFICATIONS', icon: 'bell.badge.fill', iconBg: '#FF3B30', label: 'Notification Settings', keywords: 'push alerts sound', onPress: () => Linking.openSettings().catch(() => {}) },
          { key: 'battery', section: 'NOTIFICATIONS', icon: 'bolt.fill', iconBg: '#34C759', label: 'Battery Optimization', subtitle: 'Set to Unrestricted so alerts arrive when iChat is closed.', keywords: 'background autostart', onPress: openBatterySettings },
        ] as Item[]
      : []),
    ...(Platform.OS === 'web'
      ? [
          { key: 'webpush', section: 'NOTIFICATIONS', icon: 'bell.fill', iconBg: '#FF3B30', label: 'Message Notifications', value: pushState === 'on' ? 'On' : pushState === 'off' ? 'Off' : pushState === 'denied' ? 'Blocked' : 'Unavailable', keywords: 'push alerts browser', onPress: pushState === 'off' ? turnOnPush : undefined },
        ] as Item[]
      : []),
    ...(Platform.OS !== 'web'
      ? [{ key: 'quiet', section: 'NOTIFICATIONS', icon: 'moon.fill', iconBg: '#5856D6', label: 'Alert Options', value: quietValue, keywords: 'quiet hours do not disturb mute stories', onPress: go('/settings/quiet-hours') } as Item]
      : []),
    // Privacy & security
    ...(Platform.OS !== 'web'
      ? [{ key: 'safety', section: 'PRIVACY & SECURITY', icon: 'house.fill', iconBg: '#34C759', label: 'Safety', value: safetyValue, keywords: 'safe arrival home location battery low check-in', onPress: go('/settings/safety') } as Item]
      : []),
    { key: 'blocked', section: 'PRIVACY & SECURITY', icon: 'hand.raised.fill', iconBg: '#FF3B30', label: 'Blocked Users', value: blocked.length ? String(blocked.length) : 'None', keywords: 'block', onPress: go('/settings/blocked') },
    { key: 'account', section: 'PRIVACY & SECURITY', icon: 'person.crop.circle', iconBg: '#0A84FF', label: 'Account & Data', value: user?.emailVerified === false ? 'Verify email' : undefined, keywords: 'email password delete verify', onPress: go('/settings/account') },
    ...(isAdmin
      ? [{ key: 'admin', section: 'PRIVACY & SECURITY', icon: 'person.badge.key.fill', iconBg: '#1C1C1E', label: 'Admin Dashboard', keywords: 'users reports invites', onPress: () => (Platform.OS === 'web' ? router.push('/admin' as Href) : toast.info('Open iChat in a browser and go to /admin.')) } as Item]
      : []),
    // App
    { key: 'whatsnew', section: 'APP', icon: 'sparkles', iconBg: '#AF52DE', label: 'What’s New', value: `Build ${CURRENT_BUILD}`, keywords: 'changes release notes version', onPress: () => setWhatsNew(true) },
    ...(appUpdatesEnabled
      ? [{ key: 'update', section: 'APP', icon: 'arrow.clockwise', iconBg: '#34C759', label: update.pending ? 'Restart to Update' : 'Check for Updates', value: updateValue, keywords: 'update version build install restart', onPress: update.pending ? update.restart : () => update.check() } as Item]
      : []),
    { key: 'terms', section: 'APP', icon: 'doc.text', iconBg: '#8E8E93', label: 'Terms of Use', keywords: 'about legal privacy policy', onPress: () => router.push('/terms') },
  ];

  const footers: Record<string, string | undefined> = {
    NOTIFICATIONS:
      Platform.OS === 'ios'
        ? 'Get new messages and calls on your lock screen, even when iChat is closed.'
        : Platform.OS === 'android'
          ? 'If alerts stop when iChat is closed, also turn on Autostart (Xiaomi, Oppo, Vivo, Realme).'
          : pushState === 'needs-install'
            ? 'On iPhone, add iChat to your Home Screen and open it from there to turn on notifications.'
            : undefined,
    'PRIVACY & SECURITY': 'Only people in a chat can read its messages. Your email is never shown to other users.',
  };

  const term = search.trim().toLowerCase();
  const results = term
    ? items.filter((i) => `${i.label} ${i.keywords ?? ''} ${i.section}`.toLowerCase().includes(term))
    : null;
  const sections = [...new Set(items.map((i) => i.section))];

  const renderRow = (i: Item) => (
    <Row key={i.key} icon={i.icon} iconBg={i.iconBg} label={i.label} value={i.value} subtitle={i.subtitle} onPress={i.onPress} />
  );

  return (
    <View style={styles.flex}>
      <AuroraBackground />
      <ScrollView
        style={styles.transparent}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={settingsStyles.content}>
        {Platform.OS === 'web' ? (
          <View style={styles.webHeader}>
            <LargeTitleHeader title="Settings" />
          </View>
        ) : null}

        {/* Search */}
        <View style={[styles.search, { backgroundColor: theme.glassCard, borderColor: theme.glassBorder }]}>
          <Icon name="magnifyingglass" size={16} color={theme.textSecondary} fallback="" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search settings"
            placeholderTextColor={theme.textSecondary}
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.searchInput, { color: theme.text }]}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
              <Icon name="xmark.circle.fill" size={17} color={theme.textSecondary} fallback="" />
            </Pressable>
          ) : null}
        </View>

        {results ? (
          <Animated.View entering={FadeIn.duration(150)}>
            {results.length ? (
              <Section title="RESULTS">{results.map(renderRow)}</Section>
            ) : (
              <Text style={[styles.noResults, { color: theme.textSecondary }]}>No settings match “{search.trim()}”.</Text>
            )}
          </Animated.View>
        ) : (
          <>
            {/* Profile card → Edit Profile */}
            <Pressable
              onPress={go('/settings/edit-profile')}
              accessibilityRole="button"
              accessibilityLabel={`${name}, edit profile`}
              style={({ pressed }) => [
                settingsStyles.card,
                styles.profile,
                { backgroundColor: theme.glassCard, borderColor: theme.glassBorder, opacity: pressed ? 0.85 : 1 },
              ]}>
              <View style={[styles.avatarRing, { backgroundImage: `linear-gradient(135deg, ${theme.accent} 0%, #FF6CAB 100%)` }]}>
                <View style={[styles.avatarGap, { backgroundColor: theme.background }]}>
                  <Avatar id={uid ?? ''} name={name} size={60} uri={profile?.avatarUrl} />
                </View>
              </View>
              <View style={styles.profileText}>
                <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={[styles.profileBio, { color: profile?.bio ? theme.text : theme.textSecondary }]} numberOfLines={2}>
                  {profile?.bio || 'Add a bio'}
                </Text>
                <Text style={[styles.profileEmail, { color: theme.textSecondary }]} numberOfLines={1}>
                  {user?.email}
                </Text>
                {uid ? (
                  <Pressable
                    onPress={() => {
                      haptics.selection();
                      setMoodOpen(true);
                    }}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={mood ? `Mood: ${mood}. Change` : 'Set a mood'}
                    style={[styles.moodPill, { backgroundColor: mood ? `${theme.accent}1F` : theme.backgroundElement }]}>
                    <Text style={[styles.moodPillText, { color: mood ? theme.text : theme.accent }]} numberOfLines={1}>
                      {mood ?? '＋ Set a mood'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <Icon name="chevron.right" size={14} color={theme.textSecondary} fallback="" />
            </Pressable>

            {sections.map((section) => (
              <Section key={section} title={section} footer={footers[section]}>
                {items.filter((i) => i.section === section).map(renderRow)}
              </Section>
            ))}

            {/* Log out, on its own */}
            <Pressable
              onPress={confirmLogout}
              accessibilityRole="button"
              style={({ pressed }) => [
                settingsStyles.card,
                styles.logout,
                { backgroundColor: theme.glassCard, borderColor: theme.glassBorder, opacity: pressed ? 0.75 : 1 },
              ]}>
              <Icon name="rectangle.portrait.and.arrow.right" size={17} color="#FF3B30" fallback="" />
              <Text style={styles.logoutText}>Log Out</Text>
            </Pressable>

            {/* Brand footer */}
            <View style={styles.footer}>
              <Image source={appIcon} style={styles.footerIcon} contentFit="cover" />
              <Text style={[styles.footerName, { color: theme.text }]}>iChat</Text>
              <Text style={[styles.footerMeta, { color: theme.textSecondary }]}>
                Version {Constants.expoConfig?.version ?? ''}
                {buildLabel() ? ` · ${buildLabel()}` : ''}
              </Text>
              {storage !== null ? (
                <Text style={[styles.footerMeta, { color: theme.textSecondary }]}>
                  {formatBytes(storage)} of {formatBytes(FREE_STORAGE_BYTES)} used
                </Text>
              ) : null}
              {updatedLabel() ? (
                <Text style={[styles.footerMeta, { color: theme.textSecondary }]}>{updatedLabel()}</Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      {whatsNew ? (
        <ReleaseNotesSheet
          eyebrow={`YOU’RE ON BUILD ${CURRENT_BUILD}`}
          heading="What’s New"
          entries={CHANGELOG.slice(0, 1)}
          primary={{ label: 'Done', onPress: () => setWhatsNew(false) }}
          onClose={() => setWhatsNew(false)}
        />
      ) : null}
      {update.sheet}
      {moodOpen && uid ? <MoodSheet uid={uid} mood={profile?.mood} onClose={() => setMoodOpen(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  transparent: { backgroundColor: 'transparent' },
  // LargeTitleHeader has its own side padding; cancel the list's so titles line up.
  webHeader: { marginHorizontal: -Spacing.three, marginTop: -Spacing.three },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: { flex: 1, fontSize: 16, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  noResults: { textAlign: 'center', fontSize: 15, marginTop: Spacing.four },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: Spacing.three, borderRadius: 20 },
  avatarRing: { padding: 2.5, borderRadius: 40 },
  avatarGap: { padding: 2.5, borderRadius: 38 },
  profileText: { flex: 1, gap: 2 },
  profileName: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  profileBio: { fontSize: 14, lineHeight: 19 },
  profileEmail: { fontSize: 13 },
  moodPill: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, maxWidth: '100%' },
  moodPillText: { fontSize: 13, fontWeight: '600' },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    marginTop: Spacing.three,
  },
  logoutText: { color: '#FF3B30', fontSize: 17, fontWeight: '600' },
  footer: { alignItems: 'center', gap: 3, marginTop: Spacing.four },
  footerIcon: { width: 44, height: 44, borderRadius: 11, marginBottom: 6 },
  footerName: { fontSize: 15, fontWeight: '700' },
  footerMeta: { fontSize: 12 },
});
