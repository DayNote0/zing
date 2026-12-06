import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { Id } from './_generated/dataModel';
import {
  coinBalance,
  ensureAdminRole,
  getActiveBan,
  getProfileByUserId,
  isAdminUser,
  requireAdmin,
  requireUserId,
} from './lib';

const PACK_USD: Record<string, number> = {
  pack_100: 1.99,
  pack_350: 4.99,
  pack_800: 9.99,
  pack_2000: 19.99,
};

async function userEmail(
  ctx: { db: { get: (id: Id<'users'>) => Promise<{ email?: string } | null> } },
  userId: Id<'users'>,
) {
  const user = await ctx.db.get(userId);
  return user && typeof user.email === 'string' ? user.email : null;
}

async function enrichProfile(
  ctx: {
    db: {
      get: (id: Id<'users'>) => Promise<{ email?: string } | null>;
    };
    storage: { getUrl: (id: Id<'_storage'>) => Promise<string | null> };
  },
  profile: {
    _id: Id<'profiles'>;
    userId: Id<'users'>;
    displayName: string;
    gender: 'male' | 'female' | 'other';
    birthYear: number;
    bio?: string;
    interests?: string[];
    avatarStorageId?: Id<'_storage'>;
    lookingFor: 'any' | 'male' | 'female';
    country?: string;
    coins?: number;
    online: boolean;
    lastSeenAt: number;
    role?: 'user' | 'admin';
  },
) {
  const avatarUrl = profile.avatarStorageId
    ? await ctx.storage.getUrl(profile.avatarStorageId)
    : null;
  const email = await userEmail(ctx, profile.userId);
  const ban = await getActiveBan(
    ctx as Parameters<typeof getActiveBan>[0],
    profile.userId,
  );
  return {
    profileId: profile._id,
    userId: profile.userId,
    displayName: profile.displayName,
    gender: profile.gender,
    birthYear: profile.birthYear,
    age: new Date().getFullYear() - profile.birthYear,
    bio: profile.bio ?? null,
    interests: profile.interests ?? [],
    lookingFor: profile.lookingFor,
    country: profile.country ?? null,
    coins: coinBalance(profile),
    online: profile.online,
    lastSeenAt: profile.lastSeenAt,
    role: profile.role ?? 'user',
    avatarUrl,
    email,
    banned: !!ban,
    banReason: ban?.reason ?? null,
    banId: ban?._id ?? null,
  };
}

export const amAdmin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;
    return await isAdminUser(ctx, userId);
  },
});

export const overview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const profiles = await ctx.db.query('profiles').collect();
    const online = profiles.filter((p) => p.online).length;
    const reports = await ctx.db.query('reports').collect();
    const openReports = reports.filter((r) => (r.status ?? 'open') === 'open').length;
    const activeBans = await ctx.db
      .query('bans')
      .withIndex('by_active', (q) => q.eq('active', true))
      .collect();
    const ledger = await ctx.db.query('coinLedger').collect();
    let coinsIn = 0;
    let coinsOut = 0;
    let usdIn = 0;
    for (const row of ledger) {
      if (row.delta > 0) coinsIn += row.delta;
      else coinsOut += Math.abs(row.delta);
      if (row.reason === 'purchase' && row.meta && PACK_USD[row.meta]) {
        usdIn += PACK_USD[row.meta];
      }
    }
    const activeMatches = await ctx.db
      .query('matchSessions')
      .collect()
      .then((rows) => rows.filter((r) => r.status === 'active').length);
    return {
      totalUsers: profiles.length,
      online,
      offline: profiles.length - online,
      openReports,
      totalReports: reports.length,
      activeBans: activeBans.length,
      coinsIn,
      coinsOut,
      netCoins: coinsIn - coinsOut,
      usdIn: Math.round(usdIn * 100) / 100,
      activeMatches,
    };
  },
});

export const listUsers = query({
  args: {
    filter: v.optional(
      v.union(v.literal('all'), v.literal('online'), v.literal('offline'), v.literal('banned')),
    ),
    search: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const filter = args.filter ?? 'all';
    const limit = Math.min(Math.max(args.limit ?? 100, 1), 200);
    const search = args.search?.trim().toLowerCase() ?? '';
    const profiles = await ctx.db.query('profiles').collect();
    const enriched = [];
    for (const profile of profiles) {
      const row = await enrichProfile(ctx, profile);
      if (filter === 'online' && !row.online) continue;
      if (filter === 'offline' && row.online) continue;
      if (filter === 'banned' && !row.banned) continue;
      if (search) {
        const hay = `${row.displayName} ${row.email ?? ''} ${row.country ?? ''}`.toLowerCase();
        if (!hay.includes(search)) continue;
      }
      enriched.push(row);
    }
    enriched.sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return b.lastSeenAt - a.lastSeenAt;
    });
    return enriched.slice(0, limit);
  },
});

export const userDetail = query({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const profile = await getProfileByUserId(ctx, args.userId);
    if (!profile) return null;
    const base = await enrichProfile(ctx, profile);
    const ledger = await ctx.db
      .query('coinLedger')
      .withIndex('by_user', (q) => q.eq('userId', args.userId))
      .collect();
    ledger.sort((a, b) => b.createdAt - a.createdAt);
    let paidUsd = 0;
    let coinsPurchased = 0;
    let coinsSpent = 0;
    for (const row of ledger) {
      if (row.delta > 0 && row.reason === 'purchase') {
        coinsPurchased += row.delta;
        if (row.meta && PACK_USD[row.meta]) paidUsd += PACK_USD[row.meta];
      }
      if (row.delta < 0) coinsSpent += Math.abs(row.delta);
    }
    const reportsAgainst = await ctx.db
      .query('reports')
      .withIndex('by_reported', (q) => q.eq('reportedId', args.userId))
      .collect();
    const presence = await ctx.db
      .query('presenceEvents')
      .withIndex('by_user_at', (q) => q.eq('userId', args.userId))
      .collect();
    presence.sort((a, b) => b.at - a.at);

    const matchAsA = await ctx.db
      .query('matchSessions')
      .withIndex('by_userA_status', (q) => q.eq('userAId', args.userId))
      .collect();
    const matchAsB = await ctx.db
      .query('matchSessions')
      .withIndex('by_userB_status', (q) => q.eq('userBId', args.userId))
      .collect();
    const matches = [...matchAsA, ...matchAsB]
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, 20)
      .map((m) => ({
        matchSessionId: m._id,
        status: m.status,
        peerId: m.userAId === args.userId ? m.userBId : m.userAId,
        endedBy: m.endedBy ?? null,
        createdAt: m._creationTime,
      }));

    return {
      ...base,
      paidUsd: Math.round(paidUsd * 100) / 100,
      coinsPurchased,
      coinsSpent,
      ledger: ledger.slice(0, 40).map((row) => ({
        id: row._id,
        delta: row.delta,
        reason: row.reason,
        meta: row.meta ?? null,
        createdAt: row.createdAt,
        usd:
          row.reason === 'purchase' && row.meta && PACK_USD[row.meta]
            ? PACK_USD[row.meta]
            : null,
      })),
      reportsAgainst: reportsAgainst.length,
      presence: presence.slice(0, 30).map((p) => ({
        id: p._id,
        type: p.type,
        at: p.at,
      })),
      matches,
    };
  },
});

export const listReports = query({
  args: {
    status: v.optional(
      v.union(
        v.literal('open'),
        v.literal('reviewed'),
        v.literal('dismissed'),
        v.literal('actioned'),
        v.literal('all'),
      ),
    ),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const status = args.status ?? 'open';
    const limit = Math.min(Math.max(args.limit ?? 80, 1), 200);
    const reports = await ctx.db.query('reports').collect();
    const filtered = reports
      .filter((r) => (status === 'all' ? true : (r.status ?? 'open') === status))
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, limit);

    const result = [];
    for (const report of filtered) {
      const reporter = await getProfileByUserId(ctx, report.reporterId);
      const reported = await getProfileByUserId(ctx, report.reportedId);
      const reporterAvatar = reporter?.avatarStorageId
        ? await ctx.storage.getUrl(reporter.avatarStorageId)
        : null;
      const reportedAvatar = reported?.avatarStorageId
        ? await ctx.storage.getUrl(reported.avatarStorageId)
        : null;
      result.push({
        reportId: report._id,
        reason: report.reason,
        sessionId: report.sessionId ?? null,
        status: report.status ?? 'open',
        createdAt: report._creationTime,
        adminNote: report.adminNote ?? null,
        reporter: reporter
          ? {
              userId: reporter.userId,
              displayName: reporter.displayName,
              avatarUrl: reporterAvatar,
            }
          : null,
        reported: reported
          ? {
              userId: reported.userId,
              displayName: reported.displayName,
              avatarUrl: reportedAvatar,
              online: reported.online,
            }
          : null,
      });
    }
    return result;
  },
});

export const finance = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const limit = Math.min(Math.max(args.limit ?? 60, 1), 200);
    const ledger = await ctx.db.query('coinLedger').collect();
    ledger.sort((a, b) => b.createdAt - a.createdAt);

    let coinsIn = 0;
    let coinsOut = 0;
    let usdIn = 0;
    const byUser = new Map<
      string,
      { userId: Id<'users'>; coinsIn: number; coinsOut: number; usd: number }
    >();

    for (const row of ledger) {
      if (row.delta > 0) coinsIn += row.delta;
      else coinsOut += Math.abs(row.delta);
      const usd =
        row.reason === 'purchase' && row.meta && PACK_USD[row.meta]
          ? PACK_USD[row.meta]
          : 0;
      if (usd) usdIn += usd;
      const key = row.userId;
      const cur = byUser.get(key) ?? {
        userId: row.userId,
        coinsIn: 0,
        coinsOut: 0,
        usd: 0,
      };
      if (row.delta > 0) cur.coinsIn += row.delta;
      else cur.coinsOut += Math.abs(row.delta);
      cur.usd += usd;
      byUser.set(key, cur);
    }

    const topSpenders = [...byUser.values()]
      .sort((a, b) => b.usd - a.usd || b.coinsIn - a.coinsIn)
      .slice(0, 20);

    const topEnriched = [];
    for (const row of topSpenders) {
      const profile = await getProfileByUserId(ctx, row.userId);
      topEnriched.push({
        ...row,
        usd: Math.round(row.usd * 100) / 100,
        displayName: profile?.displayName ?? 'Unknown',
        online: profile?.online ?? false,
      });
    }

    const recent = [];
    for (const row of ledger.slice(0, limit)) {
      const profile = await getProfileByUserId(ctx, row.userId);
      recent.push({
        id: row._id,
        userId: row.userId,
        displayName: profile?.displayName ?? 'Unknown',
        delta: row.delta,
        reason: row.reason,
        meta: row.meta ?? null,
        createdAt: row.createdAt,
        usd:
          row.reason === 'purchase' && row.meta && PACK_USD[row.meta]
            ? PACK_USD[row.meta]
            : null,
      });
    }

    return {
      coinsIn,
      coinsOut,
      netCoins: coinsIn - coinsOut,
      usdIn: Math.round(usdIn * 100) / 100,
      topSpenders: topEnriched,
      recent,
    };
  },
});

export const presenceFeed = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const limit = Math.min(Math.max(args.limit ?? 50, 1), 150);
    const events = await ctx.db.query('presenceEvents').withIndex('by_at').collect();
    events.sort((a, b) => b.at - a.at);
    const result = [];
    for (const event of events.slice(0, limit)) {
      const profile = await getProfileByUserId(ctx, event.userId);
      result.push({
        id: event._id,
        userId: event.userId,
        type: event.type,
        at: event.at,
        displayName: profile?.displayName ?? 'Unknown',
        online: profile?.online ?? false,
      });
    }
    return result;
  },
});

export const recentMatches = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const limit = Math.min(Math.max(args.limit ?? 40, 1), 100);
    const sessions = await ctx.db.query('matchSessions').collect();
    sessions.sort((a, b) => b._creationTime - a._creationTime);
    const result = [];
    for (const session of sessions.slice(0, limit)) {
      const a = await getProfileByUserId(ctx, session.userAId);
      const b = await getProfileByUserId(ctx, session.userBId);
      result.push({
        matchSessionId: session._id,
        status: session.status,
        createdAt: session._creationTime,
        endedBy: session.endedBy ?? null,
        userA: a
          ? { userId: a.userId, displayName: a.displayName, online: a.online }
          : null,
        userB: b
          ? { userId: b.userId, displayName: b.displayName, online: b.online }
          : null,
      });
    }
    return result;
  },
});

export const updateReportStatus = mutation({
  args: {
    reportId: v.id('reports'),
    status: v.union(
      v.literal('open'),
      v.literal('reviewed'),
      v.literal('dismissed'),
      v.literal('actioned'),
    ),
    adminNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const adminId = await requireAdmin(ctx);
    await ensureAdminRole(ctx, adminId);
    const report = await ctx.db.get(args.reportId);
    if (!report) throw new Error('Report not found');
    await ctx.db.patch(args.reportId, {
      status: args.status,
      reviewedBy: adminId,
      reviewedAt: Date.now(),
      adminNote: args.adminNote?.trim() || report.adminNote,
    });
    return { ok: true as const };
  },
});

export const banUser = mutation({
  args: {
    userId: v.id('users'),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const adminId = await requireAdmin(ctx);
    await ensureAdminRole(ctx, adminId);
    if (adminId === args.userId) throw new Error('Cannot ban yourself');
    if (await isAdminUser(ctx, args.userId)) {
      throw new Error('Cannot ban another admin');
    }
    const reason = args.reason.trim();
    if (!reason) throw new Error('Ban reason required');

    const existing = await getActiveBan(ctx, args.userId);
    if (existing) {
      await ctx.db.patch(existing._id, { reason, bannedBy: adminId });
    } else {
      await ctx.db.insert('bans', {
        userId: args.userId,
        bannedBy: adminId,
        reason,
        createdAt: Date.now(),
        active: true,
      });
    }

    const profile = await getProfileByUserId(ctx, args.userId);
    if (profile) {
      await ctx.db.patch(profile._id, { online: false, lastSeenAt: Date.now() });
    }

    const queue = await ctx.db
      .query('matchQueue')
      .withIndex('by_userId', (q) => q.eq('userId', args.userId))
      .unique();
    if (queue) await ctx.db.delete(queue._id);

    return { ok: true as const };
  },
});

export const unbanUser = mutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const adminId = await requireAdmin(ctx);
    await ensureAdminRole(ctx, adminId);
    const bans = await ctx.db
      .query('bans')
      .withIndex('by_user', (q) => q.eq('userId', args.userId))
      .collect();
    const now = Date.now();
    for (const ban of bans) {
      if (ban.active) {
        await ctx.db.patch(ban._id, {
          active: false,
          liftedAt: now,
          liftedBy: adminId,
        });
      }
    }
    return { ok: true as const };
  },
});

export const openSupportChat = mutation({
  args: {
    userId: v.id('users'),
    initialMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const adminId = await requireAdmin(ctx);
    await ensureAdminRole(ctx, adminId);
    if (adminId === args.userId) throw new Error('Cannot message yourself');

    const conversations = await ctx.db.query('conversations').collect();
    let conversationId: Id<'conversations'> | null = null;
    for (const c of conversations) {
      if (c.kind !== 'support') continue;
      if (
        c.participantIds.includes(adminId) &&
        c.participantIds.includes(args.userId)
      ) {
        conversationId = c._id;
        break;
      }
    }

    const now = Date.now();
    if (!conversationId) {
      // Always a dedicated support thread — never overwrite a friend DM.
      conversationId = await ctx.db.insert('conversations', {
        participantIds: [adminId, args.userId],
        lastMessageAt: now,
        lastMessagePreview: 'Zing Support',
        kind: 'support',
      });
    }

    const text = args.initialMessage?.trim();
    if (text) {
      await ctx.db.insert('messages', {
        conversationId,
        senderId: adminId,
        kind: 'text',
        text,
      });
      await ctx.db.patch(conversationId, {
        lastMessageAt: now,
        lastMessagePreview: text.slice(0, 80),
        lastMessageSenderId: adminId,
      });
    }

    return { conversationId };
  },
});

export const sendSupportMessage = mutation({
  args: {
    conversationId: v.id('conversations'),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const adminId = await requireAdmin(ctx);
    await ensureAdminRole(ctx, adminId);
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || !conversation.participantIds.includes(adminId)) {
      throw new Error('Conversation not found');
    }
    const text = args.text.trim();
    if (!text) throw new Error('Empty message');
    const messageId = await ctx.db.insert('messages', {
      conversationId: args.conversationId,
      senderId: adminId,
      kind: 'text',
      text,
    });
    await ctx.db.patch(args.conversationId, {
      lastMessageAt: Date.now(),
      lastMessagePreview: text.slice(0, 80),
      lastMessageSenderId: adminId,
      kind: conversation.kind ?? 'support',
    });
    return messageId;
  },
});

export const grantAdminSelf = mutation({
  args: { secret: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const expected = process.env.ADMIN_BOOTSTRAP_SECRET;
    if (!expected || args.secret !== expected) {
      throw new Error('Invalid admin secret');
    }
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) throw new Error('Create your profile first');
    await ctx.db.patch(profile._id, { role: 'admin' });
    return { ok: true as const };
  },
});
