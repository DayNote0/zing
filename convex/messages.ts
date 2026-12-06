import { v } from 'convex/values';
import { internal } from './_generated/api';
import { mutation, query } from './_generated/server';
import {
  areBlocked,
  getActiveBan,
  getProfileByUserId,
  isAdminUser,
  requireUserId,
} from './lib';

export const conversationPeer = query({
  args: { conversationId: v.id('conversations') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participantIds.includes(me)) {
      return null;
    }
    const peerId = conversation.participantIds.find((id) => id !== me);
    if (!peerId) return null;
    const profile = await getProfileByUserId(ctx, peerId);
    if (!profile) return null;
    const avatarUrl = profile.avatarStorageId
      ? await ctx.storage.getUrl(profile.avatarStorageId)
      : null;
    const isSupport = conversation.kind === 'support';
    const iAmAdmin = await isAdminUser(ctx, me);
    return {
      userId: peerId,
      displayName: isSupport && !iAmAdmin ? 'Zing Support' : profile.displayName,
      peerName: profile.displayName,
      avatarUrl,
      online: profile.online,
      isSupport,
    };
  },
});

export const listByConversation = query({
  args: { conversationId: v.id('conversations') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participantIds.includes(me)) {
      throw new Error('Conversation not found');
    }
    const messages = await ctx.db
      .query('messages')
      .withIndex('by_conversation', (q) => q.eq('conversationId', args.conversationId))
      .collect();
    const enriched = [];
    for (const message of messages) {
      const imageUrl = message.imageStorageId
        ? await ctx.storage.getUrl(message.imageStorageId)
        : null;
      enriched.push({ ...message, imageUrl });
    }
    return enriched;
  },
});

export const sendText = mutation({
  args: {
    conversationId: v.id('conversations'),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participantIds.includes(me)) {
      throw new Error('Conversation not found');
    }
    const isSupport = conversation.kind === 'support';
    if (!isSupport && (await getActiveBan(ctx, me))) {
      throw new Error('Account banned');
    }
    const other = conversation.participantIds.find((id) => id !== me);
    const supportOrAdmin = isSupport || (await isAdminUser(ctx, me));
    if (other && !supportOrAdmin && (await areBlocked(ctx, me, other))) {
      throw new Error('Cannot message this user');
    }
    const text = args.text.trim();
    if (!text) throw new Error('Empty message');
    const messageId = await ctx.db.insert('messages', {
      conversationId: args.conversationId,
      senderId: me,
      kind: 'text',
      text,
    });
    await ctx.db.patch(args.conversationId, {
      lastMessageAt: Date.now(),
      lastMessagePreview: text.slice(0, 80),
      lastMessageSenderId: me,
    });

    if (other) {
      const sender = await getProfileByUserId(ctx, me);
      await ctx.scheduler.runAfter(0, internal.notifications.notifyUser, {
        userId: other,
        kind: 'message' as const,
        title: sender?.displayName ?? 'Zing',
        body: text.slice(0, 120),
        data: { conversationId: args.conversationId, type: 'message' },
      });
    }

    return messageId;
  },
});

export const generateImageUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const sendImage = mutation({
  args: {
    conversationId: v.id('conversations'),
    imageStorageId: v.id('_storage'),
  },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participantIds.includes(me)) {
      throw new Error('Conversation not found');
    }
    const isSupport = conversation.kind === 'support';
    if (!isSupport && (await getActiveBan(ctx, me))) {
      throw new Error('Account banned');
    }
    const other = conversation.participantIds.find((id) => id !== me);
    const supportOrAdmin = isSupport || (await isAdminUser(ctx, me));
    if (other && !supportOrAdmin && (await areBlocked(ctx, me, other))) {
      throw new Error('Cannot message this user');
    }
    const messageId = await ctx.db.insert('messages', {
      conversationId: args.conversationId,
      senderId: me,
      kind: 'image',
      imageStorageId: args.imageStorageId,
    });
    await ctx.db.patch(args.conversationId, {
      lastMessageAt: Date.now(),
      lastMessagePreview: 'Photo',
      lastMessageSenderId: me,
    });

    if (other) {
      const sender = await getProfileByUserId(ctx, me);
      await ctx.scheduler.runAfter(0, internal.notifications.notifyUser, {
        userId: other,
        kind: 'message' as const,
        title: sender?.displayName ?? 'Zing',
        body: '📷 Photo',
        data: { conversationId: args.conversationId, type: 'message' },
      });
    }

    return messageId;
  },
});

export const markRead = mutation({
  args: { conversationId: v.id('conversations') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participantIds.includes(me)) {
      throw new Error('Conversation not found');
    }
    const existing = await ctx.db
      .query('conversationReads')
      .withIndex('by_user_conversation', (q) =>
        q.eq('userId', me).eq('conversationId', args.conversationId),
      )
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { lastReadAt: now });
    } else {
      await ctx.db.insert('conversationReads', {
        conversationId: args.conversationId,
        userId: me,
        lastReadAt: now,
      });
    }
  },
});

export const unreadTotal = query({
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
    let total = 0;
    for (const row of [...asA, ...asB]) {
      const conversation = await ctx.db.get(row.conversationId);
      if (!conversation?.lastMessageAt || !conversation.lastMessageSenderId) continue;
      if (conversation.lastMessageSenderId === me) continue;
      const read = await ctx.db
        .query('conversationReads')
        .withIndex('by_user_conversation', (q) =>
          q.eq('userId', me).eq('conversationId', row.conversationId),
        )
        .unique();
      if (!read || conversation.lastMessageAt > read.lastReadAt) {
        total += 1;
      }
    }
    return total;
  },
});
