import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useRouter, useSegments } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

/** Rings when another user starts a friend video/voice call from DM. */
export function IncomingFriendCall() {
  const t = useT();
  const router = useRouter();
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const incoming = useQuery(api.calls.incomingFriendCalls);
  const acceptCall = useMutation(api.calls.acceptCall);
  const endCall = useMutation(api.calls.endCall);
  const [busy, setBusy] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const call = (incoming ?? []).find((c) => !dismissedIds.includes(c._id)) ?? null;
  const peer = useQuery(
    api.profiles.getByUserId,
    call?.initiatorId ? { userId: call.initiatorId } : 'skip',
  );

  const onCallScreen = segments[0] === 'call';

  if (!call || onCallScreen) return null;

  const onAccept = async () => {
    setBusy(true);
    try {
      await acceptCall({ callSessionId: call._id });
      router.push(`/call/${call._id}`);
    } catch {
      // ignore — call may have ended
    } finally {
      setBusy(false);
    }
  };

  const onDecline = async () => {
    setBusy(true);
    setDismissedIds((prev) => [...prev, call._id]);
    try {
      await endCall({ callSessionId: call._id as Id<'callSessions'> });
    } catch {
      // ignore
    } finally {
      setBusy(false);
    }
  };

  const isVideo = call.mode === 'video';

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={[styles.overlay, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.card}>
          <Avatar
            name={peer?.displayName ?? '…'}
            uri={peer?.avatarUrl}
            size={88}
            online={peer?.online}
          />
          <Text style={styles.name}>{peer?.displayName ?? '…'}</Text>
          <Text style={styles.sub}>
            {isVideo ? t('call.incomingVideo') : t('call.incomingVoice')}
          </Text>
          <View style={styles.actions}>
            <Pressable
              onPress={() => void onDecline()}
              disabled={busy}
              style={[styles.round, styles.decline]}
              accessibilityLabel={t('call.decline')}
            >
              <Ionicons name="call" size={26} color="#fff" style={{ transform: [{ rotate: '135deg' }] }} />
            </Pressable>
            <Pressable
              onPress={() => void onAccept()}
              disabled={busy}
              style={[styles.round, styles.accept]}
              accessibilityLabel={t('call.accept')}
            >
              <Ionicons name={isVideo ? 'videocam' : 'call'} size={26} color="#fff" />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  card: {
    backgroundColor: '#141418',
    borderRadius: radii.xl,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
  },
  name: {
    marginTop: 8,
    fontFamily: fonts.title,
    fontSize: 22,
    color: '#fff',
  },
  sub: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 36,
    marginTop: 8,
  },
  round: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decline: { backgroundColor: colors.error },
  accept: { backgroundColor: '#22c55e' },
});
