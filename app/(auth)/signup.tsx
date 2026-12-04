import { useAuthActions } from '@convex-dev/auth/react';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Button, Field, Screen, Subtitle, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

export default function SignupScreen() {
  const { signIn } = useAuthActions();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (password.length < 8) {
      Alert.alert('Weak password', 'Use at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await signIn('password', { email, password, flow: 'signUp' });
    } catch (e: any) {
      Alert.alert('Sign up failed', e?.message ?? 'Try another email');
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
          <Title>Create account</Title>
          <Subtitle>Email and password only — then set up your profile.</Subtitle>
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
            placeholder="At least 8 characters"
          />
          <Button title="Create account" onPress={onSubmit} loading={loading} />
          <View style={{ marginTop: spacing.lg }}>
            <Text style={{ color: colors.muted, textAlign: 'center' }}>
              Already have an account?{' '}
              <Link href="/(auth)/login" style={{ color: colors.accent, fontWeight: '600' }}>
                Sign in
              </Link>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
