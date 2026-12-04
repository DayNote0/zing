import { useMutation, useQuery } from 'convex/react';
import { useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { Avatar, Button, Screen, Subtitle, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

export default function FriendsScreen() {
  const friends = useQuery(api.friends.listFriends);
  const requests = useQuery(api.friends.listIncomingRequests);
  const incomingCalls = useQuery(api.calls.incomingFriendCalls);
  const respond = useMutation(api.friends.respondRequest);
  const startCall = useMutation(api.calls.startFriendCall);
  const acceptCall = useMutation(api.calls.acceptCall);
  const router = useRouter();

  const onCall = async (friendUserId: Id<'users'>, mode: 'video' | 'audio') => {
    try {
      const callSessionId = await startCall({ friendUserId, mode });
      router.push(`/call/${callSessionId}`);
    } catch (e: any) {
      Alert.alert('Call failed', e?.message ?? 'Try again');
    }
  };

  return (
    <Screen style={{ paddingTop: spacing.md }}>
      <Title>Friends</Title>
      <Subtitle>Message, send photos, and start voice or video calls.</Subtitle>

      {(incomingCalls?.length ?? 0) > 0 && (
        <View style={{ marginBottom: spacing.md }}>
          {incomingCalls!.map((call) => (
            <View
              key={call._id}
              style={{
                backgroundColor: colors.matchDim,
                borderRadius: 16,
                padding: 16,
                marginBottom: 8,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>
                Incoming {call.mode} call
              </Text>
              <Button
                title="Accept"
                variant="match"
                onPress={async () => {
                  await acceptCall({ callSessionId: call._id });
                  router.push(`/call/${call._id}`);
                }}
              />
            </View>
          ))}
        </View>
      )}

      {(requests?.length ?? 0) > 0 && (
        <View style={{ marginBottom: spacing.lg }}>
          <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>Requests</Text>
          {requests!.map((r) => (
            <View
              key={r.requestId}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 12,
                gap: 12,
              }}
            >
              <Avatar name={r.displayName} uri={r.avatarUrl} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{r.displayName}</Text>
              </View>
              <Pressable
                onPress={() => respond({ requestId: r.requestId, accept: true })}
                style={{ padding: 8 }}
              >
                <Text style={{ color: colors.accent, fontWeight: '700' }}>Accept</Text>
              </Pressable>
              <Pressable
                onPress={() => respond({ requestId: r.requestId, accept: false })}
                style={{ padding: 8 }}
              >
                <Text style={{ color: colors.danger, fontWeight: '700' }}>Decline</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <FlatList
        data={friends ?? []}
        keyExtractor={(item) => item.friendshipId}
        ListEmptyComponent={
          <Text style={{ color: colors.muted, marginTop: 24 }}>
            No friends yet. Add someone after a match.
          </Text>
        }
        renderItem={({ item }) => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              gap: 12,
            }}
          >
            <Avatar name={item.displayName} uri={item.avatarUrl} />
            <Pressable
              style={{ flex: 1 }}
              onPress={() => router.push(`/chat/${item.conversationId}`)}
            >
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 16 }}>
                {item.displayName}
              </Text>
              <Text style={{ color: item.online ? colors.online : colors.muted, fontSize: 13 }}>
                {item.online ? 'Online' : 'Offline'}
              </Text>
            </Pressable>
            <Pressable onPress={() => onCall(item.friendId, 'audio')} style={{ padding: 8 }}>
              <Text style={{ color: colors.accent }}>Audio</Text>
            </Pressable>
            <Pressable onPress={() => onCall(item.friendId, 'video')} style={{ padding: 8 }}>
              <Text style={{ color: colors.match }}>Video</Text>
            </Pressable>
          </View>
        )}
      />
    </Screen>
  );
}
