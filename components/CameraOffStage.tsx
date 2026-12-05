import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/ui';
import { colors, fonts, spacing } from '@/constants/theme';

export function CameraOffStage({
  name,
  avatarUrl,
  countryLabel,
  compact,
}: {
  name?: string | null;
  avatarUrl?: string | null;
  countryLabel?: string | null;
  compact?: boolean;
}) {
  return (
    <LinearGradient
      colors={['#F2F0F0', '#FAFAFA', '#E8E6E6']}
      style={[styles.root, compact && styles.compact]}
    >
      <View style={styles.glow} />
      <Avatar name={name ?? '?'} uri={avatarUrl} size={compact ? 48 : 112} />
      {!compact ? (
        <>
          <Text style={styles.name}>{name ?? 'Peer'}</Text>
          {countryLabel ? <Text style={styles.country}>{countryLabel}</Text> : null}
        </>
      ) : null}
      <View style={[styles.badge, compact && styles.badgeCompact]}>
        <Ionicons name="videocam-off" size={compact ? 12 : 16} color={colors.muted} />
        <Text style={[styles.badgeText, compact && styles.badgeTextCompact]}>
          Camera off
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: spacing.lg,
  },
  compact: {
    gap: 8,
    padding: 8,
  },
  glow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.accentDim,
  },
  name: {
    color: colors.text,
    fontSize: 22,
    fontFamily: fonts.headline,
  },
  country: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.body,
  },
  badge: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  badgeCompact: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  badgeText: {
    color: colors.muted,
    fontFamily: fonts.label,
    fontSize: 13,
  },
  badgeTextCompact: {
    fontSize: 10,
  },
});
