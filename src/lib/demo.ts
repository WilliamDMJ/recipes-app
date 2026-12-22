import { Asset } from 'expo-asset';
import { DEMO_DETAILS } from './demoDetails';
import { isBasicAtHome } from './kitchen';
import type { Category, Ingredient, Photo, Suggestion } from './types';

/**
 * Demo mode: the app runs with sample fridge photos, ingredients and recipes, and calls no APIs
 * (some sample dish photos load from TheMealDB's site).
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
  // The time keeps ids unique after a restart, when photos from the last visit are back.
  return { id: `demo-${Date.now()}-${photoCounter}`, uri: uri(PHOTOS[i].image), base64: `demo:${i}` };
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
        { name: 'Steak', measure: '2, about 200 g each' },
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
        'Take the steak out of the freezer the night before and let it thaw in the fridge. Let it come up to room temperature before cooking.',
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
    protein: 46,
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
    protein: 46,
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
    protein: 27,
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
    protein: 19,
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
    protein: 4,
    difficulty: 'Easy',
    why: 'A warming way to use your carrots, with lemon to brighten it.',
    tip: 'Roasting the carrots first gives a sweeter, deeper flavour than boiling them.',
  },
];

/**
 * More sample recipes, so "Show 10 new recipes" has something new to show. The dish photos are
 * TheMealDB's (loaded from their site, like the real app); names, steps and amounts are our own short versions.
 */
type Extra = [
  id: string,
  name: string,
  photo: string,
  category: string,
  cuisine: string,
  minutes: number,
  difficulty: Suggestion['difficulty'],
  why: string,
  ingredients: [name: string, measure: string][],
  steps: string[],
];

const MEALDB_PHOTOS = 'https://www.themealdb.com/images/media/meals/';

// One recipe per row, easier to scan than the expanded form.
// prettier-ignore
const EXTRAS: Extra[] = [
  ['52963', 'Shakshuka', 'g373701551450225.jpg', 'Vegetarian', 'Egyptian', 30, 'Easy',
    'Your eggs and ripe tomatoes in one pan.',
    [['Eggs', '4'], ['Tomatoes', '6'], ['Feta', '50 g'], ['Onion', '1'], ['Garlic', '2 cloves']],
    ['Soften the onion and garlic in a little oil.', 'Add the chopped tomatoes and simmer for 10 minutes.', 'Make four dips, crack in the eggs, cover and cook until just set.', 'Crumble over the feta and serve with bread.']],
  ['52969', 'Chakchouka', 'gpz67p1560458984.jpg', 'Vegetarian', 'Tunisian', 30, 'Easy',
    'Eggs baked in a quick tomato sauce.',
    [['Eggs', '3'], ['Tomatoes', '5'], ['Bell pepper', '1'], ['Onion', '1']],
    ['Fry the onion and sliced pepper until soft.', 'Add the tomatoes and cook down for 10 minutes.', 'Crack in the eggs, cover and cook for 6 minutes.']],
  ['52896', 'Full English breakfast', 'sqrtwu1511721265.jpg', 'Breakfast', 'British', 25, 'Easy',
    'Eggs, tomatoes and buttery toast: a proper fry-up.',
    [['Eggs', '2'], ['Tomatoes', '2'], ['Bread', '2 slices'], ['Butter', '1 tbsp'], ['Sausages', '2'], ['Mushrooms', '4']],
    ['Fry the sausages for 12 minutes, turning.', 'Add halved tomatoes and mushrooms to the pan.', 'Fry the eggs and toast the bread with butter.']],
  ['52912', 'Three-cheese soufflés', 'sxwquu1511793428.jpg', 'Vegetarian', 'British', 45, 'Hard',
    'Light and cheesy, with your eggs, milk and cheddar.',
    [['Eggs', '4'], ['Milk', '300 ml'], ['Cheddar', '80 g'], ['Butter', '50 g'], ['Spinach', 'a handful'], ['Parmesan', '30 g']],
    ['Make a thick white sauce with the butter, flour and milk.', 'Stir in the cheeses, wilted spinach and the egg yolks.', 'Fold in stiffly whisked egg whites.', 'Bake in buttered dishes at 200°C for 15 minutes.']],
  ['52921', 'Provençal omelette cake', 'qwtrtp1511799242.jpg', 'Vegetarian', 'French', 50, 'Medium',
    'Layers of omelette with spinach, tomato and cheese.',
    [['Eggs', '8'], ['Spinach', '100 g'], ['Tomatoes', '3'], ['Cheddar', '60 g'], ['Milk', '4 tbsp']],
    ['Whisk the eggs with the milk and divide into three bowls.', 'Mix spinach into one, chopped tomato into another and cheese into the last.', 'Cook each as a flat omelette and stack them up.', 'Slice into wedges like a cake.']],
  ['52854', 'Pancakes', 'rwuyqx1511383174.jpg', 'Dessert', 'American', 20, 'Easy',
    'Uses your eggs, milk and butter. Lemon on top!',
    [['Eggs', '2'], ['Milk', '300 ml'], ['Butter', 'for frying'], ['Lemon', '1'], ['Flour', '100 g']],
    ['Whisk the flour, eggs and milk into a smooth batter.', 'Cook thin pancakes in a buttered pan, a minute each side.', 'Serve with lemon juice and sugar.']],
  ['52792', 'Bread and butter pudding', 'xqwwpy1483908697.jpg', 'Dessert', 'British', 50, 'Easy',
    'A cosy pudding that uses up bread.',
    [['Bread', '6 slices'], ['Butter', '50 g'], ['Eggs', '3'], ['Milk', '400 ml'], ['Raisins', '50 g']],
    ['Butter the bread and layer it in a dish with the raisins.', 'Whisk the eggs, milk and sugar and pour over.', 'Leave for 10 minutes, then bake at 180°C for 35 minutes.']],
  ['53461', 'Macaroni pie', 'kpiu4t1782242131.jpg', 'Pasta', 'Trinidadian', 45, 'Medium',
    'Baked macaroni with plenty of cheddar.',
    [['Macaroni', '250 g'], ['Cheddar', '150 g'], ['Milk', '250 ml'], ['Eggs', '2'], ['Butter', '30 g']],
    ['Cook the macaroni and drain.', 'Mix with the butter, most of the cheese, the milk and eggs.', 'Top with the rest of the cheese and bake at 180°C for 30 minutes.']],
  ['52831', 'Chicken karaage', 'tyywsw1505930373.jpg', 'Chicken', 'Japanese', 40, 'Medium',
    'Crispy chicken thighs with a squeeze of lemon.',
    [['Chicken thighs', '4'], ['Lemon', '1'], ['Soy sauce', '3 tbsp'], ['Ginger', 'thumb-sized'], ['Garlic', '2 cloves']],
    ['Cut the chicken into chunks and marinate in soy, ginger and garlic for 20 minutes.', 'Toss in cornflour.', 'Fry in hot oil until golden and cooked through.', 'Serve with lemon wedges.']],
  ['53011', 'Chicken quinoa Greek salad', 'k29viq1585565980.jpg', 'Chicken', 'Greek', 30, 'Easy',
    'Chicken, feta, tomatoes and lemon, all from your fridge.',
    [['Chicken thighs', '2'], ['Feta', '100 g'], ['Tomatoes', '3'], ['Lemon', '1'], ['Quinoa', '150 g'], ['Cucumber', '1/2']],
    ['Cook the quinoa and let it cool.', 'Grill the chicken and slice it.', 'Toss with chopped tomato, cucumber and feta.', 'Dress with lemon juice and olive oil.']],
  ['53039', 'Piri-piri chicken and slaw', 'hglsbl1614346998.jpg', 'Chicken', 'Portuguese', 45, 'Medium',
    'Spicy chicken with a carrot and yogurt slaw.',
    [['Chicken thighs', '4'], ['Carrots', '2'], ['Lemon', '1'], ['Yogurt', '3 tbsp'], ['Chilli', '1'], ['Cabbage', '1/4']],
    ['Rub the chicken with chilli, lemon and garlic.', 'Roast at 200°C for 35 minutes.', 'Grate the carrots and cabbage and mix with the yogurt.', 'Serve the chicken on the slaw.']],
  ['52795', 'Chicken handi', 'wyxwsp1486979827.jpg', 'Chicken', 'Indian', 50, 'Medium',
    'A creamy curry with your chicken, tomatoes and yogurt.',
    [['Chicken thighs', '4'], ['Tomatoes', '3'], ['Yogurt', '100 g'], ['Onion', '1'], ['Garlic', '3 cloves'], ['Garam masala', '2 tsp']],
    ['Fry the onion, garlic and spices.', 'Add the chicken and brown it.', 'Add the tomatoes and simmer for 20 minutes.', 'Stir in the yogurt off the heat.']],
  ['52940', 'Brown stew chicken', 'sypxpx1515365095.jpg', 'Chicken', 'Jamaican', 60, 'Medium',
    'Slow-cooked chicken with carrots and tomato.',
    [['Chicken thighs', '6'], ['Carrots', '2'], ['Tomatoes', '2'], ['Onion', '1'], ['Thyme', '3 sprigs']],
    ['Brown the seasoned chicken well.', 'Add the onion, carrots and tomatoes.', 'Cover and simmer for 40 minutes until tender.']],
  ['53367', 'Chicken fried rice', 'wuyd2h1765655837.jpg', 'Chicken', 'Chinese', 25, 'Easy',
    'Quick fried rice with your peas, carrots and eggs.',
    [['Rice', '300 g cooked'], ['Chicken thighs', '2'], ['Peas', '100 g'], ['Carrots', '1'], ['Eggs', '2'], ['Soy sauce', '2 tbsp']],
    ['Stir-fry the diced chicken until cooked.', 'Add the carrots and peas for 2 minutes.', 'Push aside, scramble the eggs, then add the rice and soy sauce.']],
  ['53069', 'Bistek', '4pqimk1683207418.jpg', 'Beef', 'Filipino', 30, 'Easy',
    'Thin steak in a lemony onion sauce.',
    [['Steak', '400 g'], ['Lemon', '2'], ['Soy sauce', '4 tbsp'], ['Onion', '2']],
    ['Slice the steak thinly and marinate in soy and lemon juice.', 'Fry the onion rings and set aside.', 'Fry the steak quickly, add the marinade and onions and simmer for 5 minutes.']],
  ['53533', 'Breaded steak', 'lmwaf61783805434.jpg', 'Beef', 'Colombian', 30, 'Medium',
    'Crispy steak with your eggs and bread.',
    [['Steak', '2 thin'], ['Eggs', '1'], ['Bread', '2 slices, as crumbs'], ['Lemon', '1']],
    ['Flatten the steaks and season.', 'Dip in beaten egg, then breadcrumbs.', 'Fry for 3 minutes each side and serve with lemon.']],
  ['53491', 'Shopska salad', 'bqx8mc1782684286.jpg', 'Side', 'Bulgarian', 10, 'Easy',
    'A fresh salad of tomatoes topped with feta.',
    [['Tomatoes', '3'], ['Feta', '100 g'], ['Cucumber', '1'], ['Bell pepper', '1'], ['Onion', '1/2']],
    ['Chop the tomatoes, cucumber, pepper and onion.', 'Dress with oil and vinegar.', 'Grate the feta over the top.']],
  ['52852', 'Tuna Niçoise', 'yypwwq1511304979.jpg', 'Seafood', 'French', 25, 'Easy',
    'A filling salad with eggs, tomatoes and a mustard dressing.',
    [['Eggs', '2'], ['Tomatoes', '2'], ['Lemon', '1'], ['Mustard', '1 tsp'], ['Tuna', '1 can'], ['Green beans', '100 g']],
    ['Boil the eggs for 8 minutes and the beans for 4.', 'Whisk lemon juice, mustard and oil into a dressing.', 'Arrange everything on a plate and pour over the dressing.']],
  ['52841', 'Creamy tomato soup', 'stpuws1511191310.jpg', 'Starter', 'British', 35, 'Easy',
    'Smooth soup with your tomatoes, carrots and a splash of milk.',
    [['Tomatoes', '8'], ['Carrots', '1'], ['Milk', '100 ml'], ['Onion', '1'], ['Stock', '500 ml']],
    ['Soften the onion and carrot.', 'Add the tomatoes and stock and simmer for 20 minutes.', 'Blend smooth and stir in the milk.']],
  ['52925', 'Split pea soup', 'xxtsvx1511814083.jpg', 'Side', 'Canadian', 60, 'Easy',
    'A thick, warming soup with your peas and carrots.',
    [['Peas', '300 g'], ['Carrots', '2'], ['Onion', '1'], ['Stock', '1 litre'], ['Ham', '100 g']],
    ['Soften the onion and carrots.', 'Add the peas and stock and simmer for 40 minutes.', 'Blend half and stir in the chopped ham.']],
  ['53312', 'Tangy cabbage slaw', 'e2g2r21764367568.jpg', 'Side', 'Ukrainian', 15, 'Easy',
    'Crunchy carrots in a lemon, yogurt and mustard dressing.',
    [['Carrots', '2'], ['Lemon', '1'], ['Yogurt', '3 tbsp'], ['Mustard', '1 tsp'], ['Cabbage', '1/4']],
    ['Shred the cabbage and grate the carrots.', 'Mix the yogurt, lemon juice and mustard.', 'Toss together and season.']],
  ['53038', 'Mustard champ', 'o7p9581608589317.jpg', 'Side', 'Irish', 30, 'Easy',
    'Buttery mash with milk and a kick of mustard.',
    [['Potatoes', '800 g'], ['Milk', '150 ml'], ['Butter', '50 g'], ['Mustard', '1 tbsp'], ['Spring onions', '4']],
    ['Boil the potatoes until soft.', 'Warm the milk with the sliced spring onions.', 'Mash the potatoes with the milk, butter and mustard.']],
  ['52849', 'Spinach and ricotta cannelloni', 'wspuvp1511303478.jpg', 'Vegetarian', 'Italian', 60, 'Medium',
    'Baked pasta tubes filled with your spinach.',
    [['Spinach', '300 g'], ['Tomatoes', '6'], ['Milk', '200 ml'], ['Ricotta', '250 g'], ['Cannelloni', '12 tubes']],
    ['Wilt the spinach and mix with the ricotta.', 'Fill the cannelloni tubes.', 'Lay them on a tomato sauce, top with a little milk and cheese.', 'Bake at 190°C for 35 minutes.']],
  ['52872', 'Spanish tortilla', 'quuxsx1511476154.jpg', 'Vegetarian', 'Spanish', 45, 'Medium',
    'A thick potato omelette, great hot or cold.',
    [['Eggs', '6'], ['Potatoes', '500 g'], ['Onion', '1']],
    ['Slowly fry the sliced potatoes and onion in oil until soft.', 'Mix into the beaten eggs.', 'Cook in a pan until set, flip with a plate and cook the other side.']],
];

const EXTRA_RECIPES: DemoRecipe[] = EXTRAS.map(
  ([id, name, photo, category, cuisine, minutes, difficulty, why, ingredients, steps]) => ({
    recipe: {
      id: `demo-${id}`,
      name,
      imageUrl: MEALDB_PHOTOS + photo,
      category,
      cuisine,
      ingredients: ingredients.map(([n, measure]) => ({ name: n, measure })),
      steps,
    },
    needs: ingredients.map(([n]) => n),
    minutes,
    difficulty,
    why,
  }),
);

/**
 * Pretends to pick recipes, then returns those that fit what is in the fridge best.
 * The person's basics (Settings > Basics at home) count as at home, so they're never missing.
 */
export async function demoFindRecipes(fridge: string[], basics: string[]): Promise<Suggestion[]> {
  await wait(2200);
  const have = new Set(fridge.map((f) => f.toLowerCase()));
  return [...RECIPES, ...EXTRA_RECIPES].map(({ needs, ...rest }) => {
    const fromFridge = needs.filter((n) => have.has(n.toLowerCase()));
    const missing = needs.filter(
      (n) => !have.has(n.toLowerCase()) && !isBasicAtHome(n, basics),
    );
    return { ...DEMO_DETAILS[rest.recipe.id], ...rest, fromFridge, missing };
  })
    .filter((s) => s.fromFridge.length >= 2)
    .sort((a, b) => a.missing.length - b.missing.length || b.fromFridge.length - a.fromFridge.length);
}
