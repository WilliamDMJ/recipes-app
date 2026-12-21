import { Asset } from 'expo-asset';
import type { Category, Ingredient, Photo, Suggestion } from './types';

/**
 * Demo mode: the app runs with sample fridge photos, ingredients and recipes, and makes no network calls.
 * Turn it on by starting the app with EXPO_PUBLIC_DEMO=1.
 */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';

const uri = (module: number) => Asset.fromModule(module).uri;

/** Something else the AI thinks an item could be. */
type DemoAlternative = [name: string, category: Category];
/** For items the AI isn't sure about: why, and what else they could be. */
type DemoUnsure = { note: string; alternatives: DemoAlternative[] };
/** Name, type, for food that looks past its best what the AI would say about it, and whether it is unsure. */
type DemoFood = [name: string, category: Category, useSoonNote?: string, unsure?: DemoUnsure];
type DemoPhoto = { name: string; image: number; food: DemoFood[] };

const PHOTOS: DemoPhoto[] = [
  {
    name: 'Shelves',
    image: require('../../assets/demo/shelves.jpg'),
    food: [
      ['Tomatoes', 'Produce', 'Very ripe and a bit soft'],
      ['Spinach', 'Produce', 'Leaves look wilted'],
      ['Carrots', 'Produce'],
      ['Eggs', 'Dairy & eggs'],
      [
        'Feta',
        'Dairy & eggs',
        undefined,
        { note: 'White block, label hidden', alternatives: [['Halloumi', 'Dairy & eggs'], ['Tofu', 'Other']] },
      ],
      ['Bread', 'Bread & grains'],
    ],
  },
  {
    name: 'Door',
    image: require('../../assets/demo/door.jpg'),
    food: [
      ['Milk', 'Dairy & eggs'],
      ['Butter', 'Dairy & eggs'],
      ['Cheddar', 'Dairy & eggs'],
      [
        'Yogurt',
        'Dairy & eggs',
        'Opened pot',
        { note: 'Pink pot, can’t read the label', alternatives: [['Sour cream', 'Dairy & eggs']] },
      ],
      ['Lemon', 'Produce'],
      ['Chicken thighs', 'Meat & fish'],
      ['Mustard', 'Pantry & sauces'],
      ['Orange juice', 'Drinks'],
    ],
  },
  {
    name: 'Freezer',
    image: require('../../assets/demo/freezer.jpg'),
    food: [
      ['Steak', 'Meat & fish'],
      ['Peas', 'Frozen'],
      ['Sweet potato fries', 'Frozen'],
      ['Ice cream', 'Frozen'],
    ],
  },
];

let photoCounter = 0;

/** The next sample photo, in order: shelves, door, freezer, then round again. */
export function nextDemoPhoto(): Photo {
  const i = photoCounter++ % PHOTOS.length;
  return { id: `demo-${photoCounter}`, uri: uri(PHOTOS[i].image), base64: `demo:${i}` };
}

export function allDemoPhotos(): Photo[] {
  return PHOTOS.map(() => nextDemoPhoto());
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Pretends to look at the photos, then returns the food in them. */
export async function demoIdentifyFood(photos: Photo[]): Promise<Omit<Ingredient, 'id'>[]> {
  await wait(1800 + 900 * photos.length);
  return photos.flatMap((p) => {
    const demo = PHOTOS[Number(p.base64.replace('demo:', ''))];
    return (demo?.food ?? []).map(([name, category, useSoonNote, unsure]) => ({
      name,
      searchTerm: name,
      category,
      useSoon: !!useSoonNote,
      useSoonNote,
      unsure: unsure && {
        note: unsure.note,
        alternatives: unsure.alternatives.map(([altName, altCategory]) => ({
          name: altName,
          searchTerm: altName,
          category: altCategory,
        })),
      },
    }));
  });
}

type DemoRecipe = Omit<Suggestion, 'fromFridge' | 'missing'> & { needs: string[] };

const RECIPES: DemoRecipe[] = [
  {
    recipe: {
      id: 'demo-steak',
      name: 'Steak with crispy potatoes',
      imageUrl: uri(require('../../assets/demo/steak.jpg')),
      category: 'Beef',
      cuisine: 'British',
      ingredients: [
        { name: 'Steak', measure: '1 (about 250 g)' },
        { name: 'Sweet potato fries', measure: '2 handfuls' },
        { name: 'Tomatoes', measure: '4 cherry' },
        { name: 'Butter', measure: '1 tbsp' },
        { name: 'Mustard', measure: 'to serve' },
        { name: 'Rosemary', measure: '1 sprig' },
      ],
      steps: [
        'Take the steak out of the freezer the night before and let it thaw in the fridge.',
        'Bake the sweet potato fries at 220°C for about 20 minutes until crisp.',
        'Pat the steak dry and season well with salt and pepper.',
        'Fry in a very hot pan with a little oil for 3 minutes each side, adding the butter and rosemary at the end.',
        'Rest for 5 minutes, then serve with the fries, the tomatoes and a spoon of mustard.',
      ],
    },
    needs: ['Steak', 'Sweet potato fries', 'Tomatoes', 'Butter', 'Mustard', 'Rosemary'],
    minutes: 35,
    difficulty: 'Medium',
    why: 'Uses the steak from your freezer and the fries alongside it.',
  },
  {
    recipe: {
      id: 'demo-chicken',
      name: 'Lemon butter chicken',
      imageUrl: uri(require('../../assets/demo/chicken.jpg')),
      category: 'Chicken',
      cuisine: 'French',
      ingredients: [
        { name: 'Chicken thighs', measure: '4' },
        { name: 'Lemon', measure: '1' },
        { name: 'Butter', measure: '2 tbsp' },
        { name: 'Spinach', measure: '2 handfuls' },
        { name: 'Garlic', measure: '2 cloves' },
      ],
      steps: [
        'Season the chicken thighs with salt and pepper.',
        'Brown them skin-side down in a hot pan for 6 minutes, then turn and cook 6 more.',
        'Add the butter, the lemon juice and a little zest, and spoon it over the chicken.',
        'Wilt the spinach in the pan juices and serve together.',
      ],
    },
    needs: ['Chicken thighs', 'Lemon', 'Butter', 'Spinach', 'Garlic'],
    minutes: 30,
    difficulty: 'Medium',
    why: 'Your chicken, lemon and butter make a quick pan sauce.',
  },
  {
    recipe: {
      id: 'demo-omelette',
      name: 'Spinach & cheddar omelette',
      imageUrl: uri(require('../../assets/demo/omelette.jpg')),
      category: 'Breakfast',
      cuisine: 'French',
      ingredients: [
        { name: 'Eggs', measure: '3' },
        { name: 'Milk', measure: 'a splash' },
        { name: 'Spinach', measure: '1 handful' },
        { name: 'Cheddar', measure: '30 g, grated' },
        { name: 'Butter', measure: '1 tsp' },
        { name: 'Tomatoes', measure: '2 cherry' },
      ],
      steps: [
        'Whisk the eggs with a splash of milk and a pinch of salt.',
        'Wilt the spinach in the butter over a medium heat.',
        'Pour in the eggs and let them set for 2 minutes.',
        'Add the grated cheddar, fold in half and serve with the tomatoes.',
      ],
    },
    needs: ['Eggs', 'Milk', 'Spinach', 'Cheddar', 'Butter', 'Tomatoes'],
    minutes: 15,
    difficulty: 'Easy',
    why: 'Ready in 15 minutes with what is on your shelves.',
  },
  {
    recipe: {
      id: 'demo-pasta',
      name: 'Tomato, spinach & feta pasta',
      imageUrl: uri(require('../../assets/demo/pasta.jpg')),
      category: 'Pasta',
      cuisine: 'Italian',
      ingredients: [
        { name: 'Pasta', measure: '200 g' },
        { name: 'Tomatoes', measure: '6' },
        { name: 'Spinach', measure: '2 handfuls' },
        { name: 'Feta', measure: '100 g' },
        { name: 'Garlic', measure: '1 clove' },
      ],
      steps: [
        'Cook the pasta in salted water.',
        'Soften the chopped tomatoes and garlic in olive oil for 5 minutes.',
        'Stir in the spinach until it wilts.',
        'Toss with the drained pasta and crumble the feta on top.',
      ],
    },
    needs: ['Pasta', 'Tomatoes', 'Spinach', 'Feta', 'Garlic'],
    minutes: 20,
    difficulty: 'Easy',
    why: 'Uses up your tomatoes and spinach before they go off.',
  },
  {
    recipe: {
      id: 'demo-soup',
      name: 'Roast tomato & carrot soup',
      imageUrl: uri(require('../../assets/demo/soup.jpg')),
      category: 'Soup',
      cuisine: 'British',
      ingredients: [
        { name: 'Tomatoes', measure: '6' },
        { name: 'Carrots', measure: '3' },
        { name: 'Onion', measure: '1' },
        { name: 'Stock', measure: '600 ml' },
        { name: 'Bread', measure: 'to serve' },
      ],
      steps: [
        'Roast the tomatoes, carrots and onion at 200°C for 30 minutes.',
        'Blend with the hot stock until smooth.',
        'Season to taste and serve with toasted bread.',
      ],
    },
    needs: ['Tomatoes', 'Carrots', 'Onion', 'Stock', 'Bread'],
    minutes: 40,
    difficulty: 'Easy',
    why: 'A cosy way to use your carrots and tomatoes.',
  },
];

// Staples the "Assume basics at home" setting covers.
const BASICS = ['garlic', 'onion', 'stock', 'rosemary'];

/** Pretends to pick recipes, then returns those that fit what is in the fridge best. */
export async function demoFindRecipes(fridge: string[], assumeBasics: boolean): Promise<Suggestion[]> {
  await wait(2200);
  const have = new Set(fridge.map((f) => f.toLowerCase()));
  return RECIPES.map(({ needs, ...rest }) => {
    const fromFridge = needs.filter((n) => have.has(n.toLowerCase()));
    const missing = needs.filter(
      (n) => !have.has(n.toLowerCase()) && !(assumeBasics && BASICS.includes(n.toLowerCase())),
    );
    return { ...rest, fromFridge, missing };
  })
    .filter((s) => s.fromFridge.length >= 2)
    .sort((a, b) => a.missing.length - b.missing.length || b.fromFridge.length - a.fromFridge.length);
}
