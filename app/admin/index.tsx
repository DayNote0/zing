import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Screen } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { colors, fonts, radii, spacing } from '@/constants/theme';

type Tab = 'overview' | 'users' | 'reports' | 'finance' | 'activity';

const TABS: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'overview', label: 'Özet', icon: 'grid-outline' },
  { id: 'users', label: 'Kullanıcılar', icon: 'people-outline' },
  { id: 'reports', label: 'Şikayetler', icon: 'flag-outline' },
  { id: 'finance', label: 'Para', icon: 'cash-outline' },
  { id: 'activity', label: 'Giriş/Çıkış', icon: 'swap-vertical-outline' },
];

function formatTime(ts?: number | null) {
  if (!ts) return '—';
  const d = new Date(ts);
  return `${d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })} ${d.toLocaleTimeString(
    'tr-TR',
    { hour: '2-digit', minute: '2-digit' },
  )}`;
}

function StatCard({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  tone?: 'default' | 'good' | 'warn' | 'bad' | 'coin';
}) {
  const valueColor =
    tone === 'good'
      ? colors.tertiary
      : tone === 'warn'
        ? colors.secondary
        : tone === 'bad'
          ? colors.error
          : tone === 'coin'
            ? '#B8860B'
            : colors.text;
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export default function AdminScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const amAdmin = useQuery(api.admin.amAdmin);
  const appSettings = useQuery(api.appSettings.clientSettings, amAdmin ? {} : 'skip');
  const setRandomVideo = useMutation(api.appSettings.setRandomVideoMatchEnabled);
  const [videoToggleBusy, setVideoToggleBusy] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [userFilter, setUserFilter] = useState<'all' | 'online' | 'offline' | 'banned'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [reportStatus, setReportStatus] = useState<
    'open' | 'reviewed' | 'dismissed' | 'actioned' | 'all'
  >('open');
  const [selectedUserId, setSelectedUserId] = useState<Id<'users'> | null>(null);
  const [supportText, setSupportText] = useState('');
  const [banReason, setBanReason] = useState('');
  const [busy, setBusy] = useState(false);

  const overview = useQuery(api.admin.overview, amAdmin ? {} : 'skip');
  const users = useQuery(
    api.admin.listUsers,
    amAdmin ? { filter: userFilter, search: userSearch || undefined } : 'skip',
  );
  const reports = useQuery(
    api.admin.listReports,
    amAdmin ? { status: reportStatus } : 'skip',
  );
  const finance = useQuery(api.admin.finance, amAdmin ? {} : 'skip');
  const presence = useQuery(api.admin.presenceFeed, amAdmin ? {} : 'skip');
  const matches = useQuery(api.admin.recentMatches, amAdmin ? {} : 'skip');
  const userDetail = useQuery(
    api.admin.userDetail,
    amAdmin && selectedUserId ? { userId: selectedUserId } : 'skip',
  );

  const banUser = useMutation(api.admin.banUser);
  const unbanUser = useMutation(api.admin.unbanUser);
  const openSupportChat = useMutation(api.admin.openSupportChat);
  const updateReportStatus = useMutation(api.admin.updateReportStatus);

  const headerPad = { paddingTop: insets.top + 8, paddingBottom: spacing.sm };

  if (amAdmin === undefined) {
    return (
      <Screen style={{ alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  if (!amAdmin) {
    return (
      <Screen padded style={{ paddingTop: insets.top + spacing.lg }}>
        <Pressable onPress={() => router.back()} style={styles.backRow}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
          <Text style={styles.backText}>Geri</Text>
        </Pressable>
        <Text style={styles.deniedTitle}>Yetkisiz</Text>
        <Text style={styles.deniedSub}>
          Bu panel yalnızca admin hesaplarına açıktır. Convex ortamında ADMIN_EMAILS
          veya ADMIN_BOOTSTRAP_SECRET ile yetki verin.
        </Text>
      </Screen>
    );
  }

  const onBan = () => {
    if (!selectedUserId) return;
    const reason = banReason.trim() || 'Policy violation';
    Alert.alert('Kullanıcıyı banla', `Sebep: ${reason}`, [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Banla',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await banUser({ userId: selectedUserId, reason });
              setBanReason('');
              Alert.alert('Banlandı', 'Kullanıcı eşleşme ve mesajlaşmadan men edildi.');
            } catch (e: unknown) {
              Alert.alert('Hata', e instanceof Error ? e.message : 'Ban başarısız');
            } finally {
              setBusy(false);
            }
          })();
        },
      },
    ]);
  };

  const onUnban = () => {
    if (!selectedUserId) return;
    void (async () => {
      setBusy(true);
      try {
        await unbanUser({ userId: selectedUserId });
      } catch (e: unknown) {
        Alert.alert('Hata', e instanceof Error ? e.message : 'Unban başarısız');
      } finally {
        setBusy(false);
      }
    })();
  };

  const onSupport = () => {
    if (!selectedUserId) return;
    void (async () => {
      setBusy(true);
      try {
        const { conversationId } = await openSupportChat({
          userId: selectedUserId,
          initialMessage: supportText.trim() || undefined,
        });
        setSupportText('');
        setSelectedUserId(null);
        router.push(`/chat/${conversationId}`);
      } catch (e: unknown) {
        Alert.alert('Hata', e instanceof Error ? e.message : 'Support açılamadı');
      } finally {
        setBusy(false);
      }
    })();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={[styles.header, headerPad]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Admin Panel</Text>
          <Text style={styles.subtitle}>Moderasyon · Finans · Support</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
      >
        {TABS.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setTab(t.id)}
            style={[styles.tab, tab === t.id && styles.tabActive]}
          >
            <Ionicons
              name={t.icon}
              size={16}
              color={tab === t.id ? colors.onPrimary : colors.muted}
            />
            <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {tab === 'overview' ? (
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.modeCard}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.modeTitle}>Rastgele video eşleşme</Text>
              <Text style={styles.modeSub}>
                Kapalıyken ana sayfa kullanıcı listesi + mesajlaşmadır (App Store güvenli
                mod). Açınca orijinal rastgele video UI ve mantığı geri gelir.
              </Text>
              <Text style={styles.modeStatus}>
                Şu an:{' '}
                {appSettings?.randomVideoMatchEnabled
                  ? 'Açık — video eşleşme'
                  : 'Kapalı — kullanıcı listesi'}
              </Text>
            </View>
            <Switch
              value={!!appSettings?.randomVideoMatchEnabled}
              disabled={videoToggleBusy || appSettings === undefined}
              onValueChange={(enabled) => {
                setVideoToggleBusy(true);
                void setRandomVideo({ enabled })
                  .catch((e: unknown) => {
                    Alert.alert(
                      'Hata',
                      e instanceof Error ? e.message : 'Ayar kaydedilemedi',
                    );
                  })
                  .finally(() => setVideoToggleBusy(false));
              }}
              trackColor={{ false: colors.outlineVariant, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>

          {!overview ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <View style={styles.statGrid}>
                <StatCard label="Toplam kullanıcı" value={overview.totalUsers} />
                <StatCard label="Online" value={overview.online} tone="good" />
                <StatCard label="Offline" value={overview.offline} />
                <StatCard label="Açık şikayet" value={overview.openReports} tone="bad" />
                <StatCard label="Aktif ban" value={overview.activeBans} tone="warn" />
                <StatCard label="Canlı eşleşme" value={overview.activeMatches} />
                <StatCard label="Giren coin" value={overview.coinsIn} tone="coin" />
                <StatCard label="Çıkan coin" value={overview.coinsOut} />
                <StatCard
                  label="Toplam tahmini $"
                  value={`$${overview.usdIn.toFixed(2)}`}
                  tone="good"
                />
              </View>
            </>
          )}
        </ScrollView>
      ) : null}

      {tab === 'users' ? (
        <View style={{ flex: 1 }}>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={16} color={colors.muted} />
            <TextInput
              value={userSearch}
              onChangeText={setUserSearch}
              placeholder="İsim veya e-posta ara"
              placeholderTextColor={colors.muted}
              style={styles.searchInput}
            />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {(
              [
                ['all', 'Tümü'],
                ['online', 'Online'],
                ['offline', 'Offline'],
                ['banned', 'Banlı'],
              ] as const
            ).map(([id, label]) => (
              <Chip
                key={id}
                label={label}
                active={userFilter === id}
                onPress={() => setUserFilter(id)}
              />
            ))}
          </ScrollView>
          <FlatList
            data={users ?? []}
            keyExtractor={(item) => item.userId}
            contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: 40 }}
            ListEmptyComponent={
              <Text style={styles.empty}>Kullanıcı bulunamadı</Text>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => setSelectedUserId(item.userId)}
                style={styles.userRow}
              >
                <Avatar
                  name={item.displayName}
                  uri={item.avatarUrl}
                  online={item.online}
                  size={44}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName}>
                    {item.displayName}
                    {item.banned ? ' · BAN' : ''}
                  </Text>
                  <Text style={styles.userMeta}>
                    {item.online ? 'Online' : 'Offline'} · {item.coins} coin ·{' '}
                    {item.country ?? '—'}
                  </Text>
                  {item.email ? (
                    <Text style={styles.userEmail}>{item.email}</Text>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            )}
          />
        </View>
      ) : null}

      {tab === 'reports' ? (
        <View style={{ flex: 1 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {(
              [
                ['open', 'Açık'],
                ['reviewed', 'İncelendi'],
                ['actioned', 'İşlem'],
                ['dismissed', 'Red'],
                ['all', 'Tümü'],
              ] as const
            ).map(([id, label]) => (
              <Chip
                key={id}
                label={label}
                active={reportStatus === id}
                onPress={() => setReportStatus(id)}
              />
            ))}
          </ScrollView>
          <FlatList
            data={reports ?? []}
            keyExtractor={(item) => item.reportId}
            contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: 40 }}
            ListEmptyComponent={<Text style={styles.empty}>Şikayet yok</Text>}
            renderItem={({ item }) => (
              <View style={styles.reportCard}>
                <View style={styles.reportTop}>
                  <Text style={styles.reportReason}>{item.reason}</Text>
                  <Text style={styles.reportTime}>{formatTime(item.createdAt)}</Text>
                </View>
                <Text style={styles.reportBody}>
                  {item.reporter?.displayName ?? '?'} →{' '}
                  {item.reported?.displayName ?? '?'}
                  {item.reported?.online ? ' · online' : ''}
                </Text>
                <View style={styles.reportActions}>
                  {item.reported ? (
                    <Pressable
                      onPress={() => setSelectedUserId(item.reported!.userId)}
                      style={styles.smallBtn}
                    >
                      <Text style={styles.smallBtnText}>Profil</Text>
                    </Pressable>
                  ) : null}
                  {item.status === 'open' ? (
                    <>
                      <Pressable
                        onPress={() =>
                          void updateReportStatus({
                            reportId: item.reportId,
                            status: 'reviewed',
                          })
                        }
                        style={styles.smallBtn}
                      >
                        <Text style={styles.smallBtnText}>İncele</Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          void updateReportStatus({
                            reportId: item.reportId,
                            status: 'dismissed',
                          })
                        }
                        style={styles.smallBtnGhost}
                      >
                        <Text style={styles.smallBtnGhostText}>Reddet</Text>
                      </Pressable>
                      {item.reported ? (
                        <Pressable
                          onPress={() => {
                            setSelectedUserId(item.reported!.userId);
                            setBanReason(item.reason);
                          }}
                          style={styles.smallBtnDanger}
                        >
                          <Text style={styles.smallBtnDangerText}>Banla</Text>
                        </Pressable>
                      ) : null}
                    </>
                  ) : (
                    <Text style={styles.statusPill}>{item.status}</Text>
                  )}
                </View>
              </View>
            )}
          />
        </View>
      ) : null}

      {tab === 'finance' ? (
        <ScrollView contentContainerStyle={styles.body}>
          {!finance ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <View style={styles.statGrid}>
                <StatCard label="Giren coin" value={finance.coinsIn} tone="coin" />
                <StatCard label="Çıkan coin" value={finance.coinsOut} />
                <StatCard label="Net coin" value={finance.netCoins} />
                <StatCard
                  label="Tahmini gelir $"
                  value={`$${finance.usdIn.toFixed(2)}`}
                  tone="good"
                />
              </View>

              <Text style={styles.sectionTitle}>En çok ödeyenler</Text>
              {finance.topSpenders.map((row) => (
                <Pressable
                  key={row.userId}
                  onPress={() => setSelectedUserId(row.userId)}
                  style={styles.userRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>{row.displayName}</Text>
                    <Text style={styles.userMeta}>
                      ${row.usd.toFixed(2)} · +{row.coinsIn} / −{row.coinsOut} coin
                    </Text>
                  </View>
                  <Text style={styles.onlineDot}>{row.online ? '●' : '○'}</Text>
                </Pressable>
              ))}

              <Text style={styles.sectionTitle}>Son işlemler</Text>
              {finance.recent.map((row) => (
                <Pressable
                  key={row.id}
                  onPress={() => setSelectedUserId(row.userId)}
                  style={styles.ledgerRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>{row.displayName}</Text>
                    <Text style={styles.userMeta}>
                      {row.reason}
                      {row.meta ? ` · ${row.meta}` : ''} · {formatTime(row.createdAt)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.delta,
                      { color: row.delta >= 0 ? colors.tertiary : colors.error },
                    ]}
                  >
                    {row.delta >= 0 ? '+' : ''}
                    {row.delta}
                    {row.usd != null ? ` · $${row.usd}` : ''}
                  </Text>
                </Pressable>
              ))}
            </>
          )}
        </ScrollView>
      ) : null}

      {tab === 'activity' ? (
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.sectionTitle}>Online / Offline</Text>
          {(presence ?? []).map((row) => (
            <Pressable
              key={row.id}
              onPress={() => setSelectedUserId(row.userId)}
              style={styles.ledgerRow}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{row.displayName}</Text>
                <Text style={styles.userMeta}>{formatTime(row.at)}</Text>
              </View>
              <Text
                style={{
                  fontFamily: fonts.label,
                  color: row.type === 'online' ? colors.tertiary : colors.muted,
                }}
              >
                {row.type === 'online' ? 'Girdi' : 'Çıktı'}
              </Text>
            </Pressable>
          ))}

          <Text style={styles.sectionTitle}>Eşleşmeler</Text>
          {(matches ?? []).map((row) => (
            <View key={row.matchSessionId} style={styles.ledgerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>
                  {row.userA?.displayName ?? '?'} ↔ {row.userB?.displayName ?? '?'}
                </Text>
                <Text style={styles.userMeta}>
                  {row.status === 'active' ? 'Canlı' : 'Bitti'} ·{' '}
                  {formatTime(row.createdAt)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {row.userA ? (
                  <Pressable onPress={() => setSelectedUserId(row.userA!.userId)}>
                    <Text style={styles.link}>A</Text>
                  </Pressable>
                ) : null}
                {row.userB ? (
                  <Pressable onPress={() => setSelectedUserId(row.userB!.userId)}>
                    <Text style={styles.link}>B</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </ScrollView>
      ) : null}

      <Modal
        visible={!!selectedUserId}
        animationType="slide"
        onRequestClose={() => setSelectedUserId(null)}
      >
        <View style={[styles.modal, { paddingTop: insets.top + 8 }]}>
          <View style={styles.modalHeader}>
            <Pressable onPress={() => setSelectedUserId(null)} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
            <Text style={styles.modalTitle}>Kullanıcı</Text>
            <View style={{ width: 24 }} />
          </View>

          {!userDetail ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
          ) : (
            <ScrollView contentContainerStyle={{ padding: spacing.page, paddingBottom: 60 }}>
              <View style={{ alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg }}>
                <Avatar
                  name={userDetail.displayName}
                  uri={userDetail.avatarUrl}
                  online={userDetail.online}
                  size={72}
                />
                <Text style={styles.modalName}>{userDetail.displayName}</Text>
                <Text style={styles.userMeta}>
                  {userDetail.online ? 'Online' : 'Offline'} · {userDetail.age} yaş ·{' '}
                  {userDetail.country ?? '—'} · {userDetail.gender}
                </Text>
                {userDetail.email ? (
                  <Text style={styles.userEmail}>{userDetail.email}</Text>
                ) : null}
                {userDetail.banned ? (
                  <Text style={styles.banBadge}>BANLI · {userDetail.banReason}</Text>
                ) : null}
              </View>

              {userDetail.bio ? (
                <Text style={styles.bio}>{userDetail.bio}</Text>
              ) : null}

              <View style={styles.statGrid}>
                <StatCard label="Bakiye" value={userDetail.coins} tone="coin" />
                <StatCard label="Ödenen $" value={`$${userDetail.paidUsd.toFixed(2)}`} />
                <StatCard label="Alınan coin" value={userDetail.coinsPurchased} />
                <StatCard label="Harcanan" value={userDetail.coinsSpent} />
                <StatCard label="Şikayet" value={userDetail.reportsAgainst} tone="bad" />
              </View>

              <Text style={styles.sectionTitle}>Support mesajı</Text>
              <TextInput
                value={supportText}
                onChangeText={setSupportText}
                placeholder="Kullanıcıya support olarak yaz…"
                placeholderTextColor={colors.muted}
                multiline
                style={styles.textArea}
              />
              <Pressable
                disabled={busy}
                onPress={onSupport}
                style={[styles.primaryBtn, busy && { opacity: 0.5 }]}
              >
                <Text style={styles.primaryBtnText}>Support sohbeti aç / gönder</Text>
              </Pressable>

              <Text style={styles.sectionTitle}>Ban</Text>
              <TextInput
                value={banReason}
                onChangeText={setBanReason}
                placeholder="Ban sebebi"
                placeholderTextColor={colors.muted}
                style={styles.input}
              />
              {userDetail.banned ? (
                <Pressable
                  disabled={busy}
                  onPress={onUnban}
                  style={[styles.secondaryBtn, busy && { opacity: 0.5 }]}
                >
                  <Text style={styles.secondaryBtnText}>Banı kaldır</Text>
                </Pressable>
              ) : (
                <Pressable
                  disabled={busy}
                  onPress={onBan}
                  style={[styles.dangerBtn, busy && { opacity: 0.5 }]}
                >
                  <Text style={styles.dangerBtnText}>Kullanıcıyı banla</Text>
                </Pressable>
              )}

              <Text style={styles.sectionTitle}>Son giriş / çıkış</Text>
              {userDetail.presence.map((p) => (
                <View key={p.id} style={styles.ledgerRow}>
                  <Text style={styles.userMeta}>{formatTime(p.at)}</Text>
                  <Text
                    style={{
                      fontFamily: fonts.label,
                      color: p.type === 'online' ? colors.tertiary : colors.muted,
                    }}
                  >
                    {p.type === 'online' ? 'Girdi' : 'Çıktı'}
                  </Text>
                </View>
              ))}

              <Text style={styles.sectionTitle}>Coin defteri</Text>
              {userDetail.ledger.map((row) => (
                <View key={row.id} style={styles.ledgerRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userMeta}>
                      {row.reason}
                      {row.meta ? ` · ${row.meta}` : ''}
                    </Text>
                    <Text style={styles.userEmail}>{formatTime(row.createdAt)}</Text>
                  </View>
                  <Text
                    style={{
                      fontFamily: fonts.mono,
                      color: row.delta >= 0 ? colors.tertiary : colors.error,
                    }}
                  >
                    {row.delta >= 0 ? '+' : ''}
                    {row.delta}
                  </Text>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.page,
  },
  title: { fontFamily: fonts.headline, fontSize: 22, color: colors.text },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  tabs: {
    paddingHorizontal: spacing.page,
    gap: 8,
    paddingVertical: spacing.sm,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceContainer,
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontFamily: fonts.label, fontSize: 13, color: colors.muted },
  tabTextActive: { color: colors.onPrimary },
  body: { paddingHorizontal: spacing.page, paddingBottom: 48, gap: spacing.sm },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    marginBottom: spacing.md,
  },
  modeTitle: { fontFamily: fonts.title, fontSize: 16, color: colors.text },
  modeSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
    lineHeight: 18,
  },
  modeStatus: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.primary,
    marginTop: 8,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  statLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  statValue: { fontFamily: fonts.headline, fontSize: 22, marginTop: 4 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: spacing.page,
    marginBottom: spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainer,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
    padding: 0,
  },
  chipRow: {
    paddingHorizontal: spacing.page,
    gap: 8,
    paddingBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceContainer,
  },
  chipActive: { backgroundColor: colors.secondaryContainer },
  chipText: { fontFamily: fonts.label, fontSize: 12, color: colors.muted },
  chipTextActive: { color: colors.onSecondaryContainer },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.outlineVariant,
  },
  userName: { fontFamily: fonts.title, fontSize: 15, color: colors.text },
  userMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  userEmail: { fontFamily: fonts.body, fontSize: 11, color: colors.outline, marginTop: 2 },
  empty: {
    textAlign: 'center',
    color: colors.muted,
    fontFamily: fonts.body,
    marginTop: 40,
  },
  reportCard: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.outlineVariant,
  },
  reportTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  reportReason: { flex: 1, fontFamily: fonts.title, fontSize: 14, color: colors.text },
  reportTime: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  reportBody: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 4 },
  reportActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  smallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  smallBtnText: { color: colors.onPrimary, fontFamily: fonts.label, fontSize: 12 },
  smallBtnGhost: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceContainer,
  },
  smallBtnGhostText: { color: colors.text, fontFamily: fonts.label, fontSize: 12 },
  smallBtnDanger: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.errorContainer,
  },
  smallBtnDangerText: { color: colors.error, fontFamily: fonts.label, fontSize: 12 },
  statusPill: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
    alignSelf: 'center',
  },
  sectionTitle: {
    fontFamily: fonts.title,
    fontSize: 15,
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.outlineVariant,
  },
  delta: { fontFamily: fonts.mono, fontSize: 13 },
  onlineDot: { color: colors.tertiary, fontSize: 14 },
  link: { color: colors.primary, fontFamily: fonts.label, fontSize: 13 },
  modal: { flex: 1, backgroundColor: colors.bg },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.sm,
  },
  modalTitle: { fontFamily: fonts.title, fontSize: 16, color: colors.text },
  modalName: { fontFamily: fonts.headline, fontSize: 22, color: colors.text },
  banBadge: {
    marginTop: 4,
    color: colors.error,
    fontFamily: fonts.label,
    fontSize: 12,
    backgroundColor: colors.errorContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  bio: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  textArea: {
    minHeight: 80,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.card,
    padding: 12,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  input: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  primaryBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.onPrimary, fontFamily: fonts.label, fontSize: 14 },
  secondaryBtn: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.text, fontFamily: fonts.label, fontSize: 14 },
  dangerBtn: {
    backgroundColor: colors.error,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  dangerBtnText: { color: '#fff', fontFamily: fonts.label, fontSize: 14 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.xl },
  backText: { fontFamily: fonts.label, fontSize: 15, color: colors.text },
  deniedTitle: { fontFamily: fonts.headline, fontSize: 24, color: colors.text },
  deniedSub: {
    marginTop: spacing.sm,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
});
