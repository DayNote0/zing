import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/ui';
import { colors, fonts, spacing } from '@/constants/theme';
import { getLegalDoc, isLegalDocId } from '@/lib/legalContent';
import { useI18n, useT } from '@/lib/i18n';

export default function LegalDocScreen() {
  const t = useT();
  const { language } = useI18n();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const id = typeof doc === 'string' && isLegalDocId(doc) ? doc : null;
  const content = id ? getLegalDoc(language, id) : null;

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
        <Text style={{ flex: 1, fontFamily: fonts.headline, fontSize: 22, color: colors.text }}>
          {content?.title ?? t('legal.notFound')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.page,
          paddingBottom: insets.bottom + spacing.xxl,
          gap: spacing.lg,
        }}
      >
        {content ? (
          <>
            <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted }}>
              {content.updated}
            </Text>
            {content.sections.map((section) => (
              <View key={section.heading} style={{ gap: 10 }}>
                <Text style={{ fontFamily: fonts.title, fontSize: 18, color: colors.text }}>
                  {section.heading}
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.body,
                    fontSize: 15,
                    lineHeight: 24,
                    color: colors.text,
                    opacity: 0.82,
                  }}
                >
                  {section.body}
                </Text>
              </View>
            ))}
          </>
        ) : (
          <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.muted }}>
            {t('legal.notFound')}
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}
