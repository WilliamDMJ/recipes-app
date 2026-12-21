import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import type { Category } from './types';

export type FoodIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
export type FoodIcon = { name: FoodIconName; color: string };

// Food colours, dark enough to read on a pale tile of the same colour.
const RED = '#D64545';
const ORANGE = '#E07B24';
const YELLOW = '#C99A0E';
const GREEN = '#3E9B4F';
const BROWN = '#9A6B3F';
const BLUE = '#3B82C4';
const PURPLE = '#8E4FB5';
const PINK = '#D45D79';
const GREY = '#6B7A70';

// Simple icons, one colour each. Specific words first, so "chicken stock" is stock and "orange juice" is a drink.
const FOODS: [string[], FoodIconName, string][] = [
  [['stock', 'broth', 'soup'], 'pot-steam-outline', ORANGE],
  [['wine'], 'glass-wine', PURPLE],
  [['beer'], 'beer-outline', YELLOW],
  [['water'], 'water-outline', BLUE],
  [['juice', 'soda', 'cola'], 'bottle-soda-outline', ORANGE],
  [['tomato', 'cherr'], 'fruit-cherries', RED],
  [['carrot'], 'carrot', ORANGE],
  [['pepper', 'chilli', 'chili', 'jalapeno'], 'chili-mild', RED],
  [['mushroom'], 'mushroom-outline', BROWN],
  [['corn'], 'corn', YELLOW],
  [['lemon', 'lime', 'orange'], 'fruit-citrus', YELLOW],
  [['grape', 'berr'], 'fruit-grapes', PURPLE],
  [['pear'], 'fruit-pear', GREEN],
  [['apple'], 'food-apple-outline', RED],
  [['pea', 'bean', 'lentil', 'chickpea', 'seed', 'nut'], 'seed-outline', GREEN],
  [['egg'], 'egg-outline', YELLOW],
  [['cheese', 'cheddar', 'feta', 'mozzarella', 'parmesan'], 'cheese', YELLOW],
  [['milk', 'cream', 'yogurt', 'yoghurt', 'butter'], 'cup-outline', BLUE],
  [['chicken', 'turkey', 'duck'], 'food-drumstick', BROWN],
  [['sausage', 'chorizo', 'hot dog'], 'sausage', RED],
  [['steak', 'beef', 'mince', 'lamb', 'pork', 'bacon', 'ham'], 'food-steak', RED],
  [['salmon'], 'fish', PINK],
  [['tuna', 'fish', 'cod', 'prawn', 'shrimp'], 'fish', BLUE],
  [['pasta', 'spaghetti', 'penne', 'macaroni'], 'pasta', YELLOW],
  [['noodle'], 'noodles', YELLOW],
  [['rice'], 'rice', GREY],
  [['baguette'], 'baguette', BROWN],
  [['croissant', 'pastry'], 'food-croissant', BROWN],
  [['bread', 'bun', 'toast', 'tortilla', 'wrap'], 'bread-slice-outline', BROWN],
  [['flour', 'oat', 'barley', 'couscous', 'quinoa'], 'barley', YELLOW],
  [['oil'], 'oil', YELLOW],
  [['sugar'], 'spoon-sugar', GREY],
  [['salt', 'spice', 'paprika', 'cumin'], 'shaker-outline', GREY],
  [['chocolate', 'cookie', 'biscuit'], 'cookie-outline', BROWN],
  [['lettuce', 'spinach', 'kale', 'cabbage', 'salad', 'rocket', 'herb', 'basil', 'parsley', 'rosemary'], 'leaf', GREEN],
];

const BY_CATEGORY: Record<Category, FoodIcon> = {
  Produce: { name: 'leaf', color: GREEN },
  'Dairy & eggs': { name: 'cheese', color: YELLOW },
  'Meat & fish': { name: 'food-steak', color: RED },
  'Bread & grains': { name: 'bread-slice-outline', color: BROWN },
  Frozen: { name: 'snowflake', color: BLUE },
  'Pantry & sauces': { name: 'bottle-tonic-outline', color: ORANGE },
  Drinks: { name: 'cup-water', color: BLUE },
  Other: { name: 'food-variant', color: GREY },
};

/** A simple coloured icon for a food, e.g. "Carrots" → an orange carrot. Falls back to one for its aisle. */
export function foodIcon(name: string, category: Category): FoodIcon {
  const n = name.toLowerCase();
  for (const [words, icon, color] of FOODS) {
    if (words.some((w) => n.includes(w))) return { name: icon, color };
  }
  return BY_CATEGORY[category];
}

/** The same colour, faded, for the tile behind the icon. */
export const tint = (color: string) => `${color}1F`;
