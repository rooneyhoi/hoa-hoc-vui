'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/physics.js');

const OPTS = { rest: 100, minDistance: 66, radius: 26, width: 800, height: 500 };
const atom = (id, x, y) => ({ id, x, y });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('a stretched or squeezed bond relaxes to the rest length and then settles', () => {
  const far = [atom(1, 100, 250), atom(2, 500, 250)];
  const steps = P.relax(far, [{ a: 1, b: 2, order: 1 }], OPTS);
  assert.ok(Math.abs(dist(far[0], far[1]) - 100) < 1, `distance ${dist(far[0], far[1])}`);
  assert.ok(steps < 300, 'settled before the step cap');

  const close = [atom(1, 300, 250), atom(2, 320, 250)];
  P.relax(close, [{ a: 1, b: 2, order: 1 }], OPTS);
  assert.ok(Math.abs(dist(close[0], close[1]) - 100) < 1);
});

test('a pinned atom never moves; its partner follows to the rest length', () => {
  const a = atom(1, 200, 250), b = atom(2, 600, 250);
  P.relax([a, b], [{ a: 1, b: 2, order: 1 }], { ...OPTS, pinned: [1] });
  assert.deepEqual([a.x, a.y], [200, 250]);
  assert.ok(Math.abs(dist(a, b) - 100) < 1);
});

test('a chain drags along with the pinned end (the molecule follows the grabbed atom)', () => {
  const atoms = [atom(1, 300, 250), atom(2, 400, 250), atom(3, 500, 250)];
  const bonds = [{ a: 1, b: 2, order: 1 }, { a: 2, b: 3, order: 1 }];
  atoms[0].x = 100; atoms[0].y = 100;                 // the child drags atom 1 away
  P.relax(atoms, bonds, { ...OPTS, pinned: [1] });
  assert.ok(Math.abs(dist(atoms[0], atoms[1]) - 100) < 1);
  assert.ok(Math.abs(dist(atoms[1], atoms[2]) - 100) < 1);
});

test('a ring of four settles into equal sides (rings such as CaCO3 can be built)', () => {
  const atoms = [atom(1, 300, 200), atom(2, 420, 210), atom(3, 410, 330), atom(4, 290, 320)];
  const bonds = [[1, 2], [2, 3], [3, 4], [4, 1]].map(([a, b]) => ({ a, b, order: 1 }));
  P.relax(atoms, bonds, OPTS, 1000);
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) assert.ok(Math.abs(dist(atoms[a], atoms[b]) - 100) < 1.5);
  assert.ok(dist(atoms[0], atoms[2]) >= 66, 'diagonals do not collapse');
});

test('non-bonded atoms that overlap are pushed apart to the minimum distance', () => {
  const a = atom(1, 300, 250), b = atom(2, 310, 250);
  P.relax([a, b], [], OPTS);
  assert.ok(dist(a, b) >= 65.5, `distance ${dist(a, b)}`);
  const c = atom(3, 500, 250), d = atom(4, 500, 250);   // exactly on top of each other
  P.relax([c, d], [], OPTS);
  assert.ok(dist(c, d) >= 65.5);
});

test('a pinned (dragged) atom pushes nobody, but overlaps are resolved once it is released', () => {
  const dragged = atom(1, 300, 250), other = atom(2, 310, 250);
  P.relax([dragged, other], [], { ...OPTS, pinned: [1] });
  assert.deepEqual([other.x, other.y], [310, 250], 'neighbour did not move while the other is pinned');
  P.relax([dragged, other], [], OPTS);
  assert.ok(dist(dragged, other) >= 65.5, 'separated after release');
});

test('free atoms are kept inside the canvas', () => {
  const a = atom(1, 5, 5), b = atom(2, 795, 495);
  P.step([a, b], [], OPTS);
  assert.deepEqual([a.x, a.y], [26, 26]);
  assert.deepEqual([b.x, b.y], [774, 474]);
});

test('settled state stays settled: no drift when nothing is wrong', () => {
  const atoms = [atom(1, 300, 250), atom(2, 400, 250)];
  const bonds = [{ a: 1, b: 2, order: 1 }];
  assert.ok(P.step(atoms, bonds, OPTS) < P.EPSILON);
  assert.deepEqual([atoms[0].x, atoms[1].x], [300, 400]);
});

test('relaxation is deterministic', () => {
  const run = () => {
    const atoms = [atom(1, 100, 100), atom(2, 150, 120), atom(3, 150, 120)];
    P.relax(atoms, [{ a: 1, b: 2, order: 1 }], OPTS);
    return JSON.stringify(atoms);
  };
  assert.equal(run(), run());
});
