// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { putBack, takeOut, usedFromFridge, whatsLeftCanMake } from '../src/lib/cooking.ts';
import { addCook, undoCook, whenCooked } from '../src/lib/cookedHistory.ts';

const item = (id, name) => ({ id, name, searchTerm: name, category: 'Other' });
const fridge = [item('a', 'Steak'), item('b', 'Mushrooms'), item('c', 'Eggs'), item('d', 'Cream'), item('e', 'Pasta')];
const sug = (id, fromFridge, missing = []) => ({
  recipe: { id, name: id, imageUrl: '', category: '', cuisine: '', ingredients: [], steps: [] },
  fromFridge,
  missing,
  minutes: 20,
  difficulty: 'Easy',
  why: '',
});

test('a selected recipe takes what it uses off the fridge list, matching names loosely', () => {
  const used = usedFromFridge(sug('diane', ['steak', 'Mushrooms ', 'Cream']), fridge);
  assert.deepEqual(
    used.map((i) => i.id),
    ['a', 'b', 'd'],
  );
  assert.deepEqual(
    takeOut(fridge, used).map((i) => i.name),
    ['Eggs', 'Pasta'],
  );
});

test('putting an item back returns it to where it was, once', () => {
  const left = takeOut(fridge, [fridge[0], fridge[1]]);
  const back = putBack(left, [fridge[1], fridge[1]], fridge);
  assert.deepEqual(
    back.map((i) => i.name),
    ['Mushrooms', 'Eggs', 'Cream', 'Pasta'],
  );
});

test('other recipes are checked against what is left', () => {
  const all = [
    sug('diane', ['Steak', 'Mushrooms', 'Cream']),
    sug('carbonara', ['Pasta', 'Eggs', 'Cream']),
    sug('omelette', ['Eggs', 'Mushrooms']),
    sug('steak-frites', ['Steak']),
  ];
  const left = takeOut(fridge, usedFromFridge(all[0], fridge));
  const next = whatsLeftCanMake(all, 'diane', left);
  // The cooked one is gone, and so is the one that only used steak. Both now miss one thing,
  // so the one that uses more of what's left comes first.
  assert.deepEqual(
    next.map((s) => s.recipe.id),
    ['carbonara', 'omelette'],
  );
  assert.deepEqual(next[1].missing, ['Mushrooms']);
  assert.deepEqual(next[0].fromFridge, ['Pasta', 'Eggs']);
  assert.deepEqual(next[0].missing, ['Cream']);
});

test('cooked before: newest first, once per recipe, with every time it was cooked', () => {
  let h = addCook([], sug('soup', []), 1);
  h = addCook(h, sug('pasta', []), 2);
  h = addCook(h, sug('soup', []), 3);
  assert.deepEqual(
    h.map((c) => [c.recipe.id, c.times]),
    [
      ['soup', [1, 3]],
      ['pasta', [2]],
    ],
  );
  h = undoCook(h, 'soup', 3);
  assert.deepEqual(
    h.map((c) => [c.recipe.id, c.cookedAt]),
    [
      ['pasta', 2],
      ['soup', 1],
    ],
  );
  assert.deepEqual(
    undoCook(h, 'pasta', 2).map((c) => c.recipe.id),
    ['soup'],
  );
});

test('says when a recipe was cooked in plain words', () => {
  const now = new Date(2026, 11, 21, 18).getTime();
  assert.equal(whenCooked(new Date(2026, 11, 21, 9).getTime(), now), 'Today');
  assert.equal(whenCooked(new Date(2026, 11, 20, 23).getTime(), now), 'Yesterday');
  assert.equal(whenCooked(new Date(2026, 11, 17).getTime(), now), '4 days ago');
  assert.equal(whenCooked(new Date(2026, 11, 2).getTime(), now), '2 Dec');
  assert.equal(whenCooked(new Date(2025, 5, 2).getTime(), now), '2 Jun 2025');
});

test('a basic always at home is not missing once it is off the fridge list', () => {
  const [left] = whatsLeftCanMake([sug('omelette', ['Eggs', 'Butter', 'Cream'])], 'diane', [item('c', 'Eggs')], (n) => n === 'Butter');
  assert.deepEqual(left.fromFridge, ['Eggs']);
  assert.deepEqual(left.missing, ['Cream']);
});
