import { Asset } from 'expo-asset';
import { DEMO_DETAILS } from './demoDetails';
import type { Category, Ingredient, Photo, Suggestion } from './types';

/**
 * Demo mode: the app runs with sample fridge photos, ingredients and recipes, and calls no APIs
 * (the dish photos load from TheMealDB's site).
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

// Real dish photos from TheMealDB (loaded from their site, like the real app). The recipes are our own
// versions of those dishes, written to fit the sample fridge.
const MEAL_PHOTO = (file: string) => `https://www.themealdb.com/images/media/meals/${file}`;

const RECIPES: DemoRecipe[] = [
  {
    recipe: {
      id: 'demo-steak',
      name: 'Steak Diane with crispy potatoes',
      imageUrl: MEAL_PHOTO('vussxq1511882648.jpg'),
      category: 'Beef',
      cuisine: 'French',
      ingredients: [
        { name: 'Steak', measure: '2 (about 200 g each)' },
        { name: 'Sweet potato fries', measure: '2 handfuls' },
        { name: 'Butter', measure: '2 tbsp' },
        { name: 'Mustard', measure: '1 tbsp' },
        { name: 'Mushrooms', measure: '100 g, sliced' },
        { name: 'Garlic', measure: '1 clove, crushed' },
        { name: 'Onion', measure: '½ small, finely chopped' },
        { name: 'Stock', measure: '150 ml beef' },
        { name: 'Milk', measure: '3 tbsp (or cream)' },
      ],
      steps: [
        'Take the steak out of the freezer the night before and let it thaw in the fridge. Take it out of the fridge 20 minutes before cooking.',
        'Heat the oven to 220°C and bake the sweet potato fries for about 20 minutes, turning once, until crisp.',
        'Pat the steaks dry and season well with salt and pepper on both sides.',
        'Heat a little oil in a heavy pan until very hot. Fry the steaks for 3 minutes each side for medium-rare, then move them to a plate to rest.',
        'Turn the heat down, add the butter, onion and garlic and cook for 2 minutes until soft. Add the mushrooms and cook for 3 minutes until golden.',
        'Pour in the stock, scraping up the browned bits, and let it bubble for 4 minutes until reduced by half.',
        'Stir in the mustard and milk, then put the steaks and any juices back in the pan for 1 minute, spooning the sauce over.',
        'Serve the steaks with the sauce poured over and the crispy potatoes on the side.',
      ],
      youtubeUrl: 'https://www.youtube.com/watch?v=9rWZNHkrsNg',
    },
    needs: ['Steak', 'Sweet potato fries', 'Butter', 'Mustard', 'Mushrooms', 'Garlic', 'Onion', 'Stock', 'Milk'],
    minutes: 35,
    prepMinutes: 10,
    cookMinutes: 25,
    servings: 2,
    calories: 640,
    difficulty: 'Medium',
    why: 'Uses the steak from your freezer and the fries alongside it.',
    tip: 'Let the steak rest for 5 minutes before serving, so the juices stay in the meat.',
  },
  {
    recipe: {
      id: 'demo-chicken',
      name: 'Creamy mustard chicken',
      imageUrl: MEAL_PHOTO('4htbtm1783803558.jpg'),
      category: 'Chicken',
      cuisine: 'Colombian',
      ingredients: [
        { name: 'Chicken thighs', measure: '8' },
        { name: 'Mustard', measure: '2 tbsp' },
        { name: 'Milk', measure: '200 ml (or cream)' },
        { name: 'Butter', measure: '1 tbsp' },
        { name: 'Lemon', measure: '½, juiced' },
        { name: 'Garlic', measure: '3 cloves, crushed' },
        { name: 'Onion', measure: '½, chopped' },
        { name: 'Stock', measure: '300 ml chicken' },
        { name: 'Paprika', measure: '1 tsp' },
      ],
      steps: [
        'Pat the chicken dry and season with the paprika, salt and pepper.',
        'Heat a little oil in a wide pan over a medium-high heat. Brown the chicken for about 10 minutes, turning a few times, until golden all over. Move it to a plate.',
        'Add the butter, onion and garlic to the pan and cook for 2 minutes until soft.',
        'Stir in the stock, mustard and milk, scraping up the browned bits from the pan.',
        'Put the chicken back in, cover and simmer gently for 30 minutes until cooked through and the sauce has thickened.',
        'Squeeze in the lemon juice, taste for salt and serve with rice or bread.',
      ],
    },
    needs: ['Chicken thighs', 'Mustard', 'Milk', 'Butter', 'Lemon', 'Garlic', 'Onion', 'Stock', 'Paprika'],
    minutes: 50,
    prepMinutes: 10,
    cookMinutes: 40,
    servings: 4,
    calories: 480,
    difficulty: 'Easy',
    why: 'Your chicken, mustard and milk make a rich, creamy sauce.',
    tip: 'Brown the chicken well first: the golden bits left in the pan give the sauce its flavour.',
  },
  {
    recipe: {
      id: 'demo-omelette',
      name: 'Cheesy French omelette',
      imageUrl: MEAL_PHOTO('yvpuuy1511797244.jpg'),
      category: 'Breakfast',
      cuisine: 'French',
      ingredients: [
        { name: 'Eggs', measure: '3' },
        { name: 'Butter', measure: '1 tbsp' },
        { name: 'Cheddar', measure: '30 g, grated' },
        { name: 'Chives', measure: '1 tbsp, chopped' },
        { name: 'Spinach', measure: '1 handful, as a side salad' },
      ],
      steps: [
        'Beat the eggs with a fork until just mixed, and season with a pinch of salt and pepper.',
        'Warm a small non-stick pan over a medium heat and add the butter. When it foams, pour in the eggs.',
        'Let them set for a few seconds, then gently draw the edges into the middle with a spatula. Keep going for about 1 minute until mostly set but still a little runny on top.',
        'Scatter over the cheddar and chives, then tilt the pan and roll the omelette over itself onto a plate.',
        'Serve straight away with the spinach leaves on the side.',
      ],
      youtubeUrl: 'https://www.youtube.com/watch?v=qXPhVYpQLPA',
    },
    needs: ['Eggs', 'Butter', 'Cheddar', 'Chives', 'Spinach'],
    minutes: 10,
    prepMinutes: 5,
    cookMinutes: 5,
    servings: 1,
    calories: 430,
    difficulty: 'Easy',
    why: 'Ready in 10 minutes with what is on your shelves.',
    tip: 'Take it off the heat while the middle is still a little runny: it keeps cooking on the plate.',
  },
  {
    recipe: {
      id: 'demo-pasta',
      name: 'Spicy penne arrabbiata',
      imageUrl: MEAL_PHOTO('ustsqw1468250014.jpg'),
      category: 'Pasta',
      cuisine: 'Italian',
      ingredients: [
        { name: 'Pasta', measure: '200 g penne' },
        { name: 'Tomatoes', measure: '6 ripe, chopped' },
        { name: 'Feta', measure: '50 g, crumbled' },
        { name: 'Garlic', measure: '2 cloves, sliced' },
        { name: 'Chilli flakes', measure: '½ tsp' },
        { name: 'Basil', measure: '6 leaves' },
      ],
      steps: [
        'Bring a large pan of salted water to the boil and cook the penne for about 10 minutes, until just tender.',
        'Meanwhile, warm 3 tbsp olive oil in a frying pan and cook the garlic for 1 minute until it smells good.',
        'Add the tomatoes and chilli flakes with a pinch of salt and simmer for 8 minutes, squashing the tomatoes into a sauce.',
        'Drain the pasta, keeping a cup of the cooking water. Toss the pasta in the sauce with a splash of the water.',
        'Tear in the basil and serve with the feta crumbled on top.',
      ],
      youtubeUrl: 'https://www.youtube.com/watch?v=1IszT_guI08',
    },
    needs: ['Pasta', 'Tomatoes', 'Feta', 'Garlic', 'Chilli flakes', 'Basil'],
    minutes: 20,
    prepMinutes: 5,
    cookMinutes: 15,
    servings: 2,
    calories: 540,
    difficulty: 'Easy',
    why: 'Uses up your soft tomatoes in a quick, spicy sauce.',
    tip: 'A splash of the pasta water makes the sauce silky and helps it cling to the penne.',
  },
  {
    recipe: {
      id: 'demo-soup',
      name: 'Moroccan carrot soup',
      imageUrl: MEAL_PHOTO('jcr46d1614763831.jpg'),
      category: 'Soup',
      cuisine: 'Moroccan',
      ingredients: [
        { name: 'Carrots', measure: '6, chopped' },
        { name: 'Onion', measure: '1, sliced' },
        { name: 'Garlic', measure: '4 cloves' },
        { name: 'Cumin', measure: '1 tsp' },
        { name: 'Stock', measure: '750 ml vegetable' },
        { name: 'Lemon', measure: '1 tsp juice' },
        { name: 'Bread', measure: 'to serve' },
      ],
      steps: [
        'Heat the oven to 200°C.',
        'Toss the carrots, onion, garlic and cumin with 1 tbsp olive oil and a pinch of salt on a baking tray.',
        'Roast for 25 minutes, until the carrots are soft and starting to brown at the edges.',
        'Tip everything into a pan with the stock, bring to the boil, then blend until smooth.',
        'Stir in the lemon juice, taste for salt and serve hot with bread.',
      ],
      youtubeUrl: 'https://www.youtube.com/watch?v=7tDWOpnIhok',
    },
    needs: ['Carrots', 'Onion', 'Garlic', 'Cumin', 'Stock', 'Lemon', 'Bread'],
    minutes: 40,
    prepMinutes: 10,
    cookMinutes: 30,
    servings: 4,
    calories: 160,
    difficulty: 'Easy',
    why: 'A warming way to use your carrots, with lemon to brighten it.',
    tip: 'Roasting the carrots first gives a sweeter, deeper flavour than boiling them.',
  },
];

// Staples the "Assume basics at home" setting covers.
const BASICS = ['garlic', 'onion', 'stock', 'rosemary', 'cumin', 'paprika', 'chilli flakes'];

/** Pretends to pick recipes, then returns those that fit what is in the fridge best. */
export async function demoFindRecipes(fridge: string[], assumeBasics: boolean): Promise<Suggestion[]> {
  await wait(2200);
  const have = new Set(fridge.map((f) => f.toLowerCase()));
  return RECIPES.map(({ needs, ...rest }) => {
    const fromFridge = needs.filter((n) => have.has(n.toLowerCase()));
    const missing = needs.filter(
      (n) => !have.has(n.toLowerCase()) && !(assumeBasics && BASICS.includes(n.toLowerCase())),
    );
    return { ...DEMO_DETAILS[rest.recipe.id], ...rest, fromFridge, missing };
  })
    .filter((s) => s.fromFridge.length >= 2)
    .sort((a, b) => a.missing.length - b.missing.length || b.fromFridge.length - a.fromFridge.length);
}
