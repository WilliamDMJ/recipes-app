import * as SecureStore from 'expo-secure-store';

// First version only: the Anthropic API key is pasted into the app and kept in the
// phone's secure storage. Before a public release, move the AI calls behind a small
// server so the key never ships inside the app.
const KEY = 'anthropic_api_key';

export async function getApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY);
}

export async function setApiKey(value: string): Promise<void> {
  const trimmed = value.trim();
  if (trimmed) await SecureStore.setItemAsync(KEY, trimmed);
  else await SecureStore.deleteItemAsync(KEY);
}
