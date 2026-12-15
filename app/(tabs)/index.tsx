import { Ionicons } from '@expo/vector-icons';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter, useSegments } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal, AzaraSheet } from '@/components/AzaraModal';
import { BrowseUsersHome } from '@/components/BrowseUsersHome';
import { Chip, CoinPill } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { COUNTRIES, countryFlag } from '@/constants/countries';
import { colors, FILTER_FLAT_COST, fonts, radii, spacing } from '@/constants/theme';
import { matchFilterCost, saveMatchFilters } from '@/lib/matchFilters';
import { paths } from '@/lib/paths';
import { useT } from '@/lib/i18n';

type LookingFor = 'any' | 'male' | 'female';

const FILTER_LANGUAGES = [
  { code: 'ANY', labelKey: 'home.anyLanguage' as const },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'tr', label: 'Turkish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
] as const;

/** Home tab: App Store safe browse list by default; original video match when admin enables it. */
export default function HomeScreen() {
  const settings = useQuery(api.appSettings.clientSettings);
  if (settings === undefined) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }
  if (!settings.randomVideoMatchEnabled) {
    return <BrowseUsersHome mode="discover" />;
  }
  return <VideoDiscoveryScreen />;
}

/** Original random video discovery UI — kept intact, gated by admin flag. */
function VideoDiscoveryScreen() {
  const t = useT();
  const { isAuthenticated } = useConvexAuth();
  const authArgs = isAuthenticated ? {} : 'skip';
  const status = useQuery(api.match.myQueueStatus, authArgs);
  const me = useQuery(api.profiles.me, authArgs);
  const liveCount = useQuery(api.profiles.liveOnlineCount, authArgs);
  const enqueue = useMutation(api.match.enqueue);
  const leaveQueue = useMutation(api.match.leaveQueue);
  const ensureCoins = useMutation(api.coins.ensureStarterCoins);
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [lookingFor, setLookingFor] = useState<LookingFor>('any');
  const [country, setCountry] = useState<string>('ANY');
  const [language, setLanguage] = useState<string>('ANY');
  const [filterOpen, setFilterOpen] = useState(false);
  const [modal, setModal] = useState<{
    title: string;
    message: string;
    showShop?: boolean;
  } | null>(null);
  const navigatedCall = useRef<string | null>(null);
  const insets = useSafeAreaInsets();
  const segments = useSegments();

  useEffect(() => {
    if (!isAuthenticated) return;
    void ensureCoins({}).catch(() => undefined);
  }, [isAuthenticated, ensureCoins]);

  useEffect(() => {
    void saveMatchFilters({ lookingFor, country, language });
  }, [lookingFor, country, language]);

  useEffect(() => {
    if (!permission?.granted && permission?.canAskAgain) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  useEffect(() => {
    const callId = status?.activeMatch?.callSessionId;
    if (!callId) {
      navigatedCall.current = null;
      return;
    }
    if (navigatedCall.current === callId) return;
    // Call screen owns swipe-to-next / replace — don't stack another modal.
    if (segments[0] === 'call') {
      navigatedCall.current = callId;
      return;
    }
    navigatedCall.current = callId;
    router.push(
      `/call/${callId}?matchSessionId=${status!.activeMatch!.matchSessionId}`,
    );
  }, [
    status?.activeMatch?.callSessionId,
    status?.activeMatch?.matchSessionId,
    router,
    segments,
  ]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const safeLeave = () => {
      void leaveQueue({}).catch(() => undefined);
    };
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background' && !navigatedCall.current) {
        safeLeave();
      }
    });
    return () => {
      sub.remove();
      if (!navigatedCall.current) {
        safeLeave();
      }
    };
  }, [isAuthenticated, leaveQueue]);

  const filterCost = useMemo(
    () => matchFilterCost({ lookingFor, country, language }),
    [lookingFor, country, language],
  );

  const filterSummary = useMemo(() => {
    const parts: string[] = [];
    if (lookingFor !== 'any') {
      parts.push(lookingFor === 'female' ? t('common.women') : t('common.men'));
    }
    if (country !== 'ANY') {
      parts.push(
        `${countryFlag(country)} ${COUNTRIES.find((c) => c.code === country)?.name ?? country}`,
      );
    }
    if (language !== 'ANY') {
      const lang = FILTER_LANGUAGES.find((l) => l.code === language);
      if (lang && 'labelKey' in lang) {
        parts.push(t(lang.labelKey));
      } else if (lang && 'label' in lang) {
        parts.push(lang.label);
      } else {
        parts.push(language);
      }
    }
    return parts.length ? parts.join(' · ') : t('common.filters');
  }, [lookingFor, country, language, t]);

  const onStart = async () => {
    setBusy(true);
    try {
      await saveMatchFilters({ lookingFor, country, language });
      const result = await enqueue({
        lookingFor,
        countryFilter: country === 'ANY' ? undefined : country,
        languageFilter: language === 'ANY' ? undefined : language,
        mode: 'video',
      });
      if (result.status === 'matched') {
        navigatedCall.current = result.callSessionId;
        router.push(`/call/${result.callSessionId}?matchSessionId=${result.matchSessionId}`);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Could not start match';
      if (String(msg).includes('Not enough coins')) {
        setModal({
          title: t('home.notEnoughTitle'),
          message: t('home.notEnoughMsg', { n: filterCost }),
          showShop: true,
        });
      } else {
        setModal({ title: t('home.matchFailed'), message: msg });
      }
    } finally {
      setBusy(false);
    }
  };

  const onCancel = async () => {
    setBusy(true);
    try {
      await leaveQueue({});
    } finally {
      setBusy(false);
    }
  };

  // Match tab bar height exactly so CTA sits just above navbar
  const tabClearance = 58 + Math.max(insets.bottom, 16) + 10 + 6;

  const [tabFocused, setTabFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setTabFocused(true);
      return () => setTabFocused(false);
    }, []),
  );
  // Release expo-camera when leaving the tab or when a match starts —
  // otherwise WebRTC getUserMedia often gets a black video track on Android.
  const showPreviewCamera = !!permission?.granted && tabFocused && !status?.activeMatch;

  return (
    <View style={styles.root}>
      {showPreviewCamera ? (
        <CameraView style={StyleSheet.absoluteFill} facing="front" />
      ) : (
        <LinearGradient
          colors={['#2a2a2e', '#1a1a1d', '#0f0f11']}
          style={StyleSheet.absoluteFill}
        />
      )}

      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'transparent']}
        style={styles.scrimTop}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.75)']}
        style={styles.scrimBottom}
        pointerEvents="none"
      />

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <CoinPill light coins={me?.coins ?? '…'} onPress={() => router.push('/shop')} />
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>
            {t('home.live', {
              n:
                liveCount != null && liveCount > 999
                  ? liveCount.toLocaleString()
                  : Math.max(liveCount ?? 1, 1),
            })}
          </Text>
        </View>
      </View>

      <View style={[styles.bottom, { paddingBottom: tabClearance }]}>
        <Text style={styles.headline}>{t('home.ready')}</Text>

        <Pressable style={styles.filterPill} onPress={() => setFilterOpen(true)}>
          <Ionicons name="options-outline" size={16} color={colors.secondary} />
          <Text style={styles.filterPillText} numberOfLines={1}>
            {filterSummary}
          </Text>
          <Ionicons name="chevron-up" size={14} color="rgba(255,255,255,0.7)" />
        </Pressable>

        {filterCost > 0 ? (
          <Text style={styles.costHint}>
            {t('home.filtersActive', { n: filterCost })}
          </Text>
        ) : null}

        {status?.inQueue ? (
          <Pressable
            disabled={busy}
            onPress={() => void onCancel()}
            style={({ pressed }) => [
              styles.cta,
              styles.ctaOutline,
              { opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Text style={styles.ctaOutlineText}>{t('home.cancelSearch')}</Text>
          </Pressable>
        ) : (
          <Pressable
            disabled={busy}
            onPress={() => void onStart()}
            style={({ pressed }) => [
              styles.cta,
              { opacity: busy ? 0.6 : pressed ? 0.92 : 1 },
            ]}
          >
            <Ionicons name="videocam" size={20} color={colors.onPrimary} />
            <Text style={styles.ctaText}>{t('home.start')}</Text>
          </Pressable>
        )}
      </View>

      <AzaraSheet
        visible={filterOpen}
        title={t('home.filterTitle')}
        subtitle={t('home.filterSub', { n: FILTER_FLAT_COST })}
        onClose={() => setFilterOpen(false)}
        footer={
          <View style={styles.filterFooter}>
            {filterCost > 0 ? (
              <Pressable
                onPress={() => {
                  setLookingFor('any');
                  setCountry('ANY');
                  setLanguage('ANY');
                }}
                style={styles.clearBtn}
              >
                <Text style={styles.clearBtnText}>{t('home.clearFilters')}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => setFilterOpen(false)}
              style={styles.applyBtn}
            >
              <Text style={styles.applyBtnText}>{t('home.apply')}</Text>
              {filterCost > 0 ? (
                <Text style={styles.applyCoin}>
                  {filterCost} {t('shop.coins')}
                </Text>
              ) : null}
            </Pressable>
          </View>
        }
      >
        <Text style={styles.sheetLabel}>{t('home.gender')}</Text>
        <View style={styles.sheetChips}>
          {(['any', 'female', 'male'] as LookingFor[]).map((g) => (
            <Chip
              key={g}
              label={
                g === 'any' ? t('home.everyone') : g === 'female' ? t('common.women') : t('common.men')
              }
              selected={lookingFor === g}
              onPress={() => setLookingFor(g)}
            />
          ))}
        </View>
        <Text style={styles.sheetLabel}>{t('home.region')}</Text>
        <ScrollView style={{ maxHeight: 140 }} showsVerticalScrollIndicator={false}>
          <View style={styles.sheetChips}>
            <Chip
              label={`🌍 ${t('home.global')}`}
              selected={country === 'ANY'}
              onPress={() => setCountry('ANY')}
            />
            {COUNTRIES.map((c) => (
              <Chip
                key={c.code}
                label={`${c.flag} ${c.name}`}
                selected={country === c.code}
                onPress={() => setCountry(c.code)}
              />
            ))}
          </View>
        </ScrollView>
        <Text style={styles.sheetLabel}>{t('home.language')}</Text>
        <View style={styles.sheetChips}>
          {FILTER_LANGUAGES.map((l) => (
            <Chip
              key={l.code}
              label={'labelKey' in l ? t(l.labelKey) : l.label}
              selected={language === l.code}
              onPress={() => setLanguage(l.code)}
            />
          ))}
        </View>
      </AzaraSheet>

      <AzaraModal
        visible={!!modal}
        title={modal?.title ?? ''}
        message={modal?.message}
        onClose={() => setModal(null)}
        actions={
          modal?.showShop
            ? [
                {
                  label: t('home.getCoins'),
                  onPress: () => {
                    setModal(null);
                    router.push('/shop');
                  },
                },
                {
                  label: t('common.close'),
                  variant: 'secondary' as const,
                  onPress: () => setModal(null),
                },
              ]
            : [{ label: t('common.ok'), onPress: () => setModal(null) }]
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  scrimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 160,
  },
  scrimBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.page,
    zIndex: 2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.tertiary,
  },
  liveText: {
    color: '#fff',
    fontFamily: fonts.mono,
    fontSize: 12,
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.page,
    zIndex: 2,
    gap: spacing.md,
  },
  headline: {
    alignSelf: 'center',
    fontFamily: fonts.headline,
    fontSize: 24,
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  filterPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '92%',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  filterPillText: {
    color: '#fff',
    fontFamily: fonts.label,
    fontSize: 13,
    flexShrink: 1,
  },
  sheetLabel: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
    marginBottom: 8,
    marginTop: 4,
  },
  filterFooter: {
    marginTop: 8,
    gap: 10,
  },
  clearBtn: {
    minHeight: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    color: colors.text,
    fontFamily: fonts.label,
    fontSize: 14,
  },
  applyBtn: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  applyBtnText: {
    color: colors.onPrimary,
    fontFamily: fonts.label,
    fontSize: 15,
  },
  applyCoin: {
    color: colors.text,
    fontFamily: fonts.mono,
    fontSize: 12,
    backgroundColor: colors.card,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  costHint: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.75)',
    fontFamily: fonts.body,
    fontSize: 12,
  },
  cta: {
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  ctaText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontFamily: fonts.label,
  },
  ctaOutline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  ctaOutlineText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: fonts.label,
  },
  sheetChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: spacing.md,
  },
});