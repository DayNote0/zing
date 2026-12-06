import { ReactNode, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PIP_W = 112;
const PIP_H = 160;

export function DraggablePip({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const minX = 12;
  const maxX = width - PIP_W - 12;
  const minY = insets.top + 72;
  const maxY = height - insets.bottom - PIP_H - 110;

  const startX = useMemo(() => maxX, [maxX]);
  const startY = useMemo(() => Math.max(minY, maxY), [minY, maxY]);

  const x = useSharedValue(startX);
  const y = useSharedValue(startY);
  const dragStartX = useSharedValue(0);
  const dragStartY = useSharedValue(0);

  const pan = Gesture.Pan()
    .onBegin(() => {
      dragStartX.value = x.value;
      dragStartY.value = y.value;
    })
    .onUpdate((e) => {
      const nextX = Math.min(maxX, Math.max(minX, dragStartX.value + e.translationX));
      const nextY = Math.min(maxY, Math.max(minY, dragStartY.value + e.translationY));
      x.value = nextX;
      y.value = nextY;
    })
    .onEnd(() => {
      // Snap to nearest horizontal edge
      const mid = width / 2;
      const targetX = x.value + PIP_W / 2 < mid ? minX : maxX;
      x.value = withSpring(targetX, { damping: 18, stiffness: 180 });
      y.value = withSpring(Math.min(maxY, Math.max(minY, y.value)), {
        damping: 18,
        stiffness: 180,
      });
    });

  // Animate left/top — NOT transform. Android SurfaceView (RTCView) goes
  // black when a parent uses transform matrices.
  const animStyle = useAnimatedStyle(() => ({
    left: x.value,
    top: y.value,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.pip, style, animStyle]} collapsable={false}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  pip: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: PIP_W,
    height: PIP_H,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    zIndex: 45,
    backgroundColor: '#111',
  },
});
