// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyAnswer, choicesFor, guessFromText, mergeScanned, unsureItems, unsureQuestion } from '../src/lib/unsure.ts';

const dairy = (name) => ({ name, searchTerm: name, category: 'Dairy & eggs' });
const item = (id, name, extra = {}) => ({ id, ...dairy(name), ...extra });
const unsure = (...alts) => ({ unsure: { alternatives: alts.map(dairy), note: 'Label hidden' } });

test('asks with the best guess first', () => {
  assert.equal(unsureQuestion(item('1', 'Yogurt', unsure('Sour cream'))), 'Is this Yogurt or Sour cream?');
  assert.equal(unsureQuestion(item('1', 'Feta', unsure('Halloumi', 'Paneer'))), 'Is this Feta, Halloumi or Paneer?');
  assert.equal(unsureQuestion(item('1', 'Yogurt', unsure())), 'Is this Yogurt?');
});

test('choices drop repeats and keep at most four', () => {
  const choices = choicesFor(item('1', 'Feta', unsure('feta', 'A', 'B', 'C', 'D')));
  assert.deepEqual(choices.map((c) => c.name), ['Feta', 'A', 'B', 'C']);
});

test('a tapped answer replaces the guess and stops asking', () => {
  const list = applyAnswer([item('1', 'Yogurt', unsure('Sour cream'))], '1', dairy('Sour cream'));
  assert.equal(list[0].name, 'Sour cream');
  assert.equal(list[0].unsure, undefined);
  assert.equal(unsureItems(list).length, 0);
});

test('an answer naming something already on the list merges them, keeping use soon', () => {
  const list = applyAnswer(
    [item('1', 'Sour cream'), item('2', 'Yogurt', { ...unsure('Sour cream'), useSoon: true, useSoonNote: 'Opened pot' })],
    '2',
    dairy('sour cream'),
  );
  assert.equal(list.length, 1);
  assert.equal(list[0].id, '1');
  assert.equal(list[0].useSoon, true);
});

test('seen clearly in another photo, an item is no longer unsure', () => {
  const first = mergeScanned([], [{ ...dairy('Yogurt'), ...unsure('Sour cream') }]);
  assert.equal(unsureItems(first).length, 1);
  const second = mergeScanned(first, [dairy('yogurt')]);
  assert.equal(second.length, 1);
  assert.equal(unsureItems(second).length, 0);
});

test('seen unsure after being seen clearly, it is not asked about', () => {
  const list = mergeScanned(mergeScanned([], [dairy('Yogurt')]), [{ ...dairy('Yogurt'), ...unsure('Sour cream') }]);
  assert.equal(unsureItems(list).length, 0);
});

test('typed answers are tidied into a name', () => {
  const fallback = dairy('Yogurt');
  const none = () => undefined;
  assert.equal(guessFromText("it's sour cream.", fallback, none).name, 'Sour cream');
  assert.equal(guessFromText('No, that is a leftover chilli', fallback, none).name, 'Leftover chilli');
  assert.equal(guessFromText('hummus', fallback, () => 'Pantry & sauces').category, 'Pantry & sauces');
  assert.equal(guessFromText('hummus', fallback, none).category, 'Dairy & eggs');
  assert.equal(guessFromText('  ', fallback, none), null);
});
