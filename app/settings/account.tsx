import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SettingsSectionTitle } from '@/components/settingsUi';
import { Headline, Screen } from '@/components/ui';
import { colors, fonts, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

export default function SettingsAccountScreen() {
  const t = useT();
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
        <Headline style={{ fontSize: 22, marginBottom: 0 }}>{t('settings.accountTitle')}</Headline>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: spacing.xxl }}>
        <SettingsSectionTitle>{t('settings.signInDetails')}</SettingsSectionTitle>
        <View style={{ paddingVertical: spacing.md }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.text }}>
            {t('settings.email')}
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 4 }}>
            {t('settings.emailSub')}
          </Text>
        </View>
        <View style={{ paddingVertical: spacing.md }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.text }}>
            {t('settings.password')}
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 4 }}>
            {t('settings.passwordSub')}
          </Text>
        </View>

        <SettingsSectionTitle>{t('settings.accountActions')}</SettingsSectionTitle>
        <View style={{ paddingVertical: spacing.md }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.error }}>
            {t('settings.delete')}
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 4 }}>
            {t('settings.deleteSub')}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
