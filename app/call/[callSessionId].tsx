import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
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
  const acceptCall = useMutation(api.calls.acceptCall);
  const acceptedRef = useRef(false);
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
  const [modal, setModal] = useState<{ title: string; message: string } | null>(null);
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

  const isMatchCall = !!resolvedMatchId || session?.kind === 'match';

  useEffect(() => {
    if (!session || acceptedRef.current) return;
    if (session.kind !== 'friend' || session.status !== 'ringing') return;
    if (session.initiatorId === session.me) return;
    acceptedRef.current = true;
    void acceptCall({ callSessionId: id }).catch(() => {
      acceptedRef.current = false;
    });
  }, [session, acceptCall, id]);

  const translateY = useSharedValue(0);
  const dismissProgress = useSharedValue(0);

  const canSwipeNext = phase === 'call' && !skipBusy && isMatchCall;

  const goToNextCall = useCallback(
    (nextCallId: string, nextMatchId: string) => {
      intentionalLeave.current = true;
      router.replace(`/call/${nextCallId}?matchSessionId=${nextMatchId}`);
    },
    [router],
  );

  const exitToHome = useCallback(async () => {
    intentionalLeave.current = true;
    try {
      await leaveQueue({});
    } catch {
      // ignore
    } finally {
      router.replace('/(tabs)');
    }
  }, [leaveQueue, router]);

  /** End current match (if any) and open searching UI — do NOT go home. */
  const startNextSearch = useCallback(async () => {
    if (skipInFlight.current) return;
    skipInFlight.current = true;
    setSkipBusy(true);
    intentionalLeave.current = true;
    setPhase('searching');
    translateY.value = 0;
    dismissProgress.value = 0;

    try {
      if (resolvedMatchId) {
        await endMatch({ matchSessionId: resolvedMatchId as Id<'matchSessions'> });
      }
      try {
        await hangup();
      } catch {
        // already ended
      }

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
      skipInFlight.current = false;
      setSkipBusy(false);
      // Stay on searching; user can exit via top-right.
    }
  }, [
    dismissProgress,
    endMatch,
    enqueue,
    goToNextCall,
    hangup,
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

  /** Red hangup / back during a match → search next. Friend calls → home. */
  const endCallOrSearchNext = useCallback(async () => {
    if (isMatchCall) {
      await startNextSearch();
      return;
    }
    intentionalLeave.current = true;
    try {
      await hangup();
    } finally {
      router.replace('/(tabs)');
    }
  }, [hangup, isMatchCall, router, startNextSearch]);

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

  // Peer hung up → searching (match) or home (friend).
  useEffect(() => {
    if (phase !== 'call') return;
    if (session?.status !== 'ended') return;
    if (intentionalLeave.current || skipInFlight.current) return;
    intentionalLeave.current = true;
    if (isMatchCall) {
      void startNextSearch();
    } else {
      router.replace('/(tabs)');
    }
  }, [session?.status, phase, isMatchCall, startNextSearch, router]);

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
    await endCallOrSearchNext();
  };

  const swipePan = Gesture.Pan()
    .enabled(canSwipeNext)
    .activeOffsetY(20)
    .failOffsetX([-48, 48])
    .onUpdate((e) => {
      const y = Math.max(0, e.translationY);
      translateY.value = y;
      dismissProgress.value = Math.min(1, y / 140);
    })
    .onEnd((e) => {
      const shouldSkip = e.translationY > 90 || e.velocityY > 850;
      if (shouldSkip) {
        translateY.value = withTiming(screenH * 0.45, { duration: 220 });
        dismissProgress.value = withTiming(1, { duration: 220 }, (finished) => {
          if (finished) runOnJS(startNextSearch)();
        });
      } else {
        translateY.value = withSpring(0, { damping: 20, stiffness: 220 });
        dismissProgress.value = withSpring(0, { damping: 20, stiffness: 220 });
      }
    });

  const pullShadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0, 1], [0, 0.75], Extrapolation.CLAMP),
  }));

  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0, 0.15, 1], [0.85, 1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: dismissProgress.value * 20 }],
  }));

  const nextBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0.08, 0.4], [0, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: dismissProgress.value * 80 },
      { scale: interpolate(dismissProgress.value, [0.08, 0.65], [0.92, 1], Extrapolation.CLAMP) },
    ],
  }));

  const chromeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dismissProgress.value, [0, 0.5], [1, 0], Extrapolation.CLAMP),
  }));

  const connected =
    !!remoteStream && (connectionState === 'connected' || connectionState === 'completed');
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
        <View style={[styles.searchTopBar, { paddingTop: insets.top + 8 }]}>
          <View style={{ width: 44 }} />
          <Text style={styles.searchTopTitle}>{t('call.finding')}</Text>
          <Pressable
            onPress={() => void exitToHome()}
            style={styles.circleBtn}
            accessibilityLabel={t('call.exit')}
            hitSlop={8}
          >
            <Ionicons name="close" size={22} color="#FFF" />
          </Pressable>
        </View>
        <AzaraModal
          visible={!!modal}
          title={modal?.title ?? ''}
          message={modal?.message}
          onClose={() => setModal(null)}
          actions={[
            {
              label: t('call.exit'),
              onPress: () => {
                setModal(null);
                void exitToHome();
              },
            },
            {
              label: t('common.ok'),
              variant: 'secondary',
              onPress: () => setModal(null),
            },
          ]}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={styles.videoStage} collapsable={false}>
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

      {/* Interactive swipe zone — must receive touches (not pointerEvents:none). */}
      {canSwipeNext ? (
        <GestureDetector gesture={swipePan}>
          <Animated.View
            collapsable={false}
            style={[
              styles.swipeCapture,
              {
                top: insets.top + 68,
                bottom: Math.max(insets.bottom, 12) + 92,
              },
            ]}
          >
            <Animated.View pointerEvents="none" style={[styles.pullShade, pullShadeStyle]} />
            <View pointerEvents="none" style={styles.swipeScrim}>
              <Animated.View style={[styles.nextBadge, nextBadgeStyle]}>
                <Ionicons name="arrow-down" size={22} color="#FFF" />
                <Text style={styles.nextBadgeText}>{t('call.swipeNext')}</Text>
              </Animated.View>
            </View>
          </Animated.View>
        </GestureDetector>
      ) : null}

      <Animated.View
        pointerEvents="box-none"
        style={[styles.topBar, { paddingTop: insets.top + 8 }, chromeStyle]}
      >
        <Pressable
          onPress={() => void endCallOrSearchNext()}
          style={styles.circleBtn}
          hitSlop={8}
        >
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
          <Ionicons name={speakerOn ? 'volume-high' : 'ear-outline'} size={20} color="#FFF" />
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
              {...({ zOrderMediaOverlay: true } as object)}
            />
          )}
        </DraggablePip>
      ) : null}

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
          <View style={styles.divider} />
          <Pressable onPress={() => void endCallOrSearchNext()} style={styles.endBtn}>
            <Ionicons
              name="call"
              size={22}
              color="#FFF"
              style={{ transform: [{ rotate: '135deg' }] }}
            />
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
        onReportedAndBlocked={() => endCallOrSearchNext()}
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
  swipeCapture: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 25,
    ...(Platform.OS === 'android' ? { elevation: 25 } : null),
  },
  pullShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050508',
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
    zIndex: 28,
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
    zIndex: 40,
    ...(Platform.OS === 'android' ? { elevation: 40 } : null),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  searchTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  searchTopTitle: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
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
    zIndex: 40,
    ...(Platform.OS === 'android' ? { elevation: 40 } : null),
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
