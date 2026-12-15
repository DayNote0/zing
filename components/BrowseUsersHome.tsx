import { Ionicons } from '@expo/vector-icons';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AzaraModal } from '@/components/AzaraModal';
import { Avatar } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { countryFlag, countryLabel } from '@/constants/countries';
import { colors, fonts, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

type Props = {
  /** discover = all profiles (safe home); online = online-only tab */
  mode?: 'discover' | 'online';
};

export function BrowseUsersHome({ mode = 'online' }: Props) {
  const t = useT();
  const { isAuthenticated } = useConvexAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [seed, setSeed] = useState(() => Date.now());
  const [openingId, setOpeningId] = useState<Id<'users'> | null>(null);
  const [modal, setModal] = useState<{ title: string; message: string } | null>(null);

  const people = useQuery(
    mode === 'discover' ? api.profiles.listDiscover : api.profiles.listOnline,
    isAuthenticated ? { seed, limit: mode === 'discover' ? 80 : 50 } : 'skip',
  );
  const openDirectChat = useMutation(api.friends.openDirectChat);

  useFocusEffect(
    useCallback(() => {
      setSeed(Date.now());
    }, []),
  );

  const onOpenChat = async (userId: Id<'users'>) => {
    setOpeningId(userId);
    try {
      const { conversationId } = await openDirectChat({ userId });
      router.push(`/chat/${conversationId}`);
    } catch (e: unknown) {
      setModal({
        title: t('online.openFailed'),
        message: e instanceof Error ? e.message : t('common.tryAgain'),
      });
    } finally {
      setOpeningId(null);
    }
  };

  const title = mode === 'discover' ? t('people.title') : t('online.title');
  const hint = mode === 'discover' ? t('people.hint') : t('online.hint');
  const emptyTitle = mode === 'discover' ? t('people.emptyTitle') : t('online.emptyTitle');
  const emptySub = mode === 'discover' ? t('people.emptySub') : t('online.emptySub');

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.count}>
          {people === undefined ? '…' : t('online.count', { n: people.length })}
        </Text>
      </View>
      <Text style={styles.hint}>{hint}</Text>

      {people === undefined ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={people}
          keyExtractor={(item) => item.userId}
          contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={36} color={colors.muted} />
              <Text style={styles.emptyTitle}>{emptyTitle}</Text>
              <Text style={styles.emptySub}>{emptySub}</Text>
            </View>
          }
          renderItem={({ item }) => {
            const busy = openingId === item.userId;
            const isOnline = 'online' in item ? !!item.online : true;
            const place = item.country
              ? `${countryFlag(item.country)} ${countryLabel(item.country)}`
              : isOnline
                ? t('common.onlineNow')
                : t('people.offline');
            return (
              <Pressable
                onPress={() => void onOpenChat(item.userId)}
                disabled={!!openingId}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
              >
                <Avatar name={item.displayName} uri={item.avatarUrl} size={52} online={isOnline} />
                <View style={styles.rowBody}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.displayName}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {place}
                    {item.interests[0] ? ` · ${item.interests[0]}` : ''}
                  </Text>
                </View>
                {busy ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.primary} />
                )}
              </Pressable>
            );
          }}
        />
      )}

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
    paddingHorizontal: spacing.page,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    fontFamily: fonts.headline,
    fontSize: 28,
    color: colors.text,
  },
  count: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.muted,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    marginBottom: spacing.md,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 100,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xxl,
  },
  emptyTitle: {
    fontFamily: fonts.title,
    fontSize: 17,
    color: colors.text,
  },
  emptySub: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowBody: { flex: 1, minWidth: 0 },
  name: {
    fontFamily: fonts.title,
    fontSize: 16,
    color: colors.text,
  },
  meta: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
});
