import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import {
  areBlocked,
  genderMatches,
  getProfileByUserId,
  requireUserId,
} from './lib';

export const myQueueStatus = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const entry = await ctx.db
      .query('matchQueue')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();
    const activeA = await ctx.db
      .query('matchSessions')
      .withIndex('by_userA_status', (q) => q.eq('userAId', userId).eq('status', 'active'))
      .unique();
    const activeB = await ctx.db
      .query('matchSessions')
      .withIndex('by_userB_status', (q) => q.eq('userBId', userId).eq('status', 'active'))
      .unique();
    const active = activeA ?? activeB;
    return {
      inQueue: !!entry,
      activeMatch: active
        ? {
            matchSessionId: active._id,
            callSessionId: active.callSessionId,
            peerId: active.userAId === userId ? active.userBId : active.userAId,
          }
        : null,
    };
  },
});

export const enqueue = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) throw new Error('Create your profile first');

    const existing = await ctx.db
      .query('matchQueue')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();
    if (existing) return { status: 'waiting' as const };

    const waiting = await ctx.db.query('matchQueue').withIndex('by_joinedAt').collect();
    for (const candidate of waiting) {
      if (candidate.userId === userId) continue;
      if (await areBlocked(ctx, userId, candidate.userId)) continue;
      if (!genderMatches(profile.lookingFor, candidate.gender)) continue;
      if (!genderMatches(candidate.lookingFor, profile.gender)) continue;

      await ctx.db.delete(candidate._id);
      const callSessionId = await ctx.db.insert('callSessions', {
        kind: 'match',
        mode: 'video',
        participantIds: [userId, candidate.userId],
        initiatorId: userId,
        status: 'active',
      });
      const matchSessionId = await ctx.db.insert('matchSessions', {
        userAId: userId,
        userBId: candidate.userId,
        status: 'active',
        callSessionId,
      });
      return {
        status: 'matched' as const,
        matchSessionId,
        callSessionId,
        peerId: candidate.userId,
      };
    }

    await ctx.db.insert('matchQueue', {
      userId,
      gender: profile.gender,
      lookingFor: profile.lookingFor,
      joinedAt: Date.now(),
    });
    return { status: 'waiting' as const };
  },
});

export const leaveQueue = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const entry = await ctx.db
      .query('matchQueue')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();
    if (entry) await ctx.db.delete(entry._id);
  },
});

export const endMatch = mutation({
  args: { matchSessionId: v.id('matchSessions') },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const match = await ctx.db.get(args.matchSessionId);
    if (!match) return;
    if (match.userAId !== userId && match.userBId !== userId) {
      throw new Error('Not in this match');
    }
    if (match.status === 'ended') return;
    await ctx.db.patch(match._id, { status: 'ended', endedBy: userId });
    const call = await ctx.db.get(match.callSessionId);
    if (call && call.status !== 'ended') {
      await ctx.db.patch(call._id, { status: 'ended' });
    }
  },
});
