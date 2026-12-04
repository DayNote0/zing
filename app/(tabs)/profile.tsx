import { useAuthActions } from '@convex-dev/auth/react';
import { useQuery } from 'convex/react';
import { Text, View } from 'react-native';
import { api } from '@/convex/_generated/api';
import { Avatar, Button, Screen, Subtitle, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

export default function ProfileScreen() {
  const me = useQuery(api.profiles.me);
  const { signOut } = useAuthActions();

  return (
    <Screen>
      <Title>Profile</Title>
      <Subtitle>Your Azara identity.</Subtitle>
      <View style={{ alignItems: 'center', marginVertical: spacing.xl }}>
        <Avatar name={me?.profile?.displayName ?? 'You'} uri={me?.avatarUrl} size={96} />
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '600', marginTop: 16 }}>
          {me?.profile?.displayName ?? '…'}
        </Text>
        <Text style={{ color: colors.muted, marginTop: 6 }}>
          Looking for: {me?.profile?.lookingFor ?? '—'}
        </Text>
      </View>
      <Button title="Sign out" variant="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}
