import { Stack } from 'expo-router';
import { deleteField, doc, updateDoc } from 'firebase/firestore';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { settingsStyles, showError } from '@/components/settings/ui';
import { toast } from '@/components/toast';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { useUserProfile } from '@/hooks/use-user-profile';
import { db } from '@/lib/firebase';
import { haptics } from '@/lib/haptics';
import { mediaErrorMessage, pickImage, updateAvatar } from '@/lib/media';
import { goBack } from '@/lib/nav';

const MAX_NAME = 40;
const MAX_BIO = 100;

/** Photo, name and bio in one form, saved together (instead of one prompt per field). */
export default function EditProfileScreen() {
  const theme = useTheme();
  const { user, displayName, updateName } = useAuth();
  const profile = useUserProfile(user?.uid);
  // Fields start from the saved values; `null` means "not edited yet".
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [uploading, setUploading] = useState(false);

  const savedName = displayName ?? '';
  const savedBio = profile?.bio ?? '';
  const name = nameDraft ?? savedName;
  const bio = bioDraft ?? savedBio;
  const cleanName = name.trim();
  const cleanBio = bio.trim().replace(/\s+/g, ' ');
  const changed = cleanName !== savedName || cleanBio !== savedBio;
  const canSave = changed && cleanName.length > 0 && !saving;

  async function save() {
    if (!canSave || !user) return;
    setSaving(true);
    try {
      if (cleanName !== savedName) await updateName(cleanName);
      if (cleanBio !== savedBio) await updateDoc(doc(db, 'users', user.uid), { bio: cleanBio || deleteField() });
      haptics.success();
      toast.success('Profile saved', 'checkmark.circle.fill');
      goBack('/settings');
    } catch (err) {
      setSaving(false);
      showError(err);
    }
  }

  async function changePhoto(source: 'library' | 'camera') {
    try {
      // Small (256px) so it fits on the profile doc and loads instantly everywhere.
      const image = await pickImage(source, 256);
      if (!image || !user) return;
      setUploading(true);
      await updateAvatar(user.uid, image);
      toast.success('Profile photo updated', 'person.crop.circle');
    } catch (err) {
      toast.error(mediaErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: theme.groupedBackground }]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <Stack.Screen
        options={{
          title: 'Edit Profile',
          headerRight: () => (
            <Pressable
              onPress={save}
              disabled={!canSave}
              hitSlop={8}
              accessibilityRole="button"
              style={[styles.save, { backgroundColor: canSave || saving ? theme.accent : theme.backgroundElement }]}>
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={[styles.saveText, { color: canSave ? '#fff' : theme.textSecondary }]}>Save</Text>
              )}
            </Pressable>
          ),
        }}
      />
      {/* The iOS header is see-through: start the form below it (the photo was hidden under it). */}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[settingsStyles.content, styles.content]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.photo}>
          <Pressable
            onPress={() => setPhotoSheet(true)}
            disabled={uploading}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo">
            <Avatar id={user?.uid ?? ''} name={cleanName || 'Me'} size={112} uri={profile?.avatarUrl} />
            <View style={[styles.cameraBadge, { backgroundColor: theme.accent, borderColor: theme.groupedBackground }]}>
              {uploading ? <ActivityIndicator size="small" color="#fff" /> : <Icon name="camera.fill" size={15} color="#fff" fallback="+" />}
            </View>
          </Pressable>
          <Pressable onPress={() => setPhotoSheet(true)} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.photoLink, { color: theme.accent }]}>Change Photo</Text>
          </Pressable>
        </View>

        <Field label="NAME" hint="This is the name your friends see." count={`${name.length}/${MAX_NAME}`}>
          <TextInput
            value={name}
            onChangeText={setNameDraft}
            maxLength={MAX_NAME}
            placeholder="Your name"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="words"
            returnKeyType="next"
            style={[styles.input, { color: theme.text }]}
          />
        </Field>

        <Field label="BIO" hint="A short line about you, shown on your profile." count={`${bio.length}/${MAX_BIO}`}>
          <TextInput
            value={bio}
            onChangeText={setBioDraft}
            maxLength={MAX_BIO}
            multiline
            placeholder="Say something about yourself"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, styles.bio, { color: theme.text }]}
          />
        </Field>

        <Text style={[styles.email, { color: theme.textSecondary }]}>Signed in as {user?.email}</Text>
      </ScrollView>

      <ActionSheet
        visible={photoSheet}
        title="Profile Photo"
        onClose={() => setPhotoSheet(false)}
        options={[
          ...(Platform.OS !== 'web'
            ? [{ label: 'Take Photo', icon: 'camera.fill' as const, fallback: '+', onPress: () => changePhoto('camera') }]
            : []),
          { label: 'Choose from Library', icon: 'photo.on.rectangle', fallback: '+', onPress: () => changePhoto('library') },
        ]}
      />
    </KeyboardAvoidingView>
  );
}

function Field({ label, hint, count, children }: { label: string; hint: string; count: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <View style={styles.fieldHead}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{label}</Text>
        <Text style={[styles.fieldCount, { color: theme.textSecondary }]}>{count}</Text>
      </View>
      <View style={[settingsStyles.card, styles.fieldCard, { backgroundColor: theme.glassCard, borderColor: theme.glassBorder }]}>{children}</View>
      <Text style={[styles.fieldHint, { color: theme.textSecondary }]}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: Spacing.three },
  save: { minWidth: 62, height: 32, borderRadius: 16, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: 15, fontWeight: '700' },
  photo: { alignItems: 'center', gap: 10, paddingTop: Spacing.two },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoLink: { fontSize: 15, fontWeight: '600' },
  field: { gap: 6 },
  fieldHead: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: Spacing.three },
  fieldLabel: { fontSize: 13, fontWeight: '600', letterSpacing: 0.4 },
  fieldCount: { fontSize: 12, fontVariant: ['tabular-nums'] },
  fieldCard: { paddingHorizontal: Spacing.three },
  fieldHint: { fontSize: 13, marginHorizontal: Spacing.three },
  input: {
    fontSize: 17,
    minHeight: 48,
    paddingVertical: 12,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  bio: { minHeight: 88, textAlignVertical: 'top' },
  email: { fontSize: 13, textAlign: 'center' },
});
