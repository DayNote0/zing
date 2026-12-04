import { useMutation, useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '@/convex/_generated/api';
import { Button, Screen, Subtitle, Title } from '@/components/ui';
import { colors, radii, spacing } from '@/constants/theme';

export default function MatchScreen() {
  const status = useQuery(api.match.myQueueStatus);
  const enqueue = useMutation(api.match.enqueue);
  const leaveQueue = useMutation(api.match.leaveQueue);
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status?.activeMatch?.callSessionId) {
      router.push(`/call/${status.activeMatch.callSessionId}?matchSessionId=${status.activeMatch.matchSessionId}`);
    }
  }, [status?.activeMatch?.callSessionId, status?.activeMatch?.matchSessionId, router]);

  const onStart = async () => {
    setBusy(true);
    try {
      const result = await enqueue({});
      if (result.status === 'matched') {
        router.push(`/call/${result.callSessionId}?matchSessionId=${result.matchSessionId}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const onCancel = async () => {
    setBusy(true);
    try {
      await leaveQueue({});
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={{ justifyContent: 'center' }}>
      <Title>Random Match</Title>
      <Subtitle>
        Meet someone new on video. If you click, you can add them as a friend and keep chatting.
      </Subtitle>
      <View
        style={{
          alignSelf: 'center',
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: colors.matchDim,
          borderWidth: 2,
          borderColor: colors.match,
          alignItems: 'center',
          justifyContent: 'center',
          marginVertical: spacing.xl,
        }}
      >
        <Text style={{ color: colors.match, fontSize: 18, fontWeight: '700' }}>
          {status?.inQueue ? 'Searching…' : 'Ready'}
        </Text>
      </View>
      {status?.inQueue ? (
        <Button title="Cancel search" onPress={onCancel} variant="secondary" loading={busy} />
      ) : (
        <Button title="Start video match" onPress={onStart} variant="match" loading={busy} />
      )}
      <View
        style={{
          marginTop: spacing.xl,
          padding: spacing.md,
          borderRadius: radii.md,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>
          Tip: video and voice need a development build (not Expo Go). Web preview can sign in and
          chat; media works on a device build.
        </Text>
      </View>
    </Screen>
  );
}
