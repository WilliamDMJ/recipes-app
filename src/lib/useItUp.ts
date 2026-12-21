import type { Ingredient, Suggestion } from './types';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The items marked to use soon, in list order. */
export function soonItems(ingredients: Ingredient[]): Ingredient[] {
  return ingredients.filter((i) => i.useSoon);
}

/**
 * Notes which use-soon items each recipe uses, then moves recipes that use any of them to the top.
 * Recipes keep their order otherwise, so the best match still comes first within each group, and
 * among the use-it-up recipes the ones that use more of those items come first.
 */
export function putUseItUpFirst(suggestions: Suggestion[], ingredients: Ingredient[]): Suggestion[] {
  const soon = soonItems(ingredients);
  const tagged = suggestions.map((s) => ({
    ...s,
    usesUp: soon.filter((i) => s.fromFridge.some((f) => same(f, i.name))).map((i) => i.name),
  }));
  if (soon.length === 0) return tagged;
  return tagged
    .map((s, index) => ({ s, index }))
    .sort((a, b) => (b.s.usesUp?.length ?? 0) - (a.s.usesUp?.length ?? 0) || a.index - b.index)
    .map(({ s }) => s);
}

/** "spinach", "spinach and tomatoes", "spinach, tomatoes and feta". */
export function listNames(names: string[]): string {
  const lower = names.map((n) => n.toLowerCase());
  if (lower.length <= 1) return lower.join('');
  return `${lower.slice(0, -1).join(', ')} and ${lower[lower.length - 1]}`;
}
