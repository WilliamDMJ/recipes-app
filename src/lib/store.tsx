import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { getApiKey } from './apiKey';
import { identifyFood, rankRecipes, understandAnswer } from './claude';
import { DEMO, demoFindRecipes, demoIdentifyFood } from './demo';
import { guessCategory } from './guessCategory';
import { findCandidateRecipes } from './mealdb';
import { fitsTastes, hasAnyTastes } from './tastes';
import { useTastes } from './tastesStore';
import type { Category, Guess, Ingredient, Photo, Suggestion } from './types';
import { applyAnswer, guessFromText, mergeScanned, sameName } from './unsure';
import { putUseItUpFirst, soonItems } from './useItUp';

export class MissingKeyError extends Error {
  constructor() {
    super('Add your Anthropic API key in Settings first.');
  }
}

type State = {
  photos: Photo[];
  scannedPhotoIds: string[];
  ingredients: Ingredient[];
  assumeStaples: boolean;
  suggestions: Suggestion[];
};

type Store = State & {
  addPhotos: (photos: Photo[]) => void;
  removePhoto: (id: string) => void;
  /** Finds the food in these photos and adds it to the list. */
  scanPhotos: (photos: Photo[]) => Promise<void>;
  addIngredient: (name: string, category: Category) => void;
  removeIngredient: (id: string) => void;
  /** Marks an item to use soon, or clears the mark. */
  toggleUseSoon: (id: string) => void;
  /** The user picked what an unsure item is. */
  answerUnsure: (id: string, answer: Guess) => void;
  /** The user typed what an unsure item is, e.g. "it's sour cream". */
  explainUnsure: (id: string, text: string) => Promise<void>;
  setAssumeStaples: (value: boolean) => void;
  findRecipes: () => Promise<void>;
  startOver: () => void;
};

const StoreContext = createContext<Store | null>(null);

let counter = 0;
const newId = () => `i${Date.now()}-${counter++}`;

const initial: State = { photos: [], scannedPhotoIds: [], ingredients: [], assumeStaples: true, suggestions: [] };

async function requireKey(): Promise<string> {
  const key = await getApiKey();
  if (!key) throw new MissingKeyError();
  return key;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const { tastes } = useTastes();

  const addPhotos = useCallback((photos: Photo[]) => {
    setState((s) => ({ ...s, photos: [...s.photos, ...photos] }));
  }, []);

  const removePhoto = useCallback((id: string) => {
    setState((s) => ({ ...s, photos: s.photos.filter((p) => p.id !== id) }));
  }, []);

  const scanPhotos = useCallback(async (toScan: Photo[]) => {
    if (toScan.length === 0) return;
    const found = DEMO ? await demoIdentifyFood(toScan) : await identifyFood(await requireKey(), toScan);
    setState((s) => ({
      ...s,
      ingredients: mergeScanned(s.ingredients, found),
      scannedPhotoIds: [...s.scannedPhotoIds, ...toScan.map((p) => p.id)],
    }));
  }, []);

  const addIngredient = useCallback((name: string, category: Category) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((s) =>
      s.ingredients.some((i) => sameName(i.name, trimmed))
        ? s
        : { ...s, ingredients: [...s.ingredients, { id: newId(), name: trimmed, searchTerm: trimmed, category }] },
    );
  }, []);

  const removeIngredient = useCallback((id: string) => {
    setState((s) => ({ ...s, ingredients: s.ingredients.filter((i) => i.id !== id) }));
  }, []);

  const toggleUseSoon = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      ingredients: s.ingredients.map((i) =>
        i.id === id ? { ...i, useSoon: !i.useSoon, useSoonNote: i.useSoon ? undefined : i.useSoonNote } : i,
      ),
    }));
  }, []);

  const answerUnsure = useCallback((id: string, answer: Guess) => {
    setState((s) => ({ ...s, ingredients: applyAnswer(s.ingredients, id, answer) }));
  }, []);

  const explainUnsure = useCallback(
    async (id: string, text: string) => {
      const item = state.ingredients.find((i) => i.id === id);
      if (!item || !text.trim()) return;
      const local = guessFromText(text, item, guessCategory);
      let answer = local;
      if (!DEMO) {
        const key = await getApiKey();
        // If the AI can't be reached, go with what they typed.
        if (key) answer = await understandAnswer(key, item, text.trim()).catch(() => local);
      }
      if (answer) answerUnsure(id, answer);
    },
    [state.ingredients, answerUnsure],
  );

  const setAssumeStaples = useCallback((value: boolean) => setState((s) => ({ ...s, assumeStaples: value })), []);

  const findRecipes = useCallback(async () => {
    if (DEMO) {
      const demo = await demoFindRecipes(
        state.ingredients.map((i) => i.name),
        state.assumeStaples,
      );
      setState((s) => ({ ...s, suggestions: putUseItUpFirst(demo, state.ingredients) }));
      return;
    }
    const key = await requireKey();
    // The most useful ingredients come first (see identifyFood), so search with the top ones.
    // Use-soon items go first so the search finds recipes for them.
    const soon = soonItems(state.ingredients);
    const terms = [...soon, ...state.ingredients.filter((i) => !i.useSoon)].slice(0, 12).map((i) => i.searchTerm);
    // Look at more recipes when some will be dropped for the person's diet, allergies or dislikes.
    const found = await findCandidateRecipes(terms, hasAnyTastes(tastes) ? 25 : 15);
    if (found.length === 0) throw new Error('No recipes found for these ingredients. Try adding a few more.');
    const candidates = found.filter((r) => fitsTastes(r, tastes));
    if (candidates.length === 0)
      throw new Error(
        'None of the recipes found fit your tastes. Try adding more ingredients, or change your tastes in Settings.',
      );
    const suggestions = await rankRecipes(
      key,
      state.ingredients.map((i) => i.name),
      state.assumeStaples,
      candidates,
      soon.map((i) => i.name),
      tastes.cuisines,
    );
    if (suggestions.length === 0) throw new Error('No good matches found. Try adding a few more ingredients.');
    setState((s) => ({ ...s, suggestions: putUseItUpFirst(suggestions, state.ingredients) }));
  }, [state.ingredients, state.assumeStaples, tastes]);

  // Keep the user's cooking preference when starting a new scan.
  const startOver = useCallback(() => setState((s) => ({ ...initial, assumeStaples: s.assumeStaples })), []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      addPhotos,
      removePhoto,
      scanPhotos,
      addIngredient,
      removeIngredient,
      toggleUseSoon,
      answerUnsure,
      explainUnsure,
      setAssumeStaples,
      findRecipes,
      startOver,
    }),
    [
      state,
      addPhotos,
      removePhoto,
      scanPhotos,
      addIngredient,
      removeIngredient,
      toggleUseSoon,
      answerUnsure,
      explainUnsure,
      setAssumeStaples,
      findRecipes,
      startOver,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
