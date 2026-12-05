import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/constants/theme';

type FriendUiStatus = 'none' | 'pending_out' | 'pending_in' | 'friends' | 'self';

export function AddFriendButton({
  status,
  onPress,
  busy,
}: {
  status: FriendUiStatus;
  onPress: () => void;
  busy?: boolean;
}) {
  const scale = useSharedValue(1);
  const spin = useSharedValue(0);

  useEffect(() => {
    if (status === 'friends' || status === 'pending_out') {
      scale.value = withSequence(
        withSpring(1.25, { damping: 8 }),
        withSpring(1, { damping: 12 }),
      );
      spin.value = withTiming(1, { duration: 280 });
    } else {
      spin.value = withTiming(0, { duration: 180 });
    }
  }, [status, scale, spin]);

  const anim = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${spin.value * 20}deg` },
    ],
  }));

  const done = status === 'friends';
  const pending = status === 'pending_out';
  const icon = done ? 'checkmark' : pending ? 'time' : 'person-add';
  const bg = done ? colors.accent : pending ? colors.surfaceElevated : 'rgba(255,255,255,0.16)';
  const iconColor = done ? '#0B1020' : colors.text;

  return (
    <Pressable
      disabled={busy || done || pending || status === 'self'}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: pressed ? 0.8 : 1 },
      ]}
      hitSlop={8}
    >
      <Animated.View style={anim}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
