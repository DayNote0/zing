import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { getProfileByUserId, requireUserId } from './lib';

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) return { userId, profile: null, avatarUrl: null };
    const avatarUrl = profile.avatarStorageId
      ? await ctx.storage.getUrl(profile.avatarStorageId)
      : null;
    return { userId, profile, avatarUrl };
  },
});

export const getByUserId = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    await requireUserId(ctx);
    const profile = await getProfileByUserId(ctx, args.userId);
    if (!profile) return null;
    const avatarUrl = profile.avatarStorageId
      ? await ctx.storage.getUrl(profile.avatarStorageId)
      : null;
    return { ...profile, avatarUrl };
  },
});

export const upsert = mutation({
  args: {
    displayName: v.string(),
    gender: v.union(v.literal('male'), v.literal('female'), v.literal('other')),
    birthYear: v.number(),
    bio: v.optional(v.string()),
    lookingFor: v.union(v.literal('any'), v.literal('male'), v.literal('female')),
    avatarStorageId: v.optional(v.id('_storage')),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const existing = await getProfileByUserId(ctx, userId);
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        displayName: args.displayName.trim(),
        gender: args.gender,
        birthYear: args.birthYear,
        bio: args.bio?.trim(),
        lookingFor: args.lookingFor,
        avatarStorageId: args.avatarStorageId ?? existing.avatarStorageId,
        online: true,
        lastSeenAt: now,
      });
      return existing._id;
    }
    return await ctx.db.insert('profiles', {
      userId,
      displayName: args.displayName.trim(),
      gender: args.gender,
      birthYear: args.birthYear,
      bio: args.bio?.trim(),
      lookingFor: args.lookingFor,
      avatarStorageId: args.avatarStorageId,
      online: true,
      lastSeenAt: now,
    });
  },
});

export const setOnline = mutation({
  args: { online: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) return;
    await ctx.db.patch(profile._id, {
      online: args.online,
      lastSeenAt: Date.now(),
    });
  },
});

export const generateAvatarUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const blockUser = mutation({
  args: { userId: v.id('users'), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    if (me === args.userId) throw new Error('Cannot block yourself');
    const existing = await ctx.db
      .query('blocks')
      .withIndex('by_pair', (q) => q.eq('blockerId', me).eq('blockedId', args.userId))
      .unique();
    if (!existing) {
      await ctx.db.insert('blocks', { blockerId: me, blockedId: args.userId });
    }
    if (args.reason) {
      await ctx.db.insert('reports', {
        reporterId: me,
        reportedId: args.userId,
        reason: args.reason,
      });
    }
  },
});
