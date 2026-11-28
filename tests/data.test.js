'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../js/data.js');

const E = Data.ELEMENT_BY_SYMBOL;

// AT-1: element data validation.
test('AT-1: 118 entries, Z = 1..118 in order, unique Z and symbol', () => {
  assert.equal(Data.ELEMENTS.length, 118);
  Data.ELEMENTS.forEach((e, i) => assert.equal(e.z, i + 1));
  assert.equal(new Set(Data.ELEMENTS.map((e) => e.symbol)).size, 118);
  for (const e of Data.ELEMENTS) {
    assert.match(e.symbol, /^[A-Z][a-z]?$/);
    for (const lang of ['en', 'de', 'vi']) assert.ok(e.names[lang] && e.names[lang].length > 1, `${e.symbol} name ${lang}`);
    assert.ok(e.mass > 0);
    assert.equal(typeof e.massIsApprox, 'boolean');
  }
});

test('AT-1: exactly 9 playable atoms with the valences of SPEC 4.1', () => {
  const expected = { H: [1, 1], C: [6, 4], N: [7, 3], O: [8, 2], Na: [11, 1], Mg: [12, 2], S: [16, 2], Cl: [17, 1], Ca: [20, 2] };
  const playable = Data.ELEMENTS.filter((e) => e.playable);
  assert.equal(playable.length, 9);
  for (const e of playable) {
    assert.deepEqual([e.z, e.hands], expected[e.symbol], e.symbol);
    assert.equal(Data.VALENCE[e.symbol], e.hands);
  }
  assert.deepEqual(Object.keys(Data.VALENCE).sort(), Object.keys(expected).sort());
  assert.ok(Data.ELEMENTS.filter((e) => !e.playable).every((e) => e.hands === undefined));
});

test('AT-1: grid positions are unique and match the standard table', () => {
  const cells = new Set(Data.ELEMENTS.map((e) => `${e.row},${e.col}`));
  assert.equal(cells.size, 118, 'no two elements share a cell');
  const at = (sym, row, col) => assert.deepEqual([E[sym].row, E[sym].col], [row, col], sym);
  at('H', 1, 1); at('He', 1, 18);
  at('Li', 2, 1); at('Be', 2, 2); at('B', 2, 13); at('Ne', 2, 18);
  at('Na', 3, 1); at('Al', 3, 13); at('Ar', 3, 18);
  at('K', 4, 1); at('Sc', 4, 3); at('Fe', 4, 8); at('Zn', 4, 12); at('Ga', 4, 13); at('Kr', 4, 18);
  at('Rb', 5, 1); at('Y', 5, 3); at('Xe', 5, 18);
  at('Cs', 6, 1); at('Ba', 6, 2); at('Hf', 6, 4); at('Hg', 6, 12); at('Rn', 6, 18);
  at('Fr', 7, 1); at('Ra', 7, 2); at('Rf', 7, 4); at('Cn', 7, 12); at('Og', 7, 18);
  at('La', 9, 3); at('Ce', 9, 4); at('Lu', 9, 17);
  at('Ac', 10, 3); at('Th', 10, 4); at('Lr', 10, 17);
  // Group and period columns agree with the grid for the main table.
  for (const e of Data.ELEMENTS.filter((x) => x.group !== null)) {
    assert.equal(e.col, e.group, e.symbol);
    assert.equal(e.row, e.period, e.symbol);
  }
  // Lanthanides and actinides have no group.
  for (let z = 57; z <= 71; z++) assert.equal(Data.ELEMENTS[z - 1].group, null);
  for (let z = 89; z <= 103; z++) assert.equal(Data.ELEMENTS[z - 1].group, null);
  assert.equal(Data.ELEMENTS.filter((e) => e.group === null).length, 30);
});

test('AT-1: categories are one of the ten allowed and sane for known elements', () => {
  const allowed = ['alkali metal', 'alkaline earth metal', 'transition metal', 'post-transition metal',
    'metalloid', 'nonmetal', 'halogen', 'noble gas', 'lanthanide', 'actinide'];
  assert.ok(Data.ELEMENTS.every((e) => allowed.includes(e.category)));
  const cat = (sym, c) => assert.equal(E[sym].category, c, sym);
  cat('H', 'nonmetal'); cat('Li', 'alkali metal'); cat('Fr', 'alkali metal'); cat('Ca', 'alkaline earth metal');
  cat('Fe', 'transition metal'); cat('Hg', 'transition metal'); cat('Al', 'post-transition metal');
  cat('Pb', 'post-transition metal'); cat('Si', 'metalloid'); cat('Sb', 'metalloid'); cat('C', 'nonmetal');
  cat('S', 'nonmetal'); cat('Cl', 'halogen'); cat('At', 'halogen'); cat('He', 'noble gas'); cat('Og', 'noble gas');
  cat('La', 'lanthanide'); cat('Lu', 'lanthanide'); cat('Ac', 'actinide'); cat('Lr', 'actinide');
  for (const allowedCat of allowed) assert.ok(Data.ELEMENTS.some((e) => e.category === allowedCat), allowedCat);
});

test('AT-1: masses grow with Z except at the known inversions; approximate flags', () => {
  // Ar/K, Co/Ni, Te/I are the classic inversions; Th/Pa, U/Np and Pu/Am appear because Np and
  // later elements use the mass number of their most stable isotope.
  const inversions = [[18, 19], [27, 28], [52, 53], [90, 91], [92, 93], [94, 95]];
  for (let z = 1; z < 118; z++) {
    const ok = Data.ELEMENTS[z].mass >= Data.ELEMENTS[z - 1].mass || inversions.some(([a, b]) => a === z && b === z + 1);
    assert.ok(ok, `mass order broken between Z=${z} and Z=${z + 1}`);
  }
  // No stable isotope: Tc, Pm, Po..Ac (84-89) and Np onwards; Th, Pa and U have standard weights.
  const approx = Data.ELEMENTS.filter((e) => e.massIsApprox).map((e) => e.z);
  const expected = [43, 61, 84, 85, 86, 87, 88, 89];
  for (let z = 93; z <= 118; z++) expected.push(z);
  assert.deepEqual(approx, expected);
  assert.equal(E.Hs.mass, 277); // SPEC example: shown as (277)
});

test('AT-1: HANDS_BY_GROUP matches SPEC FR-A5 and agrees with the playable atoms', () => {
  assert.deepEqual(Data.HANDS_BY_GROUP, { 1: 1, 2: 2, 13: 3, 14: 4, 15: 3, 16: 2, 17: 1, 18: 0 });
  // The playable atoms sit in columns whose hands value equals their own valence.
  for (const e of Data.ELEMENTS.filter((x) => x.playable)) {
    assert.equal(Data.HANDS_BY_GROUP[e.group], e.hands, e.symbol);
  }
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
