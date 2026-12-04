import { useAuthActions } from '@convex-dev/auth/react';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Button, Field, Screen, Subtitle, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

export default function LoginScreen() {
  const { signIn } = useAuthActions();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setLoading(true);
    try {
      await signIn('password', { email, password, flow: 'signIn' });
    } catch (e: any) {
      Alert.alert('Sign in failed', e?.message ?? 'Check your email and password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: colors.accent, fontSize: 20, fontWeight: '700', marginBottom: 8 }}>
            Azara
          </Text>
          <Title>Welcome back</Title>
          <Subtitle>Sign in with email and password to start matching.</Subtitle>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            placeholder="you@email.com"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
          />
          <Button title="Sign in" onPress={onSubmit} loading={loading} />
          <View style={{ marginTop: spacing.lg }}>
            <Text style={{ color: colors.muted, textAlign: 'center' }}>
              New here?{' '}
              <Link href="/(auth)/signup" style={{ color: colors.accent, fontWeight: '600' }}>
                Create account
              </Link>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
