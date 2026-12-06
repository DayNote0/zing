import { v } from 'convex/values';
import { internal } from './_generated/api';
import {
  internalAction,
  internalMutation,
  mutation,
  query,
} from './_generated/server';
import { getProfileByUserId, requireUserId } from './lib';

export const myPrefs = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const profile = await getProfileByUserId(ctx, userId);
    return {
      match: profile?.notifMatch ?? true,
      message: profile?.notifMessage ?? true,
      call: profile?.notifCall ?? true,
      hasToken: !!profile?.pushToken,
    };
  },
});

export const savePushToken = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) return;
    const token = args.token.trim();
    if (!token) return;
    if (profile.pushToken === token) return;
    await ctx.db.patch(profile._id, { pushToken: token });
  },
});

export const updatePrefs = mutation({
  args: {
    match: v.optional(v.boolean()),
    message: v.optional(v.boolean()),
    call: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const profile = await getProfileByUserId(ctx, userId);
    if (!profile) throw new Error('Create your profile first');
    await ctx.db.patch(profile._id, {
      ...(args.match !== undefined ? { notifMatch: args.match } : {}),
      ...(args.message !== undefined ? { notifMessage: args.message } : {}),
      ...(args.call !== undefined ? { notifCall: args.call } : {}),
    });
  },
});

/** Notify a user via Expo Push (if token + prefs allow). */
export const notifyUser = internalMutation({
  args: {
    userId: v.id('users'),
    kind: v.union(v.literal('match'), v.literal('message'), v.literal('call')),
    title: v.string(),
    body: v.string(),
    data: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const profile = await getProfileByUserId(ctx, args.userId);
    if (!profile?.pushToken) return { sent: false as const };

    const allowed =
      args.kind === 'match'
        ? profile.notifMatch !== false
        : args.kind === 'message'
          ? profile.notifMessage !== false
          : profile.notifCall !== false;
    if (!allowed) return { sent: false as const };

    await ctx.scheduler.runAfter(0, internal.notifications.sendExpoPush, {
      token: profile.pushToken,
      title: args.title,
      body: args.body,
      data: args.data ?? {},
    });
    return { sent: true as const };
  },
});

export const sendExpoPush = internalAction({
  args: {
    token: v.string(),
    title: v.string(),
    body: v.string(),
    data: v.any(),
  },
  handler: async (_ctx, args) => {
    try {
      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: args.token,
          title: args.title,
          body: args.body,
          data: args.data,
          sound: 'default',
          priority: 'high',
          channelId: 'default',
        }),
      });
    } catch {
      // Best-effort — never fail the parent mutation.
    }
  },
});
