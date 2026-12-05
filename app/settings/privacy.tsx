import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal } from '@/components/AzaraModal';
import { SettingsSectionTitle, SettingsToggleRow } from '@/components/settingsUi';
import { Headline, Screen } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

export default function SettingsPrivacyScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [showOnline, setShowOnline] = useState(true);
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const askToggle = (
    title: string,
    message: string,
    next: boolean,
    apply: (v: boolean) => void,
  ) => {
    if (next) {
      apply(true);
      return;
    }
    setConfirm({
      title,
      message,
      onConfirm: () => {
        apply(false);
        setConfirm(null);
      },
    });
  };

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
        <Headline style={{ fontSize: 22, marginBottom: 0 }}>{t('settings.privacyTitle')}</Headline>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: spacing.xxl }}>
        <SettingsSectionTitle>{t('settings.visibility')}</SettingsSectionTitle>
        <SettingsToggleRow
          title={t('settings.showOnline')}
          subtitle={t('settings.showOnlineSub')}
          value={showOnline}
          onValueChange={(v) =>
            askToggle(t('settings.hideOnlineTitle'), t('settings.hideOnlineMsg'), v, setShowOnline)
          }
        />
      </ScrollView>

      <AzaraModal
        visible={!!confirm}
        title={confirm?.title ?? ''}
        message={confirm?.message}
        onClose={() => setConfirm(null)}
        actions={[
          { label: t('common.cancel'), variant: 'secondary', onPress: () => setConfirm(null) },
          { label: t('common.turnOff'), variant: 'danger', onPress: () => confirm?.onConfirm() },
        ]}
      />
    </Screen>
  );
}
