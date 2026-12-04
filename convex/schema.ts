import { authTables } from '@convex-dev/auth/server';
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  ...authTables,

  profiles: defineTable({
    userId: v.id('users'),
    displayName: v.string(),
    gender: v.union(v.literal('male'), v.literal('female'), v.literal('other')),
    birthYear: v.number(),
    bio: v.optional(v.string()),
    avatarStorageId: v.optional(v.id('_storage')),
    lookingFor: v.union(v.literal('any'), v.literal('male'), v.literal('female')),
    online: v.boolean(),
    lastSeenAt: v.number(),
  })
    .index('by_userId', ['userId'])
    .index('by_online', ['online']),

  blocks: defineTable({
    blockerId: v.id('users'),
    blockedId: v.id('users'),
  })
    .index('by_blocker', ['blockerId'])
    .index('by_pair', ['blockerId', 'blockedId']),

  reports: defineTable({
    reporterId: v.id('users'),
    reportedId: v.id('users'),
    reason: v.string(),
    sessionId: v.optional(v.string()),
  }).index('by_reported', ['reportedId']),

  friendRequests: defineTable({
    fromUserId: v.id('users'),
    toUserId: v.id('users'),
    status: v.union(
      v.literal('pending'),
      v.literal('accepted'),
      v.literal('declined'),
    ),
  })
    .index('by_to_status', ['toUserId', 'status'])
    .index('by_from_status', ['fromUserId', 'status'])
    .index('by_pair', ['fromUserId', 'toUserId']),

  friendships: defineTable({
    userAId: v.id('users'),
    userBId: v.id('users'),
    conversationId: v.id('conversations'),
  })
    .index('by_userA', ['userAId'])
    .index('by_userB', ['userBId'])
    .index('by_pair', ['userAId', 'userBId']),

  conversations: defineTable({
    participantIds: v.array(v.id('users')),
    lastMessageAt: v.number(),
    lastMessagePreview: v.optional(v.string()),
  }).index('by_lastMessageAt', ['lastMessageAt']),

  messages: defineTable({
    conversationId: v.id('conversations'),
    senderId: v.id('users'),
    kind: v.union(v.literal('text'), v.literal('image')),
    text: v.optional(v.string()),
    imageStorageId: v.optional(v.id('_storage')),
  }).index('by_conversation', ['conversationId']),

  matchQueue: defineTable({
    userId: v.id('users'),
    gender: v.union(v.literal('male'), v.literal('female'), v.literal('other')),
    lookingFor: v.union(v.literal('any'), v.literal('male'), v.literal('female')),
    joinedAt: v.number(),
  })
    .index('by_userId', ['userId'])
    .index('by_joinedAt', ['joinedAt']),

  matchSessions: defineTable({
    userAId: v.id('users'),
    userBId: v.id('users'),
    status: v.union(v.literal('active'), v.literal('ended')),
    callSessionId: v.id('callSessions'),
    endedBy: v.optional(v.id('users')),
  })
    .index('by_userA_status', ['userAId', 'status'])
    .index('by_userB_status', ['userBId', 'status']),

  callSessions: defineTable({
    kind: v.union(v.literal('match'), v.literal('friend')),
    mode: v.union(v.literal('video'), v.literal('audio')),
    participantIds: v.array(v.id('users')),
    initiatorId: v.id('users'),
    status: v.union(
      v.literal('ringing'),
      v.literal('active'),
      v.literal('ended'),
    ),
    conversationId: v.optional(v.id('conversations')),
  })
    .index('by_status', ['status'])
    .index('by_initiator', ['initiatorId']),

  signalingMessages: defineTable({
    callSessionId: v.id('callSessions'),
    fromUserId: v.id('users'),
    toUserId: v.id('users'),
    type: v.union(
      v.literal('offer'),
      v.literal('answer'),
      v.literal('ice'),
      v.literal('hangup'),
    ),
    payload: v.string(),
  }).index('by_call_to', ['callSessionId', 'toUserId']),
});
