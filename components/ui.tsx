import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors, fonts, radii, spacing } from '@/constants/theme';

export function Screen({
  children,
  style,
  padded = true,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  padded?: boolean;
}) {
  return (
    <View style={[styles.screen, padded && styles.padded, style]}>{children}</View>
  );
}

/** App mark — glossy camera / broadcast logo */
export function BrandMark({ size = 56 }: { size?: number }) {
  return (
    <Image
      source={require('../assets/images/zing-logo.png')}
      style={{ width: size, height: size, borderRadius: size * 0.22 }}
      resizeMode="cover"
    />
  );
}

/** Horizontal logo (mark + Zing wordmark) */
export function BrandWordmark({ height = 36 }: { height?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(height * 0.28) }}>
      <Image
        source={require('../assets/images/zing-logo.png')}
        style={{
          width: height * 1.15,
          height: height * 1.15,
          borderRadius: height * 0.26,
        }}
        resizeMode="cover"
      />
      <Text
        style={{
          fontFamily: fonts.bold,
          fontSize: height * 0.78,
          color: colors.text,
          letterSpacing: -0.6,
          lineHeight: height,
        }}
      >
        Zing
      </Text>
    </View>
  );
}

export function Title({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function Headline({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.headline, style]}>{children}</Text>;
}

export function Subtitle({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.subtitle, style]}>{children}</Text>;
}

export function Field({
  label,
  value,
  onChangeText,
  secureTextEntry,
  placeholder,
  autoCapitalize = 'none',
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  placeholder?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  keyboardType?: 'default' | 'email-address' | 'numeric';
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        style={styles.input}
      />
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'match' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
}) {
  const bg =
    variant === 'primary' || variant === 'match'
      ? colors.primary
      : variant === 'danger'
        ? colors.error
        : variant === 'ghost' || variant === 'secondary'
          ? 'transparent'
          : colors.bg;
  const textColor =
    variant === 'primary' || variant === 'match' || variant === 'danger'
      ? colors.onPrimary
      : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          opacity: disabled || loading ? 0.5 : pressed ? 0.9 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon}
          <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        selected && {
          backgroundColor: colors.secondary,
          borderColor: colors.secondary,
        },
      ]}
    >
      {icon}
      <Text style={[styles.chipText, selected && { color: colors.onSecondary, fontFamily: fonts.label }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Avatar({
  name,
  uri,
  size = 48,
  online,
}: {
  name: string;
  uri?: string | null;
  size?: number;
  online?: boolean;
}) {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceContainer,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} />
      ) : (
        <Text style={{ color: colors.text, fontSize: size * 0.4, fontFamily: fonts.title }}>
          {initial}
        </Text>
      )}
    </View>
      {online ? (
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: size * 0.28,
            height: size * 0.28,
            borderRadius: 99,
            backgroundColor: colors.tertiary,
            borderWidth: 2,
            borderColor: colors.card,
          }}
        />
      ) : null}
    </View>
  );
}

export function CoinPill({
  coins,
  onPress,
  light,
}: {
  coins: number | string;
  onPress?: () => void;
  light?: boolean;
}) {
  const textColor = light ? '#FFFFFF' : colors.text;
  return (
    <Pressable onPress={onPress} style={styles.coinPill} hitSlop={10}>
      <Text style={{ fontSize: 14 }}>🪙</Text>
      <Text style={[styles.coinText, { color: textColor }]}>{coins}</Text>
      {onPress ? <Text style={{ color: light ? '#FFE08A' : colors.primary, fontSize: 14 }}>＋</Text> : null}
    </Pressable>
  );
}

export function IconButton({
  onPress,
  children,
  accessibilityLabel,
}: {
  onPress: () => void;
  children: React.ReactNode;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.85 : 1 }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  padded: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.xl,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    lineHeight: 36,
    fontFamily: fonts.display,
    marginBottom: spacing.sm,
  },
  headline: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.headline,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fonts.body,
    marginBottom: spacing.xl,
  },
  fieldWrap: { marginBottom: spacing.lg },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.label,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    color: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: fonts.body,
  },
  button: {
    minHeight: 54,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.sm,
  },
  buttonText: {
    fontSize: 14,
    fontFamily: fonts.label,
  },
  chip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipText: {
    color: colors.text,
    fontSize: 12,
    fontFamily: fonts.label,
  },
  card: {
    backgroundColor: 'transparent',
    padding: 0,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  coinText: {
    color: colors.text,
    fontFamily: fonts.mono,
    fontSize: 13,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
