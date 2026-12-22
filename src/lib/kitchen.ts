import type { FoodIconName } from './foodIcon';
import type { Recipe, Suggestion } from './types';

// "Your kitchen": the basics people keep in the cupboard and the appliances they cook with.
// Basics count as already at home, so recipes that need them aren't held back and they are
// never listed as missing. Recipes that need an appliance the person doesn't have are hidden.
//
// Like tastes.ts, this matches words in ingredient names and recipe steps, so it can miss
// unusual wording. It errs on the side of showing a recipe.

export type Basic = {
  name: string;
  /** Whole words (plurals included) that mean this basic in a recipe's ingredient list. */
  words: string[];
  /** Phrases that contain a word above but are something else, e.g. "sesame oil". */
  not?: string[];
};

export const BASICS: Basic[] = [
  { name: 'Salt', words: ['salt', 'sea salt', 'table salt'], not: ['salt cod', 'salted butter'] },
  { name: 'Pepper', words: ['pepper', 'black pepper', 'peppercorn'], not: ['bell pepper', 'red pepper', 'green pepper', 'yellow pepper', 'chilli pepper', 'chili pepper', 'pepper flakes', 'orange pepper', 'sweet pepper', 'peppers'] },
  { name: 'Cooking oil', words: ['oil', 'olive oil', 'vegetable oil', 'sunflower oil', 'rapeseed oil', 'canola oil'], not: ['sesame oil', 'sesame seed oil', 'truffle oil', 'coconut oil', 'chilli oil'] },
  { name: 'Butter', words: ['butter', 'unsalted butter', 'salted butter'], not: ['peanut butter', 'butter bean', 'butternut'] },
  { name: 'Flour', words: ['flour', 'plain flour', 'all-purpose flour', 'self-raising flour'], not: ['cornflour', 'corn flour', 'rice flour', 'bread flour'] },
  { name: 'Sugar', words: ['sugar', 'caster sugar', 'brown sugar', 'granulated sugar'], not: ['icing sugar', 'sugar snap'] },
  { name: 'Garlic', words: ['garlic', 'garlic clove'], not: ['garlic bread'] },
  { name: 'Onions', words: ['onion'], not: ['spring onion', 'red onion', 'green onion'] },
  { name: 'Stock cubes', words: ['stock', 'stock cube', 'broth', 'bouillon'] },
  { name: 'Dried herbs', words: ['oregano', 'thyme', 'dried thyme', 'bay leaf', 'bay leaves', 'mixed herbs', 'dried oregano', 'rosemary', 'dried basil'], not: ['fresh thyme', 'fresh rosemary'] },
  { name: 'Spices', words: ['paprika', 'cumin', 'chilli powder', 'chili powder', 'turmeric', 'cinnamon', 'curry powder', 'garam masala', 'nutmeg', 'coriander seed', 'ground coriander'] },
  { name: 'Rice', words: ['rice', 'basmati rice', 'long grain rice'], not: ['rice noodle', 'rice flour', 'rice wine', 'rice vinegar', 'arborio rice', 'sushi rice'] },
  { name: 'Pasta', words: ['pasta', 'spaghetti', 'penne', 'fusilli'] },
  { name: 'Vinegar', words: ['vinegar', 'white wine vinegar', 'cider vinegar'], not: ['balsamic vinegar', 'rice vinegar'] },
  { name: 'Soy sauce', words: ['soy sauce', 'light soy sauce', 'dark soy sauce'] },
  { name: 'Tomato purée', words: ['tomato puree', 'tomato purée', 'tomato paste'] },
];

/** What most kitchens have, ticked to start with. */
export const DEFAULT_BASICS = ['Salt', 'Pepper', 'Cooking oil', 'Butter', 'Flour', 'Sugar', 'Garlic', 'Onions', 'Dried herbs', 'Spices'];

export const APPLIANCES = [
  'Hob',
  'Oven',
  'Microwave',
  'Air fryer',
  'Grill',
  'Slow cooker',
  'Pressure cooker',
  'Blender',
  'Food processor',
] as const;
export type Appliance = (typeof APPLIANCES)[number];

/** What most kitchens have, ticked to start with. */
export const DEFAULT_APPLIANCES: Appliance[] = ['Hob', 'Oven', 'Microwave'];

/** Icon names from MaterialCommunityIcons, one per appliance. */
export const APPLIANCE_ICONS: Record<Appliance, FoodIconName> = {
  Hob: 'stove',
  Oven: 'toaster-oven',
  Microwave: 'microwave',
  'Air fryer': 'fan',
  Grill: 'grill-outline',
  'Slow cooker': 'pot-mix-outline',
  'Pressure cooker': 'pot-steam',
  Blender: 'blender-outline',
  'Food processor': 'blender',
};

export type Kitchen = { basics: string[]; appliances: Appliance[] };

export const DEFAULT_KITCHEN: Kitchen = { basics: DEFAULT_BASICS, appliances: DEFAULT_APPLIANCES };

/**
 * What a recipe needs, found from words in its steps. A need is met by any one of its
 * appliances: e.g. "grill the chicken" works under an oven grill or in a griddle pan too.
 */
type Need = { words: string[]; anyOf: Appliance[]; not?: string[] };

const NEEDS: Need[] = [
  { words: ['oven', 'bake', 'baked', 'baking', 'roast', 'roasted', 'roasting', 'preheat'], anyOf: ['Oven'], not: ['baking powder', 'baking soda'] },
  { words: ['air fryer', 'air-fryer', 'air fry'], anyOf: ['Air fryer', 'Oven'] },
  { words: ['microwave'], anyOf: ['Microwave', 'Hob'] },
  { words: ['grill', 'grilled', 'grilling', 'broil'], anyOf: ['Grill', 'Oven', 'Hob'] },
  { words: ['slow cooker', 'crock pot', 'crockpot'], anyOf: ['Slow cooker', 'Oven', 'Hob'] },
  { words: ['pressure cooker', 'instant pot'], anyOf: ['Pressure cooker', 'Hob'] },
  { words: ['blend', 'blender', 'blitz', 'liquidise', 'liquidize', 'purée', 'puree', 'smoothie'], anyOf: ['Blender', 'Food processor'] },
  { words: ['food processor'], anyOf: ['Food processor', 'Blender'] },
  {
    words: [
      'fry', 'fried', 'frying', 'pan', 'saucepan', 'frying pan', 'wok', 'stir-fry', 'stir fry', 'simmer',
      'simmering', 'boil', 'boiling', 'saute', 'sauté', 'hob', 'stove', 'pot',
    ],
    anyOf: ['Hob'],
    not: ['air fry', 'air-fry', 'air fryer', 'air-fryer', 'grill pan', 'baking pan', 'roasting pan', 'roasting tin', 'pan-roast'],
  },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-zà-ÿ'\s-]+/g, ' ').replace(/\s+/g, ' ')} `;
}

function hasWord(text: string, word: string): boolean {
  return new RegExp(`[\\s-]${escape(word)}(s|es)?(?=[\\s-])`).test(text);
}

function matches(text: string, words: string[], not: string[] = []): boolean {
  let t = normalize(text);
  for (const phrase of not) t = t.replaceAll(phrase, ' ');
  return words.some((w) => hasWord(t, w));
}

/** The basic this ingredient is, if the person has it at home. */
export function basicFor(ingredient: string, basics: string[]): string | null {
  for (const b of BASICS) {
    if (basics.includes(b.name) && matches(ingredient, b.words, b.not)) return b.name;
  }
  return null;
}

/** True if the person keeps this ingredient at home (salt, oil...). Water always counts. */
export function isBasicAtHome(ingredient: string, basics: string[]): boolean {
  return matches(ingredient, ['water'], ['water chestnut', 'coconut water', 'rose water']) || basicFor(ingredient, basics) !== null;
}

/** The appliances this recipe needs that the person doesn't have, e.g. ["Oven"]. Empty if none. */
export function missingAppliances(recipe: Recipe, appliances: readonly Appliance[]): Appliance[] {
  const text = [recipe.name, ...recipe.steps].join(' ');
  const missing: Appliance[] = [];
  for (const need of NEEDS) {
    if (!matches(text, need.words, need.not)) continue;
    if (need.anyOf.some((a) => appliances.includes(a))) continue;
    if (!missing.includes(need.anyOf[0])) missing.push(need.anyOf[0]);
  }
  return missing;
}

export function fitsAppliances(recipe: Recipe, appliances: readonly Appliance[]): boolean {
  return missingAppliances(recipe, appliances).length === 0;
}

/** Takes the person's basics off each recipe's missing list. */
export function dropBasicsFromMissing(suggestions: Suggestion[], basics: string[]): Suggestion[] {
  return suggestions.map((s) => {
    const missing = s.missing.filter((m) => !isBasicAtHome(m, basics));
    return missing.length === s.missing.length ? s : { ...s, missing };
  });
}

/** Short summary for Settings, e.g. "Salt, Pepper, Cooking oil and 7 more". */
export function describeList(items: readonly string[], none: string): string {
  if (items.length === 0) return none;
  if (items.length <= 3) return items.join(', ');
  return `${items.slice(0, 3).join(', ')} and ${items.length - 3} more`;
}
