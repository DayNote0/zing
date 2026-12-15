import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { internal } from './_generated/api';
import { mutation, query } from './_generated/server';
import { isRandomVideoMatchEnabled } from './appSettings';
import {
  areBlocked,
  assertNotBanned,
  coinBalance,
  genderMatches,
  getProfileByUserId,
  logPresence,
  requireUserId,
} from './lib';

/** Flat fee if any non-default filter is applied */
const FILTER_FLAT_COST = 10;

export const myQueueStatus = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { inQueue: false, activeMatch: null };
    }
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

export const filterCosts = query({
  args: {},
  handler: async () => ({
    flat: FILTER_FLAT_COST,
    gender: FILTER_FLAT_COST,
    country: FILTER_FLAT_COST,
  }),
});

export const enqueue = mutation({
  args: {
    lookingFor: v.optional(
      v.union(v.literal('any'), v.literal('male'), v.literal('female')),
    ),
    countryFilter: v.optional(v.string()),
    languageFilter: v.optional(v.string()),
    mode: v.optional(v.union(v.literal('video'), v.literal('audio'))),
  },
  handler: async (ctx, args) => {
    const userId = await assertNotBanned(ctx);
    if (!(await isRandomVideoMatchEnabled(ctx))) {
      throw new Error('Random video matching is currently disabled');
    }
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) throw new Error('Create your profile first');

    const existing = await ctx.db
      .query('matchQueue')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();
    if (existing) return { status: 'waiting' as const };

    // Prefer explicit client filter choice over profile default for billing.
    const lookingFor = args.lookingFor ?? 'any';
    const countryFilter =
      args.countryFilter && args.countryFilter !== 'ANY'
        ? args.countryFilter
        : undefined;
    const languageFilter =
      args.languageFilter && args.languageFilter !== 'ANY'
        ? args.languageFilter
        : undefined;
    const mode = args.mode ?? 'video';

    // Any active filter → flat 10 coins per search.
    const hasFilter =
      lookingFor !== 'any' || !!countryFilter || !!languageFilter;
    const cost = hasFilter ? FILTER_FLAT_COST : 0;

    let coins = coinBalance(profile);
    if (cost > 0) {
      if (coins < cost) {
        throw new Error(`Not enough coins (need ${cost})`);
      }
      coins -= cost;
      await ctx.db.patch(profile._id, { coins });
      await ctx.db.insert('coinLedger', {
        userId,
        delta: -cost,
        reason: 'match_filter',
        meta: JSON.stringify({ lookingFor, countryFilter, languageFilter }),
        createdAt: Date.now(),
      });
    } else if (profile.coins === undefined) {
      await ctx.db.patch(profile._id, { coins });
    }

    const waiting = await ctx.db.query('matchQueue').withIndex('by_joinedAt').collect();
    for (const candidate of waiting) {
      if (candidate.userId === userId) continue;
      if (await areBlocked(ctx, userId, candidate.userId)) continue;
      if (!genderMatches(lookingFor, candidate.gender)) continue;
      if (!genderMatches(candidate.lookingFor, profile.gender)) continue;

      const candidateCountry = candidate.country;
      if (countryFilter && candidateCountry && candidateCountry !== countryFilter) {
        continue;
      }
      if (candidate.countryFilter && profile.country && candidate.countryFilter !== profile.country) {
        continue;
      }

      const candidateMode = candidate.mode ?? 'video';
      if (candidateMode !== mode) continue;

      await ctx.db.delete(candidate._id);
      // Offerer = who was already waiting (more reliable on mobile).
      const callSessionId = await ctx.db.insert('callSessions', {
        kind: 'match',
        mode,
        participantIds: [userId, candidate.userId],
        initiatorId: candidate.userId,
        status: 'active',
      });
      const matchSessionId = await ctx.db.insert('matchSessions', {
        userAId: userId,
        userBId: candidate.userId,
        status: 'active',
        callSessionId,
      });

      // Notify the waiting peer (caller already sees the match in-app).
      const finder = await getProfileByUserId(ctx, userId);
      await ctx.scheduler.runAfter(0, internal.notifications.notifyUser, {
        userId: candidate.userId,
        kind: 'match' as const,
        title: 'Zing',
        body: `${finder?.displayName ?? 'Someone'} is ready — open to join`,
        data: {
          type: 'match',
          matchSessionId,
          callSessionId,
        },
      });

      return {
        status: 'matched' as const,
        matchSessionId,
        callSessionId,
        peerId: candidate.userId,
        coinsSpent: cost,
        coinsLeft: coins,
      };
    }

    await ctx.db.insert('matchQueue', {
      userId,
      gender: profile.gender,
      lookingFor,
      country: profile.country,
      countryFilter,
      mode,
      joinedAt: Date.now(),
    });
    return {
      status: 'waiting' as const,
      coinsSpent: cost,
      coinsLeft: coins,
    };
  },
});

export const leaveQueue = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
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
      const peerId = call.participantIds.find((id) => id !== userId);
      if (peerId) {
        await ctx.db.insert('signalingMessages', {
          callSessionId: call._id,
          fromUserId: userId,
          toUserId: peerId,
          type: 'hangup',
          payload: '{}',
        });
      }
    }
  },
});

/** Stop appearing in match search + go offline. Does NOT end live calls. */
export const pausePresence = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;
    const queue = await ctx.db
      .query('matchQueue')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();
    if (queue) await ctx.db.delete(queue._id);
    const profile = await getProfileByUserId(ctx, userId);
    if (profile?.online) {
      await ctx.db.patch(profile._id, {
        online: false,
        lastSeenAt: Date.now(),
      });
      await logPresence(ctx, userId, 'offline');
    }
  },
});

/** Leave queue + end any active match/call + go offline (app exit / logout). */
export const disconnectEverywhere = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;

    const queue = await ctx.db
      .query('matchQueue')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();
    if (queue) await ctx.db.delete(queue._id);

    const activeA = await ctx.db
      .query('matchSessions')
      .withIndex('by_userA_status', (q) => q.eq('userAId', userId).eq('status', 'active'))
      .collect();
    const activeB = await ctx.db
      .query('matchSessions')
      .withIndex('by_userB_status', (q) => q.eq('userBId', userId).eq('status', 'active'))
      .collect();

    for (const match of [...activeA, ...activeB]) {
      await ctx.db.patch(match._id, { status: 'ended', endedBy: userId });
      const call = await ctx.db.get(match.callSessionId);
      if (call && call.status !== 'ended') {
        await ctx.db.patch(call._id, { status: 'ended' });
        const peerId = call.participantIds.find((id) => id !== userId);
        if (peerId) {
          await ctx.db.insert('signalingMessages', {
            callSessionId: call._id,
            fromUserId: userId,
            toUserId: peerId,
            type: 'hangup',
            payload: '{}',
          });
        }
      }
    }

    const ringing = await ctx.db
      .query('callSessions')
      .withIndex('by_status', (q) => q.eq('status', 'ringing'))
      .collect();
    const activeCalls = await ctx.db
      .query('callSessions')
      .withIndex('by_status', (q) => q.eq('status', 'active'))
      .collect();
    for (const call of [...ringing, ...activeCalls]) {
      if (!call.participantIds.includes(userId)) continue;
      await ctx.db.patch(call._id, { status: 'ended' });
      const peerId = call.participantIds.find((id) => id !== userId);
      if (peerId) {
        await ctx.db.insert('signalingMessages', {
          callSessionId: call._id,
          fromUserId: userId,
          toUserId: peerId,
          type: 'hangup',
          payload: '{}',
        });
      }
    }

    const profile = await getProfileByUserId(ctx, userId);
    if (profile?.online) {
      await ctx.db.patch(profile._id, {
        online: false,
        lastSeenAt: Date.now(),
      });
      await logPresence(ctx, userId, 'offline');
    }
  },
});
