/**
 * "Find recipes" shows at most 10 recipes at a time, so the list never feels overwhelming.
 * "Show 10 new recipes" replaces them with the next 10 for the same ingredients, skipping any
 * the person has already seen in this scan.
 */
export const RECIPES_PER_BATCH = 10;

/** The first `size` items whose id is not in `seen`, in their original order. */
export function nextUnseen<T>(items: T[], seen: Iterable<string>, idOf: (item: T) => string, size: number): T[] {
  const skip = new Set(seen);
  const out: T[] = [];
  for (const item of items) {
    if (out.length >= size) break;
    const id = idOf(item);
    if (skip.has(id)) continue;
    skip.add(id);
    out.push(item);
  }
  return out;
}

/** Whether any item has an id that is not in `seen`. */
export function hasUnseen<T>(items: T[], seen: Iterable<string>, idOf: (item: T) => string): boolean {
  return nextUnseen(items, seen, idOf, 1).length > 0;
}
