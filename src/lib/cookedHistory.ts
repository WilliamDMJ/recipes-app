import type { Suggestion } from './types';

// "Cooked before": every recipe the person selected to cook, newest first, so they can cook it
// again. Each recipe appears once, with how many times it was cooked and when.

export type CookedEntry = Suggestion & {
  /** When it was last cooked (ms since 1970). */
  cookedAt: number;
  /** Every time it was cooked, oldest first. */
  times: number[];
};

/** Adds a cook of this recipe and moves it to the top. */
export function addCook(history: readonly CookedEntry[], s: Suggestion, at: number): CookedEntry[] {
  const before = history.find((h) => h.recipe.id === s.recipe.id);
  const times = [...(before?.times ?? []), at];
  return [{ ...s, cookedAt: at, times }, ...history.filter((h) => h.recipe.id !== s.recipe.id)];
}

/** Takes back one cook (the person changed their mind). The recipe goes if it was its only one. */
export function undoCook(history: readonly CookedEntry[], recipeId: string, at: number): CookedEntry[] {
  const entry = history.find((h) => h.recipe.id === recipeId);
  if (!entry) return [...history];
  const times = entry.times.filter((t) => t !== at);
  const rest = history.filter((h) => h.recipe.id !== recipeId);
  if (times.length === 0) return rest;
  const updated = { ...entry, times, cookedAt: times[times.length - 1] };
  return [...rest, updated].sort((a, b) => b.cookedAt - a.cookedAt);
}

/** "Today", "Yesterday", "3 days ago", or a date like "12 Dec". */
export function whenCooked(at: number, now: number): string {
  const day = (t: number) => {
    const d = new Date(t);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  };
  const days = day(now) - day(at);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  const d = new Date(at);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return `${d.getDate()} ${months[d.getMonth()]}${sameYear ? '' : ` ${d.getFullYear()}`}`;
}
