import { Tabs } from 'expo-router';
import { useQuery } from 'convex/react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedTabIcon } from '@/components/AnimatedTabIcon';
import { api } from '@/convex/_generated/api';
import { colors, fonts } from '@/constants/theme';
import { useT } from '@/lib/i18n';

function MessagesTabIcon({ focused, color }: { focused: boolean; color: string }) {
  const unread = useQuery(api.messages.unreadTotal) ?? 0;
  return (
    <View>
      <AnimatedTabIcon
        name="chatbubble-outline"
        focusedName="chatbubble"
        focused={focused}
        color={String(color)}
      />
      {unread > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 9 ? '9+' : String(unread)}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function TabLayout() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const settings = useQuery(api.appSettings.clientSettings);
  const videoMode = settings?.randomVideoMatchEnabled === true;
  // Lift above gesture / 3-button nav with extra breathing room
  const bottomPad = Math.max(insets.bottom, 16) + 10;
  const tabBarHeight = 58 + bottomPad;

  return (
    <Tabs
      safeAreaInsets={{ bottom: 0, top: 0, left: 0, right: 0 }}
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.title },
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
          height: tabBarHeight,
          paddingTop: 6,
          paddingBottom: bottomPad,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.label, marginBottom: 2 },
        tabBarItemStyle: { paddingTop: 2 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: videoMode ? t('tabs.video') : t('tabs.people'),
          headerShown: false,
          tabBarIcon: ({ focused, color }) => (
            <AnimatedTabIcon
              name={videoMode ? 'videocam-outline' : 'people-outline'}
              focusedName={videoMode ? 'videocam' : 'people'}
              focused={focused}
              color={String(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          // Hide duplicate online tab while home already shows the people list.
          href: videoMode ? undefined : null,
          title: t('tabs.online'),
          headerShown: false,
          tabBarIcon: ({ focused, color }) => (
            <AnimatedTabIcon
              name="people-outline"
              focusedName="people"
              focused={focused}
              color={String(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          title: t('tabs.messages'),
          headerShown: false,
          tabBarIcon: ({ focused, color }) => (
            <MessagesTabIcon focused={focused} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          headerShown: false,
          tabBarIcon: ({ focused, color }) => (
            <AnimatedTabIcon
              name="person-outline"
              focusedName="person"
              focused={focused}
              color={String(color)}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.onPrimary,
    fontSize: 10,
    fontFamily: fonts.mono,
    lineHeight: 12,
  },
});
