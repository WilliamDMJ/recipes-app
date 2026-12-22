import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getApiKey } from './apiKey';
import { identifyFood, rankRecipes, understandAnswer } from './claude';
import { putBack, takeOut, usedFromFridge, whatsLeftCanMake } from './cooking';
import { DEMO, demoFindRecipes, demoIdentifyFood } from './demo';
import { clearFridge, keepPhoto, loadFridge, saveFridge } from './fridgeStorage';
import { guessCategory } from './guessCategory';
import { loadRecipes, searchRecipeIds } from './mealdb';
import { restoredPhotos, toSaved } from './savedFridge';
import { hasUnseen, nextUnseen, RECIPES_PER_BATCH } from './recipeBatches';
import { dropBasicsFromMissing, fitsAppliances, isBasicAtHome } from './kitchen';
import { useKitchen } from './kitchenStore';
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
  /** The recipes on screen now: at most 10 (RECIPES_PER_BATCH). */
  suggestions: Suggestion[];
  /** Every recipe shown or looked at for this scan, so "Show 10 new recipes" never repeats one. */
  seenRecipeIds: string[];
  /** Whether there are recipes for these ingredients that haven't been shown yet. */
  moreRecipes: boolean;
  /** The recipe the person selected to cook, and what it took out of the fridge list. */
  cooking: Cooking | null;
  /** When the fridge was last saved, if it came back from the last visit (null for a new scan). */
  restoredAt: number | null;
};

export type Cooking = {
  suggestion: Suggestion;
  /** When it was selected; also identifies this cook in "Cooked before". */
  at: number;
  /** Fridge items the recipe used, taken off the list. Ones put back are no longer here. */
  removed: Ingredient[];
  /** The fridge list and recipes from just before, so it can all be undone. */
  before: { ingredients: Ingredient[]; suggestions: Suggestion[] };
};

type Store = State & {
  /** False until the fridge from the last visit has been read. */
  loaded: boolean;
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
  /** Finds the best 10 recipes for the ingredients. */
  findRecipes: () => Promise<void>;
  /**
   * Replaces the recipes on screen with 10 new ones for the same ingredients.
   * When every recipe has been shown, starts again from the best ones.
   */
  refreshRecipes: () => Promise<void>;
  /**
   * "Select this recipe": takes what it uses out of the fridge list and checks the other recipes
   * against what's left.
   */
  selectRecipe: (s: Suggestion, at: number) => void;
  /** The person still has some of a used item: put it back on the fridge list. */
  putBackUsed: (id: string) => void;
  /** Not cooking it after all: the fridge list and recipes go back to how they were. */
  unselectRecipe: () => void;
  /** "Clear all": empties the fridge, here and on the phone, to start a new scan. */
  clearAll: () => void;
};

const StoreContext = createContext<Store | null>(null);

let counter = 0;
const newId = () => `i${Date.now()}-${counter++}`;

const initial: State = {
  photos: [],
  scannedPhotoIds: [],
  ingredients: [],
  suggestions: [],
  seenRecipeIds: [],
  moreRecipes: false,
  cooking: null,
  restoredAt: null,
};

const recipeId = (s: Suggestion) => s.recipe.id;
const sameId = (id: string) => id;

type Batch = {
  batch: Suggestion[];
  seen: string[];
  more: boolean;
  anyFitTastes: boolean;
};

const NO_APPLIANCE_FIT =
  'The recipes found all need an appliance you haven’t ticked. Try adding more ingredients, or check Appliances in Settings.';

async function requireKey(): Promise<string> {
  const key = await getApiKey();
  if (!key) throw new MissingKeyError();
  return key;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);
  const { tastes } = useTastes();
  const { kitchen } = useKitchen();

  // The fridge from the last visit: its photos and the food list, as the last cook left it.
  useEffect(() => {
    let cancelled = false;
    loadFridge()
      .then((saved) => {
        if (cancelled || !saved) return;
        setState((s) =>
          // Something was added before loading finished: keep that instead.
          s.photos.length > 0 || s.ingredients.length > 0
            ? s
            : {
                ...s,
                photos: restoredPhotos(saved),
                scannedPhotoIds: saved.photos.map((p) => p.id),
                ingredients: saved.ingredients,
                restoredAt: saved.savedAt,
              },
        );
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save the fridge whenever it changes. Saves run one after another, so an older one can't win.
  const saving = useRef<Promise<void>>(Promise.resolve());
  const keptUris = useRef(new Map<string, string>());
  const { photos, scannedPhotoIds, ingredients } = state;
  useEffect(() => {
    if (!loaded) return;
    saving.current = saving.current.then(async () => {
      const scanned = photos.filter((p) => scannedPhotoIds.includes(p.id));
      const kept = await Promise.all(
        scanned.map(async (p) => {
          let uri = keptUris.current.get(p.id);
          if (!uri) {
            uri = await keepPhoto(p);
            keptUris.current.set(p.id, uri);
          }
          return { ...p, uri };
        }),
      );
      await saveFridge(toSaved(kept, scannedPhotoIds, ingredients, Date.now()));
    }).catch(() => {});
  }, [loaded, photos, scannedPhotoIds, ingredients]);

  const addPhotos = useCallback((photos: Photo[]) => {
    // Nothing picked: the fridge is still the one from last time.
    if (photos.length === 0) return;
    setState((s) => ({ ...s, photos: [...s.photos, ...photos], restoredAt: null }));
  }, []);

  const removePhoto = useCallback((id: string) => {
    setState((s) => ({ ...s, photos: s.photos.filter((p) => p.id !== id) }));
  }, []);

  // The photos on screen right now, for a scan that finishes after some were removed.
  const currentPhotos = useRef(state.photos);
  currentPhotos.current = state.photos;

  const scanPhotos = useCallback(async function scan(toScan: Photo[]): Promise<void> {
    if (toScan.length === 0) return;
    const found = DEMO ? await demoIdentifyFood(toScan) : await identifyFood(await requireKey(), toScan);
    // Some of the photos were removed while the scan ran: the results can't be split by photo,
    // so look again at only the ones that are left.
    const left = toScan.filter((p) => currentPhotos.current.some((q) => q.id === p.id));
    if (left.length > 0 && left.length < toScan.length) return scan(left);
    setState((s) =>
      // The photos were removed, or Clear all was tapped, while the scan ran: drop what it found.
      toScan.some((p) => s.photos.some((q) => q.id === p.id))
        ? {
            ...s,
            ingredients: mergeScanned(s.ingredients, found),
            scannedPhotoIds: [...s.scannedPhotoIds, ...toScan.map((p) => p.id)],
          }
        : s,
    );
  }, []);

  const addIngredient = useCallback((name: string, category: Category) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((s) =>
      s.ingredients.some((i) => sameName(i.name, trimmed))
        ? s
        : {
            ...s,
            ingredients: [...s.ingredients, { id: newId(), name: trimmed, searchTerm: trimmed, category }],
          },
    );
  }, []);

  const removeIngredient = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      ingredients: s.ingredients.filter((i) => i.id !== id),
    }));
  }, []);

  const toggleUseSoon = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      ingredients: s.ingredients.map((i) =>
        i.id === id
          ? {
              ...i,
              useSoon: !i.useSoon,
              useSoonNote: i.useSoon ? undefined : i.useSoonNote,
            }
          : i,
      ),
    }));
  }, []);

  const answerUnsure = useCallback((id: string, answer: Guess) => {
    setState((s) => ({
      ...s,
      ingredients: applyAnswer(s.ingredients, id, answer),
    }));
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

  // Every recipe found for the current ingredients, best first: full suggestions in demo mode,
  // recipe ids from the collection otherwise (details are loaded a batch at a time).
  const pool = useRef<{ demo: Suggestion[]; ids: string[] }>({
    demo: [],
    ids: [],
  });

  const atHome = useCallback((name: string) => isBasicAtHome(name, kitchen.basics), [kitchen.basics]);

  /** The next (up to) 10 recipes nobody has seen yet. */
  const pickBatch = useCallback(
    async (seen: string[]): Promise<Batch> => {
      if (DEMO) {
        // The samples were matched when the search ran: check them against what's in the fridge now.
        const all = putUseItUpFirst(
          whatsLeftCanMake(pool.current.demo, undefined, state.ingredients, atHome),
          state.ingredients,
        );
        const batch = nextUnseen(all, seen, recipeId, RECIPES_PER_BATCH);
        const nowSeen = [...seen, ...batch.map(recipeId)];
        return {
          batch,
          seen: nowSeen,
          more: hasUnseen(all, nowSeen, recipeId),
          anyFitTastes: true,
        };
      }
      const key = await requireKey();
      const ids = pool.current.ids;
      const soon = soonItems(state.ingredients);
      // Look at more recipes when some will be dropped for the person's diet, allergies or dislikes.
      const lookAt = hasAnyTastes(tastes) ? 25 : 20;
      let nowSeen = seen;
      let anyFitTastes = false;
      // If none of the next recipes fit, try a couple more groups before giving up.
      for (let round = 0; round < 3; round++) {
        const batchIds = nextUnseen(ids, nowSeen, sameId, lookAt);
        if (batchIds.length === 0) break;
        nowSeen = [...nowSeen, ...batchIds];
        const candidates = (await loadRecipes(batchIds)).filter(
          (r) => fitsTastes(r, tastes) && fitsAppliances(r, kitchen.appliances),
        );
        if (candidates.length === 0) continue;
        anyFitTastes = true;
        const ranked = await rankRecipes(
          key,
          state.ingredients.map((i) => i.name),
          kitchen.basics,
          candidates,
          soon.map((i) => i.name),
          tastes.cuisines,
        );
        if (ranked.length > 0) {
          const batch = putUseItUpFirst(
            dropBasicsFromMissing(ranked.slice(0, RECIPES_PER_BATCH), kitchen.basics),
            state.ingredients,
          );
          return {
            batch,
            seen: nowSeen,
            more: hasUnseen(ids, nowSeen, sameId),
            anyFitTastes,
          };
        }
      }
      return { batch: [], seen: nowSeen, more: false, anyFitTastes };
    },
    [state.ingredients, kitchen, tastes, atHome],
  );

  /** The batch, checked again if food left the fridge list (cooked or removed) while it was being picked. */
  const forFridgeNow = useCallback(
    (batch: Suggestion[], now: State) =>
      state.ingredients.every((i) => now.ingredients.some((n) => n.id === i.id))
        ? batch
        : whatsLeftCanMake(batch, now.cooking?.suggestion.recipe.id, now.ingredients, atHome),
    [state.ingredients, atHome],
  );

  const findRecipes = useCallback(async () => {
    if (DEMO) {
      const found = await demoFindRecipes(
        state.ingredients.map((i) => i.name),
        kitchen.basics,
      );
      const demo = found.filter((s) => fitsAppliances(s.recipe, kitchen.appliances));
      if (found.length > 0 && demo.length === 0) throw new Error(NO_APPLIANCE_FIT);
      pool.current = {
        demo: putUseItUpFirst(demo, state.ingredients),
        ids: [],
      };
    } else {
      await requireKey();
      // The most useful ingredients come first (see identifyFood), so search with the top ones.
      // Use-soon items go first so the search finds recipes for them.
      const soon = soonItems(state.ingredients);
      const terms = [...soon, ...state.ingredients.filter((i) => !i.useSoon)].slice(0, 12).map((i) => i.searchTerm);
      const ids = await searchRecipeIds(terms);
      if (ids.length === 0) throw new Error('No recipes found for these ingredients. Try adding a few more.');
      pool.current = { demo: [], ids };
    }
    const { batch, seen, more, anyFitTastes } = await pickBatch([]);
    if (!anyFitTastes)
      throw new Error(
        'None of the recipes found fit your tastes and appliances. Try adding more ingredients, or change them in Settings.',
      );
    if (batch.length === 0) throw new Error('No good matches found. Try adding a few more ingredients.');
    setState((s) => ({
      ...s,
      suggestions: forFridgeNow(batch, s),
      seenRecipeIds: seen,
      moreRecipes: more,
      // A new search is for what's in the fridge now, so the last cook can't be undone here any more.
      cooking: null,
    }));
  }, [state.ingredients, kitchen, pickBatch, forFridgeNow]);

  const refreshRecipes = useCallback(async () => {
    // Once every recipe has been shown, go round again from the best ones.
    const startAgain = !state.moreRecipes;
    if (DEMO) await new Promise((resolve) => setTimeout(resolve, 900));
    const { batch, seen, more } = await pickBatch(startAgain ? [] : state.seenRecipeIds);
    if (batch.length === 0) {
      // Nothing new fits after all: keep what's on screen and offer to start again.
      setState((s) => ({ ...s, moreRecipes: false }));
      return;
    }
    setState((s) => ({
      ...s,
      suggestions: forFridgeNow(batch, s),
      seenRecipeIds: seen,
      moreRecipes: more,
    }));
  }, [state.moreRecipes, state.seenRecipeIds, pickBatch, forFridgeNow]);

  const selectRecipe = useCallback((chosen: Suggestion, at: number) => {
    setState((s) => {
      // Cooking something new: whatever was selected before stays cooked.
      const used = usedFromFridge(chosen, s.ingredients);
      const ingredients = takeOut(s.ingredients, used);
      return {
        ...s,
        ingredients,
        suggestions: whatsLeftCanMake(s.suggestions, chosen.recipe.id, ingredients, atHome),
        cooking: {
          suggestion: chosen,
          at,
          removed: used,
          before: { ingredients: s.ingredients, suggestions: s.suggestions },
        },
      };
    });
  }, [atHome]);

  const putBackUsed = useCallback((id: string) => {
    setState((s) => {
      const c = s.cooking;
      const item = c?.removed.find((i) => i.id === id);
      if (!c || !item) return s;
      const ingredients = putBack(s.ingredients, [item], c.before.ingredients);
      return {
        ...s,
        ingredients,
        suggestions: whatsLeftCanMake(c.before.suggestions, c.suggestion.recipe.id, ingredients, atHome),
        cooking: { ...c, removed: c.removed.filter((i) => i.id !== id) },
      };
    });
  }, [atHome]);

  const unselectRecipe = useCallback(() => {
    setState((s) =>
      s.cooking
        ? {
            ...s,
            ingredients: putBack(s.ingredients, s.cooking.removed, s.cooking.before.ingredients),
            suggestions: s.cooking.before.suggestions,
            cooking: null,
          }
        : s,
    );
  }, []);

  const clearAll = useCallback(() => {
    pool.current = { demo: [], ids: [] };
    keptUris.current.clear();
    setState(initial);
    saving.current = saving.current.then(clearFridge).catch(() => {});
  }, []);

  const value = useMemo<Store>(
    () => ({
      ...state,
      loaded,
      addPhotos,
      removePhoto,
      scanPhotos,
      addIngredient,
      removeIngredient,
      toggleUseSoon,
      answerUnsure,
      explainUnsure,
      findRecipes,
      refreshRecipes,
      selectRecipe,
      putBackUsed,
      unselectRecipe,
      clearAll,
    }),
    [
      state,
      loaded,
      addPhotos,
      removePhoto,
      scanPhotos,
      addIngredient,
      removeIngredient,
      toggleUseSoon,
      answerUnsure,
      explainUnsure,
      findRecipes,
      refreshRecipes,
      selectRecipe,
      putBackUsed,
      unselectRecipe,
      clearAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
