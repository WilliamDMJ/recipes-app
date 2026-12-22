import { splitLongSteps } from './recipeDetail';
import type { Recipe } from './types';

// TheMealDB: free recipe collection with a photo for every dish.
// "1" is the public test key, fine for development. A public app release needs
// a supporter key from https://www.themealdb.com/api.php
const BASE = 'https://www.themealdb.com/api/json/v1/1';

const UNREACHABLE = 'Couldn’t reach the recipe collection. Check your internet connection and try again.';

// The number in front of a step: "1.", "2)", "Step 3:", "4 Bake it" or alone on its line. Not an
// amount or time the step starts with: "30 minutes before serving", "1.5 litres of water".
const STEP_NUMBER = /^\s*(?:[Ss][Tt][Ee][Pp]\s*\d+[.):]?|\d+(?:[.):](?!\d)|\s*$|\s+(?=[-–]?\s*[A-Z])))\s*/;

type MealSummary = { idMeal: string; strMeal: string; strMealThumb: string };
type MealFull = Record<string, string | null>;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Recipe collection returned ${res.status}`);
  return (await res.json()) as T;
}

/** Recipes that use one ingredient, e.g. "Chicken Breast". */
async function mealsWithIngredient(term: string): Promise<MealSummary[]> {
  const param = encodeURIComponent(term.trim().toLowerCase().replace(/\s+/g, '_'));
  const data = await getJson<{ meals: MealSummary[] | null }>(`${BASE}/filter.php?i=${param}`);
  return data.meals ?? [];
}

export async function lookupRecipe(id: string): Promise<Recipe | null> {
  const data = await getJson<{ meals: MealFull[] | null }>(`${BASE}/lookup.php?i=${encodeURIComponent(id)}`);
  const meal = data.meals?.[0];
  return meal ? toRecipe(meal) : null;
}

function toRecipe(m: MealFull): Recipe {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = m[`strIngredient${i}`]?.trim();
    if (name) ingredients.push({ name, measure: m[`strMeasure${i}`]?.trim() ?? '' });
  }
  // Some recipes come as one long paragraph: split those into shorter steps.
  const steps = splitLongSteps(
    (m.strInstructions ?? '')
      .split(/\r?\n+/)
      .map((s) => s.replace(STEP_NUMBER, '').trim())
      .filter((s) => s.length > 2),
  );
  return {
    id: m.idMeal ?? '',
    name: m.strMeal ?? 'Recipe',
    imageUrl: m.strMealThumb ?? '',
    category: m.strCategory ?? '',
    cuisine: m.strArea ?? '',
    ingredients,
    steps,
    sourceUrl: m.strSource || undefined,
    youtubeUrl: m.strYoutube || undefined,
  };
}

/**
 * Ids of every recipe that uses any of the given ingredients, those using the most of them first.
 * Only the search lists are loaded here; `loadRecipes` gets full details for a batch at a time.
 */
export async function searchRecipeIds(searchTerms: string[]): Promise<string[]> {
  const unique = [...new Set(searchTerms.map((t) => t.trim()).filter(Boolean))];
  const results = await Promise.allSettled(unique.map((t) => mealsWithIngredient(t)));
  // One failed search is skipped, but if none got through, the recipe collection can't be reached.
  if (results.length > 0 && results.every((r) => r.status === 'rejected')) {
    throw new Error(UNREACHABLE);
  }
  const lists = results.map((r) => (r.status === 'fulfilled' ? r.value : []));

  const hits = new Map<string, number>();
  for (const list of lists) for (const meal of list) hits.set(meal.idMeal, (hits.get(meal.idMeal) ?? 0) + 1);

  // Stable sort: on a tie, recipes found for the first (most useful) ingredients stay first.
  return [...hits.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** Full details for these recipes. Any that fail to load are left out, unless none could be loaded. */
export async function loadRecipes(ids: string[]): Promise<Recipe[]> {
  const results = await Promise.allSettled(ids.map((id) => lookupRecipe(id)));
  if (results.length > 0 && results.every((r) => r.status === 'rejected')) throw new Error(UNREACHABLE);
  return results.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
}
