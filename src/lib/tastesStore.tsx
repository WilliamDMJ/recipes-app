import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { NO_TASTES, type Tastes } from './tastes';

// Tastes are saved on the phone, so they survive restarts. Secure storage is the only
// key-value store the app already has; on the web demo it falls back to localStorage.
const KEY = 'your_tastes_v1';

type Saved = { tastes: Tastes; setupDone: boolean };

async function load(): Promise<Saved | null> {
  const raw = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) : await SecureStore.getItemAsync(KEY);
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as Partial<Saved>;
    return { tastes: { ...NO_TASTES, ...saved.tastes }, setupDone: !!saved.setupDone };
  } catch {
    return null;
  }
}

async function save(value: Saved): Promise<void> {
  const raw = JSON.stringify(value);
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, raw);
  else await SecureStore.setItemAsync(KEY, raw);
}

type TastesStore = {
  tastes: Tastes;
  /** False until the saved tastes have been read. */
  loaded: boolean;
  /** True on first launch, until the person saves or skips the tastes screen. */
  needsSetup: boolean;
  saveTastes: (tastes: Tastes) => void;
  /** Asks the setup questions again, e.g. after signing up as someone new. */
  restartSetup: () => void;
};

const TastesContext = createContext<TastesStore | null>(null);

export function TastesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved & { loaded: boolean }>({ tastes: NO_TASTES, setupDone: false, loaded: false });

  useEffect(() => {
    load()
      .then((saved) => setState({ ...(saved ?? { tastes: NO_TASTES, setupDone: false }), loaded: true }))
      .catch(() => setState((s) => ({ ...s, loaded: true })));
  }, []);

  const saveTastes = useCallback((tastes: Tastes) => {
    setState({ tastes, setupDone: true, loaded: true });
    save({ tastes, setupDone: true }).catch(() => {});
  }, []);

  const restartSetup = useCallback(() => {
    setState((s) => {
      save({ tastes: s.tastes, setupDone: false }).catch(() => {});
      return { ...s, setupDone: false };
    });
  }, []);

  const value = useMemo<TastesStore>(
    () => ({
      tastes: state.tastes,
      loaded: state.loaded,
      needsSetup: state.loaded && !state.setupDone,
      saveTastes,
      restartSetup,
    }),
    [state, saveTastes, restartSetup],
  );

  return <TastesContext.Provider value={value}>{children}</TastesContext.Provider>;
}

export function useTastes(): TastesStore {
  const store = useContext(TastesContext);
  if (!store) throw new Error('useTastes must be used inside TastesProvider');
  return store;
}
