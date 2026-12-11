import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { Chip } from '@/components/common/Chip';
import { FormField } from '@/components/common/FormField';
import { LoadingState } from '@/components/common/EmptyState';
import { MockBadge } from '@/components/common/MockBadge';
import { isApiEnabled } from '@/services/api/client';
import { ScreenHeader } from '@/components/common/ScreenHeader';
import { GenderPicker } from '@/components/profile/GenderPicker';
import { INTERESTS } from '@/constants/interests';
import { useAsync } from '@/hooks/useAsync';
import { getProfile, updateProfile } from '@/services/users/userService';
import { colors, fonts, layout, radius, spacing } from '@/theme';
import type { Gender, InterestId } from '@/types';

export default function EditProfileScreen() {
  const router = useRouter();
  const { data, loading } = useAsync(getProfile, []);

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender>('other');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [interests, setInterests] = useState<InterestId[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setName(data.name);
    setAge(`${data.age}`);
    setCity(data.city);
    setBio(data.bio);
    setGender(data.gender);
    setPhotoUri(data.photo);
    setInterests(data.interests);
  }, [data]);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access is off', 'Enable photo access in system settings to add a photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ name, age, city, bio, photoUri, interests, gender });
      router.back();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Edit profile" subtitle="Changes stay on this device (mock)" />

      {loading && !data ? (
        <LoadingState label="Loading your details…" />
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.photoRow}>
              <Pressable onPress={pickPhoto} style={styles.photoWrap} accessibilityRole="button">
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" />
                ) : (
                  <View style={styles.photoEmpty}>
                    <Ionicons name="camera-outline" size={24} color={colors.primary} />
                  </View>
                )}
                <View style={styles.photoEdit}>
                  <Ionicons name="pencil" size={13} color={colors.textOnDark} />
                </View>
              </Pressable>
              <View style={styles.photoTexts}>
                <Text style={styles.photoTitle}>Profile photo</Text>
                <Text style={styles.photoHint}>
                  Pick a photo from your library. Uploads land on the Laravel server later.
                </Text>
                <Pressable onPress={pickPhoto} hitSlop={8}>
                  <Text style={styles.photoLink}>Change photo</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.form}>
              <FormField label="Name" value={name} onChangeText={setName} placeholder="Riya" />
              <FormField
                label="Age"
                value={age}
                onChangeText={(value) => setAge(value.replace(/\D/g, '').slice(0, 2))}
                keyboardType="number-pad"
                placeholder="24"
              />
              <GenderPicker value={gender} onChange={setGender} />
              <FormField
                label="City"
                value={city}
                onChangeText={setCity}
                placeholder="Bandra West, Mumbai"
              />
              <FormField
                label="Bio"
                value={bio}
                onChangeText={setBio}
                multiline
                maxLength={160}
                hint={`${bio.length}/160`}
                placeholder="What kind of plans do you say yes to?"
              />
            </View>

            <View style={styles.interestsHeader}>
              <Text style={styles.interestsTitle}>Interests</Text>
              {!isApiEnabled ? <MockBadge label="LOCAL" /> : null}
            </View>
            <View style={styles.interests}>
              {INTERESTS.map((interest) => (
                <Chip
                  key={interest.id}
                  label={interest.label}
                  emoji={interest.emoji}
                  selected={interests.includes(interest.id)}
                  onPress={() =>
                    setInterests((current) =>
                      current.includes(interest.id)
                        ? current.filter((id) => id !== interest.id)
                        : [...current, interest.id],
                    )
                  }
                  compact
                />
              ))}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton label="Save changes" onPress={save} loading={saving} icon="checkmark" />
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: layout.screenX, paddingBottom: spacing.lg },
  photoRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  photoWrap: {
    width: 96,
    height: 120,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { alignItems: 'center', justifyContent: 'center' },
  photoEdit: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoTexts: { flex: 1, gap: 3 },
  photoTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.textOnDark },
  photoHint: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, color: colors.textMuted },
  photoLink: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.primary, marginTop: 2 },
  form: { gap: spacing.md, marginTop: spacing.xl },
  interestsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
  },
  interestsTitle: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  interests: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs - 2 },
  error: { fontFamily: fonts.medium, fontSize: 12, color: colors.error, marginTop: spacing.sm },
  footer: {
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
});
