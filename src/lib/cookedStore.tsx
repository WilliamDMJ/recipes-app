import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { addCook, undoCook, type CookedEntry } from './cookedHistory';
import type { Suggestion } from './types';

// "Cooked before" is kept on the phone, so it survives app restarts and new scans. The whole
// suggestion is stored, so a past recipe opens without searching again.
const STORAGE_KEY = 'cooked_v1';

type Cooked = {
  cooked: CookedEntry[];
  /** Adds a cook of this recipe at this time. */
  addCooked: (s: Suggestion, at: number) => void;
  /** Takes back the cook made at this time. */
  undoCooked: (recipeId: string, at: number) => void;
  /** Removes a recipe from the list. */
  removeCooked: (recipeId: string) => void;
};

const CookedContext = createContext<Cooked | null>(null);

export function CookedProvider({ children }: { children: ReactNode }) {
  const [cooked, setCooked] = useState<CookedEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as CookedEntry[];
        // Keep anything cooked before loading finished.
        setCooked((now) => [...now, ...saved.filter((c) => !now.some((n) => n.recipe.id === c.recipe.id))]);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cooked)).catch(() => {});
  }, [cooked, loaded]);

  const addCooked = useCallback((s: Suggestion, at: number) => setCooked((now) => addCook(now, s, at)), []);
  const undoCooked = useCallback((recipeId: string, at: number) => setCooked((now) => undoCook(now, recipeId, at)), []);
  const removeCooked = useCallback(
    (recipeId: string) => setCooked((now) => now.filter((c) => c.recipe.id !== recipeId)),
    [],
  );

  const value = useMemo(
    () => ({ cooked, addCooked, undoCooked, removeCooked }),
    [cooked, addCooked, undoCooked, removeCooked],
  );
  return <CookedContext.Provider value={value}>{children}</CookedContext.Provider>;
}

export function useCooked(): Cooked {
  const ctx = useContext(CookedContext);
  if (!ctx) throw new Error('useCooked must be used inside CookedProvider');
  return ctx;
}
