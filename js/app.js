/* Chemie Funny: wiring. */
(function (root) {
  'use strict';

  var D = root.CFData;
  var I = root.CFI18n;
  var doc = root.document;

  var canvas;

  function buildShelf() {
    var shelf = doc.getElementById('shelf');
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

  function init() {
    I.applyToDom(doc);
    canvas = root.CFCanvas.create({
      svg: doc.getElementById('canvas'),
      stage: doc.getElementById('stage'),
      inspector: doc.getElementById('inspector'),
      handsCount: doc.getElementById('hands-count'),
      formula: doc.getElementById('formula'),
      hint: doc.getElementById('canvas-hint')
    });
    buildShelf();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
}(typeof self !== 'undefined' ? self : this));
