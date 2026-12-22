import type { Suggestion } from './types';

type Details = Pick<Suggestion, 'servings' | 'prepMinutes' | 'cookMinutes' | 'calories' | 'protein' | 'tip'>;

// Servings, prep and cook time, calories, protein and a tip for the demo's extra sample recipes (by recipe id).
// The five main sample recipes carry these themselves.
// prettier-ignore
const ROWS: [id: string, servings: number, prep: number, cook: number, calories: number, protein: number, tip: string][] = [
  ['52963', 2, 10, 20, 320, 19, 'Cover the pan once the eggs are in, so the whites set before the yolks go hard.'],
  ['52969', 2, 10, 20, 280, 13, 'Cook the peppers slowly until really soft: that sweetness makes the dish.'],
  ['52896', 2, 5, 20, 780, 24, 'Keep cooked bits warm in a low oven while you fry the eggs last.'],
  ['52912', 4, 15, 30, 390, 17, 'Don’t open the oven for the first 12 minutes, or the soufflés may sink.'],
  ['52921', 6, 20, 30, 290, 12, 'Let it cool for 10 minutes before slicing so the layers hold together.'],
  ['52854', 4, 5, 15, 250, 8, 'Rest the batter for 10 minutes and the pancakes come out lighter.'],
  ['52792', 6, 10, 40, 360, 9, 'Letting the bread soak before baking gives a softer, custardy middle.'],
  ['53461', 6, 10, 35, 480, 15, 'Let it stand for 10 minutes after baking so it slices into neat squares.'],
  ['52831', 4, 25, 15, 420, 26, 'Fry in small batches so the oil stays hot and the chicken stays crisp.'],
  ['53011', 2, 15, 15, 520, 40, 'Dress the quinoa while it’s still warm so it soaks up the lemon.'],
  ['53039', 4, 10, 35, 450, 28, 'Make the slaw first: it gets better as it sits.'],
  ['52795', 4, 15, 35, 470, 29, 'Take the pan off the heat before adding the yogurt so it doesn’t split.'],
  ['52940', 4, 15, 45, 430, 36, 'Get a deep brown colour on the chicken: that’s where the rich gravy comes from.'],
  ['53367', 2, 10, 15, 560, 36, 'Day-old cold rice fries best; fresh rice turns mushy.'],
  ['53069', 4, 15, 15, 380, 24, 'Slice the steak thinly across the grain so it stays tender.'],
  ['53533', 2, 15, 15, 540, 38, 'Press the crumbs on firmly and chill for 10 minutes so they stay on in the pan.'],
  ['53491', 2, 10, 0, 220, 9, 'Use the ripest tomatoes you have: they are the star here.'],
  ['52852', 2, 10, 15, 420, 22, 'Cool the eggs in cold water right away so the yolks stay bright.'],
  ['52841', 4, 10, 25, 180, 5, 'Add the milk off the boil so the soup stays smooth.'],
  ['52925', 6, 10, 50, 290, 15, 'Blend only half the soup to keep some texture.'],
  ['53312', 4, 15, 0, 90, 3, 'Salt the shredded cabbage for 10 minutes, then squeeze, for extra crunch.'],
  ['53038', 4, 10, 20, 310, 5, 'Warm the milk before mashing so the potatoes stay fluffy.'],
  ['52849', 4, 20, 40, 450, 17, 'A piping bag (or a sandwich bag with the corner cut) makes filling the tubes easy.'],
  ['52872', 4, 15, 30, 330, 12, 'Cook the potatoes gently until soft but not brown, then rest them in the eggs for 10 minutes.'],
];

export const DEMO_DETAILS: Record<string, Details> = Object.fromEntries(
  ROWS.map(([id, servings, prepMinutes, cookMinutes, calories, protein, tip]) => [
    `demo-${id}`,
    { servings, prepMinutes, cookMinutes, calories, protein, tip },
  ]),
);
