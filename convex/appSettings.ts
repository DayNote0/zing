import { v } from 'convex/values';
import { mutation, query, MutationCtx, QueryCtx } from './_generated/server';
import { requireAdmin } from './lib';

/** App Store default: random video match OFF (safe browse + messaging home). */
const DEFAULT_RANDOM_VIDEO = false;

async function readGlobal(ctx: QueryCtx | MutationCtx) {
  return await ctx.db
    .query('appSettings')
    .withIndex('by_key', (q) => q.eq('key', 'global'))
    .unique();
}

export async function isRandomVideoMatchEnabled(
  ctx: QueryCtx | MutationCtx,
): Promise<boolean> {
  const row = await readGlobal(ctx);
  return row?.randomVideoMatchEnabled ?? DEFAULT_RANDOM_VIDEO;
}

/** Public client settings — any signed-in user. */
export const clientSettings = query({
  args: {},
  handler: async (ctx) => {
    const row = await readGlobal(ctx);
    return {
      randomVideoMatchEnabled: row?.randomVideoMatchEnabled ?? DEFAULT_RANDOM_VIDEO,
    };
  },
});

/** Admin-only toggle. When true, original random video UI/logic is restored. */
export const setRandomVideoMatchEnabled = mutation({
  args: { enabled: v.boolean() },
  handler: async (ctx, args) => {
    const adminId = await requireAdmin(ctx);
    const existing = await ctx.db
      .query('appSettings')
      .withIndex('by_key', (q) => q.eq('key', 'global'))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        randomVideoMatchEnabled: args.enabled,
        updatedAt: now,
        updatedBy: adminId,
      });
    } else {
      await ctx.db.insert('appSettings', {
        key: 'global',
        randomVideoMatchEnabled: args.enabled,
        updatedAt: now,
        updatedBy: adminId,
      });
    }
    return { randomVideoMatchEnabled: args.enabled };
  },
});
