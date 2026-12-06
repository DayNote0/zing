import { Ionicons } from '@expo/vector-icons';
import { useAuthActions } from '@convex-dev/auth/react';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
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
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { signInWithGoogle } from '@/lib/googleSignIn';
import { useT } from '@/lib/i18n';
import { paths } from '@/lib/paths';

const TOTAL_STEPS = 5;

export default function SignupScreen() {
  const t = useT();
  const { signIn } = useAuthActions();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [modal, setModal] = useState<{ title: string; message: string } | null>(null);

  const requireLegal = () => {
    if (acceptedLegal) return true;
    setModal({ title: t('signup.failedTitle'), message: t('signup.mustAccept') });
    return false;
  };

  const onSubmit = async () => {
    if (!requireLegal()) return;
    if (password.length < 8) {
      setModal({ title: t('signup.weakTitle'), message: t('signup.weakMsg') });
      return;
    }
    setLoading(true);
    try {
      await signIn('password', { email, password, flow: 'signUp' });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : t('signup.failedMsg');
      setModal({ title: t('signup.failedTitle'), message });
    } finally {
      setLoading(false);
    }
  };

  const onGoogle = async () => {
    if (!requireLegal()) return;
    setGoogleLoading(true);
    try {
      await signInWithGoogle(signIn);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : t('signup.googleFailedMsg');
      setModal({ title: t('signup.failedTitle'), message });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.md }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable
                onPress={() => router.back()}
                accessibilityLabel={t('common.back')}
                style={styles.roundBtn}
              >
                <Ionicons name="arrow-back" size={20} color={colors.text} />
              </Pressable>
              <Text style={{ fontFamily: fonts.mono, fontSize: 13, color: colors.muted }}>1 / {TOTAL_STEPS}</Text>
              <View style={{ width: 44 }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i === 0 ? colors.primary : colors.surfaceHigh,
                  }}
                />
              ))}
            </View>
          </View>

          <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl, paddingVertical: spacing.xl }}>
            <View style={{ gap: 4 }}>
              <Text style={styles.display}>{t('signup.title')}</Text>
              <Text style={styles.body}>{t('signup.sub')}</Text>
            </View>

            <View style={{ gap: spacing.md }}>
              <View style={{ gap: 6 }}>
                <Text style={styles.label}>{t('signup.email')}</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="mail-outline" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@email.com"
                    placeholderTextColor={colors.muted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={styles.label}>{t('signup.password')}</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.muted} style={styles.inputIcon} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder={t('signup.passwordPlaceholder')}
                    placeholderTextColor={colors.muted}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    style={[styles.input, { paddingRight: 44 }]}
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eyeBtn}
                    accessibilityLabel={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>
              </View>

              <View style={styles.legalBlock}>
                <Text style={styles.legalLinksLabel}>{t('signup.legalLinks')}</Text>
                <View style={styles.legalLinksRow}>
                  <Pressable onPress={() => router.push(paths.legalTerms)}>
                    <Text style={styles.legalLink}>{t('signup.terms')}</Text>
                  </Pressable>
                  <Text style={styles.legalDot}>·</Text>
                  <Pressable onPress={() => router.push(paths.legalPrivacy)}>
                    <Text style={styles.legalLink}>{t('signup.privacy')}</Text>
                  </Pressable>
                  <Text style={styles.legalDot}>·</Text>
                  <Pressable onPress={() => router.push(paths.legalCommunity)}>
                    <Text style={styles.legalLink}>{t('signup.community')}</Text>
                  </Pressable>
                </View>
                <Pressable
                  onPress={() => setAcceptedLegal((v) => !v)}
                  style={styles.legalRow}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: acceptedLegal }}
                >
                  <View style={[styles.checkbox, acceptedLegal && styles.checkboxOn]}>
                    {acceptedLegal ? (
                      <Ionicons name="checkmark" size={14} color={colors.onPrimary} />
                    ) : null}
                  </View>
                  <Text style={styles.legalText}>{t('signup.acceptLegal')}</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => void onSubmit()}
                disabled={loading}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { opacity: loading ? 0.6 : pressed ? 0.92 : 1 },
                ]}
              >
                <Text style={styles.primaryBtnText}>
                  {loading ? t('signup.creating') : t('signup.continue')}
                </Text>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={styles.divider} />
              <Text style={styles.label}>{t('signup.or')}</Text>
              <View style={styles.divider} />
            </View>

            <Pressable
              onPress={() => void onGoogle()}
              disabled={loading || googleLoading}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { opacity: googleLoading ? 0.6 : pressed ? 0.92 : 1 },
              ]}
            >
              <Ionicons name="logo-google" size={18} color={colors.primaryContainer} />
              <Text style={styles.secondaryBtnText}>
                {googleLoading ? t('signup.creating') : t('signup.google')}
              </Text>
            </Pressable>
          </View>

          <Text style={{ textAlign: 'center', color: colors.muted, fontFamily: fonts.body, fontSize: 14 }}>
            {t('signup.haveAccount')}{' '}
            <Link href="/(auth)/login" style={{ color: colors.primaryContainer, fontFamily: fonts.label, fontSize: 14 }}>
              {t('signup.signIn')}
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <AzaraModal
        visible={!!modal}
        title={modal?.title ?? ''}
        message={modal?.message}
        onClose={() => setModal(null)}
        actions={[{ label: t('common.ok'), onPress: () => setModal(null) }]}
      />
    </View>
  );
}

const styles = {
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  display: {
    fontFamily: fonts.headline,
    fontSize: 32,
    lineHeight: 36,
    color: colors.text,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
  },
  label: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
  },
  inputWrap: {
    position: 'relative' as const,
    justifyContent: 'center' as const,
  },
  inputIcon: {
    position: 'absolute' as const,
    left: 16,
    zIndex: 1,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.DEFAULT,
    paddingLeft: 48,
    paddingRight: spacing.lg,
    paddingVertical: 14,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  eyeBtn: {
    position: 'absolute' as const,
    right: 14,
    padding: 4,
  },
  primaryBtn: {
    marginTop: 8,
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryBtnText: {
    color: colors.onPrimary,
    fontFamily: fonts.label,
    fontSize: 14,
  },
  secondaryBtn: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 10,
  },
  secondaryBtnText: {
    fontFamily: fonts.label,
    fontSize: 14,
    color: colors.text,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.outlineVariant,
  },
  legalBlock: {
    gap: 10,
    marginTop: 4,
  },
  legalLinksLabel: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
  },
  legalLinksRow: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  legalDot: {
    color: colors.muted,
    fontSize: 13,
  },
  legalRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: 4,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  checkboxOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  legalText: {
    flex: 1,
    fontFamily: fonts.label,
    fontSize: 15,
    lineHeight: 20,
    color: colors.text,
  },
  legalLink: {
    color: colors.primaryContainer,
    fontFamily: fonts.label,
    fontSize: 13,
    textDecorationLine: 'underline' as const,
  },
};
