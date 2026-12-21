import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FavoritesProvider } from '../lib/favorites';
import { ShoppingListProvider } from '../lib/shoppingListStore';
import { StoreProvider } from '../lib/store';
import { TastesProvider } from '../lib/tastesStore';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <TastesProvider>
        <StoreProvider>
          <FavoritesProvider>
            <ShoppingListProvider>
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
            </ShoppingListProvider>
          </FavoritesProvider>
        </StoreProvider>
      </TastesProvider>
    </SafeAreaProvider>
  );
}
