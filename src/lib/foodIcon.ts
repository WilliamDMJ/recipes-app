import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import type { Category } from './types';

export type FoodIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// Simple one-colour icons. Specific words first, so "chicken stock" is stock and "orange juice" is a drink.
const FOODS: [string[], FoodIconName][] = [
  [['stock', 'broth', 'soup'], 'pot-steam-outline'],
  [['wine'], 'glass-wine'],
  [['beer'], 'beer-outline'],
  [['water'], 'water-outline'],
  [['juice', 'soda', 'cola'], 'bottle-soda-outline'],
  [['tomato', 'cherr'], 'fruit-cherries'],
  [['carrot'], 'carrot'],
  [['pepper', 'chilli', 'chili', 'jalapeno'], 'chili-mild'],
  [['mushroom'], 'mushroom-outline'],
  [['corn'], 'corn'],
  [['lemon', 'lime', 'orange'], 'fruit-citrus'],
  [['grape', 'berr'], 'fruit-grapes'],
  [['pear'], 'fruit-pear'],
  [['apple'], 'food-apple-outline'],
  [['pea', 'bean', 'lentil', 'chickpea', 'seed', 'nut'], 'seed-outline'],
  [['egg'], 'egg-outline'],
  [['cheese', 'cheddar', 'feta', 'mozzarella', 'parmesan'], 'cheese'],
  [['milk', 'cream', 'yogurt', 'yoghurt', 'butter'], 'cup-outline'],
  [['chicken', 'turkey', 'duck'], 'food-drumstick'],
  [['sausage', 'chorizo', 'hot dog'], 'sausage'],
  [['steak', 'beef', 'mince', 'lamb', 'pork', 'bacon', 'ham'], 'food-steak'],
  [['salmon', 'tuna', 'fish', 'cod', 'prawn', 'shrimp'], 'fish'],
  [['pasta', 'spaghetti', 'penne', 'macaroni'], 'pasta'],
  [['noodle'], 'noodles'],
  [['rice'], 'rice'],
  [['baguette'], 'baguette'],
  [['croissant', 'pastry'], 'food-croissant'],
  [['bread', 'bun', 'toast', 'tortilla', 'wrap'], 'bread-slice-outline'],
  [['flour', 'oat', 'barley', 'couscous', 'quinoa'], 'barley'],
  [['oil'], 'oil'],
  [['sugar'], 'spoon-sugar'],
  [['salt', 'spice', 'paprika', 'cumin'], 'shaker-outline'],
  [['chocolate', 'cookie', 'biscuit'], 'cookie-outline'],
  [['lettuce', 'spinach', 'kale', 'cabbage', 'salad', 'rocket', 'herb', 'basil', 'parsley', 'rosemary'], 'leaf'],
];

const BY_CATEGORY: Record<Category, FoodIconName> = {
  Produce: 'leaf',
  'Dairy & eggs': 'cheese',
  'Meat & fish': 'food-steak',
  'Bread & grains': 'bread-slice-outline',
  Frozen: 'snowflake',
  'Pantry & sauces': 'bottle-tonic-outline',
  Drinks: 'cup-water',
  Other: 'food-variant',
};

/** A simple icon for a food, e.g. "Carrots" → carrot. Falls back to one for its aisle. */
export function foodIcon(name: string, category: Category): FoodIconName {
  const n = name.toLowerCase();
  for (const [words, icon] of FOODS) {
    if (words.some((w) => n.includes(w))) return icon;
  }
  return BY_CATEGORY[category];
}
