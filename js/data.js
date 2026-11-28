/* Chemie Funny: pure data (UMD, no DOM).
 *
 * M0 scope: only the 9 playable atoms and the substance library.
 * The full 118-element table (names, mass, group, period, category) arrives in M2 and
 * will extend ELEMENTS; the playable entries and their valences stay as they are here.
 * Human-readable names and fun facts live in i18n.js, not here (no text in data).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CFData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // R1: fixed valence = number of "hands" (SPEC 4.1).
  var ELEMENTS = [
    { z: 1,  symbol: 'H',  playable: true, hands: 1 },
    { z: 6,  symbol: 'C',  playable: true, hands: 4 },
    { z: 7,  symbol: 'N',  playable: true, hands: 3 },
    { z: 8,  symbol: 'O',  playable: true, hands: 2 },
    { z: 11, symbol: 'Na', playable: true, hands: 1 },
    { z: 12, symbol: 'Mg', playable: true, hands: 2 },
    { z: 16, symbol: 'S',  playable: true, hands: 2 },
    { z: 17, symbol: 'Cl', playable: true, hands: 1 },
    { z: 20, symbol: 'Ca', playable: true, hands: 2 }
  ];

  // SPEC 4.1 suggested colors. `ink` is the text color, chosen per fill for WCAG AA contrast.
  var ATOM_STYLE = {
    H:  { fill: '#eef1f4', ink: '#1f2933' },
    C:  { fill: '#4b5563', ink: '#ffffff' },
    N:  { fill: '#2563eb', ink: '#ffffff' },
    O:  { fill: '#dc2626', ink: '#ffffff' },
    Na: { fill: '#7c3aed', ink: '#ffffff' },
    Mg: { fill: '#166534', ink: '#ffffff' },
    S:  { fill: '#facc15', ink: '#1f2933' },
    Cl: { fill: '#86efac', ink: '#14532d' },
    Ca: { fill: '#fb923c', ink: '#1f2933' }
  };

  // symbol -> hands, derived so there is a single source of truth.
  var VALENCE = {};
  ELEMENTS.forEach(function (e) {
    if (e.playable) VALENCE[e.symbol] = e.hands;
  });

  // SPEC 4.2. Chosen so that every library formula comes out in conventional order.
  var FORMULA_ORDER = ['Na', 'Mg', 'Ca', 'C', 'N', 'H', 'S', 'Cl', 'O'];

  // SPEC 4.3. Matching is by formula string of a closed group (isomers out of scope).
  // `id` is the i18n key stem for the name and the fun fact.
  var LIBRARY = [
    { id: 'water',           formula: 'H2O',   tier: 'core' },
    { id: 'carbonDioxide',   formula: 'CO2',   tier: 'core' },
    { id: 'tableSalt',       formula: 'NaCl',  tier: 'core' },
    { id: 'methane',         formula: 'CH4',   tier: 'core' },
    { id: 'calciumCarbonate', formula: 'CaCO3', tier: 'core' },
    { id: 'magnesiumOxide',  formula: 'MgO',   tier: 'core' },
    { id: 'ammonia',         formula: 'NH3',   tier: 'bonus' },
    { id: 'hydrogenChloride', formula: 'HCl',  tier: 'bonus' },
    { id: 'hydrogenSulfide', formula: 'H2S',   tier: 'bonus' },
    { id: 'oxygen',          formula: 'O2',    tier: 'bonus' },
    { id: 'nitrogen',        formula: 'N2',    tier: 'bonus' },
    { id: 'hydrogen',        formula: 'H2',    tier: 'bonus' },
    { id: 'chlorine',        formula: 'Cl2',   tier: 'bonus' },
    { id: 'quicklime',       formula: 'CaO',   tier: 'bonus' }
  ];

  return {
    ELEMENTS: ELEMENTS,
    VALENCE: VALENCE,
    ATOM_STYLE: ATOM_STYLE,
    FORMULA_ORDER: FORMULA_ORDER,
    LIBRARY: LIBRARY,
    MAX_BOND_ORDER: 3
  };
}));
