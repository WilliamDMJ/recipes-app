import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// First version only: the Anthropic API key is pasted into the app and kept in the
// phone's secure storage. Before a public release, move the AI calls behind a small
// server so the key never ships inside the app.
// Secure storage doesn't exist in a web browser (calling it there crashes the Settings
// screen), so the web demo keeps the key in localStorage instead.
const KEY = 'anthropic_api_key';

export async function getApiKey(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(KEY) ?? null;
  return SecureStore.getItemAsync(KEY);
}

export async function setApiKey(value: string): Promise<void> {
  const trimmed = value.trim();
  if (Platform.OS === 'web') {
    if (trimmed) globalThis.localStorage?.setItem(KEY, trimmed);
    else globalThis.localStorage?.removeItem(KEY);
    return;
  }
  if (trimmed) await SecureStore.setItemAsync(KEY, trimmed);
  else await SecureStore.deleteItemAsync(KEY);
}
