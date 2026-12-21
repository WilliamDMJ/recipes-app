import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { APPLIANCES, BASICS, DEFAULT_KITCHEN, type Appliance, type Kitchen } from './kitchen';

// The basics and appliances are saved on the phone, like Your tastes (localStorage on the web demo).
const KEY = 'your_kitchen_v1';

type Saved = { kitchen: Kitchen; setupDone: boolean };

async function load(): Promise<Saved | null> {
  const raw = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) : await SecureStore.getItemAsync(KEY);
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as Partial<Saved>;
    const k = saved.kitchen ?? DEFAULT_KITCHEN;
    // Keep only names the app still knows.
    const basics = (k.basics ?? DEFAULT_KITCHEN.basics).filter((b) => BASICS.some((x) => x.name === b));
    const appliances = (k.appliances ?? DEFAULT_KITCHEN.appliances).filter((a): a is Appliance =>
      (APPLIANCES as readonly string[]).includes(a),
    );
    return { kitchen: { basics, appliances }, setupDone: !!saved.setupDone };
  } catch {
    return null;
  }
}

async function save(value: Saved): Promise<void> {
  const raw = JSON.stringify(value);
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, raw);
  else await SecureStore.setItemAsync(KEY, raw);
}

type KitchenStore = {
  kitchen: Kitchen;
  /** False until the saved kitchen has been read. */
  loaded: boolean;
  /** True until the person has answered (or skipped) the basics and appliances questions. */
  needsSetup: boolean;
  setBasics: (basics: string[]) => void;
  /** Saves the appliances. This is the last setup question, so it also marks setup as done. */
  setAppliances: (appliances: Appliance[]) => void;
  /** Asks the setup questions again, e.g. after signing up as someone new. */
  restartSetup: () => void;
};

const KitchenContext = createContext<KitchenStore | null>(null);

export function KitchenProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved & { loaded: boolean }>({
    kitchen: DEFAULT_KITCHEN,
    setupDone: false,
    loaded: false,
  });

  useEffect(() => {
    load()
      .catch(() => null)
      .then((saved) => setState({ ...(saved ?? { kitchen: DEFAULT_KITCHEN, setupDone: false }), loaded: true }));
  }, []);

  const update = useCallback((change: (s: Saved) => Saved) => {
    setState((s) => {
      const next = change(s);
      save(next).catch(() => {});
      return { ...next, loaded: true };
    });
  }, []);

  const setBasics = useCallback(
    (basics: string[]) => update((s) => ({ ...s, kitchen: { ...s.kitchen, basics } })),
    [update],
  );
  const setAppliances = useCallback(
    (appliances: Appliance[]) => update((s) => ({ kitchen: { ...s.kitchen, appliances }, setupDone: true })),
    [update],
  );
  const restartSetup = useCallback(() => update((s) => ({ ...s, setupDone: false })), [update]);

  const value = useMemo<KitchenStore>(
    () => ({
      kitchen: state.kitchen,
      loaded: state.loaded,
      needsSetup: state.loaded && !state.setupDone,
      setBasics,
      setAppliances,
      restartSetup,
    }),
    [state, setBasics, setAppliances, restartSetup],
  );

  return <KitchenContext.Provider value={value}>{children}</KitchenContext.Provider>;
}

export function useKitchen(): KitchenStore {
  const store = useContext(KitchenContext);
  if (!store) throw new Error('useKitchen must be used inside KitchenProvider');
  return store;
}
