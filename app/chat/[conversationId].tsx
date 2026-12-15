import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportUserSheet } from '@/components/ReportUserSheet';
import { Avatar } from '@/components/ui';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useT } from '@/lib/i18n';

export default function ChatScreen() {
  const t = useT();
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const id = conversationId as Id<'conversations'>;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const me = useQuery(api.profiles.me);
  const peer = useQuery(api.messages.conversationPeer, { conversationId: id });
  const messages = useQuery(api.messages.listByConversation, { conversationId: id });
  const sendText = useMutation(api.messages.sendText);
  const generateUploadUrl = useMutation(api.messages.generateImageUploadUrl);
  const sendImage = useMutation(api.messages.sendImage);
  const markRead = useMutation(api.messages.markRead);
  const startFriendCall = useMutation(api.calls.startFriendCall);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [calling, setCalling] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const onCall = async (mode: 'video' | 'audio') => {
    if (!peer?.userId || peer.isSupport || calling) return;
    setCalling(true);
    try {
      const callSessionId = await startFriendCall({
        friendUserId: peer.userId,
        mode,
      });
      router.push(`/call/${callSessionId}`);
    } catch (e: unknown) {
      Alert.alert(
        t('chat.callFailed'),
        e instanceof Error ? e.message : t('common.tryAgain'),
      );
    } finally {
      setCalling(false);
    }
  };

  useEffect(() => {
    void markRead({ conversationId: id });
  }, [id, markRead, messages?.length]);

  const onSend = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await sendText({ conversationId: id, text });
      setText('');
    } catch (e: unknown) {
      Alert.alert(
        t('chat.sendFailed'),
        e instanceof Error ? e.message : t('common.tryAgain'),
      );
    } finally {
      setSending(false);
    }
  };

  const onPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('chat.permission'), t('chat.permissionMsg'));
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (picked.canceled || !picked.assets[0]) return;
    setSending(true);
    try {
      const uploadUrl = await generateUploadUrl({});
      const asset = picked.assets[0];
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const result = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': asset.mimeType ?? 'image/jpeg' },
        body: blob,
      });
      const { storageId } = await result.json();
      await sendImage({ conversationId: id, imageStorageId: storageId });
    } catch (e: unknown) {
      Alert.alert(
        t('chat.uploadFailed'),
        e instanceof Error ? e.message : t('common.tryAgain'),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: insets.top + 4 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          style={styles.headerIdentity}
          disabled={!peer?.userId || peer.isSupport}
          onPress={() => {
            if (!peer?.userId || peer.isSupport) return;
            router.push(`/user/${peer.userId}`);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('user.title')}
        >
          <Avatar name={peer?.displayName ?? 'Chat'} uri={peer?.avatarUrl} size={40} online={peer?.online} />
          <View style={styles.headerText}>
            <Text style={styles.headerName} numberOfLines={1}>
              {peer?.displayName ?? 'Chat'}
            </Text>
            <Text style={styles.headerStatus}>
              {peer?.online ? t('chat.online') : t('chat.offline')}
            </Text>
          </View>
        </Pressable>
        {!peer?.isSupport && peer?.userId ? (
          <>
            <Pressable
              onPress={() => void onCall('audio')}
              disabled={calling}
              style={[styles.callBtn, calling && { opacity: 0.45 }]}
              hitSlop={6}
              accessibilityLabel={t('chat.voiceCall')}
            >
              <Ionicons name="call" size={18} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => void onCall('video')}
              disabled={calling}
              style={[styles.videoCallBtn, calling && { opacity: 0.45 }]}
              hitSlop={6}
              accessibilityLabel={t('chat.videoCall')}
            >
              <Ionicons name="videocam" size={18} color={colors.onPrimary} />
            </Pressable>
          </>
        ) : null}
        <Pressable
          onPress={() => setReportOpen(true)}
          style={styles.backBtn}
          hitSlop={8}
          accessibilityLabel={t('chat.report')}
        >
          <Ionicons name="flag-outline" size={20} color={colors.error} />
        </Pressable>
      </View>

      <FlatList
        data={messages ?? []}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.messages}
        renderItem={({ item }) => {
          const mine = item.senderId === me?.userId;
          return (
            <View style={[styles.bubbleRow, mine && styles.bubbleRowMine]}>
              <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                {item.kind === 'image' && item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.bubbleImage}
                  />
                ) : (
                  <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>
                    {item.text}
                  </Text>
                )}
              </View>
            </View>
          );
        }}
      />

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable onPress={onPhoto} style={styles.attachBtn}>
          <Ionicons name="image-outline" size={22} color={colors.primary} />
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('chat.placeholder')}
          placeholderTextColor={colors.muted}
          style={styles.input}
          multiline
        />
        <Pressable
          onPress={() => void onSend()}
          disabled={sending || !text.trim()}
          style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.45 }]}
        >
          <Ionicons name="send" size={18} color={colors.onPrimary} />
        </Pressable>
      </View>

      <ReportUserSheet
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        userId={peer?.userId}
        displayName={peer?.displayName}
        sessionId={String(id)}
        onReportedAndBlocked={() => router.back()}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.sm,
    backgroundColor: colors.bg,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEEEEE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoCallBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 0,
  },
  headerText: { flex: 1, minWidth: 0 },
  headerName: {
    fontFamily: fonts.title,
    fontSize: 16,
    color: colors.text,
  },
  headerStatus: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
  },
  messages: {
    padding: spacing.page,
    paddingBottom: spacing.xl,
    flexGrow: 1,
  },
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: 8,
    justifyContent: 'flex-start',
  },
  bubbleRowMine: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '80%',
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleTheirs: {
    backgroundColor: '#EEEEEE',
    borderBottomLeftRadius: 4,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleText: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
    lineHeight: 21,
  },
  bubbleTextMine: { color: colors.onPrimary },
  bubbleImage: {
    width: 200,
    height: 200,
    borderRadius: radii.md,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: spacing.page,
    paddingTop: spacing.sm,
    backgroundColor: colors.bg,
  },
  attachBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: colors.bg,
    borderRadius: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});