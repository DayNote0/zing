import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { coinBalance, getProfileByUserId, requireUserId, STARTER_COINS } from './lib';

const PACKS: Record<string, number> = {
  pack_100: 100,
  pack_350: 350,
  pack_800: 800,
  pack_2000: 2000,
};

export const myBalance = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const profile = await getProfileByUserId(ctx, userId);
    return { coins: coinBalance(profile), starter: STARTER_COINS };
  },
});

export const catalog = query({
  args: {},
  handler: async () => {
    return Object.entries(PACKS).map(([id, coins]) => ({ id, coins }));
  },
});

/** Demo purchase — grants coins immediately (no real IAP yet). */
export const purchasePack = mutation({
  args: { packId: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const amount = PACKS[args.packId];
    if (!amount) throw new Error('Unknown pack');

    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) throw new Error('Create your profile first');

    const next = coinBalance(profile) + amount;
    await ctx.db.patch(profile._id, { coins: next });
    await ctx.db.insert('coinLedger', {
      userId,
      delta: amount,
      reason: 'purchase',
      meta: args.packId,
      createdAt: Date.now(),
    });
    return { coins: next, granted: amount };
  },
});

export const ensureStarterCoins = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { coins: 0 };
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) return { coins: 0 };
    if (profile.coins === undefined) {
      await ctx.db.patch(profile._id, { coins: STARTER_COINS });
      return { coins: STARTER_COINS };
    }
    return { coins: profile.coins };
  },
});
