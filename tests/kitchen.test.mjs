// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropBasicsFromMissing, isBasicAtHome, missingAppliances } from '../src/lib/kitchen.ts';

const recipe = (name, steps) => ({ id: name, name, imageUrl: '', category: '', cuisine: '', ingredients: [], steps });

test('basics count as at home only when ticked', () => {
  assert.equal(isBasicAtHome('Olive oil', ['Cooking oil']), true);
  assert.equal(isBasicAtHome('Olive oil', ['Salt']), false);
  assert.equal(isBasicAtHome('Plain flour', ['Flour']), true);
  assert.equal(isBasicAtHome('Water', []), true);
});

test('look-alike ingredients are not basics', () => {
  const all = ['Salt', 'Pepper', 'Cooking oil', 'Butter', 'Flour', 'Onions'];
  assert.equal(isBasicAtHome('Red pepper', all), false);
  assert.equal(isBasicAtHome('Sesame oil', all), false);
  assert.equal(isBasicAtHome('Peanut butter', all), false);
  assert.equal(isBasicAtHome('Cornflour', all), false);
  assert.equal(isBasicAtHome('Spring onions', all), false);
  assert.equal(isBasicAtHome('Black pepper', all), true);
  assert.equal(isBasicAtHome('Onion', all), true);
});

test('recipes that need an appliance you lack are flagged', () => {
  const bake = recipe('Pie', ['Bake at 200°C for 30 minutes.']);
  assert.deepEqual(missingAppliances(bake, ['Hob', 'Microwave']), ['Oven']);
  assert.deepEqual(missingAppliances(bake, ['Oven']), []);
  const soup = recipe('Soup', ['Simmer for 20 minutes.', 'Blend until smooth.']);
  assert.deepEqual(missingAppliances(soup, ['Hob']), ['Blender']);
  assert.deepEqual(missingAppliances(soup, ['Hob', 'Food processor']), []);
  assert.deepEqual(missingAppliances(soup, ['Microwave']), ['Blender', 'Hob']);
});

test('air fryer recipes don\'t need a hob', () => {
  const r = recipe('Wings', ['Air fry the wings for 20 minutes.']);
  assert.deepEqual(missingAppliances(r, ['Air fryer']), []);
  assert.deepEqual(missingAppliances(r, ['Hob']), ['Air fryer']);
});

test('grilling works with an oven or a pan', () => {
  const r = recipe('Grilled chicken', ['Grill the chicken for 10 minutes.']);
  assert.deepEqual(missingAppliances(r, ['Oven']), []);
  assert.deepEqual(missingAppliances(r, ['Microwave']), ['Grill']);
});

test('basics are dropped from the missing list', () => {
  const [s] = dropBasicsFromMissing([{ recipe: recipe('x', []), fromFridge: [], missing: ['Salt', 'Feta'], minutes: 1, difficulty: 'Easy', why: '' }], ['Salt']);
  assert.deepEqual(s.missing, ['Feta']);
});
