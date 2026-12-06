import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal } from '@/components/AzaraModal';
import { SettingsSectionTitle, SettingsToggleRow } from '@/components/settingsUi';
import { Headline, Screen } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { colors, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { registerForPushNotifications } from '@/lib/notifications';

export default function SettingsNotificationsScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const prefs = useQuery(api.notifications.myPrefs);
  const updatePrefs = useMutation(api.notifications.updatePrefs);
  const savePushToken = useMutation(api.notifications.savePushToken);
  const [matchAlerts, setMatchAlerts] = useState(true);
  const [messages, setMessages] = useState(true);
  const [calls, setCalls] = useState(true);
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    apply: () => void;
  } | null>(null);

  useEffect(() => {
    if (!prefs) return;
    setMatchAlerts(prefs.match);
    setMessages(prefs.message);
    setCalls(prefs.call);
  }, [prefs]);

  useEffect(() => {
    void (async () => {
      const token = await registerForPushNotifications();
      if (token) {
        await savePushToken({ token }).catch(() => undefined);
      }
    })();
  }, [savePushToken]);

  const setPref = async (
    key: 'match' | 'message' | 'call',
    value: boolean,
    localSet: (v: boolean) => void,
  ) => {
    localSet(value);
    try {
      await updatePrefs({ [key]: value });
      if (value) {
        const token = await registerForPushNotifications();
        if (token) await savePushToken({ token });
      }
    } catch {
      localSet(!value);
    }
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
              ? void setPref('match', true, setMatchAlerts)
              : setConfirm({
                  title: t('settings.matchOffTitle'),
                  message: t('settings.matchOffMsg'),
                  apply: () => void setPref('match', false, setMatchAlerts),
                })
          }
        />
        <SettingsToggleRow
          title={t('settings.messageNotifs')}
          subtitle={t('settings.messageNotifsSub')}
          value={messages}
          onValueChange={(v) =>
            v
              ? void setPref('message', true, setMessages)
              : setConfirm({
                  title: t('settings.messageOffTitle'),
                  message: t('settings.messageOffMsg'),
                  apply: () => void setPref('message', false, setMessages),
                })
          }
        />
        <SettingsToggleRow
          title={t('settings.callNotifs')}
          subtitle={t('settings.callNotifsSub')}
          value={calls}
          onValueChange={(v) =>
            v
              ? void setPref('call', true, setCalls)
              : setConfirm({
                  title: t('settings.callOffTitle'),
                  message: t('settings.callOffMsg'),
                  apply: () => void setPref('call', false, setCalls),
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
