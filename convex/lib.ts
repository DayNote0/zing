import { getAuthUserId } from '@convex-dev/auth/server';
import { MutationCtx, QueryCtx } from './_generated/server';
import { Id } from './_generated/dataModel';

export async function requireUserId(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error('Not authenticated');
  }
  return userId;
}

export async function getProfileByUserId(
  ctx: QueryCtx | MutationCtx,
  userId: Id<'users'>,
) {
  return await ctx.db
    .query('profiles')
    .withIndex('by_userId', (q) => q.eq('userId', userId))
    .unique();
}

function adminEmailsFromEnv() {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function isAdminUser(
  ctx: QueryCtx | MutationCtx,
  userId: Id<'users'>,
) {
  const profile = await getProfileByUserId(ctx, userId);
  if (profile?.role === 'admin') return true;
  const user = await ctx.db.get(userId);
  const email =
    user && 'email' in user && typeof user.email === 'string'
      ? user.email.toLowerCase()
      : null;
  if (email && adminEmailsFromEnv().includes(email)) return true;
  return false;
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const userId = await requireUserId(ctx);
  if (!(await isAdminUser(ctx, userId))) {
    throw new Error('Admin only');
  }
  return userId;
}

/** Promote env-listed admins on first authenticated admin mutation. */
export async function ensureAdminRole(ctx: MutationCtx, userId: Id<'users'>) {
  const profile = await getProfileByUserId(ctx, userId);
  if (!profile || profile.role === 'admin') return profile;
  if (await isAdminUser(ctx, userId)) {
    await ctx.db.patch(profile._id, { role: 'admin' });
    return { ...profile, role: 'admin' as const };
  }
  return profile;
}

export async function getActiveBan(
  ctx: QueryCtx | MutationCtx,
  userId: Id<'users'>,
) {
  const bans = await ctx.db
    .query('bans')
    .withIndex('by_user', (q) => q.eq('userId', userId))
    .collect();
  return bans.find((b) => b.active) ?? null;
}

export async function assertNotBanned(ctx: QueryCtx | MutationCtx) {
  const userId = await requireUserId(ctx);
  const ban = await getActiveBan(ctx, userId);
  if (ban) {
    throw new Error(`Account banned: ${ban.reason}`);
  }
  return userId;
}

export async function logPresence(
  ctx: MutationCtx,
  userId: Id<'users'>,
  type: 'online' | 'offline',
) {
  await ctx.db.insert('presenceEvents', {
    userId,
    type,
    at: Date.now(),
  });
}

export function orderedPair(a: Id<'users'>, b: Id<'users'>) {
  return a < b ? ([a, b] as const) : ([b, a] as const);
}

export async function areBlocked(
  ctx: QueryCtx | MutationCtx,
  a: Id<'users'>,
  b: Id<'users'>,
) {
  const ab = await ctx.db
    .query('blocks')
    .withIndex('by_pair', (q) => q.eq('blockerId', a).eq('blockedId', b))
    .unique();
  if (ab) return true;
  const ba = await ctx.db
    .query('blocks')
    .withIndex('by_pair', (q) => q.eq('blockerId', b).eq('blockedId', a))
    .unique();
  return !!ba;
}

export async function getFriendship(
  ctx: QueryCtx | MutationCtx,
  a: Id<'users'>,
  b: Id<'users'>,
) {
  const [userAId, userBId] = orderedPair(a, b);
  return await ctx.db
    .query('friendships')
    .withIndex('by_pair', (q) => q.eq('userAId', userAId).eq('userBId', userBId))
    .unique();
}

export function genderMatches(
  lookingFor: 'any' | 'male' | 'female',
  gender: 'male' | 'female' | 'other',
) {
  if (lookingFor === 'any') return true;
  return lookingFor === gender;
}

export const STARTER_COINS = 100;

export function coinBalance(profile: { coins?: number } | null) {
  if (!profile) return 0;
  return profile.coins ?? STARTER_COINS;
}
