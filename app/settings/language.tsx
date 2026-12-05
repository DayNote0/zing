import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraSheet } from '@/components/AzaraModal';
import { Headline, Screen } from '@/components/ui';
import { colors, fonts, spacing } from '@/constants/theme';
import { LANGUAGE_OPTIONS, useI18n } from '@/lib/i18n';

export default function SettingsLanguageScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, t } = useI18n();
  const [sheetOpen, setSheetOpen] = useState(false);
  const current = LANGUAGE_OPTIONS.find((l) => l.id === language) ?? LANGUAGE_OPTIONS[0];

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
        <Headline style={{ fontSize: 22, marginBottom: 0 }}>{t('settings.langTitle')}</Headline>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: spacing.xxl }}>
        <Pressable
          onPress={() => setSheetOpen(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: spacing.md,
          }}
        >
          <View>
            <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.text }}>
              {t('settings.langRow')}
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 4 }}>
              {current.native}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      </ScrollView>

      <AzaraSheet
        visible={sheetOpen}
        title={t('settings.chooseLang')}
        onClose={() => setSheetOpen(false)}
      >
        {LANGUAGE_OPTIONS.map((lang) => {
          const selected = lang.id === language;
          return (
            <Pressable
              key={lang.id}
              onPress={() => {
                setLanguage(lang.id);
                setSheetOpen(false);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 14,
              }}
            >
              <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.text }}>
                {lang.native}
              </Text>
              {selected ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </AzaraSheet>
    </Screen>
  );
}