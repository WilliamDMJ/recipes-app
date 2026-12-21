import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AccountProvider } from "../lib/account";
import { FavoritesProvider } from "../lib/favorites";
import { ShoppingListProvider } from "../lib/shoppingListStore";
import { StoreProvider } from "../lib/store";
import { TastesProvider } from "../lib/tastesStore";
import { ThemeProvider, useTheme } from "../theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AccountProvider>
          <TastesProvider>
            <StoreProvider>
              <FavoritesProvider>
                <ShoppingListProvider>
                  <Screens />
                </ShoppingListProvider>
              </FavoritesProvider>
            </StoreProvider>
          </TastesProvider>
        </AccountProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { colors, scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}
