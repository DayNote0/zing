import { Ionicons } from '@expo/vector-icons';
import { useConvexAuth, useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { colors, fonts, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

function formatTime(ts?: number) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function MessagesScreen() {
  const t = useT();
  const { isAuthenticated } = useConvexAuth();
  const friends = useQuery(api.friends.listFriends, isAuthenticated ? {} : 'skip');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return friends ?? [];
    return (friends ?? []).filter((f) => f.displayName.toLowerCase().includes(q));
  }, [friends, query]);

  const openChat = (conversationId: Id<'conversations'>) => {
    router.push(`/chat/${conversationId}`);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      <Text style={styles.title}>{t('messages.title')}</Text>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('messages.search')}
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.rowId}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100, paddingTop: spacing.sm }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Ionicons name="chatbubbles-outline" size={32} color={colors.muted} />
            <Text style={styles.emptyTitle}>{t('messages.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('messages.emptySub')}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => openChat(item.conversationId)} style={styles.row}>
            <Avatar name={item.displayName} uri={item.avatarUrl} online={item.online} />
            <View style={styles.rowBody}>
              <View style={styles.rowTop}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text
                    style={[styles.rowName, item.unreadCount ? styles.rowNameUnread : null]}
                    numberOfLines={1}
                  >
                    {item.displayName}
                  </Text>
                  {item.isSupport ? (
                    <View
                      style={{
                        backgroundColor: colors.secondaryContainer,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 999,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.label,
                          fontSize: 10,
                          color: colors.onSecondaryContainer,
                        }}
                      >
                        Support
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.rowTime}>{formatTime(item.lastMessageAt)}</Text>
              </View>
              <View style={styles.rowBottom}>
                <Text
                  style={[styles.rowPreview, item.unreadCount ? styles.rowPreviewUnread : null]}
                  numberOfLines={1}
                >
                  {item.lastMessagePreview ??
                    (item.online ? t('common.onlineNow') : t('common.sayHi'))}
                </Text>
                {item.unreadCount > 0 ? (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadBadgeText}>{item.unreadCount}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </Pressable>
        )}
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
  title: {
    fontFamily: fonts.headline,
    fontSize: 28,
    color: colors.text,
    marginBottom: spacing.md,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 0,
    paddingVertical: 10,
    marginBottom: spacing.lg,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowBody: { flex: 1 },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  rowName: {
    flex: 1,
    fontFamily: fonts.title,
    fontSize: 16,
    color: colors.text,
  },
  rowTime: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.muted,
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowPreview: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
  },
  rowPreviewUnread: {
    color: colors.text,
    fontFamily: fonts.title,
  },
  rowNameUnread: {
    fontFamily: fonts.headline,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    color: colors.onPrimary,
    fontFamily: fonts.mono,
    fontSize: 11,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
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
});