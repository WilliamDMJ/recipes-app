import type { Recipe, Suggestion } from './types';

// "Your tastes": diet, allergies, dislikes and favourite cuisines.
// Recipes that break the diet, contain an allergen or a disliked food are hidden;
// recipes from a favourite cuisine are moved up.
//
// Matching is done on the recipe's ingredient names with keyword lists, so it can miss
// unusual names (e.g. "stock" could be chicken or vegetable). The app tells people to
// always check the ingredients themselves.

export const DIETS = ['Vegetarian', 'Vegan', 'Pescatarian', 'No pork', 'Gluten-free', 'Dairy-free'] as const;
export type Diet = (typeof DIETS)[number];

export const ALLERGIES = [
  'Nuts',
  'Peanuts',
  'Gluten',
  'Dairy',
  'Eggs',
  'Fish',
  'Shellfish',
  'Soy',
  'Sesame',
] as const;
export type Allergy = (typeof ALLERGIES)[number];

/** Cuisine names as the recipe collection (TheMealDB) writes them. */
export const CUISINES = [
  'American',
  'British',
  'Chinese',
  'French',
  'Greek',
  'Indian',
  'Italian',
  'Japanese',
  'Mexican',
  'Moroccan',
  'Spanish',
  'Thai',
  'Turkish',
  'Vietnamese',
] as const;

/** Common dislikes offered as one-tap chips; people can type their own too. */
export const COMMON_DISLIKES = ['Mushrooms', 'Olives', 'Coriander', 'Blue cheese', 'Chilli', 'Onion', 'Aubergine'];

export type Tastes = {
  diets: Diet[];
  allergies: Allergy[];
  dislikes: string[];
  cuisines: string[];
};

export const NO_TASTES: Tastes = { diets: [], allergies: [], dislikes: [], cuisines: [] };

// Each food group is a list of whole words, plurals included: "egg" matches "Eggs" and "egg yolk"
// but not "eggplant". A word ending in * matches any word starting with it ("anchov*").
// `not` lists phrases that look like a match but aren't, e.g. "coconut milk" isn't dairy.
type Group = { words: string[]; not?: string[] };

const MEAT: Group = {
  words: [
    'beef', 'steak', 'chicken', 'pork', 'bacon', 'ham', 'lamb', 'mutton', 'sausage', 'chorizo', 'turkey',
    'duck', 'veal', 'mince', 'prosciutto', 'pancetta', 'salami', 'pepperoni', 'goat', 'venison', 'gelatin',
    'gelatine', 'lard', 'suet', 'oxtail', 'kidney', 'liver', 'brisket', 'meatball', 'rabbit', 'goose',
  ],
  not: ['goat cheese', "goat's cheese", 'goats cheese', 'kidney bean', 'beef tomato', 'beefsteak tomato'],
};
const PORK: Group = {
  words: ['pork', 'bacon', 'ham', 'prosciutto', 'pancetta', 'chorizo', 'salami', 'pepperoni', 'lard', 'gelatin', 'gelatine'],
};
const FISH: Group = {
  words: [
    'fish', 'salmon', 'tuna', 'cod', 'haddock', 'anchov*', 'sardine', 'mackerel', 'trout', 'tilapia', 'hake',
    'halibut', 'sea bass', 'bass', 'monkfish', 'pollock', 'herring', 'kipper', 'swordfish', 'snapper',
    'plaice', 'sole', 'sea bream', 'whiting', 'turbot', 'sprat', 'pilchard', 'whitebait', 'eel', 'caviar', 'dashi',
    // Made with anchovies.
    'worcestershire',
  ],
};
const SHELLFISH: Group = {
  words: [
    'prawn', 'shrimp', 'crab', 'lobster', 'mussel', 'clam', 'squid', 'oyster', 'scallop', 'crayfish', 'langoustine',
    'octopus', 'shellfish', 'calamari', 'cockle', 'whelk',
  ],
  not: ['oyster mushroom'],
};
const DAIRY: Group = {
  words: [
    'milk', 'butter', 'cheese', 'cheddar', 'feta', 'parmesan', 'parmigiano', 'mozzarella', 'cream', 'yogurt',
    'yoghurt', 'ghee', 'creme fraiche', 'crème fraîche', 'ricotta', 'mascarpone', 'brie', 'halloumi', 'paneer',
    'gruyere', 'gruyère', 'pecorino', 'gouda', 'stilton', 'camembert', 'custard', 'buttermilk',
    'gorgonzola', 'roquefort', 'emmental', 'provolone', 'manchego', 'monterey jack', 'fromage frais', 'quark',
    'kefir', 'whey', 'labneh', 'pesto',
  ],
  not: [
    'coconut milk', 'coconut cream', 'almond milk', 'oat milk', 'soy milk', 'soya milk', 'rice milk',
    'peanut butter', 'almond butter', 'cocoa butter', 'butternut', 'butter bean', 'cream of tartar',
    'vegan cheese', 'vegan butter',
  ],
};
const EGGS: Group = { words: ['egg', 'mayonnaise', 'mayo', 'meringue', 'aioli', 'hollandaise'], not: ['eggplant'] };
const GLUTEN: Group = {
  words: [
    'flour', 'bread', 'pasta', 'spaghetti', 'noodle', 'wheat', 'barley', 'rye', 'couscous', 'breadcrumb',
    'panko', 'tortilla', 'pastry', 'soy sauce', 'beer', 'macaroni', 'lasagne', 'lasagna', 'penne', 'fusilli',
    'fettuccine', 'tagliatelle', 'linguine', 'rigatoni', 'farfalle', 'bulgur', 'semolina', 'biscuit',
    'cracker', 'digestive', 'pitta', 'pita', 'naan', 'baguette', 'brioche', 'croissant', 'bun', 'roll',
    'udon', 'seitan', 'spelt', 'filo', 'puff pastry', 'gnocchi', 'orzo',
    'vermicelli', 'ravioli', 'tortellini', 'cannelloni', 'pappardelle', 'ciabatta', 'sourdough', 'bagel', 'crouton',
    'farro', 'freekeh', 'malt', 'teriyaki', 'hoisin',
  ],
  not: [
    'rice flour', 'corn flour', 'cornflour', 'almond flour', 'coconut flour', 'gluten-free', 'gluten free',
    'rice noodle', 'rice vermicelli', 'corn tortilla', 'buckwheat', 'tamari',
  ],
};
const NUTS: Group = {
  words: [
    'almond', 'walnut', 'pecan', 'cashew', 'hazelnut', 'pistachio', 'macadamia', 'pine nut', 'brazil nut',
    'nut', 'praline', 'marzipan', 'frangipane', 'nutella',
    'chestnut', 'amaretti', 'pesto',
  ],
  not: ['nutmeg', 'butternut', 'coconut', 'peanut', 'water chestnut', 'chestnut mushroom'],
};
const PEANUTS: Group = { words: ['peanut', 'satay', 'groundnut'] };
const SOY: Group = { words: ['soy', 'soya', 'soybean', 'soyabean', 'tofu', 'edamame', 'miso', 'tempeh', 'tamari', 'teriyaki', 'hoisin'] };
const SESAME: Group = { words: ['sesame', 'tahini', 'hummus', 'houmous', 'halva', "za'atar", 'zaatar'] };
const HONEY: Group = { words: ['honey'] };

/** What each diet leaves out. Vegan also leaves out honey. */
const DIET_EXCLUDES: Record<Diet, Group[]> = {
  Vegetarian: [MEAT, FISH, SHELLFISH],
  Vegan: [MEAT, FISH, SHELLFISH, DAIRY, EGGS, HONEY],
  Pescatarian: [MEAT],
  'No pork': [PORK],
  'Gluten-free': [GLUTEN],
  'Dairy-free': [DAIRY],
};

const ALLERGY_EXCLUDES: Record<Allergy, Group> = {
  Nuts: NUTS,
  Peanuts: PEANUTS,
  Gluten: GLUTEN,
  Dairy: DAIRY,
  Eggs: EGGS,
  Fish: FISH,
  Shellfish: SHELLFISH,
  Soy: SOY,
  Sesame: SESAME,
};

// TheMealDB recipe categories that tell us a recipe has meat or fish in it.
const MEAT_CATEGORIES = ['beef', 'chicken', 'lamb', 'pork', 'goat'];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-zà-ÿ'\s-]+/g, ' ').replace(/\s+/g, ' ')} `;
}

function hasWord(text: string, word: string): boolean {
  const prefix = word.endsWith('*');
  const w = escape(prefix ? word.slice(0, -1) : word);
  return new RegExp(prefix ? `[\\s-]${w}` : `[\\s-]${w}(s|es)?(?=[\\s-])`).test(text);
}

function inGroup(text: string, group: Group): boolean {
  let t = normalize(text);
  for (const phrase of group.not ?? []) t = t.replaceAll(phrase, ' ');
  return group.words.some((w) => hasWord(t, w));
}

/** Forms of a word to look for, so "Mushrooms" also matches "mushroom" and "Anchovies" matches "anchovy". */
function forms(word: string): string[] {
  const w = word.trim().toLowerCase();
  if (w.length > 4 && w.endsWith('ies')) return [w.slice(0, -1), w.slice(0, -2), `${w.slice(0, -3)}y`];
  if (w.length > 4 && /(o|ch|sh|x|ss)es$/.test(w)) return [w.slice(0, -1), w.slice(0, -2)];
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return [w.slice(0, -1)];
  if (w.length > 2 && /[^aeiou]y$/.test(w)) return [w, `${w.slice(0, -1)}ie`];
  return w ? [w] : [];
}

/** Why a recipe doesn't fit, e.g. "Vegetarian" or "Has mushrooms"; null if it fits. */
export function whyNotForYou(recipe: Recipe, tastes: Tastes): string | null {
  const texts = recipe.ingredients.map((i) => i.name);
  const hasAny = (group: Group) => texts.some((t) => inGroup(t, group));
  const category = recipe.category.toLowerCase();

  for (const allergy of tastes.allergies) {
    if (hasAny(ALLERGY_EXCLUDES[allergy])) return `Contains ${allergy.toLowerCase()}`;
    if ((allergy === 'Fish' || allergy === 'Shellfish') && category === 'seafood' && !hasAny(FISH) && !hasAny(SHELLFISH))
      return `May contain ${allergy.toLowerCase()}`;
  }
  for (const diet of tastes.diets) {
    if (DIET_EXCLUDES[diet].some(hasAny)) return `Not ${diet.toLowerCase()}`;
    const noMeat = diet === 'Vegetarian' || diet === 'Vegan' || diet === 'Pescatarian';
    if (noMeat && MEAT_CATEGORIES.includes(category)) return `Not ${diet.toLowerCase()}`;
    if ((diet === 'Vegetarian' || diet === 'Vegan') && category === 'seafood') return `Not ${diet.toLowerCase()}`;
    if (diet === 'No pork' && category === 'pork') return 'Has pork';
  }
  // "Olives" shouldn't hide every recipe cooked in olive oil.
  const haystack = normalize([recipe.name, ...texts].join(' , ')).replaceAll('olive oil', ' ');
  for (const dislike of tastes.dislikes) {
    if (forms(dislike).some((word) => hasWord(haystack, word))) return `Has ${dislike.toLowerCase()}`;
  }
  return null;
}

export function fitsTastes(recipe: Recipe, tastes: Tastes): boolean {
  return whyNotForYou(recipe, tastes) === null;
}

export function isFavouriteCuisine(recipe: Recipe, tastes: Tastes): boolean {
  return tastes.cuisines.some((c) => c.toLowerCase() === recipe.cuisine.toLowerCase());
}

/**
 * Hides suggestions that don't fit, and moves favourite cuisines up.
 * Recipes that use up food to eat soon stay first (see putUseItUpFirst).
 * A favourite counts as one fewer missing ingredient, so it beats an equal match
 * (or one with one fewer missing), but not a recipe you can make with much less shopping.
 */
export function applyTastes(suggestions: Suggestion[], tastes: Tastes): { shown: Suggestion[]; hidden: number } {
  const kept = suggestions.filter((s) => fitsTastes(s.recipe, tastes));
  const shown = kept
    .map((s, index) => {
      const favourite = isFavouriteCuisine(s.recipe, tastes) ? 1 : 0;
      return { s, index, favourite, usesUp: s.usesUp?.length ?? 0, key: s.missing.length - favourite };
    })
    // On a tie the favourite goes first, then the original order.
    .sort((a, b) => b.usesUp - a.usesUp || a.key - b.key || b.favourite - a.favourite || a.index - b.index)
    .map(({ s }) => s);
  return { shown, hidden: suggestions.length - kept.length };
}

export function hasAnyTastes(t: Tastes): boolean {
  return t.diets.length + t.allergies.length + t.dislikes.length + t.cuisines.length > 0;
}

/** Short summary for Settings, e.g. "Vegetarian · No nuts · 2 dislikes · Loves Italian". */
export function describeTastes(t: Tastes): string {
  const parts: string[] = [...t.diets];
  if (t.allergies.length) parts.push(`No ${t.allergies.map((a) => a.toLowerCase()).join(', ')}`);
  if (t.dislikes.length) parts.push(`${t.dislikes.length} dislike${t.dislikes.length === 1 ? '' : 's'}`);
  if (t.cuisines.length) parts.push(`Loves ${t.cuisines.join(', ')}`);
  return parts.length ? parts.join(' · ') : 'Nothing set yet';
}
