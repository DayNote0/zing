import { useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { setSpeakerOn, startCallAudio, stopCallAudio } from '@/lib/audioRoute';

type MediaStreamLike = any;
type PeerConnectionLike = any;

let RTCPeerConnection: any;
let RTCSessionDescription: any;
let RTCIceCandidate: any;
let MediaStream: any;
let mediaDevices: any;
let RTCView: any;
let webrtcAvailable = false;

try {
  if (Platform.OS !== 'web') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const webrtc = require('react-native-webrtc');
    RTCPeerConnection = webrtc.RTCPeerConnection;
    RTCSessionDescription = webrtc.RTCSessionDescription;
    RTCIceCandidate = webrtc.RTCIceCandidate;
    MediaStream = webrtc.MediaStream;
    mediaDevices = webrtc.mediaDevices;
    RTCView = webrtc.RTCView;
    webrtcAvailable = true;
  }
} catch {
  webrtcAvailable = false;
}

export { RTCView, webrtcAvailable };

function preferCodec(sdp: string, codec: string) {
  if (!sdp) return sdp;
  const lines = sdp.split('\r\n');
  const mIndex = lines.findIndex((l) => l.startsWith('m=video'));
  if (mIndex < 0) return sdp;

  const payloadTypes: string[] = [];
  const mapRe = new RegExp(`^a=rtpmap:(\\d+) ${codec}/`, 'i');
  for (const line of lines) {
    const m = line.match(mapRe);
    if (m) payloadTypes.push(m[1]);
  }
  if (payloadTypes.length === 0) return sdp;

  const parts = lines[mIndex].split(' ');
  if (parts.length < 4) return sdp;
  const head = parts.slice(0, 3);
  const rest = parts.slice(3).filter((pt) => !payloadTypes.includes(pt));
  lines[mIndex] = [...head, ...payloadTypes, ...rest].join(' ');
  return lines.join('\r\n');
}

async function setLocalDescriptionSafe(pc: PeerConnectionLike, desc: any) {
  // Prefer untouched SDP first — VP8 reordering blacks out video on some OEMs.
  try {
    await pc.setLocalDescription(desc);
    return;
  } catch {
    // ignore
  }
  const original = desc.sdp;
  if (original && desc.type !== 'rollback') {
    try {
      const munged = { ...desc, sdp: preferCodec(original, 'VP8') };
      await pc.setLocalDescription(munged);
      return;
    } catch {
      // fall through
    }
  }
  await pc.setLocalDescription(desc);
}

async function getCallMedia(wantVideo: boolean) {
  if (!wantVideo) {
    return mediaDevices.getUserMedia({ audio: true, video: false });
  }

  // Let expo-camera / previous session fully release the hardware.
  await new Promise((r) => setTimeout(r, 450));

  const attempts: any[] = [
    {
      audio: true,
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 24, max: 30 },
      },
    },
    { audio: true, video: { facingMode: 'user' } },
    { audio: true, video: { facingMode: { ideal: 'user' } } },
    { audio: true, video: true },
  ];

  let lastError: any;
  for (const constraints of attempts) {
    try {
      const stream = await mediaDevices.getUserMedia(constraints);
      const videos = stream.getVideoTracks?.() ?? [];
      if (videos.length === 0) {
        stream.getTracks().forEach((t: any) => t.stop());
        continue;
      }
      for (const track of videos) {
        track.enabled = true;
      }
      return stream;
    } catch (e) {
      lastError = e;
    }
  }

  try {
    return await mediaDevices.getUserMedia({ audio: true, video: false });
  } catch {
    throw lastError ?? new Error('Kamera/mikrofon açılamadı');
  }
}

async function limitVideoBitrate(pc: PeerConnectionLike, maxBps = 250_000) {
  try {
    const senders = pc.getSenders?.() ?? [];
    for (const sender of senders) {
      if (sender.track?.kind !== 'video') continue;
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      params.encodings[0].maxBitrate = maxBps;
      params.encodings[0].maxFramerate = 15;
      await sender.setParameters(params);
    }
  } catch {
    // optional
  }
}

export function useWebRTCCall(callSessionId: Id<'callSessions'>) {
  const session = useQuery(api.calls.getSession, { callSessionId });
  const iceServers = useQuery(api.calls.getIceServers);
  const sendSignal = useMutation(api.calls.sendSignal);
  const endCall = useMutation(api.calls.endCall);

  const [lastSignalAt, setLastSignalAt] = useState(0);
  const signals = useQuery(api.calls.listSignals, {
    callSessionId,
    after: lastSignalAt,
  });

  const pcRef = useRef<PeerConnectionLike>(null);
  const localStreamRef = useRef<MediaStreamLike>(null);
  const pendingIceRef = useRef<any[]>([]);
  const remoteReadyRef = useRef(false);
  const processed = useRef(new Set<string>());
  const startedFor = useRef<string | null>(null);
  const peerReadyRef = useRef(false);
  const localReadyRef = useRef(false);
  const offerSentRef = useRef(false);
  const isOffererRef = useRef(false);
  const makingOfferRef = useRef(false);
  const failTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendSignalRef = useRef(sendSignal);
  sendSignalRef.current = sendSignal;

  const [localStream, setLocalStream] = useState<MediaStreamLike>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStreamLike>(null);
  const [pcReady, setPcReady] = useState(false);
  const [speakerOn, setSpeakerOnState] = useState(true);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [remoteCameraOff, setRemoteCameraOff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<string>('new');
  const cameraOffRef = useRef(false);
  const mutedRef = useRef(false);

  const bootKey =
    session && iceServers && session.status !== 'ended'
      ? `${callSessionId}:${session.me}:${session.initiatorId}:${session.mode}`
      : null;

  const flushIce = useCallback(async (pc: PeerConnectionLike) => {
    const queued = pendingIceRef.current.splice(0);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore
      }
    }
  }, []);

  const sendOfferIfReady = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc || !isOffererRef.current || offerSentRef.current || makingOfferRef.current) {
      return;
    }
    // Both sides must have local media ready before SDP
    if (!peerReadyRef.current || !localReadyRef.current) return;

    makingOfferRef.current = true;
    offerSentRef.current = true;
    try {
      // Settle after both cameras are up — reduces black first frames on Android
      await new Promise((r) => setTimeout(r, 700));
      if (!pcRef.current) return;

      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await setLocalDescriptionSafe(pc, offer);
      await limitVideoBitrate(pc, 600_000);
      await sendSignalRef.current({
        callSessionId,
        type: 'offer',
        payload: JSON.stringify(pc.localDescription),
      });
    } catch (e: any) {
      offerSentRef.current = false;
      setError(e?.message ?? 'Offer oluşturulamadı');
    } finally {
      makingOfferRef.current = false;
    }
  }, [callSessionId]);

  const cleanupMedia = useCallback(() => {
    if (failTimerRef.current) {
      clearTimeout(failTimerRef.current);
      failTimerRef.current = null;
    }
    stopCallAudio();
    localStreamRef.current?.getTracks?.().forEach((t: any) => t.stop());
    try {
      pcRef.current?.close?.();
    } catch {
      // ignore
    }
    pcRef.current = null;
    localStreamRef.current = null;
    pendingIceRef.current = [];
    remoteReadyRef.current = false;
    peerReadyRef.current = false;
    localReadyRef.current = false;
    offerSentRef.current = false;
    makingOfferRef.current = false;
    setPcReady(false);
    setLocalStream(null);
    setRemoteStream(null);
    setRemoteCameraOff(false);
    setCameraOff(false);
    cameraOffRef.current = false;
    mutedRef.current = false;
  }, []);

  const hangup = useCallback(async () => {
    try {
      await endCall({ callSessionId });
    } catch {
      // already ended
    } finally {
      cleanupMedia();
      setConnectionState('closed');
      startedFor.current = null;
    }
  }, [callSessionId, cleanupMedia, endCall]);

  useEffect(() => {
    if (session?.status === 'ended') {
      cleanupMedia();
      setConnectionState('closed');
      startedFor.current = null;
    }
  }, [session?.status, cleanupMedia]);

  useEffect(() => {
    if (!bootKey || !session || !iceServers) return;
    if (startedFor.current === bootKey) return;
    if (!webrtcAvailable) {
      setError('WebRTC native build gerekli.');
      return;
    }

    startedFor.current = bootKey;
    peerReadyRef.current = false;
    localReadyRef.current = false;
    offerSentRef.current = false;
    makingOfferRef.current = false;
    processed.current = new Set();
    setLastSignalAt(0);
    isOffererRef.current = session.initiatorId === session.me;
    let cancelled = false;
    const mode = session.mode;
    let offerTimeout: ReturnType<typeof setTimeout> | null = null;

    const start = async () => {
      try {
        setError(null);
        setConnectionState('connecting');

        const pc = new RTCPeerConnection({
          iceServers,
          iceCandidatePoolSize: 8,
          bundlePolicy: 'max-bundle',
          rtcpMuxPolicy: 'require',
        });
        if (cancelled) {
          pc.close();
          return;
        }
        pcRef.current = pc;

        pc.onicecandidate = (event: any) => {
          if (!event.candidate) return;
          const payload = event.candidate.toJSON?.() ?? {
            candidate: event.candidate.candidate,
            sdpMid: event.candidate.sdpMid,
            sdpMLineIndex: event.candidate.sdpMLineIndex,
          };
          void sendSignalRef.current({
            callSessionId,
            type: 'ice',
            payload: JSON.stringify(payload),
          });
        };

        pc.ontrack = (event: any) => {
          const track = event.track;
          if (track) {
            track.enabled = true;
            // Camera-off UI is driven by explicit `media` signals only.
            // Do not bind track.onmute — Android often fires it when muting mic.
          }
          if (event.streams?.[0]) {
            // Clone into a fresh MediaStream so RTCView always rebinds.
            const inbound = event.streams[0];
            if (MediaStream) {
              setRemoteStream(new MediaStream(inbound.getTracks()));
            } else {
              setRemoteStream(inbound);
            }
            return;
          }
          if (track && MediaStream) {
            setRemoteStream((prev: any) => {
              const existing = prev?.getTracks?.() ? [...prev.getTracks()] : [];
              if (!existing.some((t: any) => t.id === track.id)) {
                existing.push(track);
              }
              return new MediaStream(existing);
            });
          }
        };

        pc.onconnectionstatechange = () => {
          const state = pc.connectionState ?? 'unknown';
          setConnectionState(state);
          if (state === 'connected' || state === 'completed') {
            if (failTimerRef.current) {
              clearTimeout(failTimerRef.current);
              failTimerRef.current = null;
            }
            setError(null);
            return;
          }
          if (state === 'failed') {
            try {
              pc.restartIce?.();
            } catch {
              // ignore
            }
            if (failTimerRef.current) clearTimeout(failTimerRef.current);
            failTimerRef.current = setTimeout(() => {
              if (pcRef.current?.connectionState === 'failed') {
                setError('Görüntülü bağlantı kurulamadı. Aynı Wi‑Fi ile tekrar deneyin.');
              }
            }, 4000);
          }
        };

        const stream = await getCallMedia(mode === 'video');
        if (cancelled) {
          stream.getTracks().forEach((t: any) => t.stop());
          pc.close();
          return;
        }

        const hasVideo = (stream.getVideoTracks?.() ?? []).length > 0;
        if (mode === 'video' && !hasVideo) {
          setError('Kamera açılamadı — sesli devam.');
        }

        localStreamRef.current = stream;
        setLocalStream(stream);
        for (const track of stream.getTracks()) {
          pc.addTrack(track, stream);
        }

        const wantSpeaker = mode === 'video';
        setSpeakerOnState(wantSpeaker);
        startCallAudio(mode === 'video' ? 'video' : 'audio');
        setSpeakerOn(wantSpeaker);

        localReadyRef.current = true;
        setPcReady(true);

        await sendSignalRef.current({
          callSessionId,
          type: 'ready',
          payload: JSON.stringify({ hasVideo }),
        });

        // Also try offer in case peer ready already arrived
        await sendOfferIfReady();

        if (isOffererRef.current) {
          offerTimeout = setTimeout(() => {
            if (!cancelled && !offerSentRef.current) {
              peerReadyRef.current = true;
              void sendOfferIfReady();
            }
          }, 5000);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message ?? 'Kamera/mikrofon açılamadı');
          startedFor.current = null;
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      if (offerTimeout) clearTimeout(offerTimeout);
      if (startedFor.current === bootKey) {
        cleanupMedia();
        startedFor.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bootKey]);

  useEffect(() => {
    if (!signals || !pcReady || !pcRef.current || !webrtcAvailable) return;
    const pc = pcRef.current;

    const handle = async () => {
      for (const signal of signals) {
        if (processed.current.has(signal._id)) continue;

        try {
          if (signal.type === 'hangup') {
            processed.current.add(signal._id);
            setLastSignalAt((t) => Math.max(t, signal._creationTime));
            cleanupMedia();
            setConnectionState('closed');
            continue;
          }

          if (signal.type === 'ready') {
            processed.current.add(signal._id);
            setLastSignalAt((t) => Math.max(t, signal._creationTime));
            peerReadyRef.current = true;
            await sendOfferIfReady();
            continue;
          }

          if (signal.type === 'media') {
            processed.current.add(signal._id);
            setLastSignalAt((t) => Math.max(t, signal._creationTime));
            try {
              const media = JSON.parse(signal.payload) as {
                cameraOff?: boolean;
                muted?: boolean;
              };
              if (typeof media.cameraOff === 'boolean') {
                setRemoteCameraOff(media.cameraOff);
              }
            } catch {
              // ignore bad payload
            }
            continue;
          }

          if (signal.type === 'offer') {
            // Perfect negotiation: only the designated answerer applies offers
            if (isOffererRef.current) {
              processed.current.add(signal._id);
              setLastSignalAt((t) => Math.max(t, signal._creationTime));
              continue;
            }
            if (pc.signalingState !== 'stable' && pc.signalingState !== 'have-remote-offer') {
              // busy — retry later
              continue;
            }
            const offer = JSON.parse(signal.payload);
            await pc.setRemoteDescription(new RTCSessionDescription(offer));
            remoteReadyRef.current = true;
            await flushIce(pc);
            const answer = await pc.createAnswer();
            await setLocalDescriptionSafe(pc, answer);
            await limitVideoBitrate(pc);
            await sendSignalRef.current({
              callSessionId,
              type: 'answer',
              payload: JSON.stringify(pc.localDescription),
            });
          } else if (signal.type === 'answer') {
            if (!isOffererRef.current) {
              processed.current.add(signal._id);
              setLastSignalAt((t) => Math.max(t, signal._creationTime));
              continue;
            }
            if (pc.signalingState !== 'have-local-offer') {
              processed.current.add(signal._id);
              setLastSignalAt((t) => Math.max(t, signal._creationTime));
              continue;
            }
            const answer = JSON.parse(signal.payload);
            await pc.setRemoteDescription(new RTCSessionDescription(answer));
            remoteReadyRef.current = true;
            await flushIce(pc);
            await limitVideoBitrate(pc);
          } else if (signal.type === 'ice') {
            const candidate = JSON.parse(signal.payload);
            if (!candidate) {
              processed.current.add(signal._id);
              setLastSignalAt((t) => Math.max(t, signal._creationTime));
              continue;
            }
            if (!remoteReadyRef.current) {
              pendingIceRef.current.push(candidate);
            } else {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
              } catch {
                // ignore
              }
            }
          }

          processed.current.add(signal._id);
          setLastSignalAt((t) => Math.max(t, signal._creationTime));
        } catch (e: any) {
          setError(e?.message ?? 'Sinyal hatası');
        }
      }
    };
    void handle();
  }, [signals, pcReady, callSessionId, cleanupMedia, flushIce, sendOfferIfReady]);

  const publishMediaState = useCallback(
    (nextCameraOff: boolean, nextMuted: boolean) => {
      void sendSignalRef.current({
        callSessionId,
        type: 'media',
        payload: JSON.stringify({
          cameraOff: nextCameraOff,
          muted: nextMuted,
        }),
      });
    },
    [callSessionId],
  );

  const toggleMute = () => {
    const next = !muted;
    mutedRef.current = next;
    // Only touch audio — never video tracks (Android freezes the call otherwise).
    const stream = localStreamRef.current;
    const audioTracks =
      stream?.getAudioTracks?.() ??
      stream?.getTracks?.()?.filter((t: any) => t.kind === 'audio') ??
      [];
    for (const track of audioTracks) {
      track.enabled = !next;
    }
    try {
      const senders = pcRef.current?.getSenders?.() ?? [];
      for (const sender of senders) {
        if (sender.track?.kind === 'audio') {
          sender.track.enabled = !next;
        }
      }
    } catch {
      // ignore
    }
    setMuted(next);
  };

  const toggleCamera = () => {
    const next = !cameraOff;
    cameraOffRef.current = next;
    localStreamRef.current?.getVideoTracks?.().forEach((t: any) => {
      // enabled=false often freezes the last frame on Android; peer UI
      // switches to CameraOffStage via the media signal below.
      t.enabled = !next;
    });
    setCameraOff(next);
    publishMediaState(next, mutedRef.current);
  };

  const toggleSpeaker = () => {
    const next = !speakerOn;
    setSpeakerOnState(next);
    setSpeakerOn(next);
  };

  return {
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
  };
}
