import { guessCategory } from './guessCategory';
import { CATEGORIES, type Category, type Suggestion } from './types';

/** One recipe that needs a shopping list item, and how much of it. */
export type ItemUse = { recipeId: string; recipeName: string; measure: string };

export type ShoppingItem = {
  /** Merge key: the same ingredient from two recipes gets the same key. */
  key: string;
  /** What the user sees, e.g. "Tomatoes". */
  name: string;
  category: Category;
  /** The recipes that need it. Empty for items the user typed in. */
  uses: ItemUse[];
  checked: boolean;
};

/**
 * Turns an ingredient name into a merge key, so "Tomatoes", "tomato" and " Tomato " are one item.
 * A simple English plural rule; it doesn't need to be perfect, only to catch the usual duplicates.
 */
export function itemKey(name: string): string {
  const words = name
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(' ')
    .filter(Boolean);
  // A name in another alphabet, e.g. "Молоко": use it as it is.
  if (words.length === 0) return /\p{L}/u.test(name) ? name.trim().toLowerCase() : '';
  const last = words.pop() ?? '';
  return [...words, singular(last)].join(' ');
}

function singular(word: string): string {
  if (word.length <= 3 || word.endsWith('ss')) return word;
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (/(o|ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s')) return word.slice(0, -1);
  return word;
}

/** The recipe's own wording and amount for a missing ingredient, when the recipe lists it. */
function findMeasure(s: Suggestion, name: string): { name: string; measure: string } {
  const key = itemKey(name);
  const match = s.recipe.ingredients.find((i) => itemKey(i.name) === key);
  return { name: match?.name ?? name, measure: match?.measure?.trim() ?? '' };
}

/** Adds a recipe's missing ingredients to the list, merging any that are already on it. */
export function addMissing(items: ShoppingItem[], s: Suggestion): ShoppingItem[] {
  const next = items.map((i) => ({ ...i, uses: [...i.uses] }));
  for (const missing of s.missing) {
    const key = itemKey(missing);
    if (!key) continue;
    const { measure } = findMeasure(s, missing);
    const use: ItemUse = { recipeId: s.recipe.id, recipeName: s.recipe.name, measure };
    const existing = next.find((i) => i.key === key);
    if (existing) {
      if (!existing.uses.some((u) => u.recipeId === use.recipeId)) existing.uses.push(use);
      // Needed again for a new recipe, so it goes back on the list.
      existing.checked = false;
    } else {
      next.push({
        key,
        name: tidyName(missing),
        category: guessCategory(missing) ?? 'Other',
        uses: [use],
        checked: false,
      });
    }
  }
  return next;
}

/** Adds an item the user typed in. Returns the list unchanged if it's already on it. */
export function addTyped(items: ShoppingItem[], name: string): ShoppingItem[] {
  const key = itemKey(name);
  if (!key) return items;
  const existing = items.find((i) => i.key === key);
  if (existing) return existing.checked ? items.map((i) => (i.key === key ? { ...i, checked: false } : i)) : items;
  return [...items, { key, name: tidyName(name), category: guessCategory(name) ?? 'Other', uses: [], checked: false }];
}

/** The recipe's missing ingredients that aren't on the list yet (or are already ticked off). */
export function notYetOnList(items: ShoppingItem[], s: Suggestion): string[] {
  return s.missing.filter((m) => {
    const item = items.find((i) => i.key === itemKey(m));
    return !item || item.checked || !item.uses.some((u) => u.recipeId === s.recipe.id);
  });
}

const tidyName = (name: string) => {
  const t = name.trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** "2 tbsp + 1 cup", or "" when no recipe gave an amount. */
export function amounts(item: ShoppingItem): string {
  return item.uses
    .map((u) => u.measure)
    .filter(Boolean)
    .join(' + ');
}

/** Items grouped by aisle, in the app's usual category order. Ticked-off items go last in each group. */
export function groupByCategory(items: ShoppingItem[]): { category: Category; items: ShoppingItem[] }[] {
  return CATEGORIES.map((category) => ({
    category,
    items: items.filter((i) => i.category === category).sort((a, b) => Number(a.checked) - Number(b.checked)),
  })).filter((g) => g.items.length > 0);
}

/** Plain text for Messages, Notes or Reminders: one item per line, still-to-buy items only. */
export function toText(items: ShoppingItem[]): string {
  const lines = ['Shopping list (Peekachef)'];
  for (const group of groupByCategory(items.filter((i) => !i.checked))) {
    lines.push('', group.category);
    for (const item of group.items) {
      const amount = amounts(item);
      lines.push(`- ${item.name}${amount ? ` (${amount})` : ''}`);
    }
  }
  return lines.join('\n');
}
