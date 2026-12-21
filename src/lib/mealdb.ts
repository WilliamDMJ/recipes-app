import { splitLongSteps } from './recipeDetail';
import type { Recipe } from './types';

// TheMealDB: free recipe collection with a photo for every dish.
// "1" is the public test key, fine for development. A public app release needs
// a supporter key from https://www.themealdb.com/api.php
const BASE = 'https://www.themealdb.com/api/json/v1/1';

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
      .map((s) => s.replace(/^\s*(step\s*)?\d+[.):]?\s*/i, '').trim())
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
 * Finds recipes that use the most of the given ingredients.
 * Searches each ingredient, counts how many of them each recipe uses, and loads
 * the full details of the best `limit` recipes.
 */
export async function findCandidateRecipes(searchTerms: string[], limit = 15): Promise<Recipe[]> {
  const unique = [...new Set(searchTerms.map((t) => t.trim()).filter(Boolean))];
  const lists = await Promise.all(unique.map((t) => mealsWithIngredient(t).catch(() => [])));

  const hits = new Map<string, number>();
  for (const list of lists) for (const meal of list) hits.set(meal.idMeal, (hits.get(meal.idMeal) ?? 0) + 1);

  const bestIds = [...hits.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);

  const recipes = await Promise.all(bestIds.map((id) => lookupRecipe(id).catch(() => null)));
  return recipes.filter((r): r is Recipe => r !== null);
}
