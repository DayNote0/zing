import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { colors } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.text, marginBottom: 12 }}>Screen not found</Text>
        <Link href="/" style={{ color: colors.accent }}>
          Go home
        </Link>
      </View>
    </>
  );
}
