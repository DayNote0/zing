import { useMutation, useQuery } from 'convex/react';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { colors, radii, spacing } from '@/constants/theme';

export default function ChatScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const id = conversationId as Id<'conversations'>;
  const me = useQuery(api.profiles.me);
  const messages = useQuery(api.messages.listByConversation, { conversationId: id });
  const sendText = useMutation(api.messages.sendText);
  const generateUploadUrl = useMutation(api.messages.generateImageUploadUrl);
  const sendImage = useMutation(api.messages.sendImage);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const onSend = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await sendText({ conversationId: id, text });
      setText('');
    } catch (e: any) {
      Alert.alert('Send failed', e?.message ?? 'Try again');
    } finally {
      setSending(false);
    }
  };

  const onPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo access to send images.');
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
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? 'Try again');
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <FlatList
        data={messages ?? []}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.lg }}
        renderItem={({ item }) => {
          const mine = item.senderId === me?.userId;
          return (
            <View
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                backgroundColor: mine ? colors.accentDim : colors.surface,
                borderRadius: radii.md,
                padding: 12,
                marginBottom: 8,
                maxWidth: '80%',
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              {item.kind === 'image' && item.imageUrl ? (
                <Image
                  source={{ uri: item.imageUrl }}
                  style={{ width: 180, height: 180, borderRadius: 12 }}
                />
              ) : (
                <Text style={{ color: colors.text, fontSize: 16 }}>{item.text}</Text>
              )}
            </View>
          );
        }}
      />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          padding: spacing.md,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          gap: 8,
        }}
      >
        <Pressable onPress={onPhoto} style={{ padding: 8 }}>
          <Text style={{ color: colors.accent, fontWeight: '700' }}>Photo</Text>
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Message"
          placeholderTextColor={colors.muted}
          style={{
            flex: 1,
            backgroundColor: colors.surface,
            borderRadius: radii.pill,
            paddingHorizontal: 16,
            paddingVertical: 12,
            color: colors.text,
          }}
        />
        <Pressable onPress={onSend} disabled={sending} style={{ padding: 8 }}>
          <Text style={{ color: colors.accent, fontWeight: '700' }}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
