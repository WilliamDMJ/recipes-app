import '../lib/hideScrollbars';
import { Stack } from 'expo-router';
import WebStack from 'expo-router/js-stack';
import { useEffect } from 'react';
import { Easing, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccountProvider } from '../lib/account';
import { CookedProvider } from '../lib/cookedStore';
import { FavoritesProvider } from '../lib/favorites';
import { KitchenProvider } from '../lib/kitchenStore';
import { ShoppingListProvider } from '../lib/shoppingListStore';
import { StoreProvider } from '../lib/store';
import { TastesProvider } from '../lib/tastesStore';
import { ThemeProvider, useTheme } from '../theme';

// How long Favorites and the shopping list take to ease in and out. Long enough to feel like
// moving to a new place, short enough that it never feels slow.
const GENTLE_MS = 380;
const gentle = { animation: 'fade_from_bottom', animationDuration: GENTLE_MS } as const;

const gentleTiming = {
  animation: 'timing',
  config: { duration: GENTLE_MS, easing: Easing.bezier(0.22, 1, 0.36, 1) },
} as const;

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AccountProvider>
          <TastesProvider>
            <KitchenProvider>
              <StoreProvider>
                <FavoritesProvider>
                  <ShoppingListProvider>
                    <CookedProvider>
                      <Screens />
                    </CookedProvider>
                  </ShoppingListProvider>
                </FavoritesProvider>
              </StoreProvider>
            </KitchenProvider>
          </TastesProvider>
        </AccountProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { colors, scheme } = useTheme();

  // In a browser each screen's code downloads the first time it opens, which leaves a blank
  // pause before the animation. Fetch the screens people open most once the app has settled.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const timer = setTimeout(() => {
      import('./favorites').catch(() => {});
      import('./shopping-list').catch(() => {});
      import('./cooked').catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {Platform.OS === 'web' ? (
        // The phone stack swaps screens instantly in a browser, so the web uses the JavaScript
        // stack, which animates the new screen over the old one, both ways, like on a phone.
        <WebStack
          screenOptions={{
            headerShown: false,
            // Without this the web stack lets the whole page grow and scroll instead of each
            // screen, and the page is locked to the phone frame, so nothing scrolled.
            headerMode: 'float',
            animation: 'slide_from_right',
            cardStyle: { backgroundColor: colors.background },
          }}
        >
          <WebStack.Screen
            name="favorites"
            options={{ animation: 'fade_from_bottom', transitionSpec: { open: gentleTiming, close: gentleTiming } }}
          />
          <WebStack.Screen
            name="shopping-list"
            options={{ animation: 'fade_from_bottom', transitionSpec: { open: gentleTiming, close: gentleTiming } }}
          />
          <WebStack.Screen
            name="cooked"
            options={{ animation: 'fade_from_bottom', transitionSpec: { open: gentleTiming, close: gentleTiming } }}
          />
        </WebStack>
      ) : (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          {/* Favorites and the shopping list rise gently into view instead of snapping in. */}
          <Stack.Screen name="favorites" options={gentle} />
          <Stack.Screen name="shopping-list" options={gentle} />
          <Stack.Screen name="cooked" options={gentle} />
        </Stack>
      )}
    </>
  );
}
