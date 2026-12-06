import type { Href } from 'expo-router';

/** Typed-route workarounds until Expo regenerates `.expo/types/router.d.ts`. */
export const paths = {
  welcome: '/(auth)/welcome' as Href,
  settings: '/settings' as Href,
  settingsAccount: '/settings/account' as Href,
  settingsPrivacy: '/settings/privacy' as Href,
  settingsNotifications: '/settings/notifications' as Href,
  settingsLanguage: '/settings/language' as Href,
  editProfile: '/edit-profile' as Href,
  shop: '/shop' as const,
  admin: '/admin' as Href,
} as const;