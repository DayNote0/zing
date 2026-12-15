import { v } from 'convex/values';
import { httpAction } from './_generated/server';
import { internal } from './_generated/api';
import { internalMutation, internalQuery } from './_generated/server';
import { Id } from './_generated/dataModel';
import {
  coinBalance,
  getActiveBan,
  getProfileByUserId,
  isAdminUser,
} from './lib';
import { isRandomVideoMatchEnabled } from './appSettings';

const PACK_USD: Record<string, number> = {
  pack_100: 1.99,
  pack_350: 4.99,
  pack_800: 9.99,
  pack_2000: 19.99,
};

function websiteCreds() {
  const email = (
    process.env.WEBSITE_ADMIN_EMAIL ??
    process.env.ADMIN_EMAILS?.split(',')[0] ??
    'admin@zing.app'
  )
    .trim()
    .toLowerCase();
  const password =
    process.env.WEBSITE_ADMIN_PASSWORD ??
    process.env.ADMIN_BOOTSTRAP_SECRET ??
    '';
  return { email, password };
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    },
  });
}

function unauthorized(msg = 'Unauthorized') {
  return json({ error: msg }, 401);
}

async function readBody(req: Request) {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function checkLogin(email: string, password: string) {
  const creds = websiteCreds();
  if (!creds.password) {
    return { ok: false as const, error: 'WEBSITE_ADMIN_PASSWORD / ADMIN_BOOTSTRAP_SECRET not set' };
  }
  if (email.trim().toLowerCase() !== creds.email) {
    return { ok: false as const, error: 'Invalid email or password' };
  }
  if (password !== creds.password) {
    return { ok: false as const, error: 'Invalid email or password' };
  }
  return { ok: true as const };
}

async function resolveActor(ctx: {
  db: {
    query: (table: 'profiles') => {
      collect: () => Promise<Array<{ userId: Id<'users'>; role?: 'user' | 'admin' }>>;
    };
    get: (id: Id<'users'>) => Promise<{ email?: string } | null>;
  };
}): Promise<Id<'users'> | null> {
  const profiles = await ctx.db.query('profiles').collect();
  const adminProfile = profiles.find((p) => p.role === 'admin');
  if (adminProfile) return adminProfile.userId;

  const emails = new Set(
    (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  emails.add(websiteCreds().email);

  for (const profile of profiles) {
    const user = await ctx.db.get(profile.userId);
    const email =
      user && typeof user.email === 'string' ? user.email.toLowerCase() : null;
    if (email && emails.has(email)) return profile.userId;
  }
  return null;
}

export const loginCheck = internalQuery({
  args: { email: v.string(), password: v.string() },
  handler: async (_ctx, args) => checkLogin(args.email, args.password),
});

export const dashboard = internalQuery({
  args: {},
  handler: async (ctx) => {
    const profiles = await ctx.db.query('profiles').collect();
    const online = profiles.filter((p) => p.online).length;
    const reports = await ctx.db.query('reports').collect();
    const openReports = reports.filter((r) => (r.status ?? 'open') === 'open').length;
    const activeBans = await ctx.db
      .query('bans')
      .withIndex('by_active', (q) => q.eq('active', true))
      .collect();
    const randomVideoMatchEnabled = await isRandomVideoMatchEnabled(ctx);
    return {
      totalUsers: profiles.length,
      online,
      offline: profiles.length - online,
      openReports,
      totalReports: reports.length,
      activeBans: activeBans.length,
      randomVideoMatchEnabled,
    };
  },
});

export const listUsers = internalQuery({
  args: {
    search: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = Math.min(Math.max(args.limit ?? 100, 1), 200);
    const search = args.search?.trim().toLowerCase() ?? '';
    const profiles = await ctx.db.query('profiles').collect();
    const rows = [];
    for (const profile of profiles) {
      const user = await ctx.db.get(profile.userId);
      const email =
        user && typeof user.email === 'string' ? user.email : null;
      const ban = await getActiveBan(ctx, profile.userId);
      const avatarUrl = profile.avatarStorageId
        ? await ctx.storage.getUrl(profile.avatarStorageId)
        : null;
      const row = {
        userId: profile.userId,
        displayName: profile.displayName,
        country: profile.country ?? null,
        coins: coinBalance(profile),
        online: profile.online,
        banned: !!ban,
        banReason: ban?.reason ?? null,
        role: profile.role ?? 'user',
        email,
        avatarUrl,
        lastSeenAt: profile.lastSeenAt,
      };
      if (search) {
        const hay = `${row.displayName} ${row.email ?? ''} ${row.country ?? ''}`.toLowerCase();
        if (!hay.includes(search)) continue;
      }
      rows.push(row);
    }
    rows.sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return b.lastSeenAt - a.lastSeenAt;
    });
    return rows.slice(0, limit);
  },
});

export const listReports = internalQuery({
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
    const status = args.status ?? 'open';
    const limit = Math.min(Math.max(args.limit ?? 80, 1), 200);
    const reports = await ctx.db.query('reports').collect();
    const filtered = reports
      .filter((r) => (status === 'all' ? true : (r.status ?? 'open') === status))
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, limit);

    const result = [];
    for (const report of filtered) {
      const reported = await getProfileByUserId(ctx, report.reportedId);
      result.push({
        reportId: report._id,
        reason: report.reason,
        status: report.status ?? 'open',
        createdAt: report._creationTime,
        target: reported?.displayName ?? 'Unknown',
        reportedUserId: report.reportedId,
      });
    }
    return result;
  },
});

export const banUser = internalMutation({
  args: {
    userId: v.id('users'),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    const actorId = await resolveActor(ctx);
    if (!actorId) throw new Error('No admin actor in Convex. Unlock admin in the app first.');
    if (await isAdminUser(ctx, args.userId)) {
      throw new Error('Cannot ban an admin');
    }
    const reason = args.reason.trim() || 'Banned from website admin';
    const existing = await getActiveBan(ctx, args.userId);
    if (existing) {
      await ctx.db.patch(existing._id, { reason, bannedBy: actorId });
    } else {
      await ctx.db.insert('bans', {
        userId: args.userId,
        bannedBy: actorId,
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

export const unbanUser = internalMutation({
  args: { userId: v.id('users') },
  handler: async (ctx, args) => {
    const actorId = await resolveActor(ctx);
    if (!actorId) throw new Error('No admin actor in Convex. Unlock admin in the app first.');
    const bans = await ctx.db
      .query('bans')
      .withIndex('by_user', (q) => q.eq('userId', args.userId))
      .collect();
    for (const ban of bans) {
      if (ban.active) {
        await ctx.db.patch(ban._id, {
          active: false,
          liftedAt: Date.now(),
          liftedBy: actorId,
        });
      }
    }
    return { ok: true as const };
  },
});

export const updateReportStatus = internalMutation({
  args: {
    reportId: v.id('reports'),
    status: v.union(
      v.literal('open'),
      v.literal('reviewed'),
      v.literal('dismissed'),
      v.literal('actioned'),
    ),
  },
  handler: async (ctx, args) => {
    const actorId = await resolveActor(ctx);
    const report = await ctx.db.get(args.reportId);
    if (!report) throw new Error('Report not found');
    await ctx.db.patch(args.reportId, {
      status: args.status,
      reviewedBy: actorId ?? undefined,
      reviewedAt: Date.now(),
    });
    return { ok: true as const };
  },
});

export const setRandomVideo = internalMutation({
  args: { enabled: v.boolean() },
  handler: async (ctx, args) => {
    const actorId = await resolveActor(ctx);
    const existing = await ctx.db
      .query('appSettings')
      .withIndex('by_key', (q) => q.eq('key', 'global'))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        randomVideoMatchEnabled: args.enabled,
        updatedAt: now,
        ...(actorId ? { updatedBy: actorId } : {}),
      });
    } else {
      await ctx.db.insert('appSettings', {
        key: 'global',
        randomVideoMatchEnabled: args.enabled,
        updatedAt: now,
        ...(actorId ? { updatedBy: actorId } : {}),
      });
    }
    return { randomVideoMatchEnabled: args.enabled };
  },
});

async function requireWebsiteAuth(req: Request, body: Record<string, unknown>) {
  const email =
    (typeof body.email === 'string' && body.email) ||
    req.headers.get('x-admin-email') ||
    '';
  const password =
    (typeof body.password === 'string' && body.password) ||
    req.headers.get('x-admin-password') ||
    (req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '');
  return checkLogin(email, password);
}

export const httpLogin = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const result = await ctx.runQuery(internal.websiteAdmin.loginCheck, {
    email: String(body.email ?? ''),
    password: String(body.password ?? ''),
  });
  if (!result.ok) return unauthorized(result.error);
  return json({ ok: true, email: websiteCreds().email });
});

export const httpDashboard = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const auth = await requireWebsiteAuth(req, body);
  if (!auth.ok) return unauthorized(auth.error);
  const data = await ctx.runQuery(internal.websiteAdmin.dashboard, {});
  return json(data);
});

export const httpListUsers = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const auth = await requireWebsiteAuth(req, body);
  if (!auth.ok) return unauthorized(auth.error);
  const data = await ctx.runQuery(internal.websiteAdmin.listUsers, {
    search: typeof body.search === 'string' ? body.search : undefined,
    limit: typeof body.limit === 'number' ? body.limit : undefined,
  });
  return json({ users: data });
});

export const httpListReports = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const auth = await requireWebsiteAuth(req, body);
  if (!auth.ok) return unauthorized(auth.error);
  const data = await ctx.runQuery(internal.websiteAdmin.listReports, {
    status:
      body.status === 'all' ||
      body.status === 'open' ||
      body.status === 'reviewed' ||
      body.status === 'dismissed' ||
      body.status === 'actioned'
        ? body.status
        : 'open',
    limit: typeof body.limit === 'number' ? body.limit : undefined,
  });
  return json({ reports: data });
});

export const httpBanUser = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const auth = await requireWebsiteAuth(req, body);
  if (!auth.ok) return unauthorized(auth.error);
  try {
    const data = await ctx.runMutation(internal.websiteAdmin.banUser, {
      userId: body.userId as Id<'users'>,
      reason: String(body.reason ?? 'Banned from website admin'),
    });
    return json(data);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Ban failed' }, 400);
  }
});

export const httpUnbanUser = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const auth = await requireWebsiteAuth(req, body);
  if (!auth.ok) return unauthorized(auth.error);
  try {
    const data = await ctx.runMutation(internal.websiteAdmin.unbanUser, {
      userId: body.userId as Id<'users'>,
    });
    return json(data);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unban failed' }, 400);
  }
});

export const httpResolveReport = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const auth = await requireWebsiteAuth(req, body);
  if (!auth.ok) return unauthorized(auth.error);
  try {
    const data = await ctx.runMutation(internal.websiteAdmin.updateReportStatus, {
      reportId: body.reportId as Id<'reports'>,
      status:
        body.status === 'dismissed' || body.status === 'actioned' || body.status === 'reviewed'
          ? body.status
          : 'reviewed',
    });
    return json(data);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Update failed' }, 400);
  }
});

export const httpSetRandomVideo = httpAction(async (ctx, req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });
  const body = await readBody(req);
  const auth = await requireWebsiteAuth(req, body);
  if (!auth.ok) return unauthorized(auth.error);
  try {
    const data = await ctx.runMutation(internal.websiteAdmin.setRandomVideo, {
      enabled: !!body.enabled,
    });
    return json(data);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Toggle failed' }, 400);
  }
});
