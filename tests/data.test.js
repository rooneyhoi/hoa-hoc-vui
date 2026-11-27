'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../js/data.js');

// AT-1 (subset until M2 adds the other 109 elements; the full check will extend this file).
test('AT-1 (M0 subset): playable atoms and valences match SPEC 4.1', () => {
  const expected = { H: [1, 1], C: [6, 4], N: [7, 3], O: [8, 2], Na: [11, 1], Mg: [12, 2], S: [16, 2], Cl: [17, 1], Ca: [20, 2] };
  const playable = Data.ELEMENTS.filter((e) => e.playable);
  assert.equal(playable.length, 9);
  assert.equal(new Set(Data.ELEMENTS.map((e) => e.z)).size, Data.ELEMENTS.length, 'unique Z');
  assert.equal(new Set(Data.ELEMENTS.map((e) => e.symbol)).size, Data.ELEMENTS.length, 'unique symbol');
  for (const e of playable) {
    assert.deepEqual([e.z, e.hands], expected[e.symbol], e.symbol);
    assert.equal(Data.VALENCE[e.symbol], e.hands);
  }
  assert.deepEqual(Object.keys(Data.VALENCE).sort(), Object.keys(expected).sort());
});

test('library: 14 entries, unique ids and formulas, tiers as in SPEC 4.3', () => {
  assert.equal(Data.LIBRARY.length, 14);
  assert.equal(new Set(Data.LIBRARY.map((s) => s.formula)).size, 14);
  assert.equal(new Set(Data.LIBRARY.map((s) => s.id)).size, 14);
  assert.equal(Data.LIBRARY.filter((s) => s.tier === 'core').length, 6);
  assert.equal(Data.LIBRARY.filter((s) => s.tier === 'bonus').length, 8);
});

test('display order lists every playable atom exactly once', () => {
  assert.deepEqual([...Data.FORMULA_ORDER].sort(), Object.keys(Data.VALENCE).sort());
});
