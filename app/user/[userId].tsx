import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportUserSheet } from '@/components/ReportUserSheet';
import { Avatar } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { countryLabel } from '@/constants/countries';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

function ageFromBirthYear(year?: number) {
  if (!year) return null;
  return new Date().getFullYear() - year;
}

function lookingForLabel(t: ReturnType<typeof useT>, value?: string | null) {
  if (value === 'male') return t('common.men');
  if (value === 'female') return t('common.women');
  if (value === 'any') return t('common.any');
  return value ?? '—';
}

function interestLabel(t: ReturnType<typeof useT>, label: string) {
  const key = `interest.${label}`;
  const translated = t(key);
  return translated === key ? label : translated;
}

export default function UserProfileScreen() {
  const t = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const id = userId as Id<'users'>;

  const me = useQuery(api.profiles.me);
  const profile = useQuery(api.profiles.getByUserId, userId ? { userId: id } : 'skip');
  const friendStatus = useQuery(api.friends.statusWithUser, userId ? { userId: id } : 'skip');
  const openDirectChat = useMutation(api.friends.openDirectChat);
  const startFriendCall = useMutation(api.calls.startFriendCall);
  const sendRequest = useMutation(api.friends.sendRequest);

  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const isSelf = me?.userId === id;
  const age = ageFromBirthYear(profile?.birthYear);
  const interests = profile?.interests ?? [];
  const canCall = friendStatus?.status === 'friends';

  const onMessage = async () => {
    if (isSelf || busy) return;
    setBusy(true);
    try {
      const { conversationId } = await openDirectChat({ userId: id });
      router.replace(`/chat/${conversationId}`);
    } catch (e: unknown) {
      Alert.alert(t('chat.sendFailed'), e instanceof Error ? e.message : t('common.tryAgain'));
    } finally {
      setBusy(false);
    }
  };

  const onCall = async (mode: 'video' | 'audio') => {
    if (!canCall || busy) return;
    setBusy(true);
    try {
      const callSessionId = await startFriendCall({ friendUserId: id, mode });
      router.push(`/call/${callSessionId}`);
    } catch (e: unknown) {
      Alert.alert(t('chat.callFailed'), e instanceof Error ? e.message : t('common.tryAgain'));
    } finally {
      setBusy(false);
    }
  };

  const onAddFriend = async () => {
    if (busy || friendStatus?.status !== 'none') return;
    setBusy(true);
    try {
      await sendRequest({ toUserId: id });
      Alert.alert(t('user.requestSent'));
    } catch (e: unknown) {
      Alert.alert(t('common.tryAgain'), e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>{t('user.title')}</Text>
        {!isSelf ? (
          <Pressable onPress={() => setReportOpen(true)} style={styles.iconBtn} hitSlop={8}>
            <Ionicons name="flag-outline" size={20} color={colors.error} />
          </Pressable>
        ) : (
          <View style={styles.iconBtn} />
        )}
      </View>

      {profile === undefined ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : profile === null ? (
        <View style={styles.loading}>
          <Text style={styles.empty}>{t('user.notFound')}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: spacing.page,
            paddingBottom: insets.bottom + 32,
            alignItems: 'center',
            gap: spacing.lg,
          }}
        >
          <Avatar
            name={profile.displayName}
            uri={profile.avatarUrl}
            size={96}
            online={profile.online}
          />
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text style={styles.name}>
              {profile.displayName}
              {age != null ? `, ${age}` : ''}
            </Text>
            <Text style={styles.meta}>
              {profile.online ? t('chat.online') : t('chat.offline')}
              {' · '}
              {countryLabel(profile.country)}
              {' · '}
              {t('profile.lookingFor', { n: lookingForLabel(t, profile.lookingFor) })}
            </Text>
          </View>

          {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

          {!isSelf ? (
            <View style={styles.actions}>
              <Pressable
                onPress={() => void onMessage()}
                disabled={busy}
                style={[styles.actionBtn, styles.actionPrimary]}
              >
                <Ionicons name="chatbubble" size={18} color={colors.onPrimary} />
                <Text style={styles.actionPrimaryText}>{t('user.message')}</Text>
              </Pressable>
              {canCall ? (
                <>
                  <Pressable
                    onPress={() => void onCall('video')}
                    disabled={busy}
                    style={styles.actionBtn}
                  >
                    <Ionicons name="videocam" size={18} color={colors.text} />
                  </Pressable>
                  <Pressable
                    onPress={() => void onCall('audio')}
                    disabled={busy}
                    style={styles.actionBtn}
                  >
                    <Ionicons name="call" size={18} color={colors.text} />
                  </Pressable>
                </>
              ) : friendStatus?.status === 'none' ? (
                <Pressable
                  onPress={() => void onAddFriend()}
                  disabled={busy}
                  style={styles.actionBtn}
                >
                  <Ionicons name="person-add-outline" size={18} color={colors.text} />
                </Pressable>
              ) : friendStatus?.status === 'pending_out' ? (
                <View style={[styles.actionBtn, { opacity: 0.6 }]}>
                  <Text style={styles.pendingText}>{t('user.pending')}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {interests.length > 0 ? (
            <View style={{ width: '100%', gap: spacing.sm, marginTop: spacing.md }}>
              <Text style={styles.section}>{t('profile.vibes')}</Text>
              <View style={styles.chips}>
                {interests.map((label) => (
                  <View key={label} style={styles.chip}>
                    <Text style={styles.chipText}>{interestLabel(t, label)}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      )}

      <ReportUserSheet
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        userId={id}
        displayName={profile?.displayName}
        onReportedAndBlocked={() => router.back()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.title,
    fontSize: 16,
    color: colors.text,
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { fontFamily: fonts.body, color: colors.muted },
  name: {
    fontFamily: fonts.headline,
    fontSize: 24,
    color: colors.text,
    lineHeight: 30,
  },
  meta: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
  },
  bio: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: spacing.sm,
  },
  actionBtn: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    backgroundColor: '#EEEEEE',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  actionPrimary: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
  },
  actionPrimaryText: {
    fontFamily: fonts.label,
    fontSize: 14,
    color: colors.onPrimary,
  },
  pendingText: {
    fontFamily: fonts.label,
    fontSize: 12,
    color: colors.muted,
  },
  section: {
    fontFamily: fonts.title,
    fontSize: 16,
    color: colors.text,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceContainer,
  },
  chipText: {
    fontFamily: fonts.label,
    fontSize: 13,
    color: colors.text,
  },
});
