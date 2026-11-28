'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/logic.js');

// Build a state from a compact description.
// atoms: ['H','O',...] or [['O', x], ...]; bonds: [[i, j, order], ...] (indices into atoms).
function build(atoms, bonds) {
  const state = L.createState();
  const ids = atoms.map((a, i) => {
    const [sym, x] = Array.isArray(a) ? a : [a, i * 100];
    return L.addAtom(state, sym, x, 0);
  });
  for (const [i, j, order] of bonds) {
    assert.equal(L.setBond(state, ids[i], ids[j], order), true, `bond ${i}-${j} order ${order} should be legal`);
  }
  return { state, ids };
}

const onlyGroup = (state) => {
  const gs = L.groups(state);
  assert.equal(gs.length, 1);
  return gs[0];
};

// Structures of SPEC 4.3 (one per library entry). Covers AT-2, AT-3, AT-5, AT-11, AT-12, AT-15.
const STRUCTURES = [
  ['AT-2 H2O', 'H2O', ['H', 'O', 'H'], [[0, 1, 1], [1, 2, 1]]],
  ['AT-3 CO2', 'CO2', ['O', 'C', 'O'], [[0, 1, 2], [1, 2, 2]]],
  ['NaCl', 'NaCl', ['Na', 'Cl'], [[0, 1, 1]]],
  ['CH4', 'CH4', ['C', 'H', 'H', 'H', 'H'], [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]]],
  // C=O1, C-O2, C-O3, O2-Ca, O3-Ca
  ['AT-5 CaCO3', 'CaCO3', ['C', 'O', 'O', 'O', 'Ca'], [[0, 1, 2], [0, 2, 1], [0, 3, 1], [2, 4, 1], [3, 4, 1]]],
  ['MgO', 'MgO', ['Mg', 'O'], [[0, 1, 2]]],
  ['NH3', 'NH3', ['N', 'H', 'H', 'H'], [[0, 1, 1], [0, 2, 1], [0, 3, 1]]],
  ['HCl', 'HCl', ['H', 'Cl'], [[0, 1, 1]]],
  ['H2S', 'H2S', ['H', 'S', 'H'], [[0, 1, 1], [1, 2, 1]]],
  ['AT-12 O2', 'O2', ['O', 'O'], [[0, 1, 2]]],
  ['AT-12 N2', 'N2', ['N', 'N'], [[0, 1, 3]]],
  ['AT-15 H2', 'H2', ['H', 'H'], [[0, 1, 1]]],
  ['AT-15 Cl2', 'Cl2', ['Cl', 'Cl'], [[0, 1, 1]]],
  ['AT-15 CaO', 'CaO', ['Ca', 'O'], [[0, 1, 2]]]
];

for (const [name, formula, atoms, bonds] of STRUCTURES) {
  test(`${name}: closed group, conventional formula, library match`, () => {
    const { state } = build(atoms, bonds);
    const g = onlyGroup(state);
    assert.equal(L.isClosed(g), true);
    assert.equal(L.totalFreeHands(state), 0);
    assert.equal(L.formulaOf(g), formula);
    const hit = L.matchLibrary(formula);
    assert.ok(hit, 'library match');
    assert.equal(hit.formula, formula);
  });
}

test('every library entry is covered by a reference structure', () => {
  const covered = new Set(STRUCTURES.map((s) => s[1]));
  const Data = require('../js/data.js');
  for (const s of Data.LIBRARY) assert.ok(covered.has(s.formula), s.formula);
});

test('AT-4: C + 3 O with C=O, C-O, C-O is open and CO3 is not in the library', () => {
  const { state, ids } = build(['C', 'O', 'O', 'O'], [[0, 1, 2], [0, 2, 1], [0, 3, 1]]);
  const g = onlyGroup(state);
  assert.equal(L.isClosed(g), false);
  assert.equal(L.freeHands(state, ids[2]), 1);
  assert.equal(L.freeHands(state, ids[3]), 1);
  assert.equal(L.formulaOf(g), 'CO3');
  assert.equal(L.matchLibrary('CO3'), null);
});

// Exhaustive search through the public API: try every legal bond set.
function canFormOneClosedGroup(symbols) {
  const { state, ids } = build(symbols, []);
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i], ids[j]]);
  let found = false;
  (function rec(p) {
    if (found) return;
    if (p === pairs.length) {
      const gs = L.groups(state);
      if (gs.length === 1 && L.isClosed(gs[0])) found = true;
      return;
    }
    const [a, b] = pairs[p];
    for (let order = 0; order <= 3; order++) {
      if (order === 0 || L.setBond(state, a, b, order)) {
        rec(p + 1);
        L.setBond(state, a, b, 0);
      }
    }
  })(0);
  return found;
}

test('AT-6: atom sets that can never close (and the search finds closable ones)', () => {
  assert.equal(canFormOneClosedGroup(['Ca', 'C']), false, 'bond order <= 3 but C has 4 hands');
  assert.equal(canFormOneClosedGroup(['C', 'H', 'H', 'H']), false, 'odd total hands');
  // Positive controls: the search must not be vacuous.
  assert.equal(canFormOneClosedGroup(['O', 'C', 'O']), true);
  assert.equal(canFormOneClosedGroup(['H', 'O', 'H']), true);
});

test('AT-7: Ca=O plus separate O=C=O gives two closed groups, CaO + CO2 ordered by x', () => {
  const { state } = build(
    [['Ca', 0], ['O', 100], ['O', 300], ['C', 400], ['O', 500]],
    [[0, 1, 2], [2, 3, 2], [3, 4, 2]]
  );
  const gs = L.groups(state);
  assert.equal(gs.length, 2);
  assert.ok(gs.every((g) => L.isClosed(g)));
  assert.ok(gs.every((g) => L.matchLibrary(L.formulaOf(g))));
  assert.equal(L.canvasFormula(state), 'CaO + CO2');
});

test('AT-7: ordering follows x, not insertion order', () => {
  const { state } = build(
    [['O', 500], ['C', 400], ['O', 300], ['O', 100], ['Ca', 0]],
    [[0, 1, 2], [1, 2, 2], [3, 4, 2]]
  );
  assert.equal(L.canvasFormula(state), 'CaO + CO2');
});

test('AT-8: lone C=O is open with 2 free hands on C; C#O (order 3) is rejected', () => {
  const { state, ids } = build(['C', 'O'], [[0, 1, 2]]);
  const g = onlyGroup(state);
  assert.equal(L.isClosed(g), false);
  assert.equal(L.freeHands(state, ids[0]), 2);
  assert.equal(L.freeHands(state, ids[1]), 0);
  assert.equal(L.formulaOf(g), 'CO');
  const before = JSON.stringify(state);
  assert.equal(L.setBond(state, ids[0], ids[1], 3), false);
  assert.equal(JSON.stringify(state), before);
});

test('AT-9: setBond beyond free hands is rejected, state unchanged, free hands never negative', () => {
  const { state, ids } = build(['H', 'O', 'H', 'H'], [[0, 1, 1], [1, 2, 1]]);
  const before = JSON.stringify(state);
  assert.equal(L.setBond(state, ids[1], ids[3], 1), false, 'O has no free hand left');
  assert.equal(L.setBond(state, ids[0], ids[3], 1), false, 'H has no free hand left');
  assert.equal(L.setBond(state, ids[0], ids[1], 2), false, 'H has only 1 hand');
  assert.equal(JSON.stringify(state), before);
  for (const id of ids) assert.ok(L.freeHands(state, id) >= 0);
});

test('AT-10: two separate H2O groups give "2 H2O"; non-adjacent copies merge into the first position', () => {
  const two = build(
    [['H', 0], ['O', 50], ['H', 100], ['H', 300], ['O', 350], ['H', 400]],
    [[0, 1, 1], [1, 2, 1], [3, 4, 1], [4, 5, 1]]
  );
  assert.equal(L.canvasFormula(two.state), '2 H2O');
  const mixed = build(
    [['H', 0], ['O', 20], ['H', 40], ['O', 200], ['C', 220], ['O', 240], ['H', 400], ['O', 420], ['H', 440]],
    [[0, 1, 1], [1, 2, 1], [3, 4, 2], [4, 5, 2], [6, 7, 1], [7, 8, 1]]
  );
  assert.equal(L.canvasFormula(mixed.state), '2 H2O + CO2');
});

test('R7: lone atoms and open groups are listed; empty canvas gives an empty string', () => {
  assert.equal(L.canvasFormula(L.createState()), '');
  const { state } = build([['C', 0], ['O', 100], ['O', 200]], []);
  assert.equal(L.canvasFormula(state), 'C + 2 O');
});

test('AT-11: display order for the conventional formulas', () => {
  for (const f of ['NH3', 'CH4', 'H2O', 'H2S', 'HCl', 'NaCl', 'MgO', 'CaO', 'CaCO3']) {
    const row = STRUCTURES.find((s) => s[1] === f);
    const { state } = build(row[2], row[3]);
    assert.equal(L.formulaOf(onlyGroup(state)), f);
  }
});

test('AT-13: Ca3CO closes (Ca-C, Ca-O, Ca-C, Ca-O, Ca=C) and is NOT in the library', () => {
  const { state } = build(
    ['Ca', 'Ca', 'Ca', 'C', 'O'],
    [[0, 3, 1], [0, 4, 1], [1, 3, 1], [1, 4, 1], [2, 3, 2]]
  );
  const g = onlyGroup(state);
  assert.equal(L.isClosed(g), true);
  assert.equal(L.formulaOf(g), 'Ca3CO');
  assert.equal(L.matchLibrary('Ca3CO'), null);
});

test('AT-14: CO3 closes when two O hold each other and is NOT in the library', () => {
  const { state } = build(['C', 'O', 'O', 'O'], [[0, 1, 2], [0, 2, 1], [0, 3, 1], [2, 3, 1]]);
  const g = onlyGroup(state);
  assert.equal(L.isClosed(g), true);
  assert.equal(L.formulaOf(g), 'CO3');
  assert.equal(L.matchLibrary('CO3'), null);
});

test('AT-16: R3 and R5 basics', () => {
  const { state, ids } = build(['O', 'O'], []);
  assert.equal(L.setBond(state, ids[0], ids[0], 1), false, 'no self bond');
  assert.equal(L.canBond(state, ids[0], ids[0], 1), false);

  assert.equal(L.setBond(state, ids[0], ids[1], 1), true);
  assert.equal(L.setBond(state, ids[1], ids[0], 2), true, 'same pair, reversed order of arguments');
  assert.equal(state.bonds.length, 1, 'one bond object per pair');
  assert.equal(state.bonds[0].order, 2);
  assert.equal(L.setBond(state, ids[0], ids[1], 0), true);
  assert.equal(state.bonds.length, 0);

  const h2o = build(['H', 'O', 'H'], [[0, 1, 1], [1, 2, 1]]);
  L.removeAtom(h2o.state, h2o.ids[1]);
  assert.equal(h2o.state.bonds.length, 0, 'removeAtom deletes its bonds');
  assert.equal(L.freeHands(h2o.state, h2o.ids[0]), 1, 'partner gets its hand back');

  const lone = build(['H'], []);
  assert.equal(L.isClosed(onlyGroup(lone.state)), false, 'a single atom is never closed');
  assert.throws(() => L.addAtom(L.createState(), 'Fe', 0, 0), /playable/);
});

test('AT-17: nextBondOrder cycles 1-2-3-removed and skips impossible orders', () => {
  // N-N: 3 hands each, so the full cycle is 1 -> 2 -> 3 -> 0.
  const nn = build(['N', 'N'], [[0, 1, 1]]);
  assert.equal(L.nextBondOrder(nn.state, nn.ids[0], nn.ids[1]), 2);
  L.setBond(nn.state, nn.ids[0], nn.ids[1], 2);
  assert.equal(L.nextBondOrder(nn.state, nn.ids[0], nn.ids[1]), 3);
  L.setBond(nn.state, nn.ids[0], nn.ids[1], 3);
  assert.equal(L.nextBondOrder(nn.state, nn.ids[0], nn.ids[1]), 0);

  // O-O: both ends have only 2 hands, so 2 is the maximum: 1 -> 2 -> 0 (3 skipped).
  const oo = build(['O', 'O'], [[0, 1, 2]]);
  assert.equal(L.nextBondOrder(oo.state, oo.ids[0], oo.ids[1]), 0);

  // O-H: H has 1 hand, so the next step after 1 is already "removed" (2 skipped).
  const oh = build(['O', 'H'], [[0, 1, 1]]);
  assert.equal(L.nextBondOrder(oh.state, oh.ids[0], oh.ids[1]), 0);

  // O (with a second partner using a hand) - C: C=O is blocked because O has only 1 free hand.
  const blocked = build(['C', 'O', 'H'], [[0, 1, 1], [1, 2, 1]]);
  assert.equal(L.nextBondOrder(blocked.state, blocked.ids[0], blocked.ids[1]), 0);

  // Never proposes an order that would make a free-hand count negative.
  for (const [atoms, bonds] of [[['N', 'N'], [[0, 1, 1]]], [['C', 'O'], [[0, 1, 1]]], [['C', 'C'], [[0, 1, 1]]]]) {
    const { state, ids } = build(atoms, bonds);
    const n = L.nextBondOrder(state, ids[0], ids[1]);
    if (n > 0) assert.equal(L.setBond(state, ids[0], ids[1], n), true);
    for (const id of ids) assert.ok(L.freeHands(state, id) >= 0);
  }
});

test('AT-18: handsBreakdown for C in CaCO3 and for an O with one free hand', () => {
  const row = STRUCTURES.find((s) => s[1] === 'CaCO3');
  const { state, ids } = build(row[2], row[3]);
  const c = L.handsBreakdown(state, ids[0]);
  assert.deepEqual([c.hands, c.orders, c.free], [4, [2, 1, 1], 0]);

  const half = build(['O', 'H'], [[0, 1, 1]]);
  const o = L.handsBreakdown(half.state, half.ids[0]);
  assert.deepEqual([o.hands, o.orders, o.free], [2, [1], 1]);
});

test('AT-20: snapCandidate picks the nearest legal partner within the snap radius', () => {
  const R = 30, SNAP = 24;
  const s = L.createState();
  const me = L.addAtom(s, 'O', 0, 0);
  const near = L.addAtom(s, 'H', 80, 0);      // edge gap 20 <= 24
  const nearer = L.addAtom(s, 'H', 70, 0);    // edge gap 10, nearest
  const far = L.addAtom(s, 'H', 200, 0);      // too far
  assert.equal(L.snapCandidate(s, me, R, SNAP), nearer);

  // Already bonded pairs are ignored.
  L.setBond(s, me, nearer, 1);
  assert.equal(L.snapCandidate(s, me, R, SNAP), near);

  // Atoms without a free hand are ignored (H already holding O has no hand left).
  L.setBond(s, me, near, 1);
  assert.equal(L.snapCandidate(s, me, R, SNAP), null, 'me has no free hand left');
  assert.equal(L.snapCandidate(s, far, R, SNAP), null, 'nothing in range');

  const t = L.createState();
  const a = L.addAtom(t, 'C', 0, 0);
  const full = L.addAtom(t, 'Cl', 70, 0);
  const partner = L.addAtom(t, 'H', 70, 70);
  L.setBond(t, full, partner, 1);             // Cl and H now both full
  assert.equal(L.snapCandidate(t, a, R, SNAP), null);
});

test('AT-20: snapCandidate honours the exclude list (rigid group drag)', () => {
  const s = L.createState();
  const me = L.addAtom(s, 'O', 0, 0);
  const mate = L.addAtom(s, 'H', 70, 0);
  assert.equal(L.snapCandidate(s, me, 30, 24, [mate]), null);
  assert.equal(L.snapCandidate(s, me, 30, 24, []), mate);
});

test('AT-21: hasBond finds O-O links and nothing else', () => {
  const co3 = build(['C', 'O', 'O', 'O'], [[0, 1, 2], [0, 2, 1], [0, 3, 1], [2, 3, 1]]);
  assert.equal(L.hasBond(onlyGroup(co3.state), 'O', 'O'), true);

  const h2o2 = build(['H', 'O', 'O', 'H'], [[0, 1, 1], [1, 2, 1], [2, 3, 1]]);
  assert.equal(L.hasBond(onlyGroup(h2o2.state), 'O', 'O'), true);

  const co2 = build(['O', 'C', 'O'], [[0, 1, 2], [1, 2, 2]]);
  assert.equal(L.hasBond(onlyGroup(co2.state), 'O', 'O'), false);

  const row = STRUCTURES.find((s) => s[1] === 'CaCO3');
  const caco3 = build(row[2], row[3]);
  assert.equal(L.hasBond(onlyGroup(caco3.state), 'O', 'O'), false);

  // Two O atoms in one group (both bonded to Ca) that are not bonded to each other.
  const caOCa = build(['O', 'Ca', 'O'], [[0, 1, 1], [1, 2, 1]]);
  assert.equal(L.hasBond(onlyGroup(caOCa.state), 'O', 'O'), false);
});

test('AT-22: libraryMatches lists the substances of closed groups only, without duplicates', () => {
  const { state } = build(
    [['H', 0], ['O', 50], ['H', 100], ['H', 200], ['O', 250], ['H', 300], ['O', 400], ['C', 450], ['O', 500], ['C', 700], ['O', 750]],
    [[0, 1, 1], [1, 2, 1], [3, 4, 1], [4, 5, 1], [6, 7, 2], [7, 8, 2], [9, 10, 2]]
  );
  // 2 water, 1 CO2, and an open lone C=O.
  assert.deepEqual(L.libraryMatches(state).map((s) => s.formula), ['H2O', 'CO2']);
  assert.deepEqual(L.libraryMatches(L.createState()), []);
  // Closed but unknown substances are not "found".
  const unknown = build(['Ca', 'Ca', 'Ca', 'C', 'O'], [[0, 3, 1], [0, 4, 1], [1, 3, 1], [1, 4, 1], [2, 3, 2]]);
  assert.deepEqual(L.libraryMatches(unknown.state), []);
});

test('AT-23: symbolsOfFormula gives the hint atoms in display order', () => {
  assert.deepEqual(L.symbolsOfFormula('CaCO3'), ['Ca', 'C', 'O']);
  assert.deepEqual(L.symbolsOfFormula('H2O'), ['H', 'O']);
  assert.deepEqual(L.symbolsOfFormula('NaCl'), ['Na', 'Cl']);
  assert.deepEqual(L.symbolsOfFormula('N2'), ['N']);
  assert.deepEqual(L.symbolsOfFormula(''), []);
});

test('formatFormula renders subscripts only after letters', () => {
  assert.equal(L.formatFormula('CaCO3'), 'CaCO₃');
  assert.equal(L.formatFormula('2 H2O + CO2'), '2 H₂O + CO₂');
  assert.equal(L.formatFormula('Cl2'), 'Cl₂');
  assert.equal(L.formatFormula('NaCl'), 'NaCl');
});
