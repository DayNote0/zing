import { useMutation, useQuery } from 'convex/react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { Button } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { RTCView, useWebRTCCall, webrtcAvailable } from '@/hooks/useWebRTCCall';

export default function CallScreen() {
  const { callSessionId, matchSessionId } = useLocalSearchParams<{
    callSessionId: string;
    matchSessionId?: string;
  }>();
  const id = callSessionId as Id<'callSessions'>;
  const {
    session,
    localStream,
    remoteStream,
    muted,
    cameraOff,
    error,
    hangup,
    toggleMute,
    toggleCamera,
  } = useWebRTCCall(id);
  const peer = useQuery(
    api.profiles.getByUserId,
    session?.peerId ? { userId: session.peerId } : 'skip',
  );
  const sendFriendRequest = useMutation(api.friends.sendRequest);
  const endMatch = useMutation(api.match.endMatch);
  const blockUser = useMutation(api.profiles.blockUser);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const onHangup = async () => {
    if (matchSessionId) {
      await endMatch({ matchSessionId: matchSessionId as Id<'matchSessions'> });
    }
    await hangup();
    router.back();
  };

  const onAddFriend = async () => {
    if (!session?.peerId) return;
    try {
      const result = await sendFriendRequest({ toUserId: session.peerId });
      Alert.alert(
        'Friend request',
        result.status === 'accepted'
          ? 'You are now friends!'
          : result.status === 'already_friends'
            ? 'Already friends'
            : 'Request sent',
      );
    } catch (e: any) {
      Alert.alert('Failed', e?.message ?? 'Try again');
    }
  };

  const onBlock = async () => {
    if (!session?.peerId) return;
    await blockUser({ userId: session.peerId, reason: 'Blocked during call' });
    await onHangup();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top }}>
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        {webrtcAvailable && remoteStream && RTCView ? (
          <RTCView
            streamURL={remoteStream.toURL()}
            style={{ flex: 1 }}
            objectFit="cover"
          />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Text style={{ color: colors.text, fontSize: 22, fontWeight: '600' }}>
              {peer?.displayName ?? 'Connecting…'}
            </Text>
            <Text style={{ color: colors.muted, marginTop: 8, textAlign: 'center' }}>
              {error ??
                (webrtcAvailable
                  ? 'Waiting for peer video…'
                  : 'Signaling is live. Use a development build for camera/mic.')}
            </Text>
          </View>
        )}

        {webrtcAvailable && localStream && RTCView && session?.mode === 'video' && (
          <View
            style={{
              position: 'absolute',
              right: 16,
              top: 16,
              width: 110,
              height: 160,
              borderRadius: 12,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <RTCView streamURL={localStream.toURL()} style={{ flex: 1 }} objectFit="cover" mirror />
          </View>
        )}
      </View>

      <View style={{ padding: spacing.md, paddingBottom: insets.bottom + spacing.md, gap: 8 }}>
        <Text style={{ color: colors.text, textAlign: 'center', marginBottom: 8 }}>
          {peer?.displayName ?? 'Peer'} · {session?.mode ?? 'call'}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button title={muted ? 'Unmute' : 'Mute'} variant="secondary" onPress={toggleMute} />
          </View>
          {session?.mode === 'video' && (
            <View style={{ flex: 1 }}>
              <Button
                title={cameraOff ? 'Cam on' : 'Cam off'}
                variant="secondary"
                onPress={toggleCamera}
              />
            </View>
          )}
        </View>
        {session?.kind === 'match' && (
          <Button title="Add friend" onPress={onAddFriend} />
        )}
        <Button title="Block & leave" variant="secondary" onPress={onBlock} />
        <Button title="End call" variant="danger" onPress={onHangup} />
      </View>
    </View>
  );
}
