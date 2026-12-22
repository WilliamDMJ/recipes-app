import type { Ingredient, Suggestion } from './types';

// "Select this recipe": the person is cooking it now. What the recipe uses comes out of their
// fridge list, and the other recipes are checked again against what's left.
//
// The fridge list has no amounts, so a used item comes out whole. The person can put back
// anything they still have some of.

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The fridge items this recipe uses, as they appear in the fridge list. */
export function usedFromFridge(s: Suggestion, ingredients: readonly Ingredient[]): Ingredient[] {
  return ingredients.filter((i) => s.fromFridge.some((name) => same(name, i.name)));
}

/** The fridge list once the used items are taken out. */
export function takeOut(ingredients: readonly Ingredient[], used: readonly Ingredient[]): Ingredient[] {
  const gone = new Set(used.map((i) => i.id));
  return ingredients.filter((i) => !gone.has(i.id));
}

/** Puts items back on the fridge list (once each), where they were before. */
export function putBack(
  ingredients: readonly Ingredient[],
  items: readonly Ingredient[],
  order: readonly Ingredient[],
): Ingredient[] {
  const now = [...ingredients];
  for (const item of items) if (!now.some((i) => i.id === item.id || same(i.name, item.name))) now.push(item);
  const rank = new Map(order.map((i, n) => [i.id, n]));
  return now.sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));
}

/**
 * The other recipes, checked against what's left: anything they used that is gone now moves to
 * "missing". Recipes that no longer use anything from the fridge are dropped. Best first: fewest
 * missing, then the ones that use the most of what's left. `atHome` says which foods are basics the
 * person always has (from Settings), which are never missing.
 */
export function whatsLeftCanMake(
  suggestions: readonly Suggestion[],
  cookedId: string | undefined,
  left: readonly Ingredient[],
  atHome: (name: string) => boolean = () => false,
): Suggestion[] {
  const stillHave = (name: string) => left.some((i) => same(i.name, name));
  return suggestions
    .filter((s) => s.recipe.id !== cookedId)
    .map((s, order) => {
      const fromFridge = s.fromFridge.filter(stillHave);
      const gone = s.fromFridge.filter((n) => !stillHave(n));
      if (gone.length === 0) return { s, order };
      const missing = [...s.missing, ...gone.filter((g) => !atHome(g) && !s.missing.some((m) => same(m, g)))];
      const usesUp = s.usesUp?.filter(stillHave);
      return { s: { ...s, fromFridge, missing, usesUp }, order };
    })
    .filter(({ s }) => s.fromFridge.length > 0)
    .sort(
      (a, b) =>
        a.s.missing.length - b.s.missing.length || b.s.fromFridge.length - a.s.fromFridge.length || a.order - b.order,
    )
    .map(({ s }) => s);
}
