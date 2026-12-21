import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Suggestion } from './types';

// Favorites are kept on the phone, so they survive app restarts and new scans.
// The whole suggestion is stored, so a saved recipe opens without searching again.
const STORAGE_KEY = 'favorites_v1';

export type Favorite = Suggestion & { savedAt: number };

type Favorites = {
  favorites: Favorite[];
  isFavorite: (recipeId: string) => boolean;
  toggleFavorite: (suggestion: Suggestion) => void;
  removeFavorite: (recipeId: string) => void;
};

const FavoritesContext = createContext<Favorites | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Favorite[];
        // Keep anything saved before loading finished.
        setFavorites((now) => [...now, ...saved.filter((f) => !now.some((n) => n.recipe.id === f.recipe.id))]);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(favorites)).catch(() => {});
  }, [favorites, loaded]);

  const isFavorite = useCallback((id: string) => favorites.some((f) => f.recipe.id === id), [favorites]);

  const toggleFavorite = useCallback((s: Suggestion) => {
    setFavorites((now) =>
      now.some((f) => f.recipe.id === s.recipe.id)
        ? now.filter((f) => f.recipe.id !== s.recipe.id)
        : [{ ...s, savedAt: Date.now() }, ...now],
    );
  }, []);

  const removeFavorite = useCallback((id: string) => {
    setFavorites((now) => now.filter((f) => f.recipe.id !== id));
  }, []);

  const value = useMemo(
    () => ({ favorites, isFavorite, toggleFavorite, removeFavorite }),
    [favorites, isFavorite, toggleFavorite, removeFavorite],
  );
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): Favorites {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
