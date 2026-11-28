/* Chemie Funny: pure data (UMD, no DOM).
 *
 * ELEMENTS: all 118 elements. Group, period, grid position and category are derived from Z by
 * small functions (fewer hand-typed values means fewer typos); names and masses are typed in
 * ELEMENT_ROWS below. tests/data.test.js validates the result.
 * Human-readable UI strings and fun facts live in i18n.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CFData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // R1: fixed valence = number of "hands" (SPEC 4.1).
  var PLAYABLE_HANDS = { H: 1, C: 4, N: 3, O: 2, Na: 1, Mg: 2, S: 2, Cl: 1, Ca: 2 };

  // z|symbol|English name|German name|Vietnamese primary (IUPAC style)|Vietnamese traditional (optional)|mass
  // Mass: conventional standard atomic weight. In parentheses = no stable isotope, mass number of
  // the most stable isotope (shown in parentheses in the UI).
  // REVIEW: needs native check (German and Vietnamese names; Vietnamese naming convention is an
  // open question, see SPEC 13).
  var ELEMENT_ROWS = [
    '1|H|hydrogen|Wasserstoff|hydrogen|hiđro|1.008',
    '2|He|helium|Helium|helium|heli|4.0026',
    '3|Li|lithium|Lithium|lithium|liti|6.94',
    '4|Be|beryllium|Beryllium|beryllium|beri|9.0122',
    '5|B|boron|Bor|boron|bo|10.81',
    '6|C|carbon|Kohlenstoff|carbon|cacbon|12.011',
    '7|N|nitrogen|Stickstoff|nitrogen|nitơ|14.007',
    '8|O|oxygen|Sauerstoff|oxygen|oxi|15.999',
    '9|F|fluorine|Fluor|fluorine|flo|18.998',
    '10|Ne|neon|Neon|neon||20.180',
    '11|Na|sodium|Natrium|sodium|natri|22.990',
    '12|Mg|magnesium|Magnesium|magnesium|magie|24.305',
    '13|Al|aluminium|Aluminium|aluminium|nhôm|26.982',
    '14|Si|silicon|Silicium|silicon|silic|28.085',
    '15|P|phosphorus|Phosphor|phosphorus|photpho|30.974',
    '16|S|sulfur|Schwefel|sulfur|lưu huỳnh|32.06',
    '17|Cl|chlorine|Chlor|chlorine|clo|35.45',
    '18|Ar|argon|Argon|argon|agon|39.948',
    '19|K|potassium|Kalium|potassium|kali|39.098',
    '20|Ca|calcium|Calcium|calcium|canxi|40.078',
    '21|Sc|scandium|Scandium|scandium||44.956',
    '22|Ti|titanium|Titan|titanium|titan|47.867',
    '23|V|vanadium|Vanadium|vanadium|vanađi|50.942',
    '24|Cr|chromium|Chrom|chromium|crom|51.996',
    '25|Mn|manganese|Mangan|manganese|mangan|54.938',
    '26|Fe|iron|Eisen|iron|sắt|55.845',
    '27|Co|cobalt|Cobalt|cobalt|coban|58.933',
    '28|Ni|nickel|Nickel|nickel|niken|58.693',
    '29|Cu|copper|Kupfer|copper|đồng|63.546',
    '30|Zn|zinc|Zink|zinc|kẽm|65.38',
    '31|Ga|gallium|Gallium|gallium|gali|69.723',
    '32|Ge|germanium|Germanium|germanium|gecmani|72.630',
    '33|As|arsenic|Arsen|arsenic|asen|74.922',
    '34|Se|selenium|Selen|selenium|selen|78.971',
    '35|Br|bromine|Brom|bromine|brom|79.904',
    '36|Kr|krypton|Krypton|krypton|kripton|83.798',
    '37|Rb|rubidium|Rubidium|rubidium|rubidi|85.468',
    '38|Sr|strontium|Strontium|strontium|stronti|87.62',
    '39|Y|yttrium|Yttrium|yttrium||88.906',
    '40|Zr|zirconium|Zirconium|zirconium|ziriconi|91.224',
    '41|Nb|niobium|Niob|niobium|niobi|92.906',
    '42|Mo|molybdenum|Molybdän|molybdenum|molipđen|95.95',
    '43|Tc|technetium|Technetium|technetium||(98)',
    '44|Ru|ruthenium|Ruthenium|ruthenium||101.07',
    '45|Rh|rhodium|Rhodium|rhodium||102.91',
    '46|Pd|palladium|Palladium|palladium||106.42',
    '47|Ag|silver|Silber|silver|bạc|107.87',
    '48|Cd|cadmium|Cadmium|cadmium|cadimi|112.41',
    '49|In|indium|Indium|indium||114.82',
    '50|Sn|tin|Zinn|tin|thiếc|118.71',
    '51|Sb|antimony|Antimon|antimony|antimon|121.76',
    '52|Te|tellurium|Tellur|tellurium||127.60',
    '53|I|iodine|Iod|iodine|iot|126.90',
    '54|Xe|xenon|Xenon|xenon||131.29',
    '55|Cs|caesium|Caesium|caesium|xesi|132.91',
    '56|Ba|barium|Barium|barium|bari|137.33',
    '57|La|lanthanum|Lanthan|lanthanum||138.91',
    '58|Ce|cerium|Cer|cerium||140.12',
    '59|Pr|praseodymium|Praseodym|praseodymium||140.91',
    '60|Nd|neodymium|Neodym|neodymium||144.24',
    '61|Pm|promethium|Promethium|promethium||(145)',
    '62|Sm|samarium|Samarium|samarium||150.36',
    '63|Eu|europium|Europium|europium||151.96',
    '64|Gd|gadolinium|Gadolinium|gadolinium||157.25',
    '65|Tb|terbium|Terbium|terbium||158.93',
    '66|Dy|dysprosium|Dysprosium|dysprosium||162.50',
    '67|Ho|holmium|Holmium|holmium||164.93',
    '68|Er|erbium|Erbium|erbium||167.26',
    '69|Tm|thulium|Thulium|thulium||168.93',
    '70|Yb|ytterbium|Ytterbium|ytterbium||173.05',
    '71|Lu|lutetium|Lutetium|lutetium||174.97',
    '72|Hf|hafnium|Hafnium|hafnium||178.49',
    '73|Ta|tantalum|Tantal|tantalum||180.95',
    '74|W|tungsten|Wolfram|tungsten|vonfram|183.84',
    '75|Re|rhenium|Rhenium|rhenium||186.21',
    '76|Os|osmium|Osmium|osmium||190.23',
    '77|Ir|iridium|Iridium|iridium||192.22',
    '78|Pt|platinum|Platin|platinum|platin|195.08',
    '79|Au|gold|Gold|gold|vàng|196.97',
    '80|Hg|mercury|Quecksilber|mercury|thủy ngân|200.59',
    '81|Tl|thallium|Thallium|thallium||204.38',
    '82|Pb|lead|Blei|lead|chì|207.2',
    '83|Bi|bismuth|Bismut|bismuth||208.98',
    '84|Po|polonium|Polonium|polonium||(209)',
    '85|At|astatine|Astat|astatine||(210)',
    '86|Rn|radon|Radon|radon||(222)',
    '87|Fr|francium|Francium|francium||(223)',
    '88|Ra|radium|Radium|radium|radi|(226)',
    '89|Ac|actinium|Actinium|actinium||(227)',
    '90|Th|thorium|Thorium|thorium||232.04',
    '91|Pa|protactinium|Protactinium|protactinium||231.04',
    '92|U|uranium|Uran|uranium|urani|238.03',
    '93|Np|neptunium|Neptunium|neptunium||(237)',
    '94|Pu|plutonium|Plutonium|plutonium||(244)',
    '95|Am|americium|Americium|americium||(243)',
    '96|Cm|curium|Curium|curium||(247)',
    '97|Bk|berkelium|Berkelium|berkelium||(247)',
    '98|Cf|californium|Californium|californium||(251)',
    '99|Es|einsteinium|Einsteinium|einsteinium||(252)',
    '100|Fm|fermium|Fermium|fermium||(257)',
    '101|Md|mendelevium|Mendelevium|mendelevium||(258)',
    '102|No|nobelium|Nobelium|nobelium||(259)',
    '103|Lr|lawrencium|Lawrencium|lawrencium||(266)',
    '104|Rf|rutherfordium|Rutherfordium|rutherfordium||(267)',
    '105|Db|dubnium|Dubnium|dubnium||(268)',
    '106|Sg|seaborgium|Seaborgium|seaborgium||(269)',
    '107|Bh|bohrium|Bohrium|bohrium||(270)',
    '108|Hs|hassium|Hassium|hassium||(277)',
    '109|Mt|meitnerium|Meitnerium|meitnerium||(278)',
    '110|Ds|darmstadtium|Darmstadtium|darmstadtium||(281)',
    '111|Rg|roentgenium|Roentgenium|roentgenium||(282)',
    '112|Cn|copernicium|Copernicium|copernicium||(285)',
    '113|Nh|nihonium|Nihonium|nihonium||(286)',
    '114|Fl|flerovium|Flerovium|flerovium||(289)',
    '115|Mc|moscovium|Moscovium|moscovium||(290)',
    '116|Lv|livermorium|Livermorium|livermorium||(293)',
    '117|Ts|tennessine|Tenness|tennessine||(294)',
    '118|Og|oganesson|Oganesson|oganesson||(294)'
  ];

  var NOBLE = [2, 10, 18, 36, 54, 86, 118];
  var HALOGEN = [9, 17, 35, 53, 85, 117];
  var METALLOID = [5, 14, 32, 33, 51, 52];
  var NONMETAL = [1, 6, 7, 8, 15, 16, 34];

  function isLanthanide(z) { return z >= 57 && z <= 71; }
  function isActinide(z) { return z >= 89 && z <= 103; }

  function periodOf(z) {
    return z <= 2 ? 1 : z <= 10 ? 2 : z <= 18 ? 3 : z <= 36 ? 4 : z <= 54 ? 5 : z <= 86 ? 6 : 7;
  }

  // Group 1-18, or null for the lanthanides and actinides (detached rows).
  function groupOf(z) {
    if (isLanthanide(z) || isActinide(z)) return null;
    if (z === 1) return 1;
    if (z === 2) return 18;
    var period = periodOf(z);
    if (period === 2 || period === 3) {
      var k = z - (period === 2 ? 3 : 11);
      return k < 2 ? k + 1 : k + 11;
    }
    if (period === 4 || period === 5) return z - (period === 4 ? 19 : 37) + 1;
    var base = period === 6 ? 55 : 87;
    if (z < base + 2) return z - base + 1;               // groups 1, 2
    return 4 + z - (period === 6 ? 72 : 104);            // groups 4-18 after the f-block
  }

  // Grid cell (row 1-7 main table, rows 9 and 10 for the detached rows; col = 1-18).
  function cellOf(z) {
    if (isLanthanide(z)) return { row: 9, col: 3 + z - 57 };
    if (isActinide(z)) return { row: 10, col: 3 + z - 89 };
    return { row: periodOf(z), col: groupOf(z) };
  }

  function categoryOf(z, group) {
    if (isLanthanide(z)) return 'lanthanide';
    if (isActinide(z)) return 'actinide';
    if (NOBLE.indexOf(z) !== -1) return 'noble gas';
    if (HALOGEN.indexOf(z) !== -1) return 'halogen';
    if (z === 1) return 'nonmetal';
    if (group === 1) return 'alkali metal';
    if (group === 2) return 'alkaline earth metal';
    if (METALLOID.indexOf(z) !== -1) return 'metalloid';
    if (NONMETAL.indexOf(z) !== -1) return 'nonmetal';
    if (group >= 3 && group <= 12) return 'transition metal';
    return 'post-transition metal';
  }

  var ELEMENTS = ELEMENT_ROWS.map(function (row) {
    var f = row.split('|');
    var z = Number(f[0]);
    var approx = f[6].charAt(0) === '(';
    var group = groupOf(z);
    var cell = cellOf(z);
    var hands = Object.prototype.hasOwnProperty.call(PLAYABLE_HANDS, f[1]) ? PLAYABLE_HANDS[f[1]] : undefined;
    var el = {
      z: z,
      symbol: f[1],
      names: { en: f[2], de: f[3], vi: f[4] },
      viAlt: f[5] || null,
      mass: Number(approx ? f[6].slice(1, -1) : f[6]),
      massIsApprox: approx,
      group: group,
      period: periodOf(z),
      row: cell.row,
      col: cell.col,
      category: categoryOf(z, group),
      playable: hands !== undefined
    };
    if (hands !== undefined) el.hands = hands;
    return el;
  });

  var ELEMENT_BY_SYMBOL = {};
  ELEMENTS.forEach(function (e) { ELEMENT_BY_SYMBOL[e.symbol] = e; });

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

  // SPEC FR-A5: hands shown above the main-group columns. Transition metals show nothing.
  var HANDS_BY_GROUP = { 1: 1, 2: 2, 13: 3, 14: 4, 15: 3, 16: 2, 17: 1, 18: 0 };

  // SPEC 4.2. Chosen so that every library formula comes out in conventional order.
  var FORMULA_ORDER = ['Na', 'Mg', 'Ca', 'C', 'N', 'H', 'S', 'Cl', 'O'];

  // SPEC 4.3. Matching is by formula string of a closed group (isomers out of scope).
  // `id` is the i18n key stem for the name and the fun fact.
  var LIBRARY = [
    { id: 'water',            formula: 'H2O',   tier: 'core' },
    { id: 'carbonDioxide',    formula: 'CO2',   tier: 'core' },
    { id: 'tableSalt',        formula: 'NaCl',  tier: 'core' },
    { id: 'methane',          formula: 'CH4',   tier: 'core' },
    { id: 'calciumCarbonate', formula: 'CaCO3', tier: 'core' },
    { id: 'magnesiumOxide',   formula: 'MgO',   tier: 'core' },
    { id: 'ammonia',          formula: 'NH3',   tier: 'bonus' },
    { id: 'hydrogenChloride', formula: 'HCl',   tier: 'bonus' },
    { id: 'hydrogenSulfide',  formula: 'H2S',   tier: 'bonus' },
    { id: 'oxygen',           formula: 'O2',    tier: 'bonus' },
    { id: 'nitrogen',         formula: 'N2',    tier: 'bonus' },
    { id: 'hydrogen',         formula: 'H2',    tier: 'bonus' },
    { id: 'chlorine',         formula: 'Cl2',   tier: 'bonus' },
    { id: 'quicklime',        formula: 'CaO',   tier: 'bonus' }
  ];

  return {
    ELEMENTS: ELEMENTS,
    ELEMENT_BY_SYMBOL: ELEMENT_BY_SYMBOL,
    VALENCE: VALENCE,
    ATOM_STYLE: ATOM_STYLE,
    HANDS_BY_GROUP: HANDS_BY_GROUP,
    FORMULA_ORDER: FORMULA_ORDER,
    LIBRARY: LIBRARY,
    MAX_BOND_ORDER: 3
  };
}));
