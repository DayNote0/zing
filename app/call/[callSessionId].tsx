import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddFriendButton } from '@/components/AddFriendButton';
import { AzaraModal } from '@/components/AzaraModal';
import { Avatar } from '@/components/ui';
import { CameraOffStage } from '@/components/CameraOffStage';
import { ConnectingOverlay } from '@/components/ConnectingOverlay';
import { DraggablePip } from '@/components/DraggablePip';
import { ReportUserSheet } from '@/components/ReportUserSheet';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { countryFlag, countryLabel } from '@/constants/countries';
import { colors, radii, spacing } from '@/constants/theme';
import { RTCView, useWebRTCCall, webrtcAvailable } from '@/hooks/useWebRTCCall';
import { useT } from '@/lib/i18n';

export default function CallScreen() {
  const t = useT();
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
    remoteCameraOff,
    speakerOn,
    error,
    connectionState,
    hangup,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
  } = useWebRTCCall(id);
  const peer = useQuery(
    api.profiles.getByUserId,
    session?.peerId ? { userId: session.peerId } : 'skip',
  );
  const friendStatus = useQuery(
    api.friends.statusWithUser,
    session?.peerId ? { userId: session.peerId } : 'skip',
  );
  const sendFriendRequest = useMutation(api.friends.sendRequest);
  const endMatch = useMutation(api.match.endMatch);
  const blockUser = useMutation(api.profiles.blockUser);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const intentionalLeave = useRef(false);
  const [friendBusy, setFriendBusy] = useState(false);
  const [localFriendStatus, setLocalFriendStatus] = useState<
    'none' | 'pending_out' | 'friends' | null
  >(null);
  const [modal, setModal] = useState<{
    title: string;
    message: string;
    goShop?: boolean;
  } | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const uiFriendStatus =
    localFriendStatus ??
    (friendStatus?.status === 'friends'
      ? 'friends'
      : friendStatus?.status === 'pending_out'
        ? 'pending_out'
        : 'none');

  const leaveCall = async () => {
    intentionalLeave.current = true;
    try {
      if (matchSessionId) {
        await endMatch({ matchSessionId: matchSessionId as Id<'matchSessions'> });
      }
      await hangup();
    } finally {
      router.back();
    }
  };

  useEffect(() => {
    return () => {
      if (intentionalLeave.current) return;
      if (matchSessionId) {
        void endMatch({ matchSessionId: matchSessionId as Id<'matchSessions'> });
      }
      void hangup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchSessionId, id]);

  useEffect(() => {
    if (session?.status === 'ended' && !intentionalLeave.current) {
      intentionalLeave.current = true;
      router.back();
    }
  }, [session?.status, router]);

  const onAddFriend = async () => {
    if (!session?.peerId) return;
    setFriendBusy(true);
    try {
      const result = await sendFriendRequest({ toUserId: session.peerId });
      if (result.status === 'accepted' || result.status === 'already_friends') {
        setLocalFriendStatus('friends');
        setModal({ title: 'Friends!', message: 'You are now friends on Zing.' });
      } else {
        setLocalFriendStatus('pending_out');
        setModal({ title: 'Request sent', message: 'Waiting for them to accept.' });
      }
    } catch (e: any) {
      setModal({ title: 'Could not add', message: e?.message ?? 'Try again' });
    } finally {
      setFriendBusy(false);
    }
  };

  const onBlock = async () => {
    if (!session?.peerId) return;
    setMoreOpen(false);
    await blockUser({ userId: session.peerId, reason: 'Blocked during call' });
    await leaveCall();
  };

  const connected = !!remoteStream && (connectionState === 'connected' || connectionState === 'completed');
  const statusText =
    error ??
    (!webrtcAvailable
      ? 'Native WebRTC build required'
      : remoteStream
        ? null
        : connectionState === 'connecting' || connectionState === 'checking'
          ? 'ICE / peer handshake…'
          : 'Waiting for peer…');

  const showVideo = webrtcAvailable && remoteStream && RTCView && session?.mode === 'video';
  const peerCountry = countryLabel(peer?.country);

  return (
    <View style={styles.root}>
      {showVideo && !remoteCameraOff ? (
        <RTCView
          streamURL={remoteStream.toURL()}
          style={StyleSheet.absoluteFill}
          objectFit="cover"
          zOrder={0}
        />
      ) : showVideo && remoteCameraOff ? (
        <CameraOffStage
          name={peer?.displayName}
          avatarUrl={peer?.avatarUrl}
          countryLabel={peerCountry}
        />
      ) : session?.mode === 'audio' && remoteStream ? (
        <View style={[styles.audioStage, { paddingTop: insets.top + 80 }]}>
          <Avatar name={peer?.displayName ?? 'Peer'} uri={peer?.avatarUrl} size={120} />
          <Text style={styles.audioName}>{peer?.displayName ?? 'Peer'}</Text>
          <Text style={styles.audioSub}>{peerCountry}</Text>
        </View>
      ) : (
        <ConnectingOverlay peerName={peer?.displayName} statusText={statusText} />
      )}

      {/* Top chrome */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => void leaveCall()} style={styles.circleBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color="#FFF" />
        </Pressable>

        <View style={styles.peerPill}>
          <Avatar name={peer?.displayName ?? '?'} uri={peer?.avatarUrl} size={34} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={styles.peerName}>
              {peer?.displayName ?? t('call.connecting')}
            </Text>
            <Text numberOfLines={1} style={styles.peerCountry}>
              {countryFlag(peer?.country)} {peerCountry}
            </Text>
          </View>
          {session?.kind === 'match' ? (
            <AddFriendButton
              status={uiFriendStatus}
              busy={friendBusy}
              onPress={() => void onAddFriend()}
            />
          ) : null}
        </View>

        <Pressable onPress={toggleSpeaker} style={styles.circleBtn} hitSlop={8}>
          <Ionicons
            name={speakerOn ? 'volume-high' : 'ear-outline'}
            size={20}
            color="#FFF"
          />
        </Pressable>
      </View>

      {/* Local PiP — drag from anywhere on the black/video frame */}
      {webrtcAvailable && localStream && session?.mode === 'video' ? (
        <DraggablePip>
          {cameraOff || !RTCView ? (
            <CameraOffStage name="You" avatarUrl={null} compact />
          ) : (
            <RTCView
              streamURL={localStream.toURL()}
              style={StyleSheet.absoluteFill}
              objectFit="cover"
              mirror
              zOrder={1}
              // Keep SurfaceView alive under modal / PiP layout
              {...({ zOrderMediaOverlay: true } as object)}
            />
          )}
        </DraggablePip>
      ) : null}

      {/* Bottom controls */}
      <View style={[styles.bottomWrap, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
        <View style={styles.controlBar}>
          {session?.mode === 'video' ? (
            <Pressable
              onPress={toggleCamera}
              style={[styles.controlBtn, cameraOff && styles.controlBtnActive]}
            >
              <Ionicons
                name={cameraOff ? 'videocam-off' : 'videocam'}
                size={22}
                color="#FFF"
              />
            </Pressable>
          ) : null}
          <Pressable onPress={toggleMute} style={styles.controlBtn}>
            <Ionicons name={muted ? 'mic-off' : 'mic'} size={22} color="#FFF" />
          </Pressable>
          <Pressable onPress={toggleSpeaker} style={styles.controlBtn}>
            <Ionicons
              name={speakerOn ? 'phone-portrait-outline' : 'ear-outline'}
              size={22}
              color="#FFF"
            />
          </Pressable>
          <Pressable onPress={() => setMoreOpen(true)} style={styles.controlBtn}>
            <Ionicons name="ellipsis-vertical" size={20} color="#FFF" />
          </Pressable>
          <View style={styles.divider} />
          <Pressable onPress={() => void leaveCall()} style={styles.endBtn}>
            <Ionicons name="call" size={22} color="#FFF" style={{ transform: [{ rotate: '135deg' }] }} />
          </Pressable>
        </View>
        {!connected && statusText && showVideo ? (
          <Text style={styles.footerHint}>{statusText}</Text>
        ) : null}
      </View>

      <AzaraModal
        visible={!!modal}
        title={modal?.title ?? ''}
        message={modal?.message}
        onClose={() => setModal(null)}
        actions={[{ label: t('common.ok'), onPress: () => setModal(null) }]}
      />

      <AzaraModal
        visible={moreOpen}
        title="Call options"
        message="Report unsafe behavior or block this person from future matches."
        onClose={() => setMoreOpen(false)}
        actions={[
          {
            label: t('chat.report'),
            onPress: () => {
              setMoreOpen(false);
              setReportOpen(true);
            },
          },
          {
            label: 'Block & leave',
            variant: 'danger',
            onPress: () => void onBlock(),
          },
          {
            label: t('common.cancel'),
            variant: 'secondary',
            onPress: () => setMoreOpen(false),
          },
        ]}
      />

      <ReportUserSheet
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        userId={session?.peerId}
        displayName={peer?.displayName}
        sessionId={String(id)}
        onReportedAndBlocked={() => leaveCall()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(20,20,24,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(20,20,24,0.55)',
    borderRadius: radii.pill,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 8,
  },
  peerName: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  peerCountry: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
    marginTop: 1,
  },
  bottomWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  controlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(28,28,30,0.88)',
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },
  controlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnActive: {
    backgroundColor: 'rgba(255,77,109,0.35)',
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 4,
  },
  endBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerHint: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 10,
  },
  audioStage: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  audioName: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
  },
  audioSub: {
    color: colors.muted,
    fontSize: 14,
  },
});
