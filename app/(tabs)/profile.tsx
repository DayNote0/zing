import { Ionicons } from '@expo/vector-icons';
import { useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, CoinPill, Headline, Screen } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { countryLabel } from '@/constants/countries';
import { colors, fonts, spacing } from '@/constants/theme';
import { paths } from '@/lib/paths';
import { useT } from '@/lib/i18n';

function ageFromBirthYear(year?: number) {
  if (!year) return null;
  return new Date().getFullYear() - year;
}

function lookingForLabel(
  t: ReturnType<typeof useT>,
  value?: string | null,
): string {
  if (value === 'male') return t('common.men');
  if (value === 'female') return t('common.women');
  if (value === 'any') return t('common.any');
  return value ?? '—';
}

function interestLabel(t: ReturnType<typeof useT>, label: string) {
  const key = `interest.${label}`;
  const translated = t(key);
  return translated === key ? label : translated;
}

export default function ProfileScreen() {
  const t = useT();
  const me = useQuery(api.profiles.me);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const profile = me?.profile;
  const age = ageFromBirthYear(profile?.birthYear);
  const interests = profile?.interests ?? [];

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
        <Text style={{ fontFamily: fonts.headline, fontSize: 22, color: colors.text }}>
          {t('profile.title')}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <CoinPill coins={me?.coins ?? 0} onPress={() => router.push('/shop')} />
          <Pressable onPress={() => router.push(paths.settings)} hitSlop={8}>
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.page,
          paddingBottom: spacing.xxl,
          alignItems: 'center',
          gap: spacing.lg,
        }}
      >
        <Pressable onPress={() => router.push(paths.editProfile)}>
          <Avatar name={profile?.displayName ?? 'You'} uri={me?.avatarUrl} size={96} />
        </Pressable>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Headline style={{ fontSize: 24, lineHeight: 30 }}>
            {profile?.displayName ?? '…'}
            {age != null ? `, ${age}` : ''}
          </Headline>
          <Text style={{ color: colors.muted, fontFamily: fonts.body, fontSize: 13 }}>
            {countryLabel(profile?.country)} ·{' '}
            {t('profile.lookingFor', { n: lookingForLabel(t, profile?.lookingFor) })}
          </Text>
        </View>
        {profile?.bio ? (
          <Text
            style={{
              color: colors.muted,
              fontFamily: fonts.body,
              fontSize: 14,
              textAlign: 'center',
              lineHeight: 20,
            }}
          >
            {profile.bio}
          </Text>
        ) : null}

        <Pressable
          onPress={() => router.push(paths.editProfile)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: spacing.sm }}
        >
          <Ionicons name="create-outline" size={18} color={colors.primary} />
          <Text style={{ fontFamily: fonts.label, fontSize: 14, color: colors.primary }}>
            {t('profile.edit')}
          </Text>
        </Pressable>

        <View style={{ width: '100%', gap: spacing.sm, marginTop: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.text }}>
              {t('profile.vibes')}
            </Text>
            <Pressable onPress={() => router.push(paths.editProfile)}>
              <Text style={{ fontFamily: fonts.label, fontSize: 12, color: colors.primary }}>
                {t('common.edit')}
              </Text>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {interests.length > 0 ? (
              interests.map((label) => (
                <Pressable
                  key={label}
                  onPress={() => router.push(paths.editProfile)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 999,
                    backgroundColor: colors.secondary,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.label,
                      fontSize: 13,
                      color: colors.onSecondary,
                    }}
                  >
                    {interestLabel(t, label)}
                  </Text>
                </Pressable>
              ))
            ) : (
              <Pressable onPress={() => router.push(paths.editProfile)}>
                <Text style={{ color: colors.muted, fontFamily: fonts.body, fontSize: 14 }}>
                  {t('profile.addVibes')}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
