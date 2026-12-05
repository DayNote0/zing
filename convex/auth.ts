import Google from '@auth/core/providers/google';
import { Password } from '@convex-dev/auth/providers/Password';
import { convexAuth } from '@convex-dev/auth/server';

function isAllowedRedirect(redirectTo: string): boolean {
  if (redirectTo.startsWith('exp://')) return true;
  if (redirectTo.startsWith('zing://')) return true;
  if (process.env.EXPO_URL && redirectTo.startsWith(process.env.EXPO_URL)) return true;
  if (process.env.SITE_URL && redirectTo.startsWith(process.env.SITE_URL)) return true;
  return false;
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Password, Google],
  callbacks: {
    async redirect({ redirectTo }) {
      if (isAllowedRedirect(redirectTo)) return redirectTo;
      throw new Error(`Invalid redirectTo URI ${redirectTo}`);
    },
  },
});
