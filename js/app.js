/* Chemie Funny: wiring (language, shelf, table drawer, canvas). */
(function (root) {
  'use strict';

  var D = root.CFData;
  var I = root.CFI18n;
  var doc = root.document;

  var LANG_KEY = 'cf.lang';
  var COLLECTION_KEY = 'cf.collection';
  var canvas, table, collection;

  // localStorage may be missing or throw (private mode, blocked storage): never depend on it.
  function readStore(key) {
    try { return root.localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeStore(key, value) {
    try { root.localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  function buildShelf() {
    var shelf = doc.getElementById('shelf');
    shelf.textContent = '';
    D.ELEMENTS.filter(function (e) { return e.playable; }).forEach(function (e) {
      var style = D.ATOM_STYLE[e.symbol];
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'shelf-atom';
      btn.setAttribute('data-sym', e.symbol);
      btn.style.background = style.fill;
      btn.style.color = style.ink;
      btn.setAttribute('aria-label', I.t('shelf.add', { sym: e.symbol, hands: e.hands }));
      btn.textContent = e.symbol;
      var badge = doc.createElement('span');
      badge.className = 'shelf-hands';
      badge.textContent = e.hands;
      btn.appendChild(badge);
      btn.addEventListener('click', function () { canvas.addAtomFree(e.symbol); });
      shelf.appendChild(btn);
    });
  }

  function buildLangButtons() {
    var box = doc.getElementById('langs');
    box.textContent = '';
    I.LANGS.forEach(function (l) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'lang-btn';
      b.setAttribute('data-lang', l);
      b.setAttribute('lang', l);
      b.setAttribute('aria-label', I.t('lang.name.' + l));
      b.setAttribute('aria-pressed', String(I.getLang() === l));
      b.textContent = l.toUpperCase();
      b.addEventListener('click', function () { setLanguage(l); });
      box.appendChild(b);
    });
  }

  function setLanguage(l) {
    I.setLang(l);
    writeStore(LANG_KEY, I.getLang());
    refreshLanguage();
  }

  // Re-render everything that carries text.
  function refreshLanguage() {
    I.applyToDom(doc);
    buildLangButtons();
    buildShelf();
    if (table) table.refreshLabels();
    if (collection) collection.render();
    if (canvas) canvas.render();
  }

  function setupDrawer() {
    var toggle = doc.getElementById('table-toggle');
    var drawer = doc.getElementById('table-drawer');
    function setOpen(open) {
      drawer.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('data-i18n', open ? 'table.close' : 'table.open');
      toggle.textContent = I.t(open ? 'table.close' : 'table.open');
      // The canvas area changed size; the canvas listens through its ResizeObserver.
    }
    toggle.addEventListener('click', function () { setOpen(drawer.hidden); });
    // SPEC section 7: the full table does not fit shorter screens, so it starts collapsed there.
    setOpen(root.innerHeight >= 950);
  }

  function init() {
    var stored = readStore(LANG_KEY);
    I.setLang(stored && I.LANGS.indexOf(stored) !== -1 ? stored : I.detectLang(root.navigator && root.navigator.language));
    I.applyToDom(doc);

    var stage = doc.getElementById('stage');
    collection = root.CFCollection.create({
      container: doc.getElementById('collection'),
      hint: doc.getElementById('collection-hint'),
      store: {
        read: function () { return readStore(COLLECTION_KEY); },
        write: function (value) { writeStore(COLLECTION_KEY, value); }
      }
    });
    canvas = root.CFCanvas.create({
      svg: doc.getElementById('canvas'),
      stage: stage,
      inspector: doc.getElementById('inspector'),
      handsCount: doc.getElementById('hands-count'),
      formula: doc.getElementById('formula'),
      hint: doc.getElementById('canvas-hint'),
      undoBtn: doc.getElementById('undo-btn'),
      clearBtn: doc.getElementById('clear-btn'),
      trash: doc.getElementById('trash'),
      groupLabels: doc.getElementById('group-labels'),
      note: doc.getElementById('note'),
      onChange: function (state) { collection.record(root.CFLogic.libraryMatches(state)); }
    });
    table = root.CFTable.create({
      grid: doc.getElementById('table-grid'),
      info: doc.getElementById('info'),
      handsToggle: doc.getElementById('hands-toggle'),
      caption: doc.getElementById('column-caption'),
      onAdd: function (symbol) { canvas.addAtomFree(symbol); },
      onDrop: function (symbol, clientX, clientY) {
        var r = stage.getBoundingClientRect();
        // Dropped outside the experiment table: ignore.
        if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return;
        canvas.addAtomAt(symbol, clientX - r.left, clientY - r.top);
      }
    });
    buildLangButtons();
    buildShelf();
    setupDrawer();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
}(typeof self !== 'undefined' ? self : this));
