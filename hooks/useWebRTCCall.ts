import { useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

type MediaStreamLike = any;
type PeerConnectionLike = any;

let RTCPeerConnection: any;
let RTCSessionDescription: any;
let RTCIceCandidate: any;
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
    mediaDevices = webrtc.mediaDevices;
    RTCView = webrtc.RTCView;
    webrtcAvailable = true;
  }
} catch {
  webrtcAvailable = false;
}

export { RTCView, webrtcAvailable };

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
  const [localStream, setLocalStream] = useState<MediaStreamLike>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStreamLike>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const processed = useRef(new Set<string>());
  const started = useRef(false);

  const cleanup = useCallback(() => {
    localStreamRef.current?.getTracks?.().forEach((t: any) => t.stop());
    pcRef.current?.close?.();
    pcRef.current = null;
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
  }, []);

  const hangup = useCallback(async () => {
    try {
      await endCall({ callSessionId });
    } finally {
      cleanup();
    }
  }, [callSessionId, cleanup, endCall]);

  useEffect(() => {
    if (!session || !iceServers || started.current) return;
    if (!webrtcAvailable) {
      setError('WebRTC needs a development build (Android/iOS). Chat still works.');
      return;
    }
    started.current = true;

    const start = async () => {
      try {
        const pc = new RTCPeerConnection({ iceServers });
        pcRef.current = pc;

        pc.onicecandidate = (event: any) => {
          if (event.candidate) {
            void sendSignal({
              callSessionId,
              type: 'ice',
              payload: JSON.stringify(event.candidate),
            });
          }
        };

        pc.ontrack = (event: any) => {
          if (event.streams?.[0]) setRemoteStream(event.streams[0]);
        };

        const stream = await mediaDevices.getUserMedia({
          audio: true,
          video: session.mode === 'video',
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
        stream.getTracks().forEach((track: any) => pc.addTrack(track, stream));

        const isOfferer = session.initiatorId === session.me;
        if (isOfferer) {
          const offer = await pc.createOffer({});
          await pc.setLocalDescription(offer);
          await sendSignal({
            callSessionId,
            type: 'offer',
            payload: JSON.stringify(pc.localDescription),
          });
        }
      } catch (e: any) {
        setError(e?.message ?? 'Could not start media');
      }
    };

    void start();
    return () => cleanup();
  }, [session, iceServers, callSessionId, sendSignal, cleanup]);

  useEffect(() => {
    if (!signals || !pcRef.current || !webrtcAvailable) return;
    const pc = pcRef.current;

    const handle = async () => {
      for (const signal of signals) {
        if (processed.current.has(signal._id)) continue;
        processed.current.add(signal._id);
        setLastSignalAt((t) => Math.max(t, signal._creationTime));

        if (signal.type === 'hangup') {
          cleanup();
          continue;
        }
        if (signal.type === 'offer') {
          const offer = JSON.parse(signal.payload);
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal({
            callSessionId,
            type: 'answer',
            payload: JSON.stringify(pc.localDescription),
          });
        } else if (signal.type === 'answer') {
          const answer = JSON.parse(signal.payload);
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } else if (signal.type === 'ice') {
          const candidate = JSON.parse(signal.payload);
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch {
            // ignore late candidates
          }
        }
      }
    };
    void handle();
  }, [signals, callSessionId, sendSignal, cleanup]);

  const toggleMute = () => {
    const next = !muted;
    localStreamRef.current?.getAudioTracks?.().forEach((t: any) => {
      t.enabled = !next;
    });
    setMuted(next);
  };

  const toggleCamera = () => {
    const next = !cameraOff;
    localStreamRef.current?.getVideoTracks?.().forEach((t: any) => {
      t.enabled = !next;
    });
    setCameraOff(next);
  };

  return {
    session,
    localStream,
    remoteStream,
    muted,
    cameraOff,
    error,
    hangup,
    toggleMute,
    toggleCamera,
  };
}
