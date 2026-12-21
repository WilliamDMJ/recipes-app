import type { Ingredient, Photo } from './types';

// The fridge is kept on the phone between visits: the photos already scanned and the food list,
// including what "Select this recipe" took out. Recipes on screen and the undo for the last cook
// are not kept: they are for this visit only.

export type SavedPhoto = { id: string; uri: string };

export type SavedFridge = {
  version: 1;
  photos: SavedPhoto[];
  ingredients: Ingredient[];
  /** When the fridge last changed (ms since 1970). */
  savedAt: number;
};

/** What to keep: only photos that have been scanned, without the photo data sent to the AI. */
export function toSaved(
  photos: readonly Photo[],
  scannedPhotoIds: readonly string[],
  ingredients: readonly Ingredient[],
  savedAt: number,
): SavedFridge {
  return {
    version: 1,
    photos: photos.filter((p) => scannedPhotoIds.includes(p.id)).map((p) => ({ id: p.id, uri: p.uri })),
    ingredients: [...ingredients],
    savedAt,
  };
}

/** Reads what was kept. Anything unreadable gives null, so the app starts empty. */
export function fromSaved(raw: string | null): SavedFridge | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SavedFridge>;
    if (data?.version !== 1 || !Array.isArray(data.photos) || !Array.isArray(data.ingredients)) return null;
    const photos = data.photos.filter(
      (p): p is SavedPhoto => !!p && typeof p.id === 'string' && typeof p.uri === 'string' && p.uri !== '',
    );
    const ingredients = data.ingredients.filter(
      (i): i is Ingredient => !!i && typeof i.id === 'string' && typeof i.name === 'string',
    );
    if (photos.length === 0 && ingredients.length === 0) return null;
    return { version: 1, photos, ingredients, savedAt: typeof data.savedAt === 'number' ? data.savedAt : 0 };
  } catch {
    return null;
  }
}

/** Photos as the app uses them again. They are already scanned, so no photo data is needed. */
export function restoredPhotos(saved: SavedFridge): Photo[] {
  return saved.photos.map((p) => ({ id: p.id, uri: p.uri, base64: '' }));
}
