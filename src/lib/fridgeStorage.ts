import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { fromSaved, type SavedFridge } from './savedFridge';
import type { Photo } from './types';

// Keeps the fridge on the phone between visits (see savedFridge.ts for what is kept).
// On a phone, photos are copied out of the cache, which the system can empty, into the app's own
// folder. On the web, a photo that only lives in this page (a blob: link) is kept as data instead.

const STORAGE_KEY = 'fridge_v1';
const isWeb = Platform.OS === 'web';

function photoFolder(): Directory {
  return new Directory(Paths.document, 'fridge-photos');
}

export async function loadFridge(): Promise<SavedFridge | null> {
  try {
    const saved = fromSaved(await AsyncStorage.getItem(STORAGE_KEY));
    if (!saved || isWeb) return saved;
    // An app update can move the app's folder on iPhone: point kept photos at where they are now.
    const folder = photoFolder();
    const photos = saved.photos.map((p) => {
      const name = p.uri.match(/\/fridge-photos\/([^/]+)$/)?.[1];
      return name ? { ...p, uri: new File(folder, name).uri } : p;
    });
    return { ...saved, photos };
  } catch {
    return null;
  }
}

export async function saveFridge(saved: SavedFridge): Promise<void> {
  if (saved.photos.length === 0 && saved.ingredients.length === 0) {
    await clearFridge();
    return;
  }
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Out of room (web storage is small): keep the food list at least, without the photos.
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, photos: [] })).catch(() => {});
  }
  if (!isWeb) removeUnusedPhotoFiles(saved.photos.map((p) => p.uri));
}

/** "Clear all": forgets the saved fridge and deletes its photos. */
export async function clearFridge(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  if (isWeb) return;
  try {
    const folder = photoFolder();
    if (folder.exists) folder.delete();
  } catch {
    // Nothing to delete.
  }
}

/** A link to the photo that still works next time the app opens. */
export async function keepPhoto(photo: Photo): Promise<string> {
  if (isWeb) {
    return photo.uri.startsWith('blob:') && photo.base64 ? `data:image/jpeg;base64,${photo.base64}` : photo.uri;
  }
  const folder = photoFolder();
  if (!photo.uri.startsWith('file:') || photo.uri.startsWith(folder.uri)) return photo.uri;
  try {
    folder.create({ idempotent: true, intermediates: true });
    const kept = new File(folder, `${photo.id}.jpg`);
    if (!kept.exists) new File(photo.uri).copy(kept);
    return kept.uri;
  } catch {
    return photo.uri;
  }
}

function removeUnusedPhotoFiles(inUse: string[]) {
  try {
    const folder = photoFolder();
    if (!folder.exists) return;
    for (const item of folder.list()) {
      if (item instanceof File && !inUse.includes(item.uri)) item.delete();
    }
  } catch {
    // Leave them; they are cleared with Clear all.
  }
}
