import 'react-native-get-random-values';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { convex } from '@/lib/convex';
import { api } from '@/convex/_generated/api';
import { colors } from '@/constants/theme';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const secureStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <ConvexAuthProvider
      client={convex}
      storage={
        Platform.OS === 'android' || Platform.OS === 'ios' ? secureStorage : undefined
      }
    >
      <StatusBar style="light" />
      <AuthGate />
    </ConvexAuthProvider>
  );
}

function AuthGate() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const me = useQuery(api.profiles.me, isAuthenticated ? {} : 'skip');
  const setOnline = useMutation(api.profiles.setOnline);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) return;
    void setOnline({ online: true });
    return () => {
      void setOnline({ online: false });
    };
  }, [isAuthenticated, setOnline]);

  useEffect(() => {
    if (isLoading) return;
    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';

    if (!isAuthenticated && !inAuth) {
      router.replace('/(auth)/login');
      return;
    }
    if (isAuthenticated && me === undefined) return;
    if (isAuthenticated && me && !me.profile && !inOnboarding) {
      router.replace('/onboarding');
      return;
    }
    if (isAuthenticated && me?.profile && (inAuth || inOnboarding)) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, me, segments, router]);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ title: 'Profile', headerBackVisible: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="chat/[conversationId]" options={{ title: 'Chat' }} />
      <Stack.Screen
        name="call/[callSessionId]"
        options={{ headerShown: false, presentation: 'fullScreenModal' }}
      />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}
