// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasUnseen, nextUnseen, RECIPES_PER_BATCH } from '../src/lib/recipeBatches.ts';

const ids = (n) => Array.from({ length: n }, (_, i) => `r${i + 1}`);
const self = (x) => x;

test('shows at most 10 recipes at a time', () => {
  assert.equal(RECIPES_PER_BATCH, 10);
  assert.deepEqual(nextUnseen(ids(25), [], self, RECIPES_PER_BATCH), ids(10));
});

test('the next batch skips recipes already seen, in order', () => {
  const first = nextUnseen(ids(25), [], self, 10);
  const second = nextUnseen(ids(25), first, self, 10);
  assert.deepEqual(second, ['r11', 'r12', 'r13', 'r14', 'r15', 'r16', 'r17', 'r18', 'r19', 'r20']);
  const third = nextUnseen(ids(25), [...first, ...second], self, 10);
  assert.deepEqual(third, ['r21', 'r22', 'r23', 'r24', 'r25']);
  assert.equal(hasUnseen(ids(25), [...first, ...second, ...third], self), false);
});

test('never repeats a recipe inside one batch', () => {
  assert.deepEqual(nextUnseen(['a', 'a', 'b'], [], self, 10), ['a', 'b']);
});
