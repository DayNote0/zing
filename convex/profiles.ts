import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import {
  areBlocked,
  getActiveBan,
  getProfileByUserId,
  isAdminUser,
  logPresence,
  requireUserId,
} from './lib';

function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const profile = await getProfileByUserId(ctx, userId);
    const ban = await getActiveBan(ctx, userId);
    const isAdmin = await isAdminUser(ctx, userId);
    if (!profile) {
      return {
        userId,
        profile: null,
        avatarUrl: null,
        coins: 0,
        isAdmin,
        banned: !!ban,
        banReason: ban?.reason ?? null,
      };
    }
    const avatarUrl = profile.avatarStorageId
      ? await ctx.storage.getUrl(profile.avatarStorageId)
      : null;
    return {
      userId,
      profile,
      avatarUrl,
      coins: profile.coins ?? 100,
      isAdmin,
      banned: !!ban,
      banReason: ban?.reason ?? null,
    };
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
    interests: v.optional(v.array(v.string())),
    lookingFor: v.union(v.literal('any'), v.literal('male'), v.literal('female')),
    country: v.optional(v.string()),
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
        interests: args.interests ?? existing.interests,
        lookingFor: args.lookingFor,
        country: args.country ?? existing.country,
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
      interests: args.interests,
      lookingFor: args.lookingFor,
      country: args.country ?? 'TR',
      coins: 100,
      avatarStorageId: args.avatarStorageId,
      online: true,
      lastSeenAt: now,
    });
  },
});

export const liveOnlineCount = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return 0;
    const online = await ctx.db
      .query('profiles')
      .withIndex('by_online', (q) => q.eq('online', true))
      .collect();
    return online.length;
  },
});

/** Up to 50 online users, reshuffled by seed (bump on tab focus). */
export const listOnline = query({
  args: {
    seed: v.number(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const me = await getAuthUserId(ctx);
    if (!me) return [];
    const limit = Math.min(Math.max(args.limit ?? 50, 1), 50);
    const online = await ctx.db
      .query('profiles')
      .withIndex('by_online', (q) => q.eq('online', true))
      .collect();

    const candidates = [];
    for (const profile of online) {
      if (profile.userId === me) continue;
      if (await areBlocked(ctx, me, profile.userId)) continue;
      candidates.push(profile);
    }

    const shuffled = shuffleWithSeed(candidates, args.seed).slice(0, limit);
    const result = [];
    for (const profile of shuffled) {
      const avatarUrl = profile.avatarStorageId
        ? await ctx.storage.getUrl(profile.avatarStorageId)
        : null;
      result.push({
        userId: profile.userId,
        displayName: profile.displayName,
        gender: profile.gender,
        country: profile.country,
        interests: profile.interests ?? [],
        avatarUrl,
        lastSeenAt: profile.lastSeenAt,
        online: true as const,
      });
    }
    return result;
  },
});

/**
 * Non-anonymous people directory for App Store safe mode.
 * Online users first, then recently active profiles.
 */
export const listDiscover = query({
  args: {
    seed: v.number(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const me = await getAuthUserId(ctx);
    if (!me) return [];
    const limit = Math.min(Math.max(args.limit ?? 50, 1), 80);
    const all = await ctx.db.query('profiles').collect();

    const candidates = [];
    for (const profile of all) {
      if (profile.userId === me) continue;
      if (await areBlocked(ctx, me, profile.userId)) continue;
      candidates.push(profile);
    }

    candidates.sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return b.lastSeenAt - a.lastSeenAt;
    });

    // Light shuffle within online / offline buckets so the list isn't static.
    const online = shuffleWithSeed(
      candidates.filter((p) => p.online),
      args.seed,
    );
    const offline = shuffleWithSeed(
      candidates.filter((p) => !p.online),
      args.seed + 1,
    );
    const ordered = [...online, ...offline].slice(0, limit);

    const result = [];
    for (const profile of ordered) {
      const avatarUrl = profile.avatarStorageId
        ? await ctx.storage.getUrl(profile.avatarStorageId)
        : null;
      result.push({
        userId: profile.userId,
        displayName: profile.displayName,
        gender: profile.gender,
        country: profile.country,
        interests: profile.interests ?? [],
        avatarUrl,
        lastSeenAt: profile.lastSeenAt,
        online: profile.online,
      });
    }
    return result;
  },
});

export const setOnline = mutation({
  args: { online: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const ban = await getActiveBan(ctx, userId);
    if (ban && args.online) {
      const profile = await getProfileByUserId(ctx, userId);
      if (profile?.online) {
        await ctx.db.patch(profile._id, { online: false, lastSeenAt: Date.now() });
        await logPresence(ctx, userId, 'offline');
      }
      return;
    }
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) return;
    if (profile.online === args.online) {
      await ctx.db.patch(profile._id, { lastSeenAt: Date.now() });
      return;
    }
    await ctx.db.patch(profile._id, {
      online: args.online,
      lastSeenAt: Date.now(),
    });
    await logPresence(ctx, userId, args.online ? 'online' : 'offline');
  },
});

export const generateAvatarUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const reportUser = mutation({
  args: {
    userId: v.id('users'),
    reason: v.string(),
    sessionId: v.optional(v.string()),
    alsoBlock: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    if (me === args.userId) throw new Error('Cannot report yourself');
    const reason = args.reason.trim();
    if (!reason) throw new Error('Pick a reason');

    await ctx.db.insert('reports', {
      reporterId: me,
      reportedId: args.userId,
      reason,
      sessionId: args.sessionId,
      status: 'open',
    });

    if (args.alsoBlock) {
      const existing = await ctx.db
        .query('blocks')
        .withIndex('by_pair', (q) => q.eq('blockerId', me).eq('blockedId', args.userId))
        .unique();
      if (!existing) {
        await ctx.db.insert('blocks', { blockerId: me, blockedId: args.userId });
      }
    }

    return { ok: true as const };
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
        status: 'open',
      });
    }
  },
});
