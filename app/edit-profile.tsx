import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal } from '@/components/AzaraModal';
import { Button, Chip, Field, Headline, IconButton, Screen } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { COUNTRIES } from '@/constants/countries';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { uploadImageFromUri } from '@/lib/storageUpload';
import { useT } from '@/lib/i18n';

type Gender = 'male' | 'female' | 'other';
type LookingFor = 'any' | 'male' | 'female';

export default function EditProfileScreen() {
  const t = useT();
  const me = useQuery(api.profiles.me);
  const upsert = useMutation(api.profiles.upsert);
  const generateUploadUrl = useMutation(api.profiles.generateAvatarUploadUrl);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [gender, setGender] = useState<Gender>('other');
  const [lookingFor, setLookingFor] = useState<LookingFor>('any');
  const [country, setCountry] = useState('TR');
  const [avatarStorageId, setAvatarStorageId] = useState<Id<'_storage'> | undefined>();
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    if (!me?.profile) return;
    const p = me.profile;
    setDisplayName(p.displayName);
    setBio(p.bio ?? '');
    setGender(p.gender);
    setLookingFor(p.lookingFor);
    setCountry(p.country ?? 'TR');
    setAvatarStorageId(p.avatarStorageId);
    setAvatarPreview(me.avatarUrl);
  }, [me?.profile, me?.avatarUrl]);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setModal({ title: t('edit.permission'), message: t('edit.permissionMsg') });
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (picked.canceled || !picked.assets[0]) return;
    const asset = picked.assets[0];
    setAvatarPreview(asset.uri);
    setLoading(true);
    try {
      const storageId = await uploadImageFromUri(asset.uri, asset.mimeType ?? undefined, () =>
        generateUploadUrl({}),
      );
      setAvatarStorageId(storageId);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Try again';
      setModal({ title: t('edit.uploadFailed'), message });
    } finally {
      setLoading(false);
    }
  };

  const onSave = async () => {
    if (!me?.profile || !displayName.trim()) {
      setModal({ title: t('edit.nameRequired'), message: t('edit.nameRequiredMsg') });
      return;
    }
    setLoading(true);
    try {
      await upsert({
        displayName: displayName.trim(),
        birthYear: me.profile.birthYear,
        gender,
        lookingFor,
        country,
        bio: bio.trim() || undefined,
        interests: me.profile.interests,
        avatarStorageId,
      });
      router.back();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Try again';
      setModal({ title: t('edit.saveFailed'), message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen padded={false} style={{ paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing.page,
          paddingVertical: spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <IconButton onPress={() => router.back()} accessibilityLabel={t('common.back')}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </IconButton>
          <Headline style={{ fontSize: 22, marginBottom: 0 }}>{t('edit.title')}</Headline>
        </View>
        <Pressable
          onPress={() => void onSave()}
          style={{
            paddingHorizontal: spacing.lg,
            paddingVertical: 8,
            borderRadius: radii.pill,
            backgroundColor: colors.primary,
            opacity: loading ? 0.6 : 1,
          }}
        >
          <Text style={{ color: colors.onPrimary, fontFamily: fonts.label, fontSize: 12 }}>
            {t('edit.save')}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.page, paddingBottom: spacing.xxl, gap: spacing.xl }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center', gap: spacing.md }}>
            <Pressable
              onPress={() => void pickPhoto()}
              accessibilityLabel="Change profile photo"
              style={{ width: 112, height: 112 }}
            >
              <View
                style={{
                  width: 112,
                  height: 112,
                  borderRadius: 56,
                  borderWidth: 2,
                  borderColor: colors.primary,
                  backgroundColor: colors.surfaceContainer,
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {avatarPreview ? (
                  <Image source={{ uri: avatarPreview }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Text style={{ fontFamily: fonts.headline, fontSize: 40, color: colors.text }}>
                    {(displayName || '?').trim().charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              <View
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: colors.primary,
                  borderWidth: 2,
                  borderColor: colors.bg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="camera" size={18} color={colors.onPrimary} />
              </View>
            </Pressable>
            <Text style={{ color: colors.muted, fontFamily: fonts.label, fontSize: 12 }}>
              {t('edit.tapPhoto')}
            </Text>
          </View>

          <View style={{ gap: spacing.lg }}>
            <Field
              label={t('edit.displayName')}
              value={displayName}
              onChangeText={setDisplayName}
              autoCapitalize="words"
              placeholder={t('edit.namePlaceholder')}
            />
            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm }}>
                <Text style={{ color: colors.muted, fontFamily: fonts.label, fontSize: 12 }}>
                  {t('edit.bio')}
                </Text>
                <Text style={{ color: colors.muted, fontFamily: fonts.mono, fontSize: 11 }}>
                  {bio.length} / 160
                </Text>
              </View>
              <TextInput
                value={bio}
                onChangeText={(t) => setBio(t.slice(0, 160))}
                multiline
                numberOfLines={4}
                placeholder={t('edit.bioPlaceholder')}
                placeholderTextColor={colors.muted}
                style={{
                  backgroundColor: colors.bg,
                  color: colors.text,
                  fontFamily: fonts.body,
                  fontSize: 14,
                  paddingVertical: spacing.sm,
                  minHeight: 96,
                  textAlignVertical: 'top',
                }}
              />
            </View>
          </View>

          <View style={{ gap: spacing.md }}>
            <Text style={{ color: colors.text, fontFamily: fonts.title, fontSize: 16 }}>
              {t('edit.gender')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {(['female', 'male', 'other'] as Gender[]).map((g) => (
                <Chip
                  key={g}
                  label={
                    g === 'female' ? t('common.woman') : g === 'male' ? t('common.man') : t('common.nonBinary')
                  }
                  selected={gender === g}
                  onPress={() => setGender(g)}
                />
              ))}
            </View>
            <Text style={{ color: colors.text, fontFamily: fonts.title, fontSize: 16, marginTop: spacing.sm }}>
              {t('edit.lookingFor')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {(['any', 'male', 'female'] as LookingFor[]).map((g) => (
                <Chip
                  key={g}
                  label={
                    g === 'any' ? t('common.any') : g === 'male' ? t('common.men') : t('common.women')
                  }
                  selected={lookingFor === g}
                  onPress={() => setLookingFor(g)}
                />
              ))}
            </View>
            <Text style={{ color: colors.text, fontFamily: fonts.title, fontSize: 16, marginTop: spacing.sm }}>
              {t('edit.country')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {COUNTRIES.map((c) => (
                <Chip
                  key={c.code}
                  label={`${c.flag} ${c.name}`}
                  selected={country === c.code}
                  onPress={() => setCountry(c.code)}
                />
              ))}
            </View>
          </View>

          <Button title={t('edit.saveChanges')} onPress={() => void onSave()} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>

      <AzaraModal
        visible={!!modal}
        title={modal?.title ?? ''}
        message={modal?.message}
        onClose={() => setModal(null)}
        actions={[{ label: t('common.ok'), onPress: () => setModal(null) }]}
      />
    </Screen>
  );
}