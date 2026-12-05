import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
type IconName = ComponentProps<typeof Ionicons>['name'];

export function AnimatedTabIcon({
  name,
  focusedName,
  focused,
  color,
}: {
  name: IconName;
  focusedName?: IconName;
  focused: boolean;
  color: string;
}) {
  const scale = useSharedValue(1);
  const bounce = useSharedValue(0);

  useEffect(() => {
    if (focused) {
      scale.value = withSequence(
        withSpring(1.22, { damping: 10, stiffness: 220 }),
        withSpring(1, { damping: 12, stiffness: 180 }),
      );
      bounce.value = withSequence(
        withTiming(-4, { duration: 120 }),
        withSpring(0, { damping: 8, stiffness: 200 }),
      );
    } else {
      scale.value = withSpring(1);
      bounce.value = withTiming(0, { duration: 120 });
    }
  }, [focused, bounce, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: bounce.value }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={animStyle}>
        <Ionicons
          name={focused ? focusedName ?? name : name}
          size={24}
          color={color}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', height: 28 },
});
