import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FavoritesProvider } from '../lib/favorites';
import { ShoppingListProvider } from '../lib/shoppingListStore';
import { StoreProvider } from '../lib/store';
import { TastesProvider } from '../lib/tastesStore';
import { SCREEN_ENTER_MS } from '../components/ScreenEnter';
import { ThemeProvider, useTheme } from '../theme';

const gentleEnter = { animation: 'fade_from_bottom', animationDuration: SCREEN_ENTER_MS } as const;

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
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        {/* Favorites and the shopping list rise gently into view instead of snapping in.
            The web gets the same feel from ScreenEnter inside each screen. */}
        <Stack.Screen name="favorites" options={gentleEnter} />
        <Stack.Screen name="shopping-list" options={gentleEnter} />
      </Stack>
    </>
  );
}
