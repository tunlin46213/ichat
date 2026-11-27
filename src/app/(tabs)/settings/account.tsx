import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { promptText, Row, Section, settingsStyles, showError } from '@/components/settings/ui';
import { toast } from '@/components/toast';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { confirmDestructive } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';

/** Email, verification, password, and (last, in red) deleting the account. */
export default function AccountScreen() {
  const theme = useTheme();
  const { user, emailVerified, resendVerification, refreshUser, sendPasswordReset, deleteAccount } = useAuth();
  const [busy, setBusy] = useState<'verify' | 'reset' | null>(null);
  const email = user?.email ?? '';

  async function verify() {
    setBusy('verify');
    try {
      await refreshUser();
      await resendVerification();
      toast.success(`Verification email sent to ${email}`, 'envelope.fill');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(null);
    }
  }

  async function resetPassword() {
    setBusy('reset');
    try {
      await sendPasswordReset(email);
      haptics.success();
      toast.success('Check your email for a link to set a new password.', 'envelope.fill');
    } catch (err) {
      showError(err);
    } finally {
      setBusy(null);
    }
  }

  function confirmDeleteAccount() {
    haptics.warning();
    confirmDestructive({
      title: 'Delete account?',
      message: 'Your profile and moments will be permanently removed and you will be signed out. This cannot be undone.',
      confirmLabel: 'Continue',
      onConfirm: () =>
        promptText({
          title: 'Confirm with password',
          message: 'Enter your password to permanently delete your account.',
          secure: true,
          confirmLabel: 'Delete',
          onSubmit: (password) => {
            if (!password) return;
            deleteAccount(password).catch(showError);
          },
        }),
    });
  }

  const spinner = <ActivityIndicator size="small" />;

  return (
    <ScrollView
      style={{ backgroundColor: theme.groupedBackground }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={settingsStyles.content}>
      <Section title="SIGN-IN" footer="Your email is only used to sign in. Other people on iChat never see it.">
        <Row icon="envelope.fill" iconBg="#0A84FF" label="Email" value={email} />
        <Row
          icon={emailVerified ? 'checkmark.circle.fill' : 'exclamationmark.circle.fill'}
          iconBg={emailVerified ? '#34C759' : '#FF9F0A'}
          label={emailVerified ? 'Email Verified' : 'Verify Email'}
          subtitle={emailVerified ? undefined : 'Tap to send the verification link again.'}
          onPress={emailVerified ? undefined : verify}
          accessory={busy === 'verify' ? spinner : undefined}
        />
        <Row
          icon="lock.fill"
          iconBg="#5E5CE6"
          label="Change Password"
          subtitle="We’ll email you a link to set a new one."
          onPress={resetPassword}
          accessory={busy === 'reset' ? spinner : undefined}
        />
      </Section>

      <Section
        title="DANGER ZONE"
        footer="Deletes your profile, moments and sign-in for good. Chats you were in stay for the other person.">
        <Row icon="person.crop.circle.badge.xmark" iconBg="#FF3B30" label="Delete Account" destructive onPress={confirmDeleteAccount} />
      </Section>

      <View style={styles.note}>
        <Text style={[styles.noteText, { color: theme.textSecondary }]}>Account ID · {user?.uid.slice(0, 8)}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  note: { alignItems: 'center', marginTop: 8 },
  noteText: { fontSize: 12, fontVariant: ['tabular-nums'] },
});
