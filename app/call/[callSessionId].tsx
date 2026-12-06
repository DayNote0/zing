import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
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
import { loadMatchFilters } from '@/lib/matchFilters';

export default function CallScreen() {
  const t = useT();
  const { height: screenH } = useWindowDimensions();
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
  const enqueue = useMutation(api.match.enqueue);
  const leaveQueue = useMutation(api.match.leaveQueue);
  const blockUser = useMutation(api.profiles.blockUser);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const intentionalLeave = useRef(false);
  const skipInFlight = useRef(false);
  const [phase, setPhase] = useState<'call' | 'searching'>('call');
  const [skipBusy, setSkipBusy] = useState(false);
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

  const queueStatus = useQuery(api.match.myQueueStatus, {});
  const resolvedMatchId =
    (typeof matchSessionId === 'string' && matchSessionId.length > 0
      ? matchSessionId
      : undefined) ??
    (queueStatus?.activeMatch?.callSessionId === id
      ? queueStatus.activeMatch.matchSessionId
      : undefined);

  const translateY = useSharedValue(0);
  const dismissProgress = useSharedValue(0);

  const canSwipeNext =
    phase === 'call' &&
    !skipBusy &&
    !!resolvedMatchId &&
    (session?.kind === 'match' || !!resolvedMatchId);

  const goToNextCall = useCallback(
    (nextCallId: string, nextMatchId: string) => {
      intentionalLeave.current = true;
      router.replace(`/call/${nextCallId}?matchSessionId=${nextMatchId}`);
    },
    [router],
  );

  const startNextSearch = useCallback(async () => {
    if (skipInFlight.current || !resolvedMatchId) return;
    skipInFlight.current = true;
    setSkipBusy(true);
    intentionalLeave.current = true;
    setPhase('searching');
    translateY.value = 0;
    dismissProgress.value = 0;

    try {
      await endMatch({ matchSessionId: resolvedMatchId as Id<'matchSessions'> });
      await hangup();

      const filters = await loadMatchFilters();
      const result = await enqueue({
        lookingFor: filters.lookingFor,
        countryFilter: filters.country === 'ANY' ? undefined : filters.country,
        languageFilter: filters.language === 'ANY' ? undefined : filters.language,
        mode: 'video',
      });

      if (result.status === 'matched') {
        goToNextCall(result.callSessionId, result.matchSessionId);
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : t('call.nextFailed');
      setModal({ title: t('call.nextFailed'), message });
      setPhase('call');
      skipInFlight.current = false;
      setSkipBusy(false);
      intentionalLeave.current = false;
      try {
        await leaveQueue({});
      } catch {
        // ignore
      }
    }
  }, [
    dismissProgress,
    endMatch,
    enqueue,
    goToNextCall,
    hangup,
    leaveQueue,
    resolvedMatchId,
    t,
    translateY,
  ]);

  useEffect(() => {
    if (phase !== 'searching') return;
    const next = queueStatus?.activeMatch;
    if (!next?.callSessionId || !next.matchSessionId) return;
    if (next.callSessionId === id) return;
    goToNextCall(next.callSessionId, next.matchSessionId);
  }, [phase, queueStatus?.activeMatch, id, goToNextCall]);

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
      if (phase === 'searching') {
        await leaveQueue({});
      } else if (resolvedMatchId) {
        await endMatch({ matchSessionId: resolvedMatchId as Id<'matchSessions'> });
      }
      if (phase !== 'searching') {
        await hangup();
      }
    } finally {
      router.back();
    }
  };

  useEffect(() => {
    return () => {
      if (intentionalLeave.current) return;
      if (resolvedMatchId) {
        void endMatch({ matchSessionId: resolvedMatchId as Id<'matchSessions'> });
      }
      void hangup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedMatchId, id]);

  useEffect(() => {
    if (phase === 'searching') return;
    if (session?.status === 'ended' && !intentionalLeave.current) {
      intentionalLeave.current = true;
      router.back();
    }
  }, [session?.status, router, phase]);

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

  const canSwipeRef = useRef(canSwipeNext);
  canSwipeRef.current = canSwipeNext;
  const startNextSearchRef = useRef(startNextSearch);
  startNextSearchRef.current = startNextSearch;

  // PanResponder on the root works more reliably over Android WebRTC SurfaceView
  // than a Gesture Handler overlay sitting above RTCView.
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_e, g) => {
          if (!canSwipeRef.current) return false;
          return g.dy > 14 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2;
        },
        onMoveShouldSetPanResponderCapture: (_e, g) => {
          if (!canSwipeRef.current) return false;
          return g.dy > 18 && Math.abs(g.dy) > Math.abs(g.dx) * 1.35;
        },
        onPanResponderMove: (_e, g) => {
          const y = Math.max(0, g.dy);
          translateY.value = y;
          dismissProgress.value = Math.min(1, y / 150);
        },
        onPanResponderRelease: (_e, g) => {
          const shouldSkip = g.dy > 100 || g.vy > 1.15;
          if (shouldSkip && canSwipeRef.current) {
            translateY.value = withTiming(screenH * 0.4, { duration: 220 });
            dismissProgress.value = withTiming(1, { duration: 220 });
            void startNextSearchRef.current();
          } else {
            translateY.value = withSpring(0, { damping: 20, stiffness: 220 });
            dismissProgress.value = withSpring(0, { damping: 20, stiffness: 220 });
          }
        },
        onPanResponderTerminate: () => {
          translateY.value = withSpring(0, { damping: 20, stiffness: 220 });
          dismissProgress.value = withSpring(0, { damping: 20, stiffness: 220 });
        },
      }),
    [dismissProgress, screenH, translateY],
  );

  // Avoid transform on the RTCView parent (Android SurfaceView / black video).
  const pullShadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0, 1], [0, 0.72], Extrapolation.CLAMP),
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0, 0.2, 1], [0.75, 1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: dismissProgress.value * 18 }],
  }));

  const nextBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0.12, 0.45], [0, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: dismissProgress.value * 70 },
      {
        scale: interpolate(dismissProgress.value, [0.12, 0.7], [0.9, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  const chromeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0, 0.55], [1, 0], Extrapolation.CLAMP),
  }));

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

  if (phase === 'searching') {
    return (
      <View style={styles.root}>
        <ConnectingOverlay
          title={t('call.finding')}
          statusText={t('call.findingSub')}
          mark="Z"
        />
        <View style={[styles.searchActions, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <Pressable onPress={() => void leaveCall()} style={styles.cancelSearchBtn}>
            <Text style={styles.cancelSearchText}>{t('call.cancelSearch')}</Text>
          </Pressable>
        </View>
        <AzaraModal
          visible={!!modal}
          title={modal?.title ?? ''}
          message={modal?.message}
          onClose={() => {
            setModal(null);
            router.back();
          }}
          actions={[
            {
              label: t('common.ok'),
              onPress: () => {
                setModal(null);
                router.back();
              },
            },
          ]}
        />
      </View>
    );
  }

  return (
    <View style={styles.root} {...panResponder.panHandlers}>
      <View
        pointerEvents="none"
        style={styles.videoStage}
        collapsable={false}
      >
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
      </View>

      <View pointerEvents="none" style={styles.swipeLayer} collapsable={false}>
        <Animated.View style={[styles.pullShade, pullShadeStyle]} />
        <View style={styles.swipeScrim}>
          <Animated.View style={[styles.nextBadge, nextBadgeStyle]}>
            <Ionicons name="arrow-down" size={22} color="#FFF" />
            <Text style={styles.nextBadgeText}>{t('call.swipeNext')}</Text>
          </Animated.View>
        </View>
      </View>

      {/* Top chrome */}
      <Animated.View
        pointerEvents="box-none"
        style={[styles.topBar, { paddingTop: insets.top + 8 }, chromeStyle]}
      >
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
      </Animated.View>

      {canSwipeNext ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.swipeHint, { top: insets.top + 64 }, hintStyle]}
        >
          <Ionicons name="chevron-down" size={16} color="rgba(255,255,255,0.85)" />
          <Text style={styles.swipeHintText}>{t('call.swipeNext')}</Text>
        </Animated.View>
      ) : null}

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
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.bottomWrap,
          { paddingBottom: Math.max(insets.bottom, 12) + 16 },
          chromeStyle,
        ]}
      >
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
          {canSwipeNext ? (
            <Pressable
              onPress={() => void startNextSearch()}
              style={styles.nextBtn}
              accessibilityLabel={t('call.next')}
            >
              <Ionicons name="arrow-down" size={20} color="#FFF" />
            </Pressable>
          ) : null}
          <View style={styles.divider} />
          <Pressable onPress={() => void leaveCall()} style={styles.endBtn}>
            <Ionicons name="call" size={22} color="#FFF" style={{ transform: [{ rotate: '135deg' }] }} />
          </Pressable>
        </View>
        {!connected && statusText && showVideo ? (
          <Text style={styles.footerHint}>{statusText}</Text>
        ) : null}
      </Animated.View>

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
  videoStage: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  swipeLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 8,
    ...(Platform.OS === 'android' ? { elevation: 8 } : null),
  },
  pullShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050508',
  },
  nextBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  swipeScrim: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBadge: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  nextBadgeText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  swipeHint: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  swipeHintText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '600',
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
  searchActions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  cancelSearchBtn: {
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelSearchText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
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
