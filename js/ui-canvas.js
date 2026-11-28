/* Chemie Funny: SVG canvas (atoms, bonds, drag, inspector, counter, formula bar, undo, trash).
 * Chemistry rules live in logic.js and layout physics in physics.js; this file only draws and
 * translates gestures into calls to them. Pointer Events are used so mouse and touch share one
 * code path.
 */
(function (root) {
  'use strict';

  var L = root.CFLogic;
  var D = root.CFData;
  var I = root.CFI18n;
  var P = root.CFPhysics;
  var NS = 'http://www.w3.org/2000/svg';

  var ATOM_R = 26;        // atom radius in px (diameter 52 >= 44 px touch target)
  var REST = 100;         // rest length between bonded atom centers; SPEC says ~90, a little more
                          // keeps the order badge clear of the hand nubs
  var SNAP = 24;          // snap radius, measured edge to edge (SPEC FR-B2)
  // Non-bonded atoms are kept at least this far apart. It must stay well below the snap distance
  // (2 * ATOM_R + SNAP = 76): if the repulsion were larger, a dragged atom would push its target
  // away before it could ever snap.
  var MIN_DISTANCE = 2 * ATOM_R + 6;
  var TAP_SLOP = 5;       // px of movement that still counts as a tap
  var UNDO_MAX = 20;      // SPEC FR-B9
  var FRAME_STEPS = 4;    // physics steps per animation frame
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
    var undoBtn = opts.undoBtn;
    var clearBtn = opts.clearBtn;
    var trashEl = opts.trash;
    var labelsEl = opts.groupLabels;
    var noteEl = opts.note;
    var onChange = opts.onChange || function () {};

    var state = L.createState();
    var history = [];       // JSON snapshots, newest last (SPEC FR-B9: last 20 actions)
    var width = 600, height = 400;
    var atomEls = {};       // id -> <g>
    var bondEls = {};       // "a-b" -> { line, badge }
    var selection = [];       // atom ids picked by tap or keyboard (max 2, SPEC keyboard fallback)
    var labelEls = {};        // group key -> <div> (group state messages, FR-B8)
    var drag = null;
    var preview = null;     // { from, to } while a drag is near a legal partner
    var rafId = null;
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

    function clampX(x) { return Math.min(Math.max(x, ATOM_R), width - ATOM_R); }
    function clampY(y) { return Math.min(Math.max(y, ATOM_R), height - ATOM_R); }

    function overTrash(e) {
      if (!trashEl) return false;
      var r = trashEl.getBoundingClientRect();
      var m = 10;   // forgiving margin for small fingers
      return e.clientX >= r.left - m && e.clientX <= r.right + m && e.clientY >= r.top - m && e.clientY <= r.bottom + m;
    }

    function resize() {
      var r = stage.getBoundingClientRect();
      width = Math.max(200, Math.round(r.width));
      height = Math.max(200, Math.round(r.height));
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      // After a resize or rotation keep every atom reachable.
      state.atoms.forEach(function (a) { a.x = clampX(a.x); a.y = clampY(a.y); });
      render();
    }

    function findFreeSpot() {
      var cx = width / 2, cy = height / 2, minD = MIN_DISTANCE + 10;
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

    // ---- history and mutations ----------------------------------------------

    function remember(snapshot) {
      history.push(snapshot || JSON.stringify(state));
      if (history.length > UNDO_MAX) history.shift();
    }

    function commit() {
      render();
      onChange(state);
    }

    function addAtomAt(symbol, x, y) {
      remember();
      var id = L.addAtom(state, symbol, clampX(x), clampY(y));
      selection = [];
      commit();
      kick();     // a new atom may overlap a neighbour
      return id;
    }

    function addAtomFree(symbol) {
      var p = findFreeSpot();
      return addAtomAt(symbol, p.x, p.y);
    }

    function cycleBond(a, b) {
      remember();
      L.setBond(state, a, b, L.nextBondOrder(state, a, b));
      commit();
      kick();     // a removed bond lets atoms drift apart; a new order changes nothing geometric
    }

    function deleteAtom(id) {
      remember();
      L.removeAtom(state, id);
      selection = selection.filter(function (i) { return i !== id; });
      commit();
    }

    function undo() {
      if (!history.length) return;
      state = JSON.parse(history.pop());
      selection = [];
      preview = null;
      commit();
    }

    function clearAll() {
      if (!state.atoms.length) return;
      if (!root.confirm(I.t('controls.clearConfirm'))) return;
      remember();
      state.atoms = [];
      state.bonds = [];
      selection = [];
      commit();
    }

    // ---- physics -------------------------------------------------------------

    function physicsOpts() {
      return {
        rest: REST, minDistance: MIN_DISTANCE, width: width, height: height, radius: ATOM_R,
        pinned: drag && drag.moved ? [drag.id] : []
      };
    }

    // Reduced motion: no visible spring animation. Settle straight away instead.
    function settleNow() {
      P.relax(state.atoms, state.bonds, physicsOpts(), 200);
      render();
    }

    function tick() {
      rafId = null;
      var moved = 0;
      for (var i = 0; i < FRAME_STEPS; i++) moved = Math.max(moved, P.step(state.atoms, state.bonds, physicsOpts()));
      render();
      if (drag || moved > P.EPSILON) rafId = root.requestAnimationFrame(tick);
    }

    function kick() {
      if (reducedMotion) { settleNow(); return; }
      if (rafId === null) rafId = root.requestAnimationFrame(tick);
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
        g = svgEl('g', { 'data-atom': atom.id, 'data-sym': atom.symbol, tabindex: '0', role: 'button' }, 'atom');
        g.appendChild(svgEl('circle', { r: ATOM_R, fill: style.fill }, 'atom-body'));
        var text = svgEl('text', { fill: style.ink, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, 'atom-symbol');
        text.textContent = atom.symbol;
        g.appendChild(text);
        g.appendChild(svgEl('g', { 'data-key': '' }, 'nubs'));
        atomLayer.appendChild(g);
        atomEls[atom.id] = g;
      }
      g.setAttribute('transform', 'translate(' + atom.x.toFixed(1) + ',' + atom.y.toFixed(1) + ')');
      g.setAttribute('class', 'atom' + (selection.indexOf(atom.id) !== -1 ? ' selected' : '') +
        (drag && drag.moved && drag.id === atom.id ? ' dragging' : ''));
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

    function renderStatus(gs) {
      var free = L.totalFreeHands(state);
      handsEl.textContent = free;
      var anyOpen = gs.some(function (g) { return !L.isClosed(g); });
      formulaEl.textContent = gs.length ? L.formatFormula(L.canvasFormula(state)) : I.t('formula.empty');
      // Muted while any group is open, full strength once everything is closed.
      formulaEl.className = 'formula' + (gs.length === 0 || anyOpen ? ' muted' : '');
      hintEl.hidden = state.atoms.length > 0;
      if (undoBtn) undoBtn.disabled = history.length === 0;
      if (clearBtn) clearBtn.disabled = state.atoms.length === 0;
    }

    // FR-B8: the state of every group, shown next to it, in the current language.
    function renderGroups(gs) {
      var closedIds = {}, knownIds = {}, closedFormulas = [];
      var live = {};
      gs.forEach(function (g) {
        var key = String(g.ids[0]);
        live[key] = true;
        var closed = L.isClosed(g);
        var formula = L.formulaOf(g);
        var match = closed ? L.matchLibrary(formula) : null;
        var free = 0;
        g.atoms.forEach(function (a) { free += L.freeHands(state, a.id); });
        var title, lines = [], card = false;
        if (closed) {
          g.ids.forEach(function (id) { closedIds[id] = true; if (match) knownIds[id] = true; });
          if (closedFormulas.indexOf(formula) === -1) closedFormulas.push(formula);
          if (match) {
            title = '\u2713 ' + I.t('lib.' + match.id + '.name');
            lines.push(I.t('lib.' + match.id + '.fact'));
          } else {
            title = '\u2713 ' + I.t('group.unknown');
            // FR-B13: the honest partial answer to "why not CO3".
            if (L.hasBond(g, 'O', 'O')) lines.push(I.t('group.ooHint'));
          }
        } else {
          title = I.t(free === 1 ? 'group.open.one' : 'group.open.many', { n: free });
          // FR-B12: CO is real, the hands model just cannot explain it.
          if (formula === 'CO') { lines.push(I.t('group.coLimit')); card = true; }
        }

        var el = labelEls[key];
        if (!el) {
          el = labelEls[key] = root.document.createElement('div');
          labelsEl.appendChild(el);
        }
        el.className = 'group-label ' + (closed ? (match ? 'known' : 'unknown') : 'open') + (card ? ' card' : '');
        el.textContent = '';
        var head = root.document.createElement('strong');
        head.textContent = title;
        el.appendChild(head);
        lines.forEach(function (text) {
          var p = root.document.createElement('p');
          p.textContent = text;
          el.appendChild(p);
        });

        // Place it under the group (above if there is no room).
        var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        g.atoms.forEach(function (a) {
          minX = Math.min(minX, a.x); maxX = Math.max(maxX, a.x);
          minY = Math.min(minY, a.y); maxY = Math.max(maxY, a.y);
        });
        var halfW = (el.offsetWidth || 240) / 2, h = el.offsetHeight || 40;
        var left = Math.min(Math.max((minX + maxX) / 2, halfW + 8), Math.max(halfW + 8, width - halfW - 8));
        var top = maxY + ATOM_R + 16;
        if (top + h > height - 8) top = Math.max(8, minY - ATOM_R - 16 - h);
        el.style.left = left + 'px';
        el.style.top = top + 'px';
      });
      Object.keys(labelEls).forEach(function (key) {
        if (!live[key]) { labelsEl.removeChild(labelEls[key]); delete labelEls[key]; }
      });
      Object.keys(atomEls).forEach(function (id) {
        var cls = 'atom' + (selection.indexOf(Number(id)) !== -1 ? ' selected' : '') +
          (drag && drag.moved && drag.id === Number(id) ? ' dragging' : '') +
          (closedIds[id] ? ' closed' : '') + (knownIds[id] ? ' known' : '');
        atomEls[id].setAttribute('class', cls);
      });
      // "Separate pieces": two or more closed groups that are different substances side by side.
      var separate = closedFormulas.length >= 2;
      noteEl.hidden = !separate;
      noteEl.textContent = separate ? I.t('group.separate') : '';
    }

    function renderInspector() {
      var atom = selection.length ? atomById(selection[selection.length - 1]) : null;
      if (!atom || (drag && drag.moved)) { inspectorEl.hidden = true; return; }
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
      selection = selection.filter(function (i) { return liveAtoms[i]; });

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
      var gs = L.groups(state);
      renderStatus(gs);
      renderGroups(gs);
      renderInspector();
    }

    // ---- pointer gestures --------------------------------------------------

    function onPointerDown(e) {
      if (e.button > 0) return;
      var atomNode = e.target.closest ? e.target.closest('[data-atom]') : null;
      if (!atomNode) {
        // Tap on empty canvas clears the selection.
        if (selection.length) { selection = []; render(); }
        return;
      }
      var id = Number(atomNode.getAttribute('data-atom'));
      var p = pointFromEvent(e);
      var a = atomById(id);
      drag = {
        id: id, offX: a.x - p.x, offY: a.y - p.y, px: p.x, py: p.y,
        moved: false, pointerId: e.pointerId, before: JSON.stringify(state)
      };
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* not fatal */ }
      e.preventDefault();
    }

    function onPointerMove(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var p = pointFromEvent(e);
      if (!drag.moved) {
        if (Math.hypot(p.x - drag.px, p.y - drag.py) < TAP_SLOP) return;
        drag.moved = true;
        selection = [];
      }
      // Only the grabbed atom follows the pointer; bonded neighbours follow through the springs.
      var a = atomById(drag.id);
      a.x = clampX(p.x + drag.offX);
      a.y = clampY(p.y + drag.offY);
      var candidate = L.snapCandidate(state, drag.id, ATOM_R, SNAP);
      preview = candidate === null ? null : { from: drag.id, to: candidate };
      if (trashEl) trashEl.classList.toggle('active', overTrash(e));
      if (reducedMotion) settleNow(); else { render(); kick(); }
    }

    function onPointerUp(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      var d = drag;
      try { svg.releasePointerCapture(e.pointerId); } catch (err) { /* not fatal */ }
      if (trashEl) trashEl.classList.remove('active');

      if (!d.moved) {
        // Tap: select (or deselect) the atom and show its hands accounting.
        drag = null;
        selection = selection.length === 1 && selection[0] === d.id ? [] : [d.id];
        render();
        return;
      }
      var snap = preview;
      preview = null;
      var deleted = e.type === 'pointerup' && overTrash(e);
      drag = null;                       // unpin before the final settle
      remember(d.before);                // the whole gesture is one undo step
      if (deleted) {
        L.removeAtom(state, d.id);
      } else if (e.type === 'pointerup' && snap) {
        L.setBond(state, snap.from, snap.to, 1);
      }
      commit();
      kick();                            // springs pull the new partner to the rest length
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', onPointerUp);
    svg.addEventListener('pointercancel', onPointerUp);

    if (undoBtn) undoBtn.addEventListener('click', undo);
    if (clearBtn) clearBtn.addEventListener('click', clearAll);

    // ---- keyboard fallback (SPEC section 10) ----------------------------------
    // Tab to an atom, Enter selects it (two at most), B bonds the two or cycles their bond order,
    // Delete removes, Escape clears the selection.
    function focusedAtomId() {
      var node = root.document.activeElement;
      var atom = node && node.closest ? node.closest('[data-atom]') : null;
      return atom && stage.contains(atom) ? Number(atom.getAttribute('data-atom')) : null;
    }

    function toggleSelection(id) {
      var at = selection.indexOf(id);
      if (at !== -1) selection.splice(at, 1);
      else { selection.push(id); if (selection.length > 2) selection.shift(); }
      render();
    }

    function bondSelected() {
      if (selection.length !== 2) return;
      var a = selection[0], b = selection[1];
      if (L.bondOrder(state, a, b) > 0) { cycleBond(a, b); return; }
      if (!L.canBond(state, a, b, 1)) return;
      remember();
      L.setBond(state, a, b, 1);
      commit();
      kick();
    }

    root.document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var focused = focusedAtomId();
      if ((e.key === 'Delete' || e.key === 'Backspace') && (selection.length || focused !== null)) {
        e.preventDefault();
        var ids = selection.length ? selection.slice() : [focused];
        remember();
        ids.forEach(function (id) { L.removeAtom(state, id); });
        selection = [];
        commit();
      } else if (e.key === 'Enter' && focused !== null) {
        e.preventDefault();
        toggleSelection(focused);
      } else if ((e.key === 'b' || e.key === 'B') && selection.length === 2) {
        e.preventDefault();
        bondSelected();
      } else if (e.key === 'Escape' && selection.length) {
        selection = [];
        render();
      }
    });

    if (root.ResizeObserver) new root.ResizeObserver(resize).observe(stage);
    else root.addEventListener('resize', resize);
    resize();
    commit();

    return {
      addAtomAt: addAtomAt,
      addAtomFree: addAtomFree,
      undo: undo,
      clearAll: clearAll,
      getState: function () { return state; },
      render: render
    };
  }

  root.CFCanvas = { create: create, ATOM_R: ATOM_R, REST: REST, SNAP: SNAP };
}(typeof self !== 'undefined' ? self : this));
