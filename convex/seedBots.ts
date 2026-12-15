import { v } from 'convex/values';
import { internal } from './_generated/api';
import {
  action,
  internalAction,
  internalMutation,
  internalQuery,
} from './_generated/server';
import { Id } from './_generated/dataModel';

type BotDef = {
  key: string;
  email: string;
  displayName: string;
  gender: 'male' | 'female' | 'other';
  birthYear: number;
  country: string;
  bio: string;
  interests: string[];
  lookingFor: 'any' | 'male' | 'female';
  online: boolean;
  /** remote portrait URL */
  photoUrl: string;
};

const BOTS: BotDef[] = [
  {
    key: 'maya',
    email: 'bot.maya@zing.bot',
    displayName: 'Maya Lin',
    gender: 'female',
    birthYear: 1999,
    country: 'TR',
    bio: 'İstanbul · coffee, late walks, spontaneous video chats.',
    interests: ['Music', 'Travel', 'Coffee'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
  },
  {
    key: 'sofia',
    email: 'bot.sofia@zing.bot',
    displayName: 'Sofia Rossi',
    gender: 'female',
    birthYear: 1997,
    country: 'IT',
    bio: 'Milan vibes. Looking for fun conversations.',
    interests: ['Art', 'Fashion', 'Food'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/68.jpg',
  },
  {
    key: 'lina',
    email: 'bot.lina@zing.bot',
    displayName: 'Lina Park',
    gender: 'female',
    birthYear: 2001,
    country: 'KR',
    bio: 'Seoul nights · K-drama and late-night talks.',
    interests: ['Movies', 'Music', 'Gaming'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/12.jpg',
  },
  {
    key: 'ayla',
    email: 'bot.ayla@zing.bot',
    displayName: 'Ayla Demir',
    gender: 'female',
    birthYear: 1998,
    country: 'TR',
    bio: 'Designer. Soft playlists. Say hi.',
    interests: ['Design', 'Photography', 'Yoga'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/21.jpg',
  },
  {
    key: 'nora',
    email: 'bot.nora@zing.bot',
    displayName: 'Nora Berg',
    gender: 'female',
    birthYear: 1996,
    country: 'DE',
    bio: 'Berlin · books, bikes, honest chats.',
    interests: ['Books', 'Travel', 'Coffee'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/33.jpg',
  },
  {
    key: 'elena',
    email: 'bot.elena@zing.bot',
    displayName: 'Elena Volkov',
    gender: 'female',
    birthYear: 1995,
    country: 'RU',
    bio: 'Moscow → anywhere. Let’s talk.',
    interests: ['Art', 'Music', 'Travel'],
    lookingFor: 'any',
    online: false,
    photoUrl: 'https://randomuser.me/api/portraits/women/55.jpg',
  },
  {
    key: 'kenji',
    email: 'bot.kenji@zing.bot',
    displayName: 'Kenji Sato',
    gender: 'male',
    birthYear: 1994,
    country: 'JP',
    bio: 'Tokyo. Gamer + street food hunter.',
    interests: ['Gaming', 'Food', 'Anime'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
  },
  {
    key: 'mateo',
    email: 'bot.mateo@zing.bot',
    displayName: 'Mateo Cruz',
    gender: 'male',
    birthYear: 1993,
    country: 'ES',
    bio: 'Barcelona sunsets and long calls.',
    interests: ['Football', 'Travel', 'Music'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/men/41.jpg',
  },
  {
    key: 'emre',
    email: 'bot.emre@zing.bot',
    displayName: 'Emre Yılmaz',
    gender: 'male',
    birthYear: 1997,
    country: 'TR',
    bio: 'İzmir · surf when I can, chat when I can’t.',
    interests: ['Sports', 'Music', 'Travel'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/men/22.jpg',
  },
  {
    key: 'lucas',
    email: 'bot.lucas@zing.bot',
    displayName: 'Lucas Meyer',
    gender: 'male',
    birthYear: 1992,
    country: 'DE',
    bio: 'Engineer by day, DJ by night.',
    interests: ['Music', 'Tech', 'Coffee'],
    lookingFor: 'any',
    online: false,
    photoUrl: 'https://randomuser.me/api/portraits/men/75.jpg',
  },
  {
    key: 'yuki',
    email: 'bot.yuki@zing.bot',
    displayName: 'Yuki Tanaka',
    gender: 'female',
    birthYear: 2000,
    country: 'JP',
    bio: 'Quiet mornings, loud playlists.',
    interests: ['Photography', 'Anime', 'Food'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/79.jpg',
  },
  {
    key: 'amir',
    email: 'bot.amir@zing.bot',
    displayName: 'Amir Hassan',
    gender: 'male',
    birthYear: 1996,
    country: 'AE',
    bio: 'Dubai nights. Always down to vibe.',
    interests: ['Cars', 'Travel', 'Fitness'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/men/11.jpg',
  },
  {
    key: 'clara',
    email: 'bot.clara@zing.bot',
    displayName: 'Clara Dubois',
    gender: 'female',
    birthYear: 1999,
    country: 'FR',
    bio: 'Paris. Museums and midnight messages.',
    interests: ['Art', 'Books', 'Fashion'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/90.jpg',
  },
  {
    key: 'diego',
    email: 'bot.diego@zing.bot',
    displayName: 'Diego Alvarez',
    gender: 'male',
    birthYear: 1995,
    country: 'MX',
    bio: 'CDMX · tacos > everything.',
    interests: ['Food', 'Music', 'Sports'],
    lookingFor: 'any',
    online: false,
    photoUrl: 'https://randomuser.me/api/portraits/men/52.jpg',
  },
  {
    key: 'sara',
    email: 'bot.sara@zing.bot',
    displayName: 'Sara Ahmed',
    gender: 'female',
    birthYear: 1998,
    country: 'EG',
    bio: 'Cairo energy. Friendly chaos welcome.',
    interests: ['Travel', 'Coffee', 'Movies'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/women/26.jpg',
  },
  {
    key: 'noah',
    email: 'bot.noah@zing.bot',
    displayName: 'Noah Kim',
    gender: 'male',
    birthYear: 2000,
    country: 'US',
    bio: 'NYC transplant. Quick chats preferred.',
    interests: ['Gaming', 'Tech', 'Fitness'],
    lookingFor: 'any',
    online: true,
    photoUrl: 'https://randomuser.me/api/portraits/men/64.jpg',
  },
];

function assertSeedSecret(secret: string) {
  const expected =
    process.env.WEBSITE_ADMIN_PASSWORD ??
    process.env.ADMIN_BOOTSTRAP_SECRET ??
    '';
  if (!expected || secret !== expected) {
    throw new Error('Invalid seed secret');
  }
}

export const listBotEmails = internalQuery({
  args: {},
  handler: async (ctx) => {
    const profiles = await ctx.db.query('profiles').collect();
    const bots = profiles.filter((p) => p.isBot);
    const emails: string[] = [];
    for (const p of bots) {
      const user = await ctx.db.get(p.userId);
      if (user && typeof user.email === 'string') emails.push(user.email);
    }
    return emails;
  },
});

export const upsertBot = internalMutation({
  args: {
    email: v.string(),
    displayName: v.string(),
    gender: v.union(v.literal('male'), v.literal('female'), v.literal('other')),
    birthYear: v.number(),
    country: v.string(),
    bio: v.string(),
    interests: v.array(v.string()),
    lookingFor: v.union(v.literal('any'), v.literal('male'), v.literal('female')),
    online: v.boolean(),
    avatarStorageId: v.optional(v.id('_storage')),
  },
  handler: async (ctx, args) => {
    const email = args.email.toLowerCase();
    const existingUsers = await ctx.db.query('users').withIndex('email', (q) => q.eq('email', email)).collect();
    let userId: Id<'users'>;
    if (existingUsers[0]) {
      userId = existingUsers[0]._id;
      await ctx.db.patch(userId, { name: args.displayName, email });
    } else {
      userId = await ctx.db.insert('users', {
        email,
        name: args.displayName,
        emailVerificationTime: Date.now(),
      });
    }

    const profile = await ctx.db
      .query('profiles')
      .withIndex('by_userId', (q) => q.eq('userId', userId))
      .unique();

    const now = Date.now();
    const patch = {
      displayName: args.displayName,
      gender: args.gender,
      birthYear: args.birthYear,
      bio: args.bio,
      interests: args.interests,
      lookingFor: args.lookingFor,
      country: args.country,
      online: args.online,
      lastSeenAt: now,
      isBot: true as const,
      coins: 500,
      ...(args.avatarStorageId ? { avatarStorageId: args.avatarStorageId } : {}),
    };

    if (profile) {
      await ctx.db.patch(profile._id, patch);
      return { userId, profileId: profile._id, created: false };
    }

    const profileId = await ctx.db.insert('profiles', {
      userId,
      ...patch,
    });
    return { userId, profileId, created: true };
  },
});

export const storePhoto = internalAction({
  args: { url: v.string() },
  handler: async (ctx, args) => {
    const res = await fetch(args.url, {
      headers: { 'User-Agent': 'ZingBotSeed/1.0' },
    });
    if (!res.ok) throw new Error(`Photo fetch failed: ${args.url} (${res.status})`);
    const blob = await res.blob();
    const storageId = await ctx.storage.store(blob);
    return storageId;
  },
});

export const seedInternal = internalAction({
  args: {},
  handler: async (ctx) => {
    const results: Array<{ email: string; created: boolean; ok: boolean; error?: string }> = [];
    for (const bot of BOTS) {
      try {
        const avatarStorageId = await ctx.runAction(internal.seedBots.storePhoto, {
          url: bot.photoUrl,
        });
        const row = await ctx.runMutation(internal.seedBots.upsertBot, {
          email: bot.email,
          displayName: bot.displayName,
          gender: bot.gender,
          birthYear: bot.birthYear,
          country: bot.country,
          bio: bot.bio,
          interests: bot.interests,
          lookingFor: bot.lookingFor,
          online: bot.online,
          avatarStorageId,
        });
        results.push({ email: bot.email, created: row.created, ok: true });
      } catch (e) {
        results.push({
          email: bot.email,
          created: false,
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
    return {
      total: BOTS.length,
      ok: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    };
  },
});

/** Run with: npx convex run seedBots:run */
export const run = action({
  args: {
    secret: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{
    total: number;
    ok: number;
    failed: number;
    results: Array<{ email: string; created: boolean; ok: boolean; error?: string }>;
  }> => {
    if (args.secret) assertSeedSecret(args.secret);
    return await ctx.runAction(internal.seedBots.seedInternal, {});
  },
});
