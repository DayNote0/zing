import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BrandWordmark,
  Button,
  Headline,
  Screen,
  Subtitle,
} from '@/components/ui';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

const HERO_URI =
  'https://lh3.googleusercontent.com/aida/ALJJyrBBIAOz6wk0n1DLI-z1twGIOTrHciTb__Gvo_Lb5JiGILFBa--ukcGELL1rZt-1D3yiNVbyNGniQy6OpWPQMvQtLM3pquNDP41X4p7wJVPlksveF4URWVg-2s-pad6sWmUgqDqOUN-Uqsq18mIEXBiyq-0w2-UR-SzywIrsvhECC5qPvskTQRlsremhavuko-ATyKPQHD-Gk3VRFAmbJifVcxncQaDEXUX_wD2Df5XalDKr_w';

export default function WelcomeScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <Screen padded={false} style={{ paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.md }}>
      <View style={{ flex: 1, paddingHorizontal: spacing.page, justifyContent: 'space-between' }}>
        <BrandWordmark height={40} />

        <View style={{ gap: spacing.xl, flex: 1, justifyContent: 'center', paddingVertical: spacing.xl }}>
          <View
            style={{
              aspectRatio: 4 / 3,
              borderRadius: radii.xl,
              borderWidth: 1,
              borderColor: colors.outlineVariant,
              overflow: 'hidden',
              backgroundColor: colors.card,
            }}
          >
            <Image source={{ uri: HERO_URI }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            <View
              style={{
                position: 'absolute',
                bottom: 12,
                left: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(34,34,34,0.9)',
                paddingHorizontal: spacing.md,
                paddingVertical: 6,
                borderRadius: radii.pill,
              }}
            >
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primaryContainer }} />
              <Text style={{ color: colors.inverseOn, fontFamily: fonts.mono, fontSize: 12 }}>
                {t('welcome.liveNow')}
              </Text>
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <Headline style={{ fontSize: 32, lineHeight: 36 }}>{t('welcome.headline')}</Headline>
            <Subtitle style={{ marginBottom: 0 }}>{t('welcome.sub')}</Subtitle>
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <Button
            title={t('welcome.createAccount')}
            onPress={() => router.push('/(auth)/signup')}
            icon={<Ionicons name="person-add" size={18} color={colors.onPrimary} />}
          />
          <Button title={t('welcome.signIn')} variant="secondary" onPress={() => router.push('/(auth)/login')} />
          <Text style={{ textAlign: 'center', color: colors.muted, fontFamily: fonts.body, fontSize: 12, paddingTop: 4 }}>
            {t('welcome.footer')}
          </Text>
        </View>
      </View>
    </Screen>
  );
}
