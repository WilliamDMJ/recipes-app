// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromSaved, restoredPhotos, toSaved } from '../src/lib/savedFridge.ts';

const item = (id, name) => ({ id, name, searchTerm: name, category: 'Other' });
const photo = (id) => ({ id, uri: `file:///${id}.jpg`, base64: 'AAAA' });

test('keeps scanned photos without their photo data, and the food list', () => {
  const saved = toSaved([photo('a'), photo('b')], ['a'], [item('1', 'Eggs')], 123);
  assert.deepEqual(saved.photos, [{ id: 'a', uri: 'file:///a.jpg' }]);
  assert.deepEqual(saved.ingredients, [item('1', 'Eggs')]);
  assert.equal(saved.savedAt, 123);
});

test('reads back what was saved, ready to use without scanning again', () => {
  const back = fromSaved(JSON.stringify(toSaved([photo('a')], ['a'], [item('1', 'Eggs')], 5)));
  assert.ok(back);
  assert.deepEqual(restoredPhotos(back), [{ id: 'a', uri: 'file:///a.jpg', base64: '' }]);
  assert.deepEqual(back.ingredients, [item('1', 'Eggs')]);
});

test('an empty, broken or old save starts the app empty', () => {
  assert.equal(fromSaved(null), null);
  assert.equal(fromSaved('not json'), null);
  assert.equal(fromSaved(JSON.stringify({ version: 2, photos: [], ingredients: [] })), null);
  assert.equal(fromSaved(JSON.stringify(toSaved([], [], [], 1))), null);
});

test('skips damaged entries but keeps the rest', () => {
  const raw = JSON.stringify({
    version: 1,
    photos: [{ id: 'a', uri: '' }, null, { id: 'b', uri: 'file:///b.jpg' }],
    ingredients: [item('1', 'Eggs'), { id: 2 }],
    savedAt: 9,
  });
  const back = fromSaved(raw);
  assert.deepEqual(back.photos, [{ id: 'b', uri: 'file:///b.jpg' }]);
  assert.deepEqual(back.ingredients, [item('1', 'Eggs')]);
});
