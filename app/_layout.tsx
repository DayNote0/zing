import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import {
  InstrumentSans_400Regular,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import { SourceCodePro_600SemiBold } from '@expo-google-fonts/source-code-pro';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuthActions } from '@convex-dev/auth/react';
import { convex } from '@/lib/convex';
import { api } from '@/convex/_generated/api';
import { colors, fonts, spacing } from '@/constants/theme';
import { paths } from '@/lib/paths';
import { LanguageProvider } from '@/lib/i18n';
import { IncomingFriendCall } from '@/components/IncomingFriendCall';
import { registerForPushNotifications } from '@/lib/notifications';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const secureStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    SourceCodePro_600SemiBold,
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    // Don't hard-crash the release process on a font failure.
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LanguageProvider>
        <ConvexAuthProvider
          client={convex}
          storage={
            Platform.OS === 'android' || Platform.OS === 'ios' ? secureStorage : undefined
          }
        >
          <StatusBar style="dark" />
          <AuthGate />
        </ConvexAuthProvider>
      </LanguageProvider>
    </GestureHandlerRootView>
  );
}

function AuthGate() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();
  const me = useQuery(api.profiles.me, isAuthenticated ? {} : 'skip');
  const setOnline = useMutation(api.profiles.setOnline);
  const pausePresence = useMutation(api.match.pausePresence);
  const disconnectEverywhere = useMutation(api.match.disconnectEverywhere);
  const savePushToken = useMutation(api.notifications.savePushToken);
  const segments = useSegments();
  const router = useRouter();
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    if (!isAuthenticated || !me?.profile) return;
    void (async () => {
      const token = await registerForPushNotifications();
      if (token) {
        await savePushToken({ token }).catch(() => undefined);
      }
    })();
  }, [isAuthenticated, me?.profile, savePushToken]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void setOnline({ online: true });

    const sub = AppState.addEventListener('change', (next) => {
      const prev = appState.current;
      appState.current = next;
      if (next === 'active' && prev !== 'active') {
        void setOnline({ online: true });
        return;
      }
      // Background: leave search + offline, but KEEP live video call alive.
      // Ending the call here broke two-phone testing (other phone = background).
      if (next === 'background') {
        void pausePresence({});
      }
    });

    return () => {
      sub.remove();
      void disconnectEverywhere({});
    };
  }, [isAuthenticated, setOnline, pausePresence, disconnectEverywhere]);

  useEffect(() => {
    if (isLoading) return;
    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';
    const inLegal = segments[0] === 'legal';

    if (!isAuthenticated && !inAuth && !inLegal) {
      router.replace(paths.welcome);
      return;
    }
    if (isAuthenticated && me === undefined) return;
    if (isAuthenticated && me?.banned) return;
    if (isAuthenticated && me && !me.profile && !inOnboarding && !inLegal) {
      router.replace('/onboarding');
      return;
    }
    if (isAuthenticated && me?.profile && (inAuth || inOnboarding)) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, me, segments, router]);

  if (isAuthenticated && me?.banned) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          paddingHorizontal: spacing.xl,
          justifyContent: 'center',
          gap: spacing.md,
        }}
      >
        <Text style={{ fontFamily: fonts.headline, fontSize: 28, color: colors.text }}>
          Hesap askıya alındı
        </Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.muted, lineHeight: 22 }}>
          {me.banReason
            ? `Sebep: ${me.banReason}`
            : 'Hesabın güvenlik politikaları nedeniyle banlandı.'}
        </Text>
        <Pressable
          onPress={() => void signOut()}
          style={{
            marginTop: spacing.lg,
            backgroundColor: colors.primary,
            borderRadius: 999,
            paddingVertical: 14,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: colors.onPrimary, fontFamily: fonts.label, fontSize: 15 }}>
            Çıkış yap
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: 'InstrumentSans_600SemiBold' },
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, headerBackVisible: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="chat/[conversationId]" options={{ headerShown: false }} />
        <Stack.Screen name="user/[userId]" options={{ headerShown: false }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="shop" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="admin" options={{ headerShown: false }} />
        <Stack.Screen name="legal/[doc]" options={{ headerShown: false }} />
        <Stack.Screen
          name="call/[callSessionId]"
          options={{ headerShown: false, presentation: 'fullScreenModal' }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      {isAuthenticated && me?.profile ? <IncomingFriendCall /> : null}
    </>
  );
}
