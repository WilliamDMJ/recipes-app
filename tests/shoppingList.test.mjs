// Run with: npm test (tsx loads files that import other files in src/lib).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tsImport } from 'tsx/esm/api';

const { addTyped } = await tsImport('../src/lib/shoppingList.ts', import.meta.url);
const { guessCategory } = await tsImport('../src/lib/guessCategory.ts', import.meta.url);

test('an item typed in another alphabet is added, once', () => {
  const list = addTyped(addTyped([], 'Молоко'), 'молоко ');
  assert.deepEqual(list.map((i) => i.name), ['Молоко']);
  assert.equal(addTyped([], '...').length, 0);
});

test('look-alike words go to the right aisle', () => {
  assert.equal(guessCategory('Chickpeas'), 'Pantry & sauces');
  assert.equal(guessCategory('Watermelon'), 'Produce');
  assert.equal(guessCategory('Frozen peas'), 'Frozen');
});
