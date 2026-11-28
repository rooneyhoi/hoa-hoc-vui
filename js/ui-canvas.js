/* Chemie Funny: SVG canvas (atoms, bonds, drag, inspector, counter, formula bar).
 * Chemistry rules live in logic.js; this file only draws and translates gestures into
 * logic.js calls. Pointer Events are used so mouse and touch share one code path.
 */
(function (root) {
  'use strict';

  var L = root.CFLogic;
  var D = root.CFData;
  var I = root.CFI18n;
  var NS = 'http://www.w3.org/2000/svg';

  var ATOM_R = 26;        // atom radius in px (diameter 52 >= 44 px touch target)
  var REST = 100;         // rest length between bonded atom centers; SPEC says ~90, a little more
                          // keeps the order badge clear of the hand nubs
  var SNAP = 24;          // snap radius, measured edge to edge (SPEC FR-B2)
  var TAP_SLOP = 5;       // px of movement that still counts as a tap
  var BOND_OFFSETS = { 1: [0], 2: [-4, 4], 3: [-7, 0, 7] };

  function svgEl(name, attrs, cls) {
    var n = document.createElementNS(NS, name);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (cls) n.setAttribute('class', cls);
    return n;
  }

  function create(opts) {
    var svg = opts.svg;
    var stage = opts.stage;
    var inspectorEl = opts.inspector;
    var handsEl = opts.handsCount;
    var formulaEl = opts.formula;
    var hintEl = opts.hint;
    var onChange = opts.onChange || function () {};

    var state = L.createState();
    var width = 600, height = 400;
    var atomEls = {};       // id -> <g>
    var bondEls = {};       // "a-b" -> { line, badge }
    var selectedId = null;
    var drag = null;
    var preview = null;     // { from, to } while a drag is near a legal partner
    var busy = false;       // true during the short snap animation
    var reducedMotion = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

    var bondLayer = svgEl('g', null, 'layer-bonds');
    var previewLayer = svgEl('g', null, 'layer-preview');
    var atomLayer = svgEl('g', null, 'layer-atoms');
    var badgeLayer = svgEl('g', null, 'layer-badges');
    [bondLayer, previewLayer, atomLayer, badgeLayer].forEach(function (g) { svg.appendChild(g); });

    // ---- geometry helpers --------------------------------------------------

    function atomById(id) {
      for (var i = 0; i < state.atoms.length; i++) if (state.atoms[i].id === id) return state.atoms[i];
      return null;
    }

    function pointFromEvent(e) {
      var r = svg.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function groupIdsOf(id) {
      var gs = L.groups(state);
      for (var i = 0; i < gs.length; i++) if (gs[i].ids.indexOf(id) !== -1) return gs[i].ids;
      return [id];
    }

    function resize() {
      var r = stage.getBoundingClientRect();
      width = Math.max(200, Math.round(r.width));
      height = Math.max(200, Math.round(r.height));
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      // After a resize or rotation keep every atom reachable.
      state.atoms.forEach(function (a) {
        a.x = Math.min(Math.max(a.x, ATOM_R), width - ATOM_R);
        a.y = Math.min(Math.max(a.y, ATOM_R), height - ATOM_R);
      });
      render();
    }

    function findFreeSpot() {
      var cx = width / 2, cy = height / 2, minD = 2 * ATOM_R + 20;
      for (var ring = 0; ring < 14; ring++) {
        var rad = ring * 80;
        var n = ring === 0 ? 1 : ring * 6;
        for (var k = 0; k < n; k++) {
          var ang = (2 * Math.PI * k) / n + ring * 0.5;
          var x = cx + rad * Math.cos(ang), y = cy + rad * Math.sin(ang);
          if (x < ATOM_R || x > width - ATOM_R || y < ATOM_R || y > height - ATOM_R) continue;
          var ok = state.atoms.every(function (a) {
            return Math.hypot(a.x - x, a.y - y) >= minD;
          });
          if (ok) return { x: x, y: y };
        }
      }
      return { x: cx, y: cy };
    }

    // ---- mutations (every change ends in commit) ----------------------------

    function commit() {
      render();
      onChange(state);
    }

    function addAtomAt(symbol, x, y) {
      var px = Math.min(Math.max(x, ATOM_R), width - ATOM_R);
      var py = Math.min(Math.max(y, ATOM_R), height - ATOM_R);
      var id = L.addAtom(state, symbol, px, py);
      selectedId = null;
      commit();
      return id;
    }

    function addAtomFree(symbol) {
      var p = findFreeSpot();
      return addAtomAt(symbol, p.x, p.y);
    }

    function cycleBond(a, b) {
      var next = L.nextBondOrder(state, a, b);
      L.setBond(state, a, b, next);
      commit();
    }

    // ---- rendering ---------------------------------------------------------

    function makeNubs(atom) {
      var hands = D.VALENCE[atom.symbol];
      var used = hands - L.freeHands(state, atom.id);
      var g = svgEl('g', { 'data-key': hands + ':' + used });
      for (var i = 0; i < hands; i++) {
        var ang = -Math.PI / 2 + (2 * Math.PI * i) / hands;
        var isUsed = i < used;
        g.appendChild(svgEl('circle', {
          cx: ((ATOM_R + 6) * Math.cos(ang)).toFixed(1),
          cy: ((ATOM_R + 6) * Math.sin(ang)).toFixed(1),
          r: 5
        }, isUsed ? 'nub used' : 'nub free'));
      }
      return g;
    }

    function renderAtom(atom) {
      var g = atomEls[atom.id];
      if (!g) {
        var style = D.ATOM_STYLE[atom.symbol];
        g = svgEl('g', { 'data-atom': atom.id, 'data-sym': atom.symbol }, 'atom');
        g.appendChild(svgEl('circle', { r: ATOM_R, fill: style.fill }, 'atom-body'));
        var text = svgEl('text', { fill: style.ink, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, 'atom-symbol');
        text.textContent = atom.symbol;
        g.appendChild(text);
        g.appendChild(svgEl('g', { 'data-key': '' }, 'nubs'));
        atomLayer.appendChild(g);
        atomEls[atom.id] = g;
      }
      g.setAttribute('transform', 'translate(' + atom.x.toFixed(1) + ',' + atom.y.toFixed(1) + ')');
      g.setAttribute('class', 'atom' + (selectedId === atom.id ? ' selected' : ''));
      g.setAttribute('aria-label', I.t('atom.aria', { sym: atom.symbol, free: L.freeHands(state, atom.id) }));
      var nubs = makeNubs(atom);
      var old = g.querySelector('.nubs');
      if (old.getAttribute('data-key') !== nubs.getAttribute('data-key')) {
        nubs.setAttribute('class', 'nubs');
        g.replaceChild(nubs, old);
      }
    }

    function bondKey(b) { return b.a + '-' + b.b; }

    function renderBond(b) {
      var key = bondKey(b);
      var pa = atomById(b.a), pb = atomById(b.b);
      var entry = bondEls[key];
      if (!entry) {
        var line = svgEl('g', { 'data-bond': key }, 'bond');
        line.appendChild(svgEl('line', null, 'bond-hit'));
        line.appendChild(svgEl('g', null, 'bond-lines'));
        line.addEventListener('click', function () { cycleBond(b.a, b.b); });
        bondLayer.appendChild(line);

        var badge = svgEl('g', { 'data-badge': key }, 'badge');
        badge.appendChild(svgEl('circle', { r: 22 }, 'badge-hit'));
        badge.appendChild(svgEl('circle', { r: 11 }, 'badge-dot'));
        var label = svgEl('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, 'badge-text');
        badge.appendChild(label);
        badge.addEventListener('click', function () { cycleBond(b.a, b.b); });
        badgeLayer.appendChild(badge);
        entry = bondEls[key] = { line: line, badge: badge, order: 0 };
      }
      var hit = entry.line.querySelector('.bond-hit');
      hit.setAttribute('x1', pa.x); hit.setAttribute('y1', pa.y);
      hit.setAttribute('x2', pb.x); hit.setAttribute('y2', pb.y);

      var dx = pb.x - pa.x, dy = pb.y - pa.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len, ny = dx / len;
      var lines = entry.line.querySelector('.bond-lines');
      while (lines.firstChild) lines.removeChild(lines.firstChild);
      BOND_OFFSETS[b.order].forEach(function (off) {
        lines.appendChild(svgEl('line', {
          x1: (pa.x + nx * off).toFixed(1), y1: (pa.y + ny * off).toFixed(1),
          x2: (pb.x + nx * off).toFixed(1), y2: (pb.y + ny * off).toFixed(1)
        }, 'bond-stroke'));
      });
      entry.order = b.order;
      entry.line.setAttribute('aria-label', I.t('bond.aria', { order: b.order }));
      entry.badge.setAttribute('transform', 'translate(' + ((pa.x + pb.x) / 2).toFixed(1) + ',' + ((pa.y + pb.y) / 2).toFixed(1) + ')');
      entry.badge.querySelector('.badge-text').textContent = b.order;
      entry.badge.setAttribute('aria-label', I.t('bond.aria', { order: b.order }));
    }

    function renderPreview() {
      while (previewLayer.firstChild) previewLayer.removeChild(previewLayer.firstChild);
      if (!preview) return;
      var pa = atomById(preview.from), pb = atomById(preview.to);
      if (!pa || !pb) return;
      previewLayer.appendChild(svgEl('line', { x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y }, 'preview-line'));
    }

    function renderStatus() {
      var free = L.totalFreeHands(state);
      handsEl.textContent = free;
      var gs = L.groups(state);
      var anyOpen = gs.some(function (g) { return !L.isClosed(g); });
      formulaEl.textContent = gs.length ? L.formatFormula(L.canvasFormula(state)) : I.t('formula.empty');
      // Muted while any group is open, full strength once everything is closed.
      formulaEl.className = 'formula' + (gs.length === 0 || anyOpen ? ' muted' : '');
      hintEl.hidden = state.atoms.length > 0;
    }

    function renderInspector() {
      var atom = selectedId !== null ? atomById(selectedId) : null;
      if (!atom || drag) { inspectorEl.hidden = true; return; }
      var b = L.handsBreakdown(state, atom.id);
      var sum = b.orders.join(' + ');
      if (b.free > 0) sum = sum ? sum + ' + ?' : '?';
      inspectorEl.textContent = b.free === 0
        ? I.t('inspector.full', { sym: b.symbol, hands: b.hands, sum: sum })
        : I.t('inspector.open', { sym: b.symbol, hands: b.hands, sum: sum, free: b.free });
      inspectorEl.hidden = false;
      var w = inspectorEl.offsetWidth || 220;
      var left = Math.min(Math.max(atom.x - w / 2, 8), Math.max(8, width - w - 8));
      var top = atom.y + ATOM_R + 18;
      if (top + 50 > height) top = Math.max(8, atom.y - ATOM_R - 64);
      inspectorEl.style.left = left + 'px';
      inspectorEl.style.top = top + 'px';
    }

    function render() {
      var liveAtoms = {};
      state.atoms.forEach(function (a) { liveAtoms[a.id] = true; renderAtom(a); });
      Object.keys(atomEls).forEach(function (id) {
        if (!liveAtoms[id]) { atomLayer.removeChild(atomEls[id]); delete atomEls[id]; }
      });
      if (selectedId !== null && !liveAtoms[selectedId]) selectedId = null;

      var liveBonds = {};
      state.bonds.forEach(function (b) { liveBonds[bondKey(b)] = true; renderBond(b); });
      Object.keys(bondEls).forEach(function (key) {
        if (!liveBonds[key]) {
          bondLayer.removeChild(bondEls[key].line);
          badgeLayer.removeChild(bondEls[key].badge);
          delete bondEls[key];
        }
      });
      renderPreview();
      renderStatus();
      renderInspector();
    }

    // ---- pointer gestures --------------------------------------------------

    function bestSnap(ids) {
      var best = null;
      ids.forEach(function (id) {
        var other = L.snapCandidate(state, id, ATOM_R, SNAP, ids);
        if (other === null) return;
        var a = atomById(id), b = atomById(other);
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (!best || d < best.d) best = { from: id, to: other, d: d };
      });
      return best;
    }

    function animateTranslate(ids, dx, dy, done) {
      if (reducedMotion || (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5)) {
        ids.forEach(function (id) { var a = atomById(id); a.x += dx; a.y += dy; });
        done();
        return;
      }
      var start = ids.map(function (id) { var a = atomById(id); return { id: id, x: a.x, y: a.y }; });
      var t0 = null, DURATION = 140;
      busy = true;
      function frame(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / DURATION);
        var e = 1 - Math.pow(1 - p, 3);
        start.forEach(function (s) { var a = atomById(s.id); if (a) { a.x = s.x + dx * e; a.y = s.y + dy * e; } });
        render();
        if (p < 1) root.requestAnimationFrame(frame);
        else { busy = false; done(); }
      }
      root.requestAnimationFrame(frame);
    }

    function onPointerDown(e) {
      if (busy || e.button > 0) return;
      var atomNode = e.target.closest ? e.target.closest('[data-atom]') : null;
      if (!atomNode) {
        // Tap on empty canvas clears the selection.
        if (selectedId !== null) { selectedId = null; render(); }
        return;
      }
      var id = Number(atomNode.getAttribute('data-atom'));
      var p = pointFromEvent(e);
      var ids = groupIdsOf(id);
      var start = {};
      ids.forEach(function (i) { var a = atomById(i); start[i] = { x: a.x, y: a.y }; });
      drag = { id: id, ids: ids, start: start, px: p.x, py: p.y, moved: false, pointerId: e.pointerId };
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* not fatal */ }
      e.preventDefault();
    }

    function onPointerMove(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var p = pointFromEvent(e);
      var dx = p.x - drag.px, dy = p.y - drag.py;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < TAP_SLOP) return;
        drag.moved = true;
        selectedId = null;
      }
      // Rigid group drag, clamped so every atom of the group stays on the canvas.
      var minDx = -Infinity, maxDx = Infinity, minDy = -Infinity, maxDy = Infinity;
      drag.ids.forEach(function (i) {
        var s = drag.start[i];
        minDx = Math.max(minDx, ATOM_R - s.x); maxDx = Math.min(maxDx, width - ATOM_R - s.x);
        minDy = Math.max(minDy, ATOM_R - s.y); maxDy = Math.min(maxDy, height - ATOM_R - s.y);
      });
      if (minDx <= maxDx) dx = Math.min(Math.max(dx, minDx), maxDx);
      if (minDy <= maxDy) dy = Math.min(Math.max(dy, minDy), maxDy);
      drag.ids.forEach(function (i) {
        var a = atomById(i);
        a.x = drag.start[i].x + dx;
        a.y = drag.start[i].y + dy;
      });
      preview = bestSnap(drag.ids);
      render();
    }

    function onPointerUp(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var d = drag;
      drag = null;
      try { svg.releasePointerCapture(e.pointerId); } catch (err) { /* not fatal */ }

      if (!d.moved) {
        // Tap: select (or deselect) the atom and show its hands accounting.
        selectedId = selectedId === d.id ? null : d.id;
        render();
        return;
      }
      var snap = preview;
      preview = null;
      if (snap && L.setBond(state, snap.from, snap.to, 1)) {
        // Settle the dragged group at the rest length from its new partner.
        var a = atomById(snap.from), b = atomById(snap.to);
        var dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var tx = b.x + ((a.x - b.x) / dist) * REST;
        var ty = b.y + ((a.y - b.y) / dist) * REST;
        animateTranslate(d.ids, tx - a.x, ty - a.y, commit);
        render();
      } else {
        commit();
      }
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', onPointerUp);
    svg.addEventListener('pointercancel', onPointerUp);

    if (root.ResizeObserver) new root.ResizeObserver(resize).observe(stage);
    else root.addEventListener('resize', resize);
    resize();
    commit();

    return {
      addAtomAt: addAtomAt,
      addAtomFree: addAtomFree,
      getState: function () { return state; },
      render: render
    };
  }

  root.CFCanvas = { create: create, ATOM_R: ATOM_R, REST: REST, SNAP: SNAP };
}(typeof self !== 'undefined' ? self : this));
