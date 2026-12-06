import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors, spacing } from '@/constants/theme';

function PulseRing({ delay, size }: { delay: number; size: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      ),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - progress.value),
    transform: [{ scale: 0.55 + progress.value * 0.9 }],
  }));

  return (
    <Animated.View
      style={[
        styles.ring,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

export function ConnectingOverlay({
  peerName,
  statusText,
  title,
  mark = 'Z',
}: {
  peerName?: string | null;
  statusText?: string | null;
  title?: string | null;
  mark?: string;
}) {
  const glow = useSharedValue(0.4);

  useEffect(() => {
    glow.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [glow]);

  const coreStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + glow.value * 0.45,
    transform: [{ scale: 0.92 + glow.value * 0.08 }],
  }));

  return (
    <LinearGradient
      colors={['#0B1020', '#121A33', '#0E1528']}
      style={styles.root}
    >
      <View style={styles.stage}>
        <PulseRing delay={0} size={220} />
        <PulseRing delay={500} size={220} />
        <PulseRing delay={1000} size={220} />
        <Animated.View style={[styles.core, coreStyle]}>
          <Text style={styles.coreMark}>{mark}</Text>
        </Animated.View>
      </View>
      <Text style={styles.title}>{title ?? peerName ?? 'Matching…'}</Text>
      <Text style={styles.sub}>
        {statusText ?? 'Peer bağlantısı kuruluyor'}
      </Text>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, coreStyle]} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  stage: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.accent,
  },
  core: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.accentDim,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreMark: {
    color: colors.accent,
    fontSize: 36,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  sub: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  barTrack: {
    width: 160,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  barFill: {
    height: 4,
    width: '70%',
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
});
