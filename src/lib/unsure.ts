import type { Category, Guess, Ingredient } from './types';

// Items the AI wasn't sure about. The app shows them in a "Quick check" card and asks the user what
// they are, instead of guessing silently or leaving them out.

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function unsureItems(ingredients: Ingredient[]): Ingredient[] {
  return ingredients.filter((i) => i.unsure);
}

/** The choices to offer: the AI's best guess first, then the other things it could be, without repeats. */
export function choicesFor(item: Ingredient): Guess[] {
  const best: Guess = { name: item.name, searchTerm: item.searchTerm, category: item.category };
  const choices = [best];
  for (const alt of item.unsure?.alternatives ?? []) {
    if (alt.name.trim() && !choices.some((c) => sameName(c.name, alt.name))) choices.push(alt);
  }
  return choices.slice(0, 4);
}

/** "Is this Yogurt or Sour cream?", "Is this Feta, Halloumi or Paneer?", or "Is this Yogurt?" */
export function unsureQuestion(item: Ingredient): string {
  const names = choicesFor(item).map((c) => c.name);
  if (names.length === 1) return `Is this ${names[0]}?`;
  return `Is this ${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}?`;
}

/**
 * Turns what the user typed ("it's sour cream", "leftover chilli") into an item, without the AI.
 * Used in the demo and when the AI can't be reached. `categoryOf` guesses the type from the name.
 */
export function guessFromText(
  text: string,
  fallback: Guess,
  categoryOf: (name: string) => Category | undefined,
): Guess | null {
  let name = text
    .trim()
    .replace(/[.!]+$/, '')
    .replace(/^(no[,.!]?\s+)?(it'?s|it’s|it is|this is|that'?s|that’s|that is|they'?re|they are)\s+/i, '')
    .replace(/^(a|an|some)\s+/i, '')
    .trim();
  if (!name) return null;
  name = name.charAt(0).toUpperCase() + name.slice(1);
  return { name, searchTerm: name, category: categoryOf(name) ?? fallback.category };
}

let counter = 0;
const newId = () => `i${Date.now()}-${counter++}`;

/** Adds what a scan found to the list, merging items already there. */
export function mergeScanned(list: Ingredient[], found: Omit<Ingredient, 'id'>[]): Ingredient[] {
  const merged = [...list];
  for (const item of found) {
    const existing = merged.findIndex((m) => sameName(m.name, item.name));
    if (existing === -1) {
      merged.push({ id: newId(), ...item });
      continue;
    }
    let next = merged[existing];
    // Seen again in another photo looking past its best: mark it, but never clear a mark.
    if (item.useSoon && !next.useSoon) next = { ...next, useSoon: true, useSoonNote: item.useSoonNote };
    // Seen clearly in another photo: no need to ask about it any more.
    if (next.unsure && !item.unsure) next = { ...next, unsure: undefined };
    merged[existing] = next;
  }
  return merged;
}

/**
 * Applies the user's answer to an unsure item. If the answer names something already on the list,
 * the two are merged into one.
 */
export function applyAnswer(list: Ingredient[], id: string, answer: Guess): Ingredient[] {
  const item = list.find((i) => i.id === id);
  if (!item) return list;
  const duplicate = list.find((i) => i.id !== id && sameName(i.name, answer.name));
  if (duplicate) {
    return list
      .filter((i) => i.id !== id)
      .map((i) =>
        i.id === duplicate.id && item.useSoon && !i.useSoon
          ? { ...i, useSoon: true, useSoonNote: item.useSoonNote }
          : i,
      );
  }
  return list.map((i) =>
    i.id === id
      ? { ...i, name: answer.name.trim(), searchTerm: answer.searchTerm.trim() || answer.name.trim(), category: answer.category, unsure: undefined }
      : i,
  );
}
