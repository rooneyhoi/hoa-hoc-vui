/* Chemie Funny: periodic table (18 columns plus detached lanthanide/actinide rows) and info panel.
 * Tapping a tile opens the info panel only. Playable tiles can also be dragged onto the canvas
 * (FR-A4); the panel has an "Add to canvas" button for the tap-only route.
 */
(function (root) {
  'use strict';

  var D = root.CFData;
  var I = root.CFI18n;
  var doc = root.document;

  var LOCALES = { en: 'en-US', de: 'de-DE', vi: 'vi-VN' };
  var DRAG_SLOP = 6;

  // Grid rows: 1 = hands row (FR-A5), 2-8 = periods 1-7, 9 = spacer, 10 = lanthanides, 11 = actinides.
  function gridRowOf(e) {
    if (e.row <= 7) return e.row + 1;
    return e.row === 9 ? 10 : 11;
  }

  function nameOf(e) { return e.names[I.getLang()]; }

  function categoryLabel(category) { return I.t('cat.' + category.replace(/ /g, '-')); }

  function formatMass(e) {
    var s = e.mass.toLocaleString(LOCALES[I.getLang()] || 'en-US', { maximumFractionDigits: 4 });
    return e.massIsApprox ? '(' + s + ')' : s;
  }

  function create(opts) {
    var grid = opts.grid;
    var infoEl = opts.info;
    var onAdd = opts.onAdd;           // (symbol) -> void
    var onDrop = opts.onDrop;         // (symbol, clientX, clientY) -> void
    var handsToggle = opts.handsToggle;
    var caption = opts.caption;
    var currentSymbol = null;
    var pinned = null;                // { group, symbol } while a column is pinned by a tap (FR-A6)
    var hovered = null;               // group under the pointer
    var suppressClick = false;
    var tiles = {};                   // symbol -> button

    function labelFor(e) {
      return e.playable
        ? I.t('table.tilePlayable', { name: nameOf(e), sym: e.symbol, z: e.z, hands: e.hands })
        : I.t('table.tile', { name: nameOf(e), sym: e.symbol, z: e.z });
    }

    // ---- drag from a playable tile ------------------------------------------

    function attachDrag(btn, e) {
      var drag = null;
      btn.addEventListener('pointerdown', function (ev) {
        if (ev.button > 0) return;
        drag = { x: ev.clientX, y: ev.clientY, moved: false, ghost: null, id: ev.pointerId };
        try { btn.setPointerCapture(ev.pointerId); } catch (err) { /* not fatal */ }
      });
      btn.addEventListener('pointermove', function (ev) {
        if (!drag || ev.pointerId !== drag.id) return;
        if (!drag.moved) {
          if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < DRAG_SLOP) return;
          drag.moved = true;
          var style = D.ATOM_STYLE[e.symbol];
          drag.ghost = doc.createElement('div');
          drag.ghost.className = 'drag-ghost';
          drag.ghost.textContent = e.symbol;
          drag.ghost.style.background = style.fill;
          drag.ghost.style.color = style.ink;
          doc.body.appendChild(drag.ghost);
        }
        drag.ghost.style.left = ev.clientX + 'px';
        drag.ghost.style.top = ev.clientY + 'px';
      });
      function finish(ev, cancelled) {
        if (!drag || ev.pointerId !== drag.id) return;
        var d = drag;
        drag = null;
        try { btn.releasePointerCapture(ev.pointerId); } catch (err) { /* not fatal */ }
        if (d.ghost) d.ghost.remove();
        if (d.moved) {
          // The click that follows a drag must not open the info panel.
          suppressClick = true;
          root.setTimeout(function () { suppressClick = false; }, 0);
          if (!cancelled) onDrop(e.symbol, ev.clientX, ev.clientY);
        }
      }
      btn.addEventListener('pointerup', function (ev) { finish(ev, false); });
      btn.addEventListener('pointercancel', function (ev) { finish(ev, true); });
    }

    // ---- table --------------------------------------------------------------

    // ---- hands per column (FR-A5) and column highlight (FR-A6) --------------

    function highlightedGroup() {
      return pinned ? pinned.group : hovered;
    }

    function applyHighlight() {
      var group = highlightedGroup();
      Array.prototype.forEach.call(grid.querySelectorAll('[data-group]'), function (n) {
        n.classList.toggle('col-hl', group !== null && n.getAttribute('data-group') === String(group));
      });
      // The sentence is only true for columns that have a hands number.
      var known = group !== null && Object.prototype.hasOwnProperty.call(D.HANDS_BY_GROUP, group);
      caption.textContent = known ? I.t('table.column') : '';
    }

    function setHandsRow(on) {
      grid.classList.toggle('show-hands', on);
      handsToggle.setAttribute('aria-pressed', String(on));
    }

    function build() {
      grid.textContent = '';
      tiles = {};
      // Row 1: hands per main-group column. Transition metals get no number (SPEC FR-A5).
      Object.keys(D.HANDS_BY_GROUP).forEach(function (g) {
        var cell = doc.createElement('span');
        cell.className = 'hands-cell';
        cell.setAttribute('data-group', g);
        cell.setAttribute('aria-label', D.HANDS_BY_GROUP[g] + ' ' + I.t('table.handsRow'));
        cell.style.gridRow = 1;
        cell.style.gridColumn = g;
        cell.textContent = D.HANDS_BY_GROUP[g];
        grid.appendChild(cell);
      });
      D.ELEMENTS.forEach(function (e) {
        var btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'tile cat-' + e.category.replace(/ /g, '-') + (e.playable ? ' playable' : '');
        btn.setAttribute('data-sym', e.symbol);
        btn.setAttribute('data-group', e.group === null ? '' : e.group);
        btn.style.gridRow = gridRowOf(e);
        btn.style.gridColumn = e.col;
        var z = doc.createElement('span');
        z.className = 'tile-z';
        z.textContent = e.z;
        var sym = doc.createElement('span');
        sym.className = 'tile-sym';
        sym.textContent = e.symbol;
        btn.appendChild(z);
        btn.appendChild(sym);
        if (e.playable) {
          var hands = doc.createElement('span');
          hands.className = 'tile-hands';
          hands.textContent = e.hands;
          btn.appendChild(hands);
          attachDrag(btn, e);
        }
        btn.setAttribute('aria-label', labelFor(e));
        btn.addEventListener('pointerenter', function (ev) {
          if (ev.pointerType === 'mouse') { hovered = e.group; applyHighlight(); }
        });
        btn.addEventListener('pointerleave', function () { hovered = null; applyHighlight(); });
        btn.addEventListener('click', function () {
          if (suppressClick) return;
          // Tapping pins the column (touch has no hover); tapping the same tile again unpins it.
          if (e.group !== null) {
            pinned = pinned && pinned.symbol === e.symbol ? null : { group: e.group, symbol: e.symbol };
          } else {
            pinned = null;
          }
          applyHighlight();
          showInfo(e.symbol);
        });
        grid.appendChild(btn);
        tiles[e.symbol] = btn;
      });
      // Placeholders for the detached rows in group 3.
      [[6, '57–71', 10], [7, '89–103', 11]].forEach(function (p) {
        var ph = doc.createElement('span');
        ph.className = 'tile placeholder';
        ph.setAttribute('aria-hidden', 'true');
        ph.style.gridRow = p[0] + 1;
        ph.style.gridColumn = 3;
        ph.textContent = p[1];
        grid.appendChild(ph);
      });
    }

    handsToggle.addEventListener('click', function () {
      setHandsRow(handsToggle.getAttribute('aria-pressed') !== 'true');
    });

    function refreshLabels() {
      Array.prototype.forEach.call(grid.querySelectorAll('.hands-cell'), function (c) {
        c.setAttribute('aria-label', D.HANDS_BY_GROUP[c.getAttribute('data-group')] + ' ' + I.t('table.handsRow'));
      });
      applyHighlight();
      D.ELEMENTS.forEach(function (e) {
        if (tiles[e.symbol]) tiles[e.symbol].setAttribute('aria-label', labelFor(e));
      });
      if (currentSymbol) showInfo(currentSymbol);
    }

    // ---- info panel ----------------------------------------------------------

    function row(label, value, note) {
      var r = doc.createElement('div');
      r.className = 'info-row';
      var k = doc.createElement('dt');
      k.textContent = label;
      var v = doc.createElement('dd');
      v.textContent = value;
      if (note) {
        var small = doc.createElement('small');
        small.textContent = ' ' + note;
        v.appendChild(small);
      }
      r.appendChild(k);
      r.appendChild(v);
      return r;
    }

    function showInfo(symbol) {
      var e = D.ELEMENT_BY_SYMBOL[symbol];
      currentSymbol = symbol;
      infoEl.textContent = '';

      var close = doc.createElement('button');
      close.type = 'button';
      close.className = 'info-close';
      close.setAttribute('aria-label', I.t('info.close'));
      close.textContent = '×';
      close.addEventListener('click', hideInfo);
      infoEl.appendChild(close);

      var head = doc.createElement('div');
      head.className = 'info-head';
      var big = doc.createElement('span');
      big.className = 'info-symbol cat-' + e.category.replace(/ /g, '-');
      big.textContent = e.symbol;
      head.appendChild(big);
      var names = doc.createElement('ul');
      names.className = 'info-names';
      var order = [I.getLang()].concat(I.LANGS.filter(function (l) { return l !== I.getLang(); }));
      order.forEach(function (l, i) {
        var li = doc.createElement('li');
        if (i === 0) li.className = 'current';
        var tag = doc.createElement('span');
        tag.className = 'lang-tag';
        tag.textContent = l.toUpperCase();
        li.appendChild(tag);
        var text = e.names[l];
        if (l === 'vi' && e.viAlt) text += ' (' + e.viAlt + ')';
        li.appendChild(doc.createTextNode(' ' + text));
        names.appendChild(li);
      });
      head.appendChild(names);
      infoEl.appendChild(head);

      var dl = doc.createElement('dl');
      dl.className = 'info-rows';
      dl.appendChild(row(I.t('info.protons'), String(e.z)));
      dl.appendChild(row(I.t('info.weight'), formatMass(e), I.t('info.weightUnit')));
      dl.appendChild(row(I.t('info.group'), e.group === null ? I.t('info.none') : String(e.group)));
      dl.appendChild(row(I.t('info.period'), String(e.period)));
      dl.appendChild(row(I.t('info.category'), categoryLabel(e.category)));
      infoEl.appendChild(dl);

      if (e.playable) {
        var play = doc.createElement('div');
        play.className = 'info-play';
        var hands = doc.createElement('p');
        hands.className = 'info-hands';
        hands.textContent = I.t('info.hands', { n: e.hands });
        var fact = doc.createElement('p');
        fact.className = 'info-fact';
        fact.textContent = I.t('atomfact.' + e.symbol);
        var add = doc.createElement('button');
        add.type = 'button';
        add.className = 'info-add';
        add.textContent = I.t('info.add');
        add.addEventListener('click', function () { onAdd(e.symbol); hideInfo(); });
        play.appendChild(hands);
        play.appendChild(fact);
        play.appendChild(add);
        infoEl.appendChild(play);
      }
      infoEl.hidden = false;
    }

    function hideInfo() {
      currentSymbol = null;
      infoEl.hidden = true;
      infoEl.textContent = '';
    }

    doc.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !infoEl.hidden) hideInfo();
    });

    build();
    return { showInfo: showInfo, hideInfo: hideInfo, refreshLabels: refreshLabels };
  }

  root.CFTable = { create: create };
}(typeof self !== 'undefined' ? self : this));
