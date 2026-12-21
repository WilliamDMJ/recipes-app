import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../lib/store';
import { TastesProvider } from '../lib/tastesStore';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <TastesProvider>
        <StoreProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
        </StoreProvider>
      </TastesProvider>
    </SafeAreaProvider>
  );
}
