// Run with: npm test (tsx loads files that import other files in src/lib).
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { tsImport } from 'tsx/esm/api';

const { loadRecipes, lookupRecipe } = await tsImport('../src/lib/mealdb.ts', import.meta.url);
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const answer = (strInstructions) => async () => ({
  ok: true,
  json: async () => ({ meals: [{ idMeal: '1', strMeal: 'Stew', strInstructions }] }),
});

test('says so when no recipe can be loaded, instead of finding none', async () => {
  globalThis.fetch = async () => {
    throw new Error('Network request failed');
  };
  await assert.rejects(loadRecipes(['1', '2']), /reach the recipe collection/);
  assert.deepEqual(await loadRecipes([]), []);
});

test('one recipe that fails to load is left out', async () => {
  const ok = answer('Mix it all.');
  globalThis.fetch = async (url) => {
    if (url.endsWith('i=2')) throw new Error('Network request failed');
    return ok();
  };
  assert.deepEqual((await loadRecipes(['1', '2'])).map((r) => r.id), ['1']);
});

test('takes the number off a step, but not an amount or time it starts with', async () => {
  globalThis.fetch = answer('STEP 1\r\nHeat the oven.\r\n2. Mix.\r\n3 Bake it.\r\n4\r\n5)Serve.\r\nStep 6: Eat.');
  assert.deepEqual((await lookupRecipe('1')).steps, ['Heat the oven.', 'Mix.', 'Bake it.', 'Serve.', 'Eat.']);
  const steps = ['30 minutes before serving, rest it.', '1.5 litres of water go in.', '10-15 minutes later, stir.'];
  globalThis.fetch = answer(steps.join('\r\n'));
  assert.deepEqual((await lookupRecipe('1')).steps, steps);
});
