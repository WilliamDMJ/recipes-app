import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { addMissing, addTyped, type ShoppingItem } from './shoppingList';
import type { Suggestion } from './types';

// The list is kept on the phone, so it is still there after a new scan or when the app is closed.
const STORAGE_KEY = 'peekachef.shoppingList.v1';

type ShoppingList = {
  items: ShoppingItem[];
  /** Adds every missing ingredient of a recipe in one go. */
  addRecipe: (s: Suggestion) => void;
  addItem: (name: string) => void;
  toggle: (key: string) => void;
  remove: (key: string) => void;
  clearChecked: () => void;
  clearAll: () => void;
};

const ShoppingListContext = createContext<ShoppingList | null>(null);

export function ShoppingListProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        // Anything added before loading finished is kept on top of what was saved.
        if (raw) setItems((current) => mergeSaved(JSON.parse(raw) as ShoppingItem[], current));
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
  }, []);

  useEffect(() => {
    if (loaded.current) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items]);

  const addRecipe = useCallback((s: Suggestion) => setItems((list) => addMissing(list, s)), []);
  const addItem = useCallback((name: string) => setItems((list) => addTyped(list, name)), []);
  const toggle = useCallback(
    (key: string) => setItems((list) => list.map((i) => (i.key === key ? { ...i, checked: !i.checked } : i))),
    [],
  );
  const remove = useCallback((key: string) => setItems((list) => list.filter((i) => i.key !== key)), []);
  const clearChecked = useCallback(() => setItems((list) => list.filter((i) => !i.checked)), []);
  const clearAll = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, addRecipe, addItem, toggle, remove, clearChecked, clearAll }),
    [items, addRecipe, addItem, toggle, remove, clearChecked, clearAll],
  );

  return <ShoppingListContext.Provider value={value}>{children}</ShoppingListContext.Provider>;
}

function mergeSaved(saved: ShoppingItem[], current: ShoppingItem[]): ShoppingItem[] {
  if (!Array.isArray(saved)) return current;
  return [...saved.filter((s) => !current.some((c) => c.key === s.key)), ...current];
}

export function useShoppingList(): ShoppingList {
  const list = useContext(ShoppingListContext);
  if (!list) throw new Error('useShoppingList must be used inside ShoppingListProvider');
  return list;
}
