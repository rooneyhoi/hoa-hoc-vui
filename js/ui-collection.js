/* Chemie Funny: Collection strip (SPEC FR-B10). 14 slots, one per library substance.
 * Undiscovered slots show a silhouette and the name only (the formula would give the answer
 * away); tapping one shows a hint with the atoms it uses. Discovered slots show the formula.
 * Persisted by the caller through `store`; the strip works if storage fails.
 */
(function (root) {
  'use strict';

  var D = root.CFData;
  var L = root.CFLogic;
  var I = root.CFI18n;
  var doc = root.document;

  function create(opts) {
    var container = opts.container;
    var hintEl = opts.hint;
    var store = opts.store;            // { read(): string|null, write(string) }
    var found = {};                    // formula -> true
    var active = null;                 // formula of the slot whose hint is shown

    (function load() {
      try {
        var saved = JSON.parse(store.read() || '[]');
        if (Array.isArray(saved)) {
          saved.forEach(function (f) {
            // Ignore anything that is not a known formula (corrupt or old data).
            if (D.LIBRARY.some(function (s) { return s.formula === f; })) found[f] = true;
          });
        }
      } catch (e) { /* corrupt data: start empty */ }
    }());

    function save() {
      store.write(JSON.stringify(Object.keys(found)));
    }

    function render() {
      container.textContent = '';
      D.LIBRARY.forEach(function (s) {
        var isFound = !!found[s.formula];
        var name = I.t('lib.' + s.id + '.name');
        var btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'slot ' + (isFound ? 'found' : 'locked') + (active === s.formula ? ' active' : '');
        btn.setAttribute('data-formula', s.formula);
        // The aria label never reveals the formula of an undiscovered substance.
        btn.setAttribute('aria-label', isFound ? I.t('collection.found', { name: name }) + ', ' + s.formula : name + '. ' + I.t('collection.notFound'));
        var main = doc.createElement('span');
        main.className = 'slot-main';
        main.textContent = isFound ? L.formatFormula(s.formula) : '?';
        var label = doc.createElement('span');
        label.className = 'slot-name';
        label.textContent = name;
        btn.appendChild(main);
        btn.appendChild(label);
        btn.addEventListener('click', function () {
          active = active === s.formula ? null : s.formula;
          render();
        });
        container.appendChild(btn);
      });
      var shown = D.LIBRARY.filter(function (s) { return s.formula === active; })[0];
      if (!shown) {
        hintEl.hidden = true;
        hintEl.textContent = '';
      } else {
        hintEl.hidden = false;
        hintEl.textContent = found[shown.formula]
          ? I.t('lib.' + shown.id + '.fact')
          : I.t('collection.hint', { atoms: L.symbolsOfFormula(shown.formula).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') });
      }
    }

    // Called with the library entries of all closed groups on the canvas.
    function record(entries) {
      var added = false;
      entries.forEach(function (s) {
        if (!found[s.formula]) { found[s.formula] = true; added = true; }
      });
      if (added) { save(); render(); }
    }

    render();
    return { record: record, render: render };
  }

  root.CFCollection = { create: create };
}(typeof self !== 'undefined' ? self : this));
