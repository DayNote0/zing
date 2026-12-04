import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import {
  areBlocked,
  getFriendship,
  getProfileByUserId,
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
    const me = await requireUserId(ctx);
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
      result.push({
        friendshipId: row._id,
        conversationId: row.conversationId,
        friendId,
        displayName: profile.displayName,
        online: profile.online,
        avatarUrl,
      });
    }
    return result.sort((a, b) => a.displayName.localeCompare(b.displayName));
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
