import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { colors, fonts, spacing } from '@/constants/theme';

export function SettingsSectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function SettingsNavRow({
  href,
  icon,
  iconColor,
  title,
  subtitle,
}: {
  href: Href;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconBg?: string;
  title: string;
  subtitle: string;
}) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push(href)}
      style={({ pressed }) => [styles.navRow, pressed && { opacity: 0.7 }]}
    >
      <Ionicons
        name={icon}
        size={22}
        color={iconColor ?? colors.primary}
        style={{ marginRight: spacing.md }}
      />
      <View style={styles.textCol}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.rowSub} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export function SettingsToggleRow({
  title,
  subtitle,
  value,
  onValueChange,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.textCol}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.surfaceHigh, true: colors.primary }}
        thumbColor={colors.card}
      />
    </View>
  );
}

/** Flat wrapper — no card chrome */
export function SettingsCard({ children }: { children: React.ReactNode }) {
  return <View>{children}</View>;
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: colors.muted,
    fontFamily: fonts.label,
    fontSize: 12,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: spacing.sm,
  },
  rowTitle: {
    color: colors.text,
    fontFamily: fonts.title,
    fontSize: 16,
  },
  rowSub: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
});
