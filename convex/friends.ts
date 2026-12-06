import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import {
  areBlocked,
  getFriendship,
  getProfileByUserId,
  isAdminUser,
  orderedPair,
  requireUserId,
} from './lib';

export const sendRequest = mutation({
  args: { toUserId: v.id('users') },
  handler: async (ctx, args) => {
    const fromUserId = await requireUserId(ctx);
    if (fromUserId === args.toUserId) throw new Error('Cannot add yourself');
    if (await areBlocked(ctx, fromUserId, args.toUserId)) {
      throw new Error('Cannot add this user');
    }
    const friendship = await getFriendship(ctx, fromUserId, args.toUserId);
    if (friendship) return { status: 'already_friends' as const };

    const existing = await ctx.db
      .query('friendRequests')
      .withIndex('by_pair', (q) =>
        q.eq('fromUserId', fromUserId).eq('toUserId', args.toUserId),
      )
      .unique();
    if (existing && existing.status === 'pending') {
      return { status: 'pending' as const, requestId: existing._id };
    }

    const reverse = await ctx.db
      .query('friendRequests')
      .withIndex('by_pair', (q) =>
        q.eq('fromUserId', args.toUserId).eq('toUserId', fromUserId),
      )
      .unique();
    if (reverse && reverse.status === 'pending') {
      await ctx.db.patch(reverse._id, { status: 'accepted' });
      const conversationId = await ctx.db.insert('conversations', {
        participantIds: [fromUserId, args.toUserId],
        lastMessageAt: Date.now(),
        lastMessagePreview: 'You are now friends',
      });
      const [userAId, userBId] = orderedPair(fromUserId, args.toUserId);
      await ctx.db.insert('friendships', {
        userAId,
        userBId,
        conversationId,
      });
      return { status: 'accepted' as const, conversationId };
    }

    const requestId = await ctx.db.insert('friendRequests', {
      fromUserId,
      toUserId: args.toUserId,
      status: 'pending',
    });
    return { status: 'pending' as const, requestId };
  },
});

export const respondRequest = mutation({
  args: {
    requestId: v.id('friendRequests'),
    accept: v.boolean(),
  },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request || request.toUserId !== me) throw new Error('Request not found');
    if (request.status !== 'pending') throw new Error('Request already handled');

    if (!args.accept) {
      await ctx.db.patch(request._id, { status: 'declined' });
      return { status: 'declined' as const };
    }

    await ctx.db.patch(request._id, { status: 'accepted' });
    const conversationId = await ctx.db.insert('conversations', {
      participantIds: [request.fromUserId, request.toUserId],
      lastMessageAt: Date.now(),
      lastMessagePreview: 'You are now friends',
    });
    const [userAId, userBId] = orderedPair(request.fromUserId, request.toUserId);
    await ctx.db.insert('friendships', {
      userAId,
      userBId,
      conversationId,
    });
    return { status: 'accepted' as const, conversationId };
  },
});

export const listFriends = query({
  args: {},
  handler: async (ctx) => {
    const me = await getAuthUserId(ctx);
    if (!me) return [];
    const iAmAdmin = await isAdminUser(ctx, me);
    const asA = await ctx.db
      .query('friendships')
      .withIndex('by_userA', (q) => q.eq('userAId', me))
      .collect();
    const asB = await ctx.db
      .query('friendships')
      .withIndex('by_userB', (q) => q.eq('userBId', me))
      .collect();

    const rows = [...asA, ...asB];
    const result = [];
    for (const row of rows) {
      const friendId = row.userAId === me ? row.userBId : row.userAId;
      const profile = await getProfileByUserId(ctx, friendId);
      if (!profile) continue;
      const avatarUrl = profile.avatarStorageId
        ? await ctx.storage.getUrl(profile.avatarStorageId)
        : null;
      const conversation = await ctx.db.get(row.conversationId);
      let unreadCount = 0;
      if (
        conversation?.lastMessageAt &&
        conversation.lastMessageSenderId &&
        conversation.lastMessageSenderId !== me
      ) {
        const read = await ctx.db
          .query('conversationReads')
          .withIndex('by_user_conversation', (q) =>
            q.eq('userId', me).eq('conversationId', row.conversationId),
          )
          .unique();
        if (!read || conversation.lastMessageAt > read.lastReadAt) {
          unreadCount = 1;
        }
      }
      const isSupport = conversation?.kind === 'support';
      result.push({
        rowId: `friend:${row._id}`,
        friendshipId: row._id,
        conversationId: row.conversationId,
        friendId,
        displayName:
          isSupport && !iAmAdmin ? 'Zing Support' : profile.displayName,
        peerName: profile.displayName,
        online: profile.online,
        avatarUrl,
        lastMessagePreview: conversation?.lastMessagePreview,
        lastMessageAt: conversation?.lastMessageAt,
        unreadCount,
        isSupport,
      });
    }
    // Support threads are not friendships — merge them into the inbox.
    const allConversations = await ctx.db.query('conversations').collect();
    const seen = new Set(result.map((r) => r.conversationId));
    for (const conversation of allConversations) {
      if (conversation.kind !== 'support') continue;
      if (!conversation.participantIds.includes(me)) continue;
      if (seen.has(conversation._id)) continue;
      const peerId = conversation.participantIds.find((id) => id !== me);
      if (!peerId) continue;
      const profile = await getProfileByUserId(ctx, peerId);
      if (!profile) continue;
      const avatarUrl = profile.avatarStorageId
        ? await ctx.storage.getUrl(profile.avatarStorageId)
        : null;
      let unreadCount = 0;
      if (
        conversation.lastMessageAt &&
        conversation.lastMessageSenderId &&
        conversation.lastMessageSenderId !== me
      ) {
        const read = await ctx.db
          .query('conversationReads')
          .withIndex('by_user_conversation', (q) =>
            q.eq('userId', me).eq('conversationId', conversation._id),
          )
          .unique();
        if (!read || conversation.lastMessageAt > read.lastReadAt) {
          unreadCount = 1;
        }
      }
      result.push({
        rowId: `support:${conversation._id}`,
        friendshipId: undefined,
        conversationId: conversation._id,
        friendId: peerId,
        displayName: iAmAdmin ? profile.displayName : 'Zing Support',
        peerName: profile.displayName,
        online: profile.online,
        avatarUrl,
        lastMessagePreview: conversation.lastMessagePreview,
        lastMessageAt: conversation.lastMessageAt,
        unreadCount,
        isSupport: true,
      });
    }

    return result.sort(
      (a, b) =>
        (b.unreadCount ?? 0) - (a.unreadCount ?? 0) ||
        (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0) ||
        a.displayName.localeCompare(b.displayName),
    );
  },
});

/** Open (or create) a DM with any user so Online → chat works. */
export const openDirectChat = mutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    if (me === args.userId) throw new Error('Cannot message yourself');
    if (await areBlocked(ctx, me, args.userId)) {
      throw new Error('Cannot message this user');
    }

    const existing = await getFriendship(ctx, me, args.userId);
    if (existing) {
      return { conversationId: existing.conversationId };
    }

    const conversationId = await ctx.db.insert('conversations', {
      participantIds: [me, args.userId],
      lastMessageAt: Date.now(),
      lastMessagePreview: 'Say hi',
    });
    const [userAId, userBId] = orderedPair(me, args.userId);
    await ctx.db.insert('friendships', {
      userAId,
      userBId,
      conversationId,
    });
    return { conversationId };
  },
});

export const statusWithUser = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    if (me === args.userId) return { status: 'self' as const };

    const friendship = await getFriendship(ctx, me, args.userId);
    if (friendship) return { status: 'friends' as const };

    const outgoing = await ctx.db
      .query('friendRequests')
      .withIndex('by_pair', (q) =>
        q.eq('fromUserId', me).eq('toUserId', args.userId),
      )
      .unique();
    if (outgoing?.status === 'pending') return { status: 'pending_out' as const };

    const incoming = await ctx.db
      .query('friendRequests')
      .withIndex('by_pair', (q) =>
        q.eq('fromUserId', args.userId).eq('toUserId', me),
      )
      .unique();
    if (incoming?.status === 'pending') {
      return { status: 'pending_in' as const, requestId: incoming._id };
    }

    return { status: 'none' as const };
  },
});

export const listIncomingRequests = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUserId(ctx);
    const requests = await ctx.db
      .query('friendRequests')
      .withIndex('by_to_status', (q) => q.eq('toUserId', me).eq('status', 'pending'))
      .collect();
    const result = [];
    for (const request of requests) {
      const profile = await getProfileByUserId(ctx, request.fromUserId);
      if (!profile) continue;
      const avatarUrl = profile.avatarStorageId
        ? await ctx.storage.getUrl(profile.avatarStorageId)
        : null;
      result.push({
        requestId: request._id,
        fromUserId: request.fromUserId,
        displayName: profile.displayName,
        avatarUrl,
      });
    }
    return result;
  },
});
