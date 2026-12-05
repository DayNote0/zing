import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { areBlocked, getFriendship, requireUserId } from './lib';

// STUN for same-LAN / easy NAT. For carrier NAT set ICE_SERVERS_JSON with a real TURN.
const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export const getIceServers = query({
  args: {},
  handler: async (ctx) => {
    await requireUserId(ctx);
    const raw = process.env.ICE_SERVERS_JSON;
    if (!raw) return DEFAULT_ICE_SERVERS;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ICE_SERVERS;
    } catch {
      return DEFAULT_ICE_SERVERS;
    }
  },
});

export const getSession = query({
  args: { callSessionId: v.id('callSessions') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const session = await ctx.db.get(args.callSessionId);
    if (!session || !session.participantIds.includes(me)) {
      throw new Error('Call not found');
    }
    const peerId = session.participantIds.find((id) => id !== me)!;
    return { ...session, peerId, me };
  },
});

export const startFriendCall = mutation({
  args: {
    friendUserId: v.id('users'),
    mode: v.union(v.literal('video'), v.literal('audio')),
  },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const friendship = await getFriendship(ctx, me, args.friendUserId);
    if (!friendship) throw new Error('You can only call friends');
    if (await areBlocked(ctx, me, args.friendUserId)) {
      throw new Error('Cannot call this user');
    }
    const callSessionId = await ctx.db.insert('callSessions', {
      kind: 'friend',
      mode: args.mode,
      participantIds: [me, args.friendUserId],
      initiatorId: me,
      status: 'ringing',
      conversationId: friendship.conversationId,
    });
    return callSessionId;
  },
});

export const acceptCall = mutation({
  args: { callSessionId: v.id('callSessions') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const session = await ctx.db.get(args.callSessionId);
    if (!session || !session.participantIds.includes(me)) {
      throw new Error('Call not found');
    }
    if (session.status === 'ended') throw new Error('Call already ended');
    await ctx.db.patch(session._id, { status: 'active' });
  },
});

export const endCall = mutation({
  args: { callSessionId: v.id('callSessions') },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const session = await ctx.db.get(args.callSessionId);
    if (!session || !session.participantIds.includes(me)) {
      throw new Error('Call not found');
    }
    if (session.status !== 'ended') {
      await ctx.db.patch(session._id, { status: 'ended' });
      await ctx.db.insert('signalingMessages', {
        callSessionId: session._id,
        fromUserId: me,
        toUserId: session.participantIds.find((id) => id !== me)!,
        type: 'hangup',
        payload: '{}',
      });
    }
  },
});

export const sendSignal = mutation({
  args: {
    callSessionId: v.id('callSessions'),
    type: v.union(
      v.literal('ready'),
      v.literal('offer'),
      v.literal('answer'),
      v.literal('ice'),
      v.literal('hangup'),
      v.literal('media'),
    ),
    payload: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const session = await ctx.db.get(args.callSessionId);
    if (!session || !session.participantIds.includes(me)) {
      throw new Error('Call not found');
    }
    const toUserId = session.participantIds.find((id) => id !== me)!;
    return await ctx.db.insert('signalingMessages', {
      callSessionId: args.callSessionId,
      fromUserId: me,
      toUserId,
      type: args.type,
      payload: args.payload,
    });
  },
});

export const listSignals = query({
  args: {
    callSessionId: v.id('callSessions'),
    after: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const me = await requireUserId(ctx);
    const session = await ctx.db.get(args.callSessionId);
    if (!session || !session.participantIds.includes(me)) {
      throw new Error('Call not found');
    }
    const signals = await ctx.db
      .query('signalingMessages')
      .withIndex('by_call_to', (q) =>
        q.eq('callSessionId', args.callSessionId).eq('toUserId', me),
      )
      .collect();
    const after = args.after ?? 0;
    return signals.filter((s) => s._creationTime > after);
  },
});

export const incomingFriendCalls = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUserId(ctx);
    const ringing = await ctx.db
      .query('callSessions')
      .withIndex('by_status', (q) => q.eq('status', 'ringing'))
      .collect();
    return ringing.filter(
      (c) => c.kind === 'friend' && c.participantIds.includes(me) && c.initiatorId !== me,
    );
  },
});
