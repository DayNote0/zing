import { Ionicons } from '@expo/vector-icons';
import { useMutation } from 'convex/react';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal } from '@/components/AzaraModal';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { COUNTRIES } from '@/constants/countries';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { uploadImageFromUri } from '@/lib/storageUpload';
import { useT } from '@/lib/i18n';

type Gender = 'male' | 'female' | 'other';

/** Onboarding = steps 2–5 after signup (step 1). */
const FLOW_TOTAL = 5;
const FLOW_OFFSET = 2;

const GENDER_OPTIONS: { value: Gender; labelKey: string }[] = [
  { value: 'female', labelKey: 'common.woman' },
  { value: 'male', labelKey: 'common.man' },
  { value: 'other', labelKey: 'common.nonBinary' },
];

function interestLabel(t: ReturnType<typeof useT>, label: string) {
  const key = `interest.${label}`;
  const translated = t(key);
  return translated === key ? label : translated;
}

const INTERESTS: { label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'Music', icon: 'musical-notes-outline' },
  { label: 'Languages', icon: 'language-outline' },
  { label: 'Gaming', icon: 'game-controller-outline' },
  { label: 'Travel', icon: 'airplane-outline' },
  { label: 'Coffee', icon: 'cafe-outline' },
  { label: 'Movies', icon: 'film-outline' },
  { label: 'Art & Design', icon: 'color-palette-outline' },
  { label: 'Fitness', icon: 'barbell-outline' },
  { label: 'Photography', icon: 'camera-outline' },
];

function parseBirthYear(dob: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!m) return null;
  return Number(m[1]);
}

function isAtLeast18(dob: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!m) return false;
  const born = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 18);
  return born <= cutoff;
}

export default function OnboardingScreen() {
  const t = useT();
  const upsert = useMutation(api.profiles.upsert);
  const generateUploadUrl = useMutation(api.profiles.generateAvatarUploadUrl);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState(0);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('2003-05-14');
  const [gender, setGender] = useState<Gender>('female');
  const [country, setCountry] = useState<string | undefined>(undefined);
  const [showCountry, setShowCountry] = useState(false);
  const [localPhotoUri, setLocalPhotoUri] = useState<string | null>(null);
  const [avatarStorageId, setAvatarStorageId] = useState<Id<'_storage'> | undefined>();
  const [interests, setInterests] = useState<string[]>(['Music', 'Languages']);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<{ title: string; message: string } | null>(null);

  const flowStep = step + FLOW_OFFSET;
  const progressLabel = useMemo(() => `${flowStep} / ${FLOW_TOTAL}`, [flowStep]);
  const displayName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');

  const toggleInterest = (label: string) => {
    setInterests((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label],
    );
  };

  const uploadPhoto = async (uri: string, mimeType?: string) => {
    setLocalPhotoUri(uri);
    setLoading(true);
    try {
      const storageId = await uploadImageFromUri(uri, mimeType, () => generateUploadUrl({}));
      setAvatarStorageId(storageId);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Try again';
      setModal({ title: t('onboarding.uploadFailed'), message });
    } finally {
      setLoading(false);
    }
  };

  const pickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setModal({
        title: t('onboarding.permissionTitle'),
        message: t('onboarding.permissionPhoto'),
      });
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (picked.canceled || !picked.assets[0]) return;
    await uploadPhoto(picked.assets[0].uri, picked.assets[0].mimeType ?? undefined);
  };

  const takeSelfie = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setModal({
        title: t('onboarding.permissionTitle'),
        message: t('onboarding.permissionCamera'),
      });
      return;
    }
    const shot = await ImagePicker.launchCameraAsync({
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (shot.canceled || !shot.assets[0]) return;
    await uploadPhoto(shot.assets[0].uri, shot.assets[0].mimeType ?? undefined);
  };

  const goNext = () => {
    if (step === 0) {
      if (!firstName.trim()) {
        setModal({ title: t('onboarding.nameRequired'), message: t('onboarding.nameRequiredMsg') });
        return;
      }
    }
    if (step === 1) {
      if (!parseBirthYear(birthDate) || !isAtLeast18(birthDate)) {
        setModal({
          title: t('onboarding.ageTitle'),
          message: t('onboarding.ageMsg'),
        });
        return;
      }
    }
    if (step === 3) {
      if (interests.length < 2) {
        setModal({ title: t('onboarding.vibesTitle'), message: t('onboarding.vibesMsg') });
        return;
      }
      void finish();
      return;
    }
    setStep((s) => Math.min(s + 1, 3));
  };

  const finish = async () => {
    const year = parseBirthYear(birthDate);
    if (!year || !displayName) return;
    setLoading(true);
    try {
      await upsert({
        displayName,
        birthYear: year,
        gender,
        lookingFor: 'any',
        country,
        interests,
        avatarStorageId,
      });
      router.replace('/(tabs)');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Try again';
      setModal({ title: t('onboarding.saveFailed'), message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.md,
        paddingHorizontal: spacing.xl,
      }}
    >
      <View style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {step > 0 ? (
            <Pressable
              onPress={() => setStep((s) => s - 1)}
              style={styles.roundBtn}
              accessibilityLabel={t('common.back')}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
          ) : (
            <View style={{ width: 44 }} />
          )}
          <Text style={{ fontFamily: fonts.mono, fontSize: 13, color: colors.muted }}>{progressLabel}</Text>
          {step === 2 ? (
            <Pressable onPress={() => setStep(3)} hitSlop={8}>
              <Text style={{ fontFamily: fonts.label, fontSize: 12, color: colors.muted }}>
                {t('common.skip')}
              </Text>
            </Pressable>
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: FLOW_TOTAL }).map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 6,
                borderRadius: 3,
                backgroundColor: i < flowStep ? colors.primary : colors.surfaceHigh,
              }}
            />
          ))}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.xl, gap: spacing.xl }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 0 ? (
          <View style={{ gap: spacing.xl }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.display}>{t('onboarding.nameTitle')}</Text>
              <Text style={styles.body}>{t('onboarding.nameSub')}</Text>
            </View>
            <View style={{ gap: spacing.md }}>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>{t('onboarding.firstName')}</Text>
                <TextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Maya"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="words"
                  style={styles.input}
                />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>{t('onboarding.lastName')}</Text>
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Lin"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="words"
                  style={styles.input}
                />
              </View>
            </View>
          </View>
        ) : null}

        {step === 1 ? (
          <View style={{ gap: spacing.xl }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.display}>{t('onboarding.bdayTitle')}</Text>
              <Text style={styles.body}>{t('onboarding.bdaySub')}</Text>
            </View>
            <View style={{ gap: spacing.lg }}>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>{t('onboarding.dob')}</Text>
                <TextInput
                  value={birthDate}
                  onChangeText={setBirthDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
              </View>
              <View style={{ gap: 8 }}>
                <Text style={styles.label}>{t('onboarding.gender')}</Text>
                {GENDER_OPTIONS.map((opt) => {
                  const selected = gender === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setGender(opt.value)}
                      style={[
                        styles.genderRow,
                        selected && { backgroundColor: colors.secondary, borderColor: colors.secondary },
                      ]}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.label,
                          fontSize: 14,
                          color: selected ? colors.onSecondary : colors.text,
                        }}
                      >
                        {t(opt.labelKey)}
                      </Text>
                      <Ionicons
                        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={selected ? colors.onSecondary : colors.muted}
                      />
                    </Pressable>
                  );
                })}
              </View>
              <Pressable onPress={() => setShowCountry((v) => !v)}>
                <Text style={{ color: colors.primary, fontFamily: fonts.label, fontSize: 14 }}>
                  {showCountry ? t('onboarding.hideCountry') : t('onboarding.addCountry')}
                </Text>
              </Pressable>
              {showCountry ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {COUNTRIES.slice(0, 12).map((c) => {
                    const selected = country === c.code;
                    return (
                      <Pressable
                        key={c.code}
                        onPress={() => setCountry(c.code)}
                        style={[
                          styles.chip,
                          selected && { backgroundColor: colors.secondary, borderColor: colors.secondary },
                        ]}
                      >
                        <Text
                          style={{
                            fontFamily: fonts.label,
                            fontSize: 12,
                            color: selected ? colors.onSecondary : colors.text,
                          }}
                        >
                          {c.flag} {c.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        {step === 2 ? (
          <View style={{ gap: spacing.xl }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.display}>{t('onboarding.photoTitle')}</Text>
              <Text style={styles.body}>{t('onboarding.photoSub')}</Text>
            </View>
            <View style={{ alignItems: 'center', gap: spacing.lg }}>
              <Pressable onPress={() => void pickFromGallery()} style={styles.photoCircle}>
                {localPhotoUri ? (
                  <Image source={{ uri: localPhotoUri }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <View style={{ alignItems: 'center', gap: 6, paddingHorizontal: 16 }}>
                    <Ionicons name="camera-outline" size={36} color={colors.primaryContainer} />
                    <Text style={{ fontFamily: fonts.label, fontSize: 12, color: colors.text }}>
                      {t('onboarding.tapUpload')}
                    </Text>
                  </View>
                )}
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8, width: '100%' }}>
                <Pressable onPress={() => void takeSelfie()} style={[styles.sourceBtn, { flex: 1 }]}>
                  <Ionicons name="camera" size={18} color={colors.primaryContainer} />
                  <Text style={styles.sourceBtnText}>{t('onboarding.takeSelfie')}</Text>
                </Pressable>
                <Pressable onPress={() => void pickFromGallery()} style={[styles.sourceBtn, { flex: 1 }]}>
                  <Ionicons name="images-outline" size={18} color={colors.primaryContainer} />
                  <Text style={styles.sourceBtnText}>{t('onboarding.fromGallery')}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}

        {step === 3 ? (
          <View style={{ gap: spacing.xl }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.display}>{t('onboarding.interestsTitle')}</Text>
              <Text style={styles.body}>{t('onboarding.interestsSub')}</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {INTERESTS.map((item) => {
                const selected = interests.includes(item.label);
                return (
                  <Pressable
                    key={item.label}
                    onPress={() => toggleInterest(item.label)}
                    style={[
                      styles.interestChip,
                      selected && { backgroundColor: colors.secondary, borderColor: colors.secondary },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={selected ? colors.onSecondary : colors.primaryContainer}
                    />
                    <Text
                      style={{
                        fontFamily: fonts.label,
                        fontSize: 14,
                        color: selected ? colors.onSecondary : colors.text,
                      }}
                    >
                      {interestLabel(t, item.label)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <Pressable
          onPress={goNext}
          disabled={loading}
          style={({ pressed }) => [
            styles.primaryBtn,
            { opacity: loading ? 0.6 : pressed ? 0.92 : 1 },
          ]}
        >
          {step === 3 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="videocam" size={20} color={colors.onPrimary} />
              <Text style={styles.primaryBtnText}>
                {loading ? t('onboarding.saving') : t('onboarding.finish')}
              </Text>
            </View>
          ) : (
            <Text style={styles.primaryBtnText}>{loading ? '…' : t('common.next')}</Text>
          )}
        </Pressable>

        {step === 0 ? (
          <Text style={{ textAlign: 'center', color: colors.muted, fontFamily: fonts.label, fontSize: 12 }}>
            {t('onboarding.nameHint')}
          </Text>
        ) : null}
        {step === 1 ? (
          <Text style={{ textAlign: 'center', color: colors.muted, fontFamily: fonts.label, fontSize: 12 }}>
            {t('onboarding.bdayHint')}
          </Text>
        ) : null}
        {step === 2 ? (
          <Text style={{ textAlign: 'center', color: colors.muted, fontFamily: fonts.label, fontSize: 12 }}>
            {t('onboarding.photoHint')}
          </Text>
        ) : null}
      </ScrollView>

      <AzaraModal
        visible={!!modal}
        title={modal?.title ?? ''}
        message={modal?.message}
        onClose={() => setModal(null)}
        actions={[{ label: t('common.ok'), onPress: () => setModal(null) }]}
      />
    </View>
  );
}

const styles = {
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  display: {
    fontFamily: fonts.headline,
    fontSize: 32,
    lineHeight: 36,
    color: colors.text,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
  },
  label: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.DEFAULT,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  genderRow: {
    width: '100%' as const,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderRadius: radii.DEFAULT,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  photoCircle: {
    width: 176,
    height: 176,
    borderRadius: 88,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderStyle: 'dashed' as const,
    borderColor: colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
  },
  sourceBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingVertical: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  sourceBtnText: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.text,
  },
  interestChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  primaryBtn: {
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryBtnText: {
    color: colors.onPrimary,
    fontFamily: fonts.label,
    fontSize: 14,
  },
};
