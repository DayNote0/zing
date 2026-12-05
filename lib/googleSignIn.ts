import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

type SignInFn = (
  provider: string,
  params?: Record<string, string>,
) => Promise<{ signingIn: boolean; redirect?: URL }>;

/** Convex Auth Google OAuth for Expo (in-app browser + code exchange). */
export async function signInWithGoogle(signIn: SignInFn): Promise<'signedIn' | 'cancelled'> {
  const redirectTo = Linking.createURL('/');
  const started = await signIn('google', { redirectTo });

  // Web: @convex-dev/auth navigates via window.location.href.
  if (Platform.OS === 'web') {
    return started.signingIn ? 'signedIn' : 'cancelled';
  }

  if (!started.redirect) {
    throw new Error('Google sign-in did not return a redirect URL');
  }

  const result = await WebBrowser.openAuthSessionAsync(
    started.redirect.toString(),
    redirectTo,
  );

  if (result.type !== 'success') {
    return 'cancelled';
  }

  const code = extractAuthCode(result.url);
  if (!code) {
    throw new Error('Google sign-in missing authorization code');
  }

  await signIn('google', { code });
  return 'signedIn';
}

function extractAuthCode(url: string): string | null {
  try {
    return new URL(url).searchParams.get('code');
  } catch {
    const match = /[?&#]code=([^&#]+)/.exec(url);
    return match ? decodeURIComponent(match[1]) : null;
  }
}
