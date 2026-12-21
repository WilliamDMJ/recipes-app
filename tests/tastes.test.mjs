// Run with: npm test (Node's built-in test runner; Node strips the TypeScript types).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyTastes, describeTastes, NO_TASTES, whyNotForYou } from '../src/lib/tastes.ts';

const recipe = (name, ingredients, extra = {}) => ({
  id: name,
  name,
  imageUrl: '',
  category: 'Miscellaneous',
  cuisine: 'British',
  steps: [],
  ingredients: ingredients.map((n) => ({ name: n, measure: '' })),
  ...extra,
});
const tastes = (t) => ({ ...NO_TASTES, ...t });
const suggestion = (r, missing = 0) => ({ recipe: r, fromFridge: [], missing: Array(missing).fill('x'), minutes: 20, difficulty: 'Easy', why: '' });

const steak = recipe('Steak and chips', ['Sirloin Steak', 'Potatoes', 'Butter'], { category: 'Beef' });
const omelette = recipe('Omelette', ['Eggs', 'Milk', 'Cheddar Cheese']);
const pasta = recipe('Pasta', ['Spaghetti', 'Tomatoes', 'Olive Oil', 'Minced Garlic'], { cuisine: 'Italian' });
const curry = recipe('Vegetable curry', ['Coconut Milk', 'Chickpeas', 'Butternut Squash', 'Nutmeg'], { cuisine: 'Indian' });
const prawns = recipe('Garlic prawns', ['King Prawns', 'Garlic'], { category: 'Seafood' });

test('no tastes keeps everything', () => {
  for (const r of [steak, omelette, pasta, curry, prawns]) assert.equal(whyNotForYou(r, NO_TASTES), null);
});

test('vegetarian hides meat and fish, keeps the rest', () => {
  const t = tastes({ diets: ['Vegetarian'] });
  assert.equal(whyNotForYou(steak, t), 'Not vegetarian');
  assert.equal(whyNotForYou(prawns, t), 'Not vegetarian');
  assert.equal(whyNotForYou(omelette, t), null);
  assert.equal(whyNotForYou(pasta, t), null, '"minced garlic" is not mince');
});

test('pescatarian keeps fish', () => {
  assert.equal(whyNotForYou(prawns, tastes({ diets: ['Pescatarian'] })), null);
});

test('vegan hides eggs and dairy but not coconut milk or butternut squash', () => {
  const t = tastes({ diets: ['Vegan'] });
  assert.notEqual(whyNotForYou(omelette, t), null);
  assert.equal(whyNotForYou(curry, t), null);
});

test('allergies', () => {
  assert.equal(whyNotForYou(omelette, tastes({ allergies: ['Eggs'] })), 'Contains eggs');
  assert.equal(whyNotForYou(pasta, tastes({ allergies: ['Gluten'] })), 'Contains gluten');
  assert.equal(whyNotForYou(curry, tastes({ allergies: ['Nuts'] })), null, 'nutmeg and butternut are not nuts');
  assert.equal(whyNotForYou(recipe('Pesto', ['Pine Nuts', 'Basil']), tastes({ allergies: ['Nuts'] })), 'Contains nuts');
  assert.equal(whyNotForYou(prawns, tastes({ allergies: ['Shellfish'] })), 'Contains shellfish');
  assert.equal(whyNotForYou(recipe('Eggplant parm', ['Eggplant']), tastes({ allergies: ['Eggs'] })), null);
});

test('dislikes match plurals, but olives do not hide olive oil', () => {
  assert.equal(whyNotForYou(pasta, tastes({ dislikes: ['Tomato'] })), 'Has tomato');
  assert.equal(whyNotForYou(pasta, tastes({ dislikes: ['Olives'] })), null);
  assert.equal(whyNotForYou(recipe('Risotto', ['Mushroom', 'Rice']), tastes({ dislikes: ['Mushrooms'] })), 'Has mushrooms');
});

test('favourite cuisines move up, but not above a much better match', () => {
  const british = recipe('Soup', ['Carrots']);
  const t = tastes({ cuisines: ['Italian'] });
  const equal = applyTastes([suggestion(british, 1), suggestion(pasta, 1)], t);
  assert.deepEqual(equal.shown.map((s) => s.recipe.name), ['Pasta', 'Soup']);
  const worse = applyTastes([suggestion(british, 0), suggestion(pasta, 3)], t);
  assert.deepEqual(worse.shown.map((s) => s.recipe.name), ['Soup', 'Pasta']);
});

test('applyTastes counts what it hid', () => {
  const result = applyTastes([suggestion(steak), suggestion(omelette)], tastes({ diets: ['Vegetarian'] }));
  assert.equal(result.hidden, 1);
  assert.deepEqual(result.shown.map((s) => s.recipe.name), ['Omelette']);
});

test('summary', () => {
  assert.equal(describeTastes(NO_TASTES), 'Nothing set yet');
  assert.equal(
    describeTastes(tastes({ diets: ['Vegetarian'], allergies: ['Nuts'], dislikes: ['Olives'], cuisines: ['Italian'] })),
    'Vegetarian · No nuts · 1 dislike · Loves Italian',
  );
});
