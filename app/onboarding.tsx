import { useMutation } from 'convex/react';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { api } from '@/convex/_generated/api';
import { Button, Chip, Field, Screen, Subtitle, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

type Gender = 'male' | 'female' | 'other';
type LookingFor = 'any' | 'male' | 'female';

export default function OnboardingScreen() {
  const upsert = useMutation(api.profiles.upsert);
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [birthYear, setBirthYear] = useState('2000');
  const [gender, setGender] = useState<Gender>('other');
  const [lookingFor, setLookingFor] = useState<LookingFor>('any');
  const [loading, setLoading] = useState(false);

  const onSave = async () => {
    const year = Number(birthYear);
    if (!displayName.trim()) {
      Alert.alert('Name required', 'Pick a display name.');
      return;
    }
    if (!Number.isFinite(year) || year < 1950 || year > new Date().getFullYear() - 17) {
      Alert.alert('Age check', 'You must be 18+.');
      return;
    }
    setLoading(true);
    try {
      await upsert({
        displayName: displayName.trim(),
        birthYear: year,
        gender,
        lookingFor,
      });
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Could not save', e?.message ?? 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen style={{ paddingTop: spacing.md }}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Title>Set up your profile</Title>
        <Subtitle>This is what people see when you match or become friends.</Subtitle>
        <Field
          label="Display name"
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
          placeholder="Your name"
        />
        <Field
          label="Birth year"
          value={birthYear}
          onChangeText={setBirthYear}
          keyboardType="numeric"
          placeholder="2000"
        />
        <Text style={{ color: colors.muted, marginBottom: 8 }}>I am</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.md }}>
          {(['male', 'female', 'other'] as Gender[]).map((g) => (
            <Chip key={g} label={g} selected={gender === g} onPress={() => setGender(g)} />
          ))}
        </View>
        <Text style={{ color: colors.muted, marginBottom: 8 }}>Looking for</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg }}>
          {(['any', 'male', 'female'] as LookingFor[]).map((g) => (
            <Chip key={g} label={g} selected={lookingFor === g} onPress={() => setLookingFor(g)} />
          ))}
        </View>
        <Button title="Continue" onPress={onSave} loading={loading} />
      </ScrollView>
    </Screen>
  );
}
