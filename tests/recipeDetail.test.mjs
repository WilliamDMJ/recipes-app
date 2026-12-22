// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount, formatMinutes, scaleMeasure, splitLongSteps, stepMinutes } from '../src/lib/recipeDetail.ts';

test('scales amounts to more or fewer servings', () => {
  assert.equal(scaleMeasure('200 g', 1.5), '300 g');
  assert.equal(scaleMeasure('200g', 2), '400g');
  assert.equal(scaleMeasure('1/2 cup', 2), '1 cup');
  assert.equal(scaleMeasure('1 1/2 cup Beef Stock', 2), '3 cups Beef Stock');
  assert.equal(scaleMeasure('3', 0.5), '1½');
  assert.equal(scaleMeasure('½ tsp', 2), '1 tsp');
  assert.equal(scaleMeasure('2-3 cloves', 2), '4-6 cloves');
  assert.equal(scaleMeasure('4 cherry', 0.5), '2 cherry');
});

test('keeps units reading right after scaling', () => {
  assert.equal(scaleMeasure('2 handfuls', 0.5), '1 handful');
  assert.equal(scaleMeasure('1 clove, crushed', 2), '2 cloves, crushed');
  assert.equal(scaleMeasure('6 leaves', 0.5), '3 leaves');
  assert.equal(scaleMeasure('1 tin', 3), '3 tins');
});

test('leaves amounts without a number alone', () => {
  assert.equal(scaleMeasure('to taste', 2), 'to taste');
  assert.equal(scaleMeasure('a handful', 3), 'a handful');
  assert.equal(scaleMeasure('', 2), '');
  assert.equal(scaleMeasure('200 g', 1), '200 g');
});

test('writes amounts in a friendly way', () => {
  assert.equal(formatAmount(0.5), '½');
  assert.equal(formatAmount(1.25), '1¼');
  assert.equal(formatAmount(2.97), '3');
  assert.equal(formatAmount(12.4), '12');
  assert.equal(formatAmount(2 / 3), '⅔');
});

test('spots how long a step takes', () => {
  assert.equal(stepMinutes('Bake at 220°C for about 20 minutes until crisp.'), 20);
  assert.equal(stepMinutes('Simmer for 20-25 mins.'), 25);
  assert.equal(stepMinutes('Fry for 3 minutes, then rest for 5 minutes.'), 8);
  assert.equal(stepMinutes('Marinate for 1 hr.'), 60);
  assert.equal(stepMinutes('Season well.'), undefined);
});

test('formats times', () => {
  assert.equal(formatMinutes(45), '45 min');
  assert.equal(formatMinutes(60), '1 hr');
  assert.equal(formatMinutes(80), '1 hr 20 min');
});

test('splits a long paragraph into shorter steps', () => {
  const long = Array.from({ length: 8 }, (_, i) => `This is sentence number ${i + 1} of the method, with some words.`).join(' ');
  const steps = splitLongSteps([long, 'Short step.']);
  assert.ok(steps.length > 3);
  assert.ok(steps.every((s) => s.length <= 260));
  assert.equal(steps.at(-1), 'Short step.');
  assert.equal(steps.slice(0, -1).join(' '), long);
});

test('a small amount never scales down to nothing', () => {
  assert.equal(scaleMeasure('½ tsp', 0.25), '⅛ tsp');
  assert.equal(scaleMeasure('1/4 tsp', 0.25), '⅛ tsp');
  assert.equal(formatAmount(0), '0');
});

test('reads mixed amounts, ranges with fractions and thousands whole', () => {
  assert.equal(scaleMeasure('1-1/2 cups', 2), '3 cups');
  assert.equal(scaleMeasure('2-2 1/2 cups', 2), '4-5 cups');
  assert.equal(scaleMeasure('1,000 g', 2), '2000 g');
  assert.equal(scaleMeasure('1,5 l', 2), '3 l');
});

test('reads fractions of an hour in a step', () => {
  assert.equal(stepMinutes('Leave for 1/2 hour.'), 30);
  assert.equal(stepMinutes('Simmer for 1 1/2 hours.'), 90);
  assert.equal(stepMinutes('Simmer for 1½ hours.'), 90);
  assert.equal(stepMinutes('Fry for 3/4 minutes.'), 4, 'means 3 to 4 minutes');
  assert.equal(stepMinutes('Fry for 10/15 minutes.'), 15);
});

test('splitting a long paragraph keeps every word', () => {
  const long =
    'Preheat the oven to 350°F.Add 1.5 cups of stock (about 10 min.) and stir. ' +
    'Keep on stirring the pot gently until it is thick and glossy. '.repeat(4).trim();
  const steps = splitLongSteps([long]);
  assert.ok(steps.length > 1);
  assert.equal(steps.join(' '), long);
});
