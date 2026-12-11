import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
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
import { MockBadge } from '@/components/common/MockBadge';
import { isApiEnabled } from '@/services/api/client';
import { GenderPicker } from '@/components/profile/GenderPicker';
import { INTERESTS } from '@/constants/interests';
import { useAuth } from '@/features/auth/AuthProvider';
import { currentUser } from '@/data/mock';
import { colors, fonts, layout, radius, spacing, typography } from '@/theme';
import type { Gender, InterestId } from '@/types';

const STEP_TITLES = ['About you', 'Your photo', 'Your interests'];

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { completeProfile } = useAuth();

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender | null>(null);
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [interests, setInterests] = useState<InterestId[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleInterest = (id: InterestId) => {
    setError(null);
    setInterests((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const pickPhoto = async () => {
    setError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo access is off. Enable it in settings to add a picture.');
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

  const validateStep = (): boolean => {
    if (step === 0) {
      if (name.trim().length < 2) {
        setError('Add your name (at least 2 characters).');
        return false;
      }
      const numericAge = Number(age);
      if (!Number.isFinite(numericAge) || numericAge < 18 || numericAge > 99) {
        setError('You need to be between 18 and 99 to join.');
        return false;
      }
      if (!gender) {
        setError('Choose Male, Female or Other so people know who they are meeting.');
        return false;
      }
    }
    if (step === 2 && interests.length < 3) {
      setError('Pick at least 3 interests so we can match you.');
      return false;
    }
    return true;
  };

  const finish = async (draftInterests = interests, draftPhoto = photoUri) => {
    setSaving(true);
    setError(null);
    try {
      await completeProfile({
        name,
        age,
        bio,
        city,
        photoUri: draftPhoto,
        interests: draftInterests,
        gender: gender ?? 'other',
      });
      router.replace('/(tabs)');
    } catch (finishError) {
      setError(finishError instanceof Error ? finishError.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    setError(null);
    if (!validateStep()) return;
    if (step === 2) {
      void finish();
      return;
    }
    setStep((value) => value + 1);
  };

  const useDemoProfile = async () => {
    setSaving(true);
    try {
      await completeProfile({
        name: currentUser.name,
        age: `${currentUser.age}`,
        bio: currentUser.bio,
        city: currentUser.city,
        photoUri: currentUser.photo,
        interests: currentUser.interests,
        gender: currentUser.gender,
      });
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Could not load the demo profile', 'Please fill the form instead.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <Pressable
              onPress={() => (step === 0 ? router.back() : setStep((value) => value - 1))}
              style={styles.back}
              hitSlop={10}
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={20} color={colors.textOnDark} />
            </Pressable>
            <View style={styles.progress}>
              {STEP_TITLES.map((title, index) => (
                <View
                  key={title}
                  style={[styles.progressSeg, index <= step && styles.progressSegActive]}
                />
              ))}
            </View>
            <Text style={styles.stepLabel}>
              {step + 1}/{STEP_TITLES.length}
            </Text>
          </View>

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.titleRow}>
              <Text style={styles.title}>{STEP_TITLES[step]}</Text>
              {!isApiEnabled ? <MockBadge label="MOCK" /> : null}
            </View>
            <Text style={styles.subtitle}>
              {step === 0
                ? 'This is what people see first. Keep it short and human.'
                : step === 1
                  ? 'A clear photo of your face works best. You can change it later.'
                  : 'Pick what you actually like — we use this to find your people.'}
            </Text>

            {step === 0 ? (
              <View style={styles.form}>
                <FormField label="Name" value={name} onChangeText={setName} placeholder="Riya" />
                <FormField
                  label="Age"
                  value={age}
                  onChangeText={(value) => setAge(value.replace(/\D/g, '').slice(0, 2))}
                  placeholder="24"
                  keyboardType="number-pad"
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
                  placeholder="Two lines about you and the plans you say yes to."
                  multiline
                  maxLength={160}
                  hint={`${bio.length}/160`}
                />
              </View>
            ) : null}

            {step === 1 ? (
              <View style={styles.photoStep}>
                <Pressable onPress={pickPhoto} style={styles.photoPicker} accessibilityRole="button">
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" />
                  ) : (
                    <View style={styles.photoEmpty}>
                      <Ionicons name="camera-outline" size={30} color={colors.primary} />
                      <Text style={styles.photoEmptyText}>Choose a photo</Text>
                    </View>
                  )}
                  <View style={styles.photoEdit}>
                    <Ionicons name="pencil" size={14} color={colors.textOnDark} />
                  </View>
                </Pressable>
                <Text style={styles.photoHint}>
                  Photos are stored locally in mock mode. Uploads arrive with the backend.
                </Text>
                {photoUri ? (
                  <PrimaryButton
                    label="Remove photo"
                    variant="ghost"
                    onPress={() => setPhotoUri('')}
                    style={styles.removeButton}
                  />
                ) : null}
              </View>
            ) : null}

            {step === 2 ? (
              <View style={styles.interestGrid}>
                {INTERESTS.map((interest) => (
                  <Chip
                    key={interest.id}
                    label={interest.label}
                    emoji={interest.emoji}
                    selected={interests.includes(interest.id)}
                    onPress={() => toggleInterest(interest.id)}
                  />
                ))}
              </View>
            ) : null}

            {error ? <Text style={styles.error}>{error}</Text> : null}
          </ScrollView>

          <View style={styles.footer}>
            {step === 0 ? (
              <Pressable onPress={useDemoProfile} hitSlop={8}>
                <Text style={styles.demoLink}>Use the demo profile instead</Text>
              </Pressable>
            ) : null}
            <PrimaryButton
              label={step === 2 ? 'Enter Friend Lock' : 'Continue'}
              icon={step === 2 ? 'lock-open-outline' : 'arrow-forward'}
              onPress={next}
              loading={saving}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.sm,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: { flex: 1, flexDirection: 'row', gap: 6 },
  progressSeg: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.backgroundSecondary,
  },
  progressSegActive: { backgroundColor: colors.primary },
  stepLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.textMuted },
  content: {
    paddingHorizontal: layout.screenX,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.h1 },
  subtitle: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: colors.textMuted },
  form: { gap: spacing.md, marginTop: spacing.sm },
  photoStep: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  photoPicker: {
    width: 200,
    height: 250,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { alignItems: 'center', gap: spacing.xs },
  photoEmptyText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  photoEdit: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  removeButton: { minHeight: 44 },
  interestGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  error: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.error },
  footer: {
    paddingHorizontal: layout.screenX,
    paddingBottom: spacing.md,
    paddingTop: spacing.xs,
    gap: spacing.xs,
    alignItems: 'stretch',
  },
  demoLink: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
