import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal } from '@/components/AzaraModal';
import { SettingsSectionTitle, SettingsToggleRow } from '@/components/settingsUi';
import { Headline, Screen } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { View } from 'react-native';
import { useT } from '@/lib/i18n';

export default function SettingsNotificationsScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [messages, setMessages] = useState(true);
  const [calls, setCalls] = useState(true);
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    apply: () => void;
  } | null>(null);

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
        <Headline style={{ fontSize: 22, marginBottom: 0 }}>{t('settings.notifTitle')}</Headline>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: spacing.xxl }}>
        <SettingsSectionTitle>{t('settings.alerts')}</SettingsSectionTitle>
        <SettingsToggleRow
          title={t('settings.matchAlerts')}
          subtitle={t('settings.matchAlertsSub')}
          value={matchAlerts}
          onValueChange={(v) =>
            v
              ? setMatchAlerts(true)
              : setConfirm({
                  title: t('settings.matchOffTitle'),
                  message: t('settings.matchOffMsg'),
                  apply: () => setMatchAlerts(false),
                })
          }
        />
        <SettingsToggleRow
          title={t('settings.messageNotifs')}
          subtitle={t('settings.messageNotifsSub')}
          value={messages}
          onValueChange={(v) =>
            v
              ? setMessages(true)
              : setConfirm({
                  title: t('settings.messageOffTitle'),
                  message: t('settings.messageOffMsg'),
                  apply: () => setMessages(false),
                })
          }
        />
        <SettingsToggleRow
          title={t('settings.callNotifs')}
          subtitle={t('settings.callNotifsSub')}
          value={calls}
          onValueChange={(v) =>
            v
              ? setCalls(true)
              : setConfirm({
                  title: t('settings.callOffTitle'),
                  message: t('settings.callOffMsg'),
                  apply: () => setCalls(false),
                })
          }
        />
      </ScrollView>

      <AzaraModal
        visible={!!confirm}
        title={confirm?.title ?? ''}
        message={confirm?.message}
        onClose={() => setConfirm(null)}
        actions={[
          { label: t('settings.keepOn'), variant: 'secondary', onPress: () => setConfirm(null) },
          {
            label: t('common.turnOff'),
            variant: 'danger',
            onPress: () => {
              confirm?.apply();
              setConfirm(null);
            },
          },
        ]}
      />
    </Screen>
  );
}
