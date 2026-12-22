export type Photo = {
  id: string;
  /** Local file URI, used for the thumbnail. */
  uri: string;
  /** Downscaled JPEG as base64, sent to the AI. */
  base64: string;
};

export const CATEGORIES = [
  'Produce',
  'Dairy & eggs',
  'Meat & fish',
  'Bread & grains',
  'Frozen',
  'Pantry & sauces',
  'Drinks',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** What an item is: the name shown, the name used to search recipes, and its type. */
export type Guess = {
  /** What the user sees, e.g. "Cheddar". */
  name: string;
  /** Generic name used to search the recipe collection, e.g. "Cheddar Cheese". */
  searchTerm: string;
  category: Category;
};

export type Ingredient = {
  id: string;
  /** What the user sees, e.g. "Cheddar". */
  name: string;
  /** Generic name used to search the recipe collection, e.g. "Cheddar Cheese". */
  searchTerm: string;
  category: Category;
  /** Should be eaten soon: marked by the user, or the AI saw it looks past its best. */
  useSoon?: boolean;
  /** Why the AI thinks it should be used soon, e.g. "Leaves look wilted". */
  useSoonNote?: string;
  /**
   * Set when the AI wasn't sure what this is. The name is its best guess, and the app asks the user
   * ("Is this Yogurt or Sour cream?") until they answer.
   */
  unsure?: { alternatives: Guess[]; note?: string };
};

export type RecipeIngredient = { name: string; measure: string };

export type Recipe = {
  id: string;
  name: string;
  imageUrl: string;
  category: string;
  cuisine: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  sourceUrl?: string;
  youtubeUrl?: string;
};

/** A recipe from the collection, with the AI's view of how well it fits the fridge. */
export type Suggestion = {
  recipe: Recipe;
  fromFridge: string[];
  missing: string[];
  minutes: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  why: string;
  /** Use-soon items this recipe uses up, named as in the fridge list. */
  usesUp?: string[];
  /** How many people the amounts are for. */
  servings?: number;
  /** Hands-on time before cooking (chopping, mixing), in minutes. */
  prepMinutes?: number;
  /** Time on the hob or in the oven, in minutes. */
  cookMinutes?: number;
  /** Rough estimate of calories per serving. */
  calories?: number;
  /** Rough estimate of grams of protein per serving. */
  protein?: number;
  /** One helpful tip for getting it right. */
  tip?: string;
};
