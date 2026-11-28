/* Chemie Funny: PURE chemistry logic (UMD, no DOM access).
 *
 * Implements the "hands model" rules R1-R7 of SPEC.md section 4.
 * Validity of a molecule is ONLY "every hand holds another hand" (R4/R5).
 * Do not add shortcuts (sum rules, parity checks): the model deliberately does not
 * forbid formulas like Ca3CO, see SPEC section 9.
 *
 * State is a plain serializable object, so undo can be a JSON snapshot:
 *   { atoms: [{ id, symbol, x, y }], bonds: [{ a, b, order }], nextId }
 * Each pair of atoms has at most one bond object (a < b); `order` holds the multiplicity (R3).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'));
  else root.CFLogic = factory(root.CFData);
}(typeof self !== 'undefined' ? self : this, function (Data) {
  'use strict';

  var MAX_ORDER = Data.MAX_BOND_ORDER;
  var SUBSCRIPTS = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };

  // ---- state ---------------------------------------------------------------

  function createState() {
    return { atoms: [], bonds: [], nextId: 1 };
  }

  function getAtom(state, id) {
    for (var i = 0; i < state.atoms.length; i++) {
      if (state.atoms[i].id === id) return state.atoms[i];
    }
    return null;
  }

  function addAtom(state, symbol, x, y) {
    // Only playable atoms exist in the model (valence must be fixed, SPEC 4.1).
    if (!Object.prototype.hasOwnProperty.call(Data.VALENCE, symbol)) {
      throw new Error('Not a playable atom: ' + symbol);
    }
    var id = state.nextId++;
    state.atoms.push({ id: id, symbol: symbol, x: x, y: y });
    return id;
  }

  function removeAtom(state, id) {
    state.atoms = state.atoms.filter(function (a) { return a.id !== id; });
    // Dropping the bonds returns the hands of the former partners.
    state.bonds = state.bonds.filter(function (b) { return b.a !== id && b.b !== id; });
  }

  // ---- bonds and hands -----------------------------------------------------

  function findBond(state, idA, idB) {
    var lo = Math.min(idA, idB), hi = Math.max(idA, idB);
    for (var i = 0; i < state.bonds.length; i++) {
      if (state.bonds[i].a === lo && state.bonds[i].b === hi) return state.bonds[i];
    }
    return null;
  }

  function bondOrder(state, idA, idB) {
    var b = findBond(state, idA, idB);
    return b ? b.order : 0;
  }

  function usedHands(state, id) {
    var sum = 0;
    state.bonds.forEach(function (b) {
      if (b.a === id || b.b === id) sum += b.order;
    });
    return sum;
  }

  // R4
  function freeHands(state, id) {
    var atom = getAtom(state, id);
    if (!atom) return 0;
    return Data.VALENCE[atom.symbol] - usedHands(state, id);
  }

  function totalFreeHands(state) {
    var sum = 0;
    state.atoms.forEach(function (a) { sum += freeHands(state, a.id); });
    return sum;
  }

  function isValidOrder(order) {
    return order === Math.floor(order) && order >= 0 && order <= MAX_ORDER;
  }

  // Can the pair (A, B) hold a bond of exactly `order`? (Order 0 = no bond, always possible.)
  function canBond(state, idA, idB, order) {
    if (idA === idB) return false;                         // R3
    if (!getAtom(state, idA) || !getAtom(state, idB)) return false;
    if (!isValidOrder(order)) return false;
    if (order === 0) return true;
    var delta = order - bondOrder(state, idA, idB);        // extra hands needed on each side
    return delta <= freeHands(state, idA) && delta <= freeHands(state, idB);
  }

  // Returns true if applied. If rejected the state is left untouched (AT-9).
  function setBond(state, idA, idB, order) {
    if (!canBond(state, idA, idB, order)) return false;
    var existing = findBond(state, idA, idB);
    if (order === 0) {
      if (existing) state.bonds.splice(state.bonds.indexOf(existing), 1);
    } else if (existing) {
      existing.order = order;
    } else {
      state.bonds.push({ a: Math.min(idA, idB), b: Math.max(idA, idB), order: order });
    }
    return true;
  }

  // FR-B3: 1 -> 2 -> 3 -> removed (0), skipping orders the free hands do not allow.
  function nextBondOrder(state, idA, idB) {
    var next = bondOrder(state, idA, idB) + 1;
    if (next > MAX_ORDER) return 0;
    return canBond(state, idA, idB, next) ? next : 0;
  }

  // FR-B7: the numbers behind "C has 4 hands: 2 + 1 + 1 = 4".
  function handsBreakdown(state, id) {
    var atom = getAtom(state, id);
    if (!atom) return null;
    var orders = [];
    state.bonds.forEach(function (b) {
      if (b.a === id || b.b === id) orders.push(b.order);
    });
    orders.sort(function (p, q) { return q - p; });
    var hands = Data.VALENCE[atom.symbol];
    return { symbol: atom.symbol, hands: hands, orders: orders, free: hands - usedHands(state, id) };
  }

  // FR-B2: nearest atom that `id` could auto-bond to. Pure geometry, the UI passes its sizes.
  // `exclude` (optional array of ids) lets the UI skip the atoms of the group being dragged,
  // so a rigid drag never auto-bonds an atom to its own group.
  function snapCandidate(state, id, atomRadius, snapRadius, exclude) {
    var me = getAtom(state, id);
    if (!me || freeHands(state, id) < 1) return null;
    var best = null, bestDist = Infinity;
    state.atoms.forEach(function (other) {
      if (other.id === id) return;
      if (exclude && exclude.indexOf(other.id) !== -1) return;
      if (freeHands(state, other.id) < 1) return;
      if (findBond(state, id, other.id)) return;
      var d = Math.sqrt(Math.pow(other.x - me.x, 2) + Math.pow(other.y - me.y, 2));
      var edgeGap = d - 2 * atomRadius;
      if (edgeGap > snapRadius) return;
      if (d < bestDist || (d === bestDist && other.id < best)) {
        best = other.id;
        bestDist = d;
      }
    });
    return best;
  }

  // ---- groups, formulas ----------------------------------------------------

  // R5: connected components. A group carries its own atoms and bonds so that it can be
  // analysed without the state.
  function groups(state) {
    var seen = {};
    var result = [];
    state.atoms.forEach(function (start) {
      if (seen[start.id]) return;
      var ids = [], queue = [start.id];
      seen[start.id] = true;
      while (queue.length) {
        var cur = queue.pop();
        ids.push(cur);
        state.bonds.forEach(function (b) {
          var other = b.a === cur ? b.b : (b.b === cur ? b.a : null);
          if (other !== null && !seen[other]) {
            seen[other] = true;
            queue.push(other);
          }
        });
      }
      ids.sort(function (p, q) { return p - q; });
      result.push({
        ids: ids,
        atoms: ids.map(function (i) { return getAtom(state, i); }),
        bonds: state.bonds.filter(function (b) { return ids.indexOf(b.a) !== -1; })
      });
    });
    return result;
  }

  function groupFreeHands(group, atom) {
    var used = 0;
    group.bonds.forEach(function (b) {
      if (b.a === atom.id || b.b === atom.id) used += b.order;
    });
    return Data.VALENCE[atom.symbol] - used;
  }

  // R5: closed iff at least 2 atoms and no free hand left.
  function isClosed(group) {
    if (group.atoms.length < 2) return false;
    return group.atoms.every(function (a) { return groupFreeHands(group, a) === 0; });
  }

  // R6: element counts in the fixed display order, e.g. "CaCO3".
  function formulaOf(group) {
    var counts = {};
    group.atoms.forEach(function (a) { counts[a.symbol] = (counts[a.symbol] || 0) + 1; });
    return Data.FORMULA_ORDER.map(function (sym) {
      if (!counts[sym]) return '';
      return sym + (counts[sym] > 1 ? counts[sym] : '');
    }).join('');
  }

  // Digits that directly follow a letter become subscripts: "2 H2O + CO2" -> "2 H₂O + CO₂".
  function formatFormula(str) {
    return str.replace(/([A-Za-z])(\d+)/g, function (_, letter, digits) {
      return letter + digits.split('').map(function (d) { return SUBSCRIPTS[d]; }).join('');
    });
  }

  // R7: groups left to right by their leftmost atom; same formula merges into the first
  // position with a count prefix.
  function canvasFormula(state) {
    var entries = groups(state).map(function (g) {
      var left = g.atoms.reduce(function (best, a) {
        return (a.x < best.x || (a.x === best.x && a.id < best.id)) ? a : best;
      });
      return { formula: formulaOf(g), x: left.x, id: left.id };
    });
    entries.sort(function (p, q) { return p.x - q.x || p.id - q.id; });
    var order = [], counts = {};
    entries.forEach(function (e) {
      if (!counts[e.formula]) { counts[e.formula] = 0; order.push(e.formula); }
      counts[e.formula]++;
    });
    return order.map(function (f) {
      return (counts[f] > 1 ? counts[f] + ' ' : '') + f;
    }).join(' + ');
  }

  function matchLibrary(formulaString) {
    for (var i = 0; i < Data.LIBRARY.length; i++) {
      if (Data.LIBRARY[i].formula === formulaString) return Data.LIBRARY[i];
    }
    return null;
  }

  // FR-B10: library entries for every closed group on the canvas (what the child has "found").
  function libraryMatches(state) {
    var found = [];
    groups(state).forEach(function (g) {
      if (!isClosed(g)) return;
      var hit = matchLibrary(formulaOf(g));
      if (hit && found.indexOf(hit) === -1) found.push(hit);
    });
    return found;
  }

  // FR-B10 hint: element symbols of a formula string in display order, "CaCO3" -> ["Ca","C","O"].
  function symbolsOfFormula(formulaString) {
    return formulaString.match(/[A-Z][a-z]?/g) || [];
  }

  // FR-B13: does the group contain a bond between an atom `symA` and an atom `symB`?
  function hasBond(group, symA, symB) {
    var sym = {};
    group.atoms.forEach(function (a) { sym[a.id] = a.symbol; });
    return group.bonds.some(function (b) {
      return (sym[b.a] === symA && sym[b.b] === symB) || (sym[b.a] === symB && sym[b.b] === symA);
    });
  }

  return {
    createState: createState,
    addAtom: addAtom,
    removeAtom: removeAtom,
    canBond: canBond,
    setBond: setBond,
    bondOrder: bondOrder,
    freeHands: freeHands,
    totalFreeHands: totalFreeHands,
    nextBondOrder: nextBondOrder,
    handsBreakdown: handsBreakdown,
    snapCandidate: snapCandidate,
    groups: groups,
    isClosed: isClosed,
    formulaOf: formulaOf,
    formatFormula: formatFormula,
    canvasFormula: canvasFormula,
    matchLibrary: matchLibrary,
    libraryMatches: libraryMatches,
    symbolsOfFormula: symbolsOfFormula,
    hasBond: hasBond
  };
}));
