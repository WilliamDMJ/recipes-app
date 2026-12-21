import '../lib/hideScrollbars';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FavoritesProvider } from '../lib/favorites';
import { ShoppingListProvider } from '../lib/shoppingListStore';
import { StoreProvider } from '../lib/store';
import { TastesProvider } from '../lib/tastesStore';
import { ThemeProvider, useTheme } from '../theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <TastesProvider>
          <StoreProvider>
            <FavoritesProvider>
              <ShoppingListProvider>
                <Screens />
              </ShoppingListProvider>
            </FavoritesProvider>
          </StoreProvider>
        </TastesProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { colors, scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </>
  );
}
