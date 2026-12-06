import { Ionicons } from '@expo/vector-icons';
import { useAuthActions } from '@convex-dev/auth/react';
import { useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SettingsNavRow, SettingsSectionTitle } from '@/components/settingsUi';
import { Avatar, Headline, Screen } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { colors, fonts, spacing } from '@/constants/theme';
import { paths } from '@/lib/paths';
import { useT } from '@/lib/i18n';

export default function SettingsIndexScreen() {
  const t = useT();
  const me = useQuery(api.profiles.me);
  const { signOut } = useAuthActions();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <Screen padded={false} style={{ paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.page,
          paddingVertical: spacing.md,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Headline style={{ fontSize: 22, marginBottom: 0 }}>{t('settings.title')}</Headline>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.page,
          paddingBottom: spacing.xxl,
        }}
      >
        <Pressable
          onPress={() => router.push(paths.editProfile)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingVertical: spacing.md,
          }}
        >
          <Avatar name={me?.profile?.displayName ?? 'You'} uri={me?.avatarUrl} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.text }}>
              {me?.profile?.displayName ?? '…'}
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>
              {t('settings.editProfile')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        <SettingsSectionTitle>{t('settings.accountPrefs')}</SettingsSectionTitle>
        <SettingsNavRow
          href={paths.settingsAccount}
          icon="person-circle-outline"
          title={t('settings.account')}
          subtitle={t('settings.accountSub')}
        />
        <SettingsNavRow
          href={paths.settingsPrivacy}
          icon="shield-checkmark-outline"
          iconColor={colors.tertiary}
          title={t('settings.privacy')}
          subtitle={t('settings.privacySub')}
        />
        <SettingsNavRow
          href={paths.settingsNotifications}
          icon="notifications-outline"
          title={t('settings.notifications')}
          subtitle={t('settings.notificationsSub')}
        />
        <SettingsNavRow
          href={paths.settingsLanguage}
          icon="language-outline"
          title={t('settings.language')}
          subtitle={t('settings.languageSub')}
        />

        <SettingsSectionTitle>{t('settings.legal')}</SettingsSectionTitle>
        <SettingsNavRow
          href={paths.legalTerms}
          icon="document-text-outline"
          title={t('settings.terms')}
          subtitle={t('settings.termsSub')}
        />
        <SettingsNavRow
          href={paths.legalPrivacy}
          icon="lock-closed-outline"
          title={t('settings.privacyPolicy')}
          subtitle={t('settings.privacyPolicySub')}
        />
        <SettingsNavRow
          href={paths.legalCommunity}
          icon="people-outline"
          title={t('settings.community')}
          subtitle={t('settings.communitySub')}
        />

        {me?.isAdmin ? (
          <>
            <SettingsSectionTitle>Admin</SettingsSectionTitle>
            <SettingsNavRow
              href={paths.admin}
              icon="shield-outline"
              iconColor={colors.primary}
              title="Admin Panel"
              subtitle="Şikayetler, kullanıcılar, para, ban, support"
            />
          </>
        ) : null}

        <SettingsSectionTitle>{t('settings.session')}</SettingsSectionTitle>
        <Pressable
          onPress={() => void signOut()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}
        >
          <Ionicons name="log-out-outline" size={22} color={colors.error} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.error }}>
              {t('settings.signOut')}
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 }}>
              {t('settings.signOutSub')}
            </Text>
          </View>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
