import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { areBlocked, requireUserId } from './lib';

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
    const other = conversation.participantIds.find((id) => id !== me);
    if (other && (await areBlocked(ctx, me, other))) {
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
    });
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
    const other = conversation.participantIds.find((id) => id !== me);
    if (other && (await areBlocked(ctx, me, other))) {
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
    });
    return messageId;
  },
});
