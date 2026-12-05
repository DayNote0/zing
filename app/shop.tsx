import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal } from '@/components/AzaraModal';
import { api } from '@/convex/_generated/api';
import { COIN_PACKS } from '@/constants/shop';
import { FILTER_FLAT_COST, colors, fonts, radii, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

function packBadgeLabel(
  t: ReturnType<typeof useT>,
  pack: (typeof COIN_PACKS)[number],
): string | undefined {
  if (pack.highlight === 'popular') return t('shop.popular');
  if (pack.highlight === 'best') return t('shop.best');
  if (pack.label === 'Starter') return t('shop.starter');
  return pack.label;
}

function packBonusLabel(t: ReturnType<typeof useT>, bonus?: string): string {
  if (bonus === '+50 bonus coins') return t('shop.bonus50');
  if (bonus === '+150 bonus coins') return t('shop.bonus150');
  if (bonus === '+500 bonus coins') return t('shop.bonus500');
  return bonus ?? t('shop.coins');
}

export default function ShopScreen() {
  const t = useT();
  const me = useQuery(api.profiles.me);
  const purchase = useMutation(api.coins.purchasePack);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const packs = useMemo(() => COIN_PACKS, []);
  const [selectedId, setSelectedId] = useState(packs[1]?.id ?? packs[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<{ title: string; message: string } | null>(null);

  const balance = me?.coins ?? 0;
  const selected = packs.find((p) => p.id === selectedId) ?? packs[0];

  const onBuy = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const result = await purchase({ packId: selected.id });
      setModal({
        title: t('shop.addedTitle'),
        message: t('shop.addedMsg', { coins: selected.coins, balance: result.coins }),
      });
    } catch (e: unknown) {
      setModal({
        title: t('shop.failedTitle'),
        message: e instanceof Error ? e.message : t('common.tryAgain'),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel={t('common.back')}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={styles.screenTitle}>{t('shop.title')}</Text>
        </View>
        <View style={styles.balancePill}>
          <Ionicons name="logo-bitcoin" size={16} color={colors.secondary} />
          <Text style={styles.balancePillText}>{balance.toLocaleString()}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.main}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.heroLabel}>{t('shop.balance')}</Text>
            <View style={styles.heroRow}>
              <Text style={styles.heroCoins}>{balance.toLocaleString()}</Text>
              <Text style={styles.heroUnit}>{t('shop.coins')}</Text>
            </View>
            <Text style={styles.heroHint}>
              {t('shop.hint', { n: FILTER_FLAT_COST })}
            </Text>
          </View>
          <View style={styles.heroIcon}>
            <Ionicons name="logo-bitcoin" size={32} color={colors.secondary} />
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t('shop.choose')}</Text>
        <View style={styles.grid}>
          {packs.map((pack) => {
            const selectedPack = pack.id === selectedId;
            return (
              <Pressable
                key={pack.id}
                onPress={() => setSelectedId(pack.id)}
                style={[
                  styles.pack,
                  selectedPack && styles.packSelected,
                ]}
              >
                <View style={styles.packTop}>
                  <Ionicons name="logo-bitcoin" size={22} color={colors.secondary} />
                  {pack.highlight === 'popular' ? (
                    <View style={styles.badgePopular}>
                      <Text style={styles.badgePopularText}>{t('shop.popular')}</Text>
                    </View>
                  ) : pack.highlight === 'best' ? (
                    <View style={styles.badgeBest}>
                      <Text style={styles.badgeBestText}>{t('shop.best')}</Text>
                    </View>
                  ) : (
                    <Text style={styles.packLabel}>{packBadgeLabel(t, pack)}</Text>
                  )}
                </View>
                <View style={{ gap: 2 }}>
                  <Text style={styles.packCoins}>{pack.coins.toLocaleString()}</Text>
                  <Text style={[styles.packBonus, selectedPack && { color: colors.primaryContainer }]}>
                    {packBonusLabel(t, pack.bonus)}
                  </Text>
                </View>
                <View style={[styles.pricePill, selectedPack && styles.pricePillSelected]}>
                  <Text style={[styles.priceText, selectedPack && styles.priceTextSelected]}>
                    {pack.priceLabel}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <Pressable
          onPress={() => void onBuy()}
          disabled={busy || !selected}
          style={({ pressed }) => [
            styles.buyBtn,
            { opacity: busy || !selected ? 0.55 : pressed ? 0.92 : 1 },
          ]}
        >
          <Ionicons name="logo-bitcoin" size={20} color={colors.onPrimary} />
          <Text style={styles.buyBtnText}>
            {busy
              ? t('shop.buying')
              : selected
                ? t('shop.buy', {
                    coins: selected.coins.toLocaleString(),
                    price: selected.priceLabel,
                  })
                : t('shop.selectPack')}
          </Text>
        </Pressable>
        <Text style={styles.footerNote}>{t('shop.footer')}</Text>
      </View>

      <AzaraModal
        visible={!!modal}
        title={modal?.title ?? ''}
        message={modal?.message}
        onClose={() => setModal(null)}
        actions={[{ label: t('common.ok'), onPress: () => setModal(null) }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.page,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontFamily: fonts.headline,
    fontSize: 22,
    color: colors.text,
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceContainer,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  balancePillText: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.text,
  },
  main: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  heroLabel: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  heroCoins: {
    fontFamily: fonts.headline,
    fontSize: 32,
    lineHeight: 36,
    color: colors.text,
  },
  heroUnit: {
    fontFamily: fonts.title,
    fontSize: 16,
    color: colors.primaryContainer,
  },
  heroHint: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    marginTop: 4,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontFamily: fonts.title,
    fontSize: 16,
    color: colors.text,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  pack: {
    width: '47.5%',
    flexGrow: 1,
    minWidth: '45%',
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    gap: spacing.md,
  },
  packSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  packTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  packLabel: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
  },
  badgePopular: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.secondary,
  },
  badgePopularText: {
    fontFamily: fonts.label,
    fontSize: 11,
    color: colors.onSecondary,
  },
  badgeBest: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  badgeBestText: {
    fontFamily: fonts.label,
    fontSize: 11,
    color: colors.onPrimary,
  },
  packCoins: {
    fontFamily: fonts.headline,
    fontSize: 22,
    color: colors.text,
  },
  packBonus: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
  },
  pricePill: {
    width: '100%',
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
  },
  pricePillSelected: {
    backgroundColor: colors.primary,
  },
  priceText: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.text,
  },
  priceTextSelected: {
    color: colors.onPrimary,
  },
  footer: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    gap: spacing.sm,
    alignItems: 'center',
  },
  buyBtn: {
    width: '100%',
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buyBtnText: {
    fontFamily: fonts.label,
    fontSize: 14,
    color: colors.onPrimary,
  },
  footerNote: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
  },
});
