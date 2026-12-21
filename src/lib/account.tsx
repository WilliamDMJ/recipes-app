import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

// Log in and sign up are screens only for now: there is no account server yet (Backend
// and accounts, #13). Signing in just remembers the email on this phone, so the flow can be
// tried. Passwords are checked for shape and never saved.
const KEY = 'account_v1';

/** "none": not chosen yet, so the welcome screen asks. "guest": continued without an account. */
export type AccountStatus = 'none' | 'guest' | 'signedIn';
type Saved = { status: AccountStatus; email?: string; name?: string };

async function load(): Promise<Saved | null> {
  const raw = Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) : await SecureStore.getItemAsync(KEY);
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as Partial<Saved>;
    const status = saved.status === 'guest' || saved.status === 'signedIn' ? saved.status : 'none';
    return { status, email: saved.email, name: saved.name };
  } catch {
    return null;
  }
}

async function save(value: Saved): Promise<void> {
  const raw = JSON.stringify(value);
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(KEY, raw);
  else await SecureStore.setItemAsync(KEY, raw);
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export const MIN_PASSWORD = 8;

type AccountStore = Saved & {
  /** False until the saved account has been read. */
  loaded: boolean;
  signIn: (email: string, name?: string) => void;
  continueAsGuest: () => void;
  signOut: () => void;
};

const AccountContext = createContext<AccountStore | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved & { loaded: boolean }>({ status: 'none', loaded: false });

  useEffect(() => {
    load()
      .catch(() => null)
      .then((saved) => setState({ ...(saved ?? { status: 'none' }), loaded: true }));
  }, []);

  const update = useCallback((next: Saved) => {
    setState({ ...next, loaded: true });
    save(next).catch(() => {});
  }, []);

  const signIn = useCallback(
    (email: string, name?: string) => update({ status: 'signedIn', email: email.trim(), name: name?.trim() || undefined }),
    [update],
  );
  const continueAsGuest = useCallback(() => update({ status: 'guest' }), [update]);
  const signOut = useCallback(() => update({ status: 'none' }), [update]);

  const value = useMemo<AccountStore>(
    () => ({ ...state, signIn, continueAsGuest, signOut }),
    [state, signIn, continueAsGuest, signOut],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountStore {
  const store = useContext(AccountContext);
  if (!store) throw new Error('useAccount must be used inside AccountProvider');
  return store;
}
