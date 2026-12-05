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
