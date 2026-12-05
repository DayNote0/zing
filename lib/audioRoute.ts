import { Platform } from 'react-native';

type InCallManagerLike = {
  start: (opts: { media: 'audio' | 'video' }) => void;
  stop: () => void;
  setForceSpeakerphoneOn: (flag: boolean | null) => void;
  setSpeakerphoneOn?: (enable: boolean) => void;
};

let InCallManager: InCallManagerLike | null = null;

try {
  if (Platform.OS !== 'web') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    InCallManager = require('react-native-incall-manager').default;
  }
} catch {
  InCallManager = null;
}

export function startCallAudio(mode: 'audio' | 'video') {
  if (!InCallManager) return;
  try {
    InCallManager.start({ media: mode });
    // video → speaker; audio → earpiece (auto by media type)
    InCallManager.setForceSpeakerphoneOn(mode === 'video' ? true : false);
  } catch {
    // native module missing until rebuild
  }
}

export function stopCallAudio() {
  if (!InCallManager) return;
  try {
    InCallManager.setForceSpeakerphoneOn(null);
    InCallManager.stop();
  } catch {
    // ignore
  }
}

export function setSpeakerOn(enabled: boolean) {
  if (!InCallManager) return;
  try {
    InCallManager.setForceSpeakerphoneOn(enabled);
    InCallManager.setSpeakerphoneOn?.(enabled);
  } catch {
    // ignore
  }
}

export const audioRouteAvailable = !!InCallManager;
