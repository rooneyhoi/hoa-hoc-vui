/* Chemie Funny: light physics (UMD, no DOM). SPEC FR-B11.
 *
 * Position-based relaxation, deliberately without velocities: bonded atoms are pulled toward the
 * rest length, non-bonded atoms are pushed apart if they overlap, and the movement per step is a
 * fraction of the error. That makes it overdamped (no bouncing, so it also fits reduced-motion
 * users) and unconditionally stable (SPEC 13 risk 3: physics must not fight the child's drag).
 * The simulation is settled when no atom moves more than `epsilon` in a step.
 *
 * It mutates atom x/y only. It never touches bonds or any chemistry; it receives atoms and
 * bonds as plain arrays from logic.js state.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CFPhysics = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = { stiffness: 0.35, epsilon: 0.05 };

  function contains(list, id) { return !!list && list.indexOf(id) !== -1; }

  // opts: { rest, minDistance, width, height, radius, pinned: [ids], stiffness }
  // Returns the largest distance any atom moved in this step.
  function step(atoms, bonds, opts) {
    var k = opts.stiffness || DEFAULTS.stiffness;
    var pinned = opts.pinned || [];
    var byId = {};
    atoms.forEach(function (a) { byId[a.id] = a; });
    var bonded = {};
    var maxMove = 0;

    function key(a, b) { return a < b ? a + '-' + b : b + '-' + a; }

    // Change the distance between a and b by `amount` along the unit vector (ux, uy) pointing
    // from a to b: positive pushes them apart, negative pulls them together. A pinned atom does
    // not move, so its partner takes the whole correction.
    function shift(a, b, ux, uy, amount) {
      var wa = contains(pinned, a.id) ? 0 : 1;
      var wb = contains(pinned, b.id) ? 0 : 1;
      var total = wa + wb;
      if (!total) return;
      var da = (amount * wa) / total, db = (amount * wb) / total;
      a.x -= ux * da; a.y -= uy * da;
      b.x += ux * db; b.y += uy * db;
      maxMove = Math.max(maxMove, Math.abs(da), Math.abs(db));
    }

    bonds.forEach(function (bond) {
      var a = byId[bond.a], b = byId[bond.b];
      if (!a || !b) return;
      bonded[key(a.id, b.id)] = true;
      var dx = b.x - a.x, dy = b.y - a.y;
      var d = Math.hypot(dx, dy) || 1e-6;
      shift(a, b, dx / d, dy / d, -k * (d - opts.rest));    // too long: pull together
    });

    for (var i = 0; i < atoms.length; i++) {
      for (var j = i + 1; j < atoms.length; j++) {
        var a = atoms[i], b = atoms[j];
        if (bonded[key(a.id, b.id)]) continue;
        // The atom being dragged pushes nobody: it may pass over others on its way, and its
        // target must not run away just before it snaps. Overlaps are resolved after release.
        if (contains(pinned, a.id) || contains(pinned, b.id)) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var d = Math.hypot(dx, dy);
        if (d >= opts.minDistance) continue;
        // Exactly overlapping atoms need a direction: use a fixed one so results are deterministic.
        var ux = d > 1e-6 ? dx / d : 1, uy = d > 1e-6 ? dy / d : 0;
        shift(a, b, ux, uy, k * (opts.minDistance - d));     // overlap: push apart
      }
    }

    // Keep free atoms on the canvas; pinned atoms are positioned by the caller.
    atoms.forEach(function (a) {
      if (contains(pinned, a.id)) return;
      var x = Math.min(Math.max(a.x, opts.radius), opts.width - opts.radius);
      var y = Math.min(Math.max(a.y, opts.radius), opts.height - opts.radius);
      maxMove = Math.max(maxMove, Math.hypot(x - a.x, y - a.y));
      a.x = x; a.y = y;
    });
    return maxMove;
  }

  // Run steps until settled (or `maxSteps`). Returns the number of steps used.
  function relax(atoms, bonds, opts, maxSteps) {
    var eps = opts.epsilon || DEFAULTS.epsilon;
    var n = 0;
    while (n < (maxSteps || 300)) {
      n++;
      if (step(atoms, bonds, opts) < eps) break;
    }
    return n;
  }

  return { step: step, relax: relax, EPSILON: DEFAULTS.epsilon };
}));
