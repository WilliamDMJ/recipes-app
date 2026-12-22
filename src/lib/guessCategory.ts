import type { Category } from './types';

// Simple keyword guesses for the add-item panel. The user can always tap another type.
const KEYWORDS: [Category, string[]][] = [
  ['Frozen', ['frozen', 'ice cream', 'peas', 'fish fingers']],
  [
    'Dairy & eggs',
    ['milk', 'cheese', 'cheddar', 'feta', 'mozzarella', 'parmesan', 'yogurt', 'yoghurt', 'butter', 'cream', 'egg'],
  ],
  [
    'Meat & fish',
    [
      'chicken',
      'beef',
      'steak',
      'pork',
      'bacon',
      'ham',
      'sausage',
      'mince',
      'lamb',
      'turkey',
      'salmon',
      'tuna',
      'fish',
      'prawn',
      'shrimp',
      'chorizo',
    ],
  ],
  [
    'Bread & grains',
    ['bread', 'rice', 'pasta', 'noodle', 'flour', 'oat', 'tortilla', 'wrap', 'couscous', 'quinoa', 'bagel'],
  ],
  ['Drinks', ['juice', 'water', 'beer', 'wine', 'soda', 'cola', 'coffee', 'tea']],
  [
    'Pantry & sauces',
    [
      'sauce',
      'ketchup',
      'mayo',
      'mustard',
      'oil',
      'vinegar',
      'honey',
      'jam',
      'stock',
      'chickpea',
      'peanut butter',
      'coconut milk',
      'beans',
      'lentil',
      'tin',
      'can ',
      'spice',
      'salt',
      'sugar',
    ],
  ],
  [
    'Produce',
    [
      'apple',
      'banana',
      'lemon',
      'lime',
      'orange',
      'tomato',
      'potato',
      'onion',
      'garlic',
      'carrot',
      'pepper',
      'lettuce',
      'spinach',
      'cucumber',
      'courgette',
      'zucchini',
      'mushroom',
      'broccoli',
      'avocado',
      'berry',
      'berries',
      'watermelon',
      'watercress',
      'butternut',
      'grape',
      'herb',
      'basil',
      'parsley',
      'cabbage',
      'celery',
      'leek',
      'aubergine',
      'eggplant',
    ],
  ],
];

export function guessCategory(name: string): Category | undefined {
  const n = name.trim().toLowerCase();
  if (n.length < 2) return undefined;
  // The longest matching word wins, so "eggplant" beats "egg".
  let best: { category: Category; length: number } | undefined;
  for (const [category, words] of KEYWORDS) {
    for (const w of words) {
      if (n.includes(w) && (!best || w.length > best.length)) best = { category, length: w.length };
    }
  }
  return best?.category;
}
