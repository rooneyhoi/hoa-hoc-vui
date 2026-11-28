'use strict';
/* UI checks (SPEC section 11, marked with a star), run through a real browser via file://.
 *
 * Dev-only: needs playwright-core and an installed Edge or Chrome. Neither is part of the app;
 * install playwright-core outside the repo and point to it:
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node tests/ui/run-ui-checks.js
 * Prints PASS / FAIL per check and exits with 1 if any check failed.
 */
const path = require('path');
const { pathToFileURL } = require('url');
const assert = require('node:assert/strict');

const pw = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const INDEX = pathToFileURL(path.resolve(__dirname, '../../index.html')).href;

async function launch() {
  for (const channel of ['msedge', 'chrome']) {
    try { return await pw.chromium.launch({ channel }); } catch (e) { /* try next */ }
  }
  throw new Error('No Edge or Chrome found for Playwright');
}

// Open a fresh page that records console errors and every non-file request.
async function openPage(browser, opts = {}) {
  const context = await browser.newContext({ viewport: opts.viewport || { width: 1100, height: 760 }, ...opts.context });
  if (opts.init) await context.addInitScript(opts.init);
  const page = await context.newPage();
  page.problems = [];
  page.requests = [];
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push('console: ' + m.text()); });
  page.on('pageerror', (e) => page.problems.push('pageerror: ' + e.message));
  page.on('request', (r) => page.requests.push(r.url()));
  await page.goto(INDEX);
  return page;
}

async function atomCenters(page) {
  return page.$$eval('g.atom', (nodes) => nodes.map((n) => {
    const r = n.querySelector('.atom-body').getBoundingClientRect();
    return { id: Number(n.getAttribute('data-atom')), sym: n.getAttribute('data-sym'), x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }));
}

async function dragTo(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 6 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(700); // let the springs settle
}

const formulaText = (page) => page.$eval('#formula', (n) => n.textContent);
const handsText = (page) => page.$eval('#hands-count', (n) => n.textContent);

const checks = [];
const check = (id, title, fn) => checks.push({ id, title, fn });

check('UT-1', 'index.html opens via file://: no console errors, no network requests', async (browser) => {
  const page = await openPage(browser);
  await page.waitForSelector('.shelf-atom');
  assert.deepEqual(page.problems, []);
  const external = page.requests.filter((u) => !u.startsWith('file:') && !u.startsWith('data:'));
  assert.deepEqual(external, []);
  assert.equal(await page.$$eval('.shelf-atom', (n) => n.length), 9);
});

check('UT-2', 'add C, O, O, connect, double-bond both: formula bar shows CO₂', async (browser) => {
  const page = await openPage(browser);
  for (const sym of ['C', 'O', 'O']) await page.click(`.shelf-atom[data-sym="${sym}"]`);
  assert.equal((await atomCenters(page)).length, 3);
  assert.equal(await handsText(page), '8');

  let atoms = await atomCenters(page);
  const c = atoms.find((a) => a.sym === 'C');
  const [o1, o2] = atoms.filter((a) => a.sym === 'O');
  await dragTo(page, o1, { x: c.x + 70, y: c.y });
  atoms = await atomCenters(page);
  const c2 = atoms.find((a) => a.sym === 'C');
  const o2b = atoms.filter((a) => a.sym === 'O').find((a) => a.id === o2.id);
  await dragTo(page, o2b, { x: c2.x - 70, y: c2.y });

  assert.equal(await page.$$eval('.badge', (n) => n.length), 2, 'two bonds created by auto-bond');
  assert.equal(await handsText(page), '4', 'C=4-2, each O=2-1 -> 2+1+1');
  await page.click('.badge >> nth=0');
  await page.click('.badge >> nth=1');
  assert.equal(await handsText(page), '0');
  assert.equal(await formulaText(page), 'CO₂');
  assert.equal(await page.$eval('#formula', (n) => n.classList.contains('muted')), false, 'closed: full strength');
  const cFinal = (await atomCenters(page)).find((a) => a.sym === 'C');
  await page.mouse.click(cFinal.x, cFinal.y);
  assert.equal(await page.$eval('#inspector', (n) => n.textContent), 'C has 4 hands: 2 + 2 = 4');
  if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, 'm1-co2.png') });
  assert.deepEqual(page.problems, []);
});

check('UT-4a', 'tap an atom: popover shows its hands accounting while hands are free', async (browser) => {
  const page = await openPage(browser);
  for (const sym of ['C', 'O']) await page.click(`.shelf-atom[data-sym="${sym}"]`);
  let [a, b] = await atomCenters(page);
  const c = a.sym === 'C' ? a : b, o = a.sym === 'O' ? a : b;
  await dragTo(page, o, { x: c.x + 70, y: c.y });
  const atoms = await atomCenters(page);
  const oNow = atoms.find((x) => x.sym === 'O');
  await page.mouse.click(oNow.x, oNow.y);
  assert.equal(await page.$eval('#inspector', (n) => n.textContent), 'O has 2 hands: 1 + ? = 2 (1 free)');
  const cNow = atoms.find((x) => x.sym === 'C');
  await page.click('.badge >> nth=0');
  await page.mouse.click(cNow.x, cNow.y);
  assert.equal(await page.$eval('#inspector', (n) => n.textContent), 'C has 4 hands: 2 + ? = 4 (2 free)');
});

// Helpers for building molecules through the UI (atoms get ids 1, 2, 3... in creation order).
async function addAtoms(page, symbols) {
  for (const sym of symbols) await page.click(`.shelf-atom[data-sym="${sym}"]`);
}
const atomById = async (page, id) => (await atomCenters(page)).find((a) => a.id === id);
// Drag atom `id` to a point offset from the current position of atom `anchorId`.
async function dragNear(page, id, anchorId, dx, dy) {
  const a = await atomById(page, id), t = await atomById(page, anchorId);
  await dragTo(page, a, { x: t.x + dx, y: t.y + dy });
}
const badgeText = (page, key) => page.$eval(`.badge[data-badge="${key}"] .badge-text`, (n) => n.textContent);
const badgeCount = (page) => page.$$eval('.badge', (n) => n.length);

check('UT-3', 'tap bond cycles 1-2-3-removed, skipping impossible orders (FR-B3)', async (browser) => {
  const page = await openPage(browser);
  await addAtoms(page, ['N', 'N']);
  await dragNear(page, 2, 1, 70, 0);
  assert.equal(await badgeText(page, '1-2'), '1');
  await page.click('.badge[data-badge="1-2"]'); assert.equal(await badgeText(page, '1-2'), '2');
  await page.click('.badge[data-badge="1-2"]'); assert.equal(await badgeText(page, '1-2'), '3');
  assert.equal(await handsText(page), '0', 'N≡N: both atoms full');
  await page.click('.badge[data-badge="1-2"]');
  assert.equal(await badgeCount(page), 0, 'third tap removes the bond');
  assert.equal(await handsText(page), '6');

  // O-H: H has one hand, so 2 is impossible and the next step after 1 is "removed".
  const page2 = await openPage(browser);
  await addAtoms(page2, ['O', 'H']);
  await dragNear(page2, 2, 1, 70, 0);
  assert.equal(await badgeCount(page2), 1);
  await page2.click('.badge >> nth=0');
  assert.equal(await badgeCount(page2), 0, 'order 2 skipped');
  assert.deepEqual(page.problems.concat(page2.problems), []);
});

check('UT-4', 'CaCO3 built through the UI (ring included): closed, formula CaCO3, C shows 2 + 1 + 1 = 4', async (browser) => {
  const page = await openPage(browser, { viewport: { width: 1100, height: 800 } });
  // Atoms are added one at a time, like a child would: auto-bond picks the nearest legal partner,
  // so adding everything first would let a neighbour spawned nearby steal the bond.
  const [C, O1, O2, O3, CA] = [1, 2, 3, 4, 5];              // ids follow creation order
  await addAtoms(page, ['C', 'O']);
  await dragNear(page, O1, C, 70, 0);
  await page.click(`.badge[data-badge="${C}-${O1}"]`);      // C=O1
  assert.equal(await badgeText(page, `${C}-${O1}`), '2');
  await addAtoms(page, ['O']);
  await dragNear(page, O2, C, -70, 0);
  await addAtoms(page, ['O']);
  await dragNear(page, O3, C, 0, 70);
  assert.equal(await badgeCount(page), 3);
  assert.equal(await handsText(page), '2', 'O2 and O3 have one free hand each');
  await addAtoms(page, ['Ca']);
  assert.equal(await handsText(page), '4');
  await dragNear(page, CA, O2, -20, 70);                    // Ca-O2
  assert.equal(await badgeCount(page), 4);
  await dragNear(page, CA, O3, -70, 0);                     // Ca-O3 closes the ring
  assert.equal(await badgeCount(page), 5, 'ring closed by dragging within the same molecule');
  assert.equal(await handsText(page), '0');
  assert.equal(await formulaText(page), 'CaCO₃');
  assert.equal(await page.$eval('#formula', (n) => n.classList.contains('muted')), false);
  const c = await atomById(page, C);
  await page.mouse.click(c.x, c.y);
  assert.equal(await page.$eval('#inspector', (n) => n.textContent), 'C has 4 hands: 2 + 1 + 1 = 4');
  await shot(page, 'm3-caco3.png');
  assert.deepEqual(page.problems, []);
});

check('FR-B9', 'undo (max 20 steps), clear all with confirm, trash, Delete key', async (browser) => {
  const page = await openPage(browser, { viewport: { width: 1100, height: 800 } });
  const undoDisabled = () => page.$eval('#undo-btn', (n) => n.disabled);
  assert.equal(await undoDisabled(), true);

  await addAtoms(page, ['C', 'O']);
  await dragNear(page, 2, 1, 70, 0);
  await page.click('.badge >> nth=0');
  assert.equal(await badgeText(page, '1-2'), '2');
  await page.click('#undo-btn');                      // undo the order change
  assert.equal(await badgeText(page, '1-2'), '1');
  await page.click('#undo-btn');                      // undo the drag (bond and position)
  assert.equal(await badgeCount(page), 0);
  await page.click('#undo-btn'); await page.click('#undo-btn');
  assert.equal((await atomCenters(page)).length, 0);
  assert.equal(await undoDisabled(), true);

  // Only the last 20 actions can be undone: 22 adds -> 2 atoms remain.
  for (let i = 0; i < 22; i++) await page.click('.shelf-atom[data-sym="H"]');
  assert.equal((await atomCenters(page)).length, 22);
  for (let i = 0; i < 25 && !(await undoDisabled()); i++) await page.click('#undo-btn');
  assert.equal((await atomCenters(page)).length, 2);

  // Clear all asks first; cancel keeps everything, accept clears and is undoable.
  page.once('dialog', (d) => d.dismiss());
  await page.click('#clear-btn');
  assert.equal((await atomCenters(page)).length, 2);
  page.once('dialog', (d) => d.accept());
  await page.click('#clear-btn');
  assert.equal((await atomCenters(page)).length, 0);
  await page.click('#undo-btn');
  assert.equal((await atomCenters(page)).length, 2);

  // Trash: drag one atom onto it; the other stays.
  const a = (await atomCenters(page))[0];
  const trash = await page.$eval('#trash', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await dragTo(page, a, trash);
  assert.equal((await atomCenters(page)).length, 1);

  // Delete key removes the selected atom; undo brings it back.
  const rest = (await atomCenters(page))[0];
  await page.mouse.click(rest.x, rest.y);
  await page.keyboard.press('Delete');
  assert.equal((await atomCenters(page)).length, 0);
  await page.click('#undo-btn');
  assert.equal((await atomCenters(page)).length, 1);
  assert.deepEqual(page.problems, []);
});

check('FR-B9b', 'trash gives hands back to the partner of the deleted atom', async (browser) => {
  const page = await openPage(browser, { viewport: { width: 1100, height: 800 } });
  await addAtoms(page, ['H', 'O', 'H']);
  await dragNear(page, 2, 1, 70, 0);
  await dragNear(page, 3, 2, 70, 0);
  assert.equal(await handsText(page), '0');
  const h = await atomById(page, 3);
  const trash = await page.$eval('#trash', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await dragTo(page, h, trash);
  assert.equal(await handsText(page), '1', 'O has one free hand again');
  assert.equal(await formulaText(page), 'HO');
});

check('FR-B11', 'physics: dragging an atom takes its molecule along; layout settles at the rest length', async (browser) => {
  const page = await openPage(browser, { viewport: { width: 1100, height: 800 } });
  await addAtoms(page, ['H', 'O', 'H']);
  await dragNear(page, 2, 1, 70, 0);
  await dragNear(page, 3, 2, 70, 0);
  const before = await atomCenters(page);
  const o0 = before.find((a) => a.id === 2);
  const h = before.find((a) => a.id === 1);
  await dragTo(page, h, { x: h.x - 250, y: h.y - 150 });
  const after = await atomCenters(page);
  const o1 = after.find((a) => a.id === 2);
  assert.ok(Math.hypot(o1.x - o0.x, o1.y - o0.y) > 120, 'the oxygen followed the dragged hydrogen');
  const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const [a1, a2, a3] = [1, 2, 3].map((id) => after.find((a) => a.id === id));
  assert.ok(Math.abs(d(a1, a2) - 100) < 3 && Math.abs(d(a2, a3) - 100) < 3, 'bonds settled at the rest length');
  assert.equal(await handsText(page), '0', 'dragging never changes the chemistry');
});

// Add two atoms (ids n, n+1) and drag the second next to the first so that they auto-bond.
async function bondPair(page, firstId, symA, symB, orderTaps = 0) {
  await addAtoms(page, [symA, symB]);
  await dragNear(page, firstId + 1, firstId, 70, 0);
  for (let i = 0; i < orderTaps; i++) await page.click(`.badge[data-badge="${firstId}-${firstId + 1}"]`);
}
const labelTexts = (page) => page.$$eval('.group-label', (n) => n.map((x) => x.textContent));
const BIG = { viewport: { width: 1100, height: 820 } };

check('FR-B8', 'group states: open count, closed known (name + fact + glow), closed unknown, separate pieces', async (browser) => {
  const page = await openPage(browser, BIG);
  await addAtoms(page, ['H']);
  assert.deepEqual(await labelTexts(page), ['1 hand still free']);

  // H-O-H: water.
  await addAtoms(page, ['O']);
  await dragNear(page, 2, 1, 70, 0);
  assert.deepEqual(await labelTexts(page), ['2 hands still free'.replace('2', '1').replace('hands', 'hand')], 'H-O still has one free hand');
  await addAtoms(page, ['H']);
  await dragNear(page, 3, 2, 70, 0);
  const [water] = await labelTexts(page);
  assert.match(water, /^✓ water/);
  assert.match(water, /Most of Earth's surface/);
  assert.equal(await page.$$eval('g.atom.known', (n) => n.length), 3, 'soft green glow on the closed known group');
  assert.equal(await page.$eval('.group-label', (n) => n.classList.contains('known')), true);
  assert.equal(await page.$eval('#note', (n) => n.hidden), true, 'one group: no separate-pieces note');
  await shot(page, 'm4-water.png');

  // Na-Na: every hand holds a hand, but it is not in the library.
  await bondPair(page, 4, 'Na', 'Na');
  const texts = await labelTexts(page);
  assert.equal(texts.length, 2);
  const unknown = texts.find((t) => t.includes('does this substance really exist'));
  assert.ok(unknown, 'closed but unknown shows the honest message');
  assert.ok(!unknown.includes('O–O'), 'no O-O hint without an O-O bond');
  assert.ok(unknown.startsWith('✓'), 'check icon on every closed group, colour is never the only signal');
  // Two closed groups with different formulas (H2O and Na2), even if one is unknown: separate pieces.
  assert.equal(await page.$eval('#note', (n) => n.hidden), false);
  assert.equal(await page.$eval('#note', (n) => n.textContent), 'Separate pieces, not one substance.');
  assert.deepEqual(page.problems, []);
});

check('FR-B8b', 'separate pieces note only for different substances; identical groups collapse to 2 H2', async (browser) => {
  const page = await openPage(browser, BIG);
  await bondPair(page, 1, 'H', 'H');
  await bondPair(page, 3, 'H', 'H');
  assert.equal(await formulaText(page), '2 H₂');
  assert.equal(await page.$eval('#note', (n) => n.hidden), true, 'two identical groups: no note');
  await bondPair(page, 5, 'Cl', 'Cl');
  // R7 orders groups by x, so either order is right; what matters is the merge and the plus.
  assert.ok(['2 H₂ + Cl₂', 'Cl₂ + 2 H₂'].includes(await formulaText(page)), await formulaText(page));
  assert.equal(await page.$eval('#note', (n) => n.textContent), 'Separate pieces, not one substance.');
  assert.equal(await page.$eval('#note', (n) => n.hidden), false);
});

check('FR-B12/B13', 'CO shows the model-limit card; a CO3 built with O-O shows the hint', async (browser) => {
  const co = await openPage(browser, BIG);
  await bondPair(co, 1, 'C', 'O', 1);                      // C=O
  const [coText] = await labelTexts(co);
  assert.match(coText, /2 hands still free/);
  assert.match(coText, /Carbon monoxide \(CO\) is a real, poisonous gas/);
  assert.equal(await co.$eval('.group-label', (n) => n.classList.contains('card')), true);

  const page = await openPage(browser, BIG);
  await addAtoms(page, ['C', 'O']);
  await dragNear(page, 2, 1, 70, 0);
  await page.click('.badge[data-badge="1-2"]');            // C=O1
  await addAtoms(page, ['O']);
  await dragNear(page, 3, 1, -70, 0);                      // C-O2
  await addAtoms(page, ['O']);
  await dragNear(page, 4, 1, 0, 70);                       // C-O3
  assert.equal(await handsText(page), '2');
  assert.match((await labelTexts(page))[0], /2 hands still free/);
  assert.ok(!(await labelTexts(page))[0].includes('Carbon monoxide'), 'card only for formula CO');
  await dragNear(page, 4, 3, 0, 70);                       // O3 next to O2: O-O closes the ring
  assert.equal(await handsText(page), '0');
  assert.equal(await formulaText(page), 'CO₃');
  const [text] = await labelTexts(page);
  assert.match(text, /does this substance really exist/);
  assert.match(text, /Here one O holds hands with another O/);
  assert.equal(await page.$eval('.group-label', (n) => n.classList.contains('unknown')), true);
  await shot(page, 'm4-co3.png');
  assert.deepEqual(page.problems, []);
});

check('FR-B10', 'collection: 14 slots, formula hidden until found, hint, persists after reload', async (browser) => {
  const page = await openPage(browser, BIG);
  assert.equal(await page.$$eval('.slot', (n) => n.length), 14);
  assert.equal(await page.$$eval('.slot.found', (n) => n.length), 0);
  const locked = await page.$eval('.slot[data-formula="CaCO3"]', (n) => n.textContent + '|' + n.getAttribute('aria-label'));
  assert.ok(!/CaCO|CO₃/.test(locked), 'formula of an undiscovered substance is hidden: ' + locked);
  await page.click('.slot[data-formula="CaCO3"]');
  assert.equal(await page.$eval('#collection-hint', (n) => n.textContent), 'Uses: Ca, C, O');
  await page.click('.slot[data-formula="H2O"]');
  assert.equal(await page.$eval('#collection-hint', (n) => n.textContent), 'Uses: H, O');

  await addAtoms(page, ['H', 'O', 'H']);
  await dragNear(page, 2, 1, 70, 0);
  await dragNear(page, 3, 2, 70, 0);
  assert.equal(await page.$eval('.slot[data-formula="H2O"] .slot-main', (n) => n.textContent), 'H₂O');
  assert.equal(await page.$eval('.slot[data-formula="H2O"]', (n) => n.classList.contains('found')), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('cf.collection')), '["H2O"]');
  // The H2O slot was the open one: now that it is found, its hint turns into the fun fact.
  assert.match(await page.$eval('#collection-hint', (n) => n.textContent), /Most of Earth's surface/, 'a found slot shows its fun fact');
  await page.click('.slot[data-formula="H2O"]');
  assert.equal(await page.$eval('#collection-hint', (n) => n.hidden), true, 'tapping the open slot closes the hint');
  await page.click('.slot[data-formula="H2O"]');
  await shot(page, 'm4-collection.png');

  await page.reload();
  assert.equal(await page.$$eval('.slot.found', (n) => n.length), 1, 'found substance persists');
  assert.equal(await page.$eval('.slot[data-formula="H2O"]', (n) => n.classList.contains('found')), true);
  // Corrupt stored data must not break the app.
  await page.evaluate(() => localStorage.setItem('cf.collection', '{not json'));
  await page.reload();
  assert.equal(await page.$$eval('.slot', (n) => n.length), 14);
  assert.deepEqual(page.problems, []);
});

check('UT-7', 'localStorage disabled: app still works, collection just does not persist', async (browser) => {
  const page = await openPage(browser, {
    ...BIG,
    init: () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage blocked'); } })
  });
  await page.waitForSelector('.shelf-atom');
  await page.click('.lang-btn[data-lang="de"]');           // language switch must not throw either
  assert.equal(await page.$eval('.hands-counter span', (n) => n.textContent), 'Freie Hände');
  await addAtoms(page, ['H', 'O', 'H']);
  await dragNear(page, 2, 1, 70, 0);
  await dragNear(page, 3, 2, 70, 0);
  assert.equal(await page.$eval('.slot[data-formula="H2O"]', (n) => n.classList.contains('found')), true, 'works within the session');
  await page.reload();
  assert.equal(await page.$$eval('.slot.found', (n) => n.length), 0, 'nothing persisted');
  assert.equal(await page.$eval('.hands-counter span', (n) => n.textContent), 'Free hands', 'language fell back to default');
  assert.deepEqual(page.problems, []);
});

check('UT-8', 'prefers-reduced-motion: no pulsing, springs settle immediately', async (browser) => {
  const reduced = await openPage(browser, { ...BIG, context: { reducedMotion: 'reduce' } });
  await addAtoms(reduced, ['H', 'O']);
  assert.equal(await reduced.$eval('.nub.free', (n) => getComputedStyle(n).animationName), 'none');
  const normal = await openPage(browser, BIG);
  await addAtoms(normal, ['H', 'O']);
  assert.equal(await normal.$eval('.nub.free', (n) => getComputedStyle(n).animationName), 'pulse');

  // Reduced motion: right after releasing the drag the bond is already at the rest length.
  const a = await atomById(reduced, 1), b = await atomById(reduced, 2);
  await reduced.mouse.move(b.x, b.y);
  await reduced.mouse.down();
  await reduced.mouse.move(a.x + 70, a.y, { steps: 8 });
  await reduced.mouse.up();
  const [h, o] = [await atomById(reduced, 1), await atomById(reduced, 2)];
  assert.ok(Math.abs(Math.hypot(h.x - o.x, h.y - o.y) - 100) < 3, 'settled with no animation');
  assert.equal(await badgeCount(reduced), 1);
  // Free hands are still distinguishable without animation (static dashed ring, SPEC section 7).
  assert.equal(await reduced.$eval('.nub.free', (n) => getComputedStyle(n).strokeDasharray !== 'none'), true);
});

check('FR-A5/A6', 'hands-per-column row and column highlight', async (browser) => {
  const page = await openPage(browser, TALL);
  const visible = () => page.$$eval('.hands-cell', (n) => n.filter((c) => getComputedStyle(c).display !== 'none').length);
  assert.equal(await visible(), 0, 'off by default');
  await page.click('#hands-toggle');
  assert.equal(await page.$eval('#hands-toggle', (n) => n.getAttribute('aria-pressed')), 'true');
  assert.equal(await visible(), 8, 'groups 1, 2, 13-18; transition metals show nothing');
  const values = await page.$$eval('.hands-cell', (n) => Object.fromEntries(n.map((c) => [c.dataset.group, c.textContent])));
  assert.deepEqual(values, { 1: '1', 2: '2', 13: '3', 14: '4', 15: '3', 16: '2', 17: '1', 18: '0' });

  const hl = () => page.$$eval('.tile.col-hl', (n) => n.map((t) => t.dataset.sym).join(','));
  await page.hover('.tile[data-sym="Na"]');
  assert.equal(await hl(), 'H,Li,Na,K,Rb,Cs,Fr');
  assert.equal(await page.$eval('#column-caption', (n) => n.textContent), 'Same column, same number of hands');
  await page.mouse.move(5, 500);
  assert.equal(await hl(), '', 'hover highlight goes away');
  await page.hover('.tile[data-sym="Fe"]');
  assert.equal(await page.$eval('#column-caption', (n) => n.textContent), '', 'no sentence for columns without a number');

  // Tap pins the column (touch has no hover); tapping the same tile again unpins.
  await page.click('.tile[data-sym="Cl"]');
  await page.mouse.move(5, 500);
  assert.equal(await hl(), 'F,Cl,Br,I,At,Ts');
  assert.equal(await page.$eval('.hands-cell.col-hl', (n) => n.textContent), '1');
  await page.click('.tile[data-sym="Cl"]');
  await page.mouse.move(5, 500);
  assert.equal(await hl(), '');
  await page.click('#hands-toggle');
  assert.equal(await visible(), 0);
  await shot(page, 'm4-hands.png');
});

check('NFR-keys', 'keyboard fallback (SPEC section 10, P1): Tab to atoms, Enter selects, B bonds and cycles, Delete removes', async (browser) => {
  const page = await openPage(browser, BIG);
  await addAtoms(page, ['C', 'O']);
  assert.equal(await page.$$eval('g.atom[tabindex="0"]', (n) => n.length), 2);
  // Real Tab navigation: from the last control before the canvas, Tab reaches the first atom.
  await page.focus('#table-toggle');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.atom), '1');
  await page.keyboard.press('Enter');
  assert.equal(await page.$eval('g.atom[data-atom="1"]', (n) => n.classList.contains('selected')), true);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.atom), '2');
  await page.keyboard.press('Enter');
  await page.keyboard.press('b');
  assert.equal(await badgeText(page, '1-2'), '1');
  await page.keyboard.press('b');
  assert.equal(await badgeText(page, '1-2'), '2', 'B again cycles the order like FR-B3');
  assert.equal(await handsText(page), '2');
  await page.keyboard.press('Escape');
  assert.equal(await page.$$eval('g.atom.selected', (n) => n.length), 0);
  // Select again, then Delete removes the selected atoms.
  await page.focus('g.atom[data-atom="1"]'); await page.keyboard.press('Enter');
  await page.keyboard.press('Delete');
  assert.equal((await atomCenters(page)).length, 1, 'selected atom deleted, partner stays');
  assert.equal(await badgeCount(page), 0);
  assert.deepEqual(page.problems, []);
});

check('FR-L3', 'footer sentence is translated', async (browser) => {
  const page = await openPage(browser, BIG);
  assert.equal(await page.$eval('.footer', (n) => n.textContent), 'This model is simplified. Higher grades will add more.');
  await page.click('.lang-btn[data-lang="vi"]');
  assert.equal(await page.$eval('.footer', (n) => n.textContent), 'Mô hình này đã được đơn giản hóa. Các lớp trên sẽ học thêm.');
});

check('UT-6e', 'touch (EMULATED in Chromium, not iPad Safari): tap shelf, drag to snap, tap badge, no scroll or zoom', async (browser) => {
  const page = await openPage(browser, { context: { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const touchDrag = async (from, to) => {
    await touch('touchStart', from.x, from.y);
    for (let i = 1; i <= 10; i++) await touch('touchMove', from.x + ((to.x - from.x) * i) / 10, from.y + ((to.y - from.y) * i) / 10);
    await touch('touchEnd');
    await page.waitForTimeout(700);
  };
  await page.touchscreen.tap(...Object.values(await page.$eval('.shelf-atom[data-sym="C"]', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })));
  await page.touchscreen.tap(...Object.values(await page.$eval('.shelf-atom[data-sym="O"]', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })));
  assert.equal((await atomCenters(page)).length, 2);
  const c = await atomById(page, 1), o = await atomById(page, 2);
  await touchDrag(o, { x: c.x + 70, y: c.y });
  assert.equal(await badgeCount(page), 1, 'touch drag snapped and bonded');
  const b = await page.$eval('.badge', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.touchscreen.tap(b.x, b.y);
  assert.equal(await badgeText(page, '1-2'), '2', 'tap on the badge cycled the order');
  assert.equal(await page.$eval('#canvas', (n) => getComputedStyle(n).touchAction), 'none');
  assert.deepEqual(await page.evaluate(() => [window.scrollY, window.visualViewport.scale]), [0, 1], 'page neither scrolled nor zoomed');
  assert.deepEqual(page.problems, []);
});

check('NFR-touch', 'all interactive targets are at least 44 x 44 px', async (browser) => {
  const page = await openPage(browser, TALL);
  await page.click('.tile[data-sym="O"]');          // opens the info panel so its controls exist
  await addAtoms(page, ['H', 'O']);
  await dragNear(page, 2, 1, 70, 0);
  const small = await page.$$eval(
    '.shelf-atom, .lang-btn, .table-toggle, .ctl-btn, .tile[data-sym], .slot, .info-add, .info-close, .badge-hit',
    (nodes) => nodes.map((n) => { const r = n.getBoundingClientRect(); return { cls: n.getAttribute('class'), w: r.width, h: r.height }; })
      .filter((x) => x.w < 43.5 || x.h < 43.5)
  );
  assert.deepEqual(small, [], 'targets below 44 px');
});

check('NFR-perf', 'first paint < 1 s; canvas >= 50 fps while dragging with 30 atoms (headless Chromium, informational)', async (browser) => {
  const page = await openPage(browser, { viewport: { width: 1180, height: 820 } });
  // Headless Chromium may not report first-contentful-paint; the app renders synchronously at
  // DOMContentLoaded, so that is used as the fallback measure.
  const timing = await page.evaluate(() => {
    const fcp = performance.getEntriesByType('paint').find((e) => e.name === 'first-contentful-paint');
    const nav = performance.getEntriesByType('navigation')[0];
    return { fcp: fcp ? fcp.startTime : null, dcl: nav.domContentLoadedEventEnd };
  });
  console.log(`      first contentful paint: ${timing.fcp === null ? 'not reported' : Math.round(timing.fcp) + ' ms'}; DOMContentLoaded: ${Math.round(timing.dcl)} ms`);
  assert.ok((timing.fcp === null ? timing.dcl : timing.fcp) < 1000, 'first paint over 1 s');
  const syms = ['H', 'O', 'C', 'N', 'Na', 'Cl'];
  for (let i = 0; i < 30; i++) await page.click(`.shelf-atom[data-sym="${syms[i % syms.length]}"]`);
  assert.equal((await atomCenters(page)).length, 30);
  await page.evaluate(() => { window.__frames = 0; (function loop() { window.__frames++; requestAnimationFrame(loop); })(); });
  const a = (await atomCenters(page))[0];
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  const t0 = Date.now();
  let i = 0;
  while (Date.now() - t0 < 2000) {
    i++;
    await page.mouse.move(a.x + 120 * Math.cos(i / 6), a.y + 120 * Math.sin(i / 6));
  }
  const frames = await page.evaluate(() => window.__frames);
  await page.mouse.up();
  const fps = frames / ((Date.now() - t0) / 1000);
  console.log(`      frames per second during drag with 30 atoms: ${fps.toFixed(0)}`);
  assert.ok(fps >= 50, `${fps.toFixed(1)} fps`);
});

const TALL = { viewport: { width: 1200, height: 1000 } };   // tall enough for the table to start open
const shot = async (page, name) => {
  if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, name) });
};

check('FR-A1', 'table: 118 tiles on a 18-column grid with both detached rows', async (browser) => {
  const page = await openPage(browser, TALL);
  assert.equal(await page.$$eval('.tile[data-sym]', (n) => n.length), 118);
  assert.equal(await page.$$eval('.tile.playable', (n) => n.length), 9);
  const pos = await page.$$eval('.tile[data-sym]', (nodes) => Object.fromEntries(nodes.map((n) => {
    const r = n.getBoundingClientRect();
    return [n.dataset.sym, [Math.round(r.x), Math.round(r.y)]];
  })));
  assert.equal(pos.He[0] > pos.H[0] + 600, true, 'He is far to the right of H');
  assert.equal(pos.Li[1] > pos.H[1], true, 'Li is below H');
  assert.equal(pos.La[1] > pos.Ra[1], true, 'lanthanides are below the main table');
  assert.equal(pos.Ac[1] > pos.La[1], true, 'actinides are below lanthanides');
  assert.deepEqual(page.problems, []);
  await shot(page, 'm2-table.png');
});

check('FR-A2', 'tap tile opens info panel; labels in plain words; approx mass in parentheses', async (browser) => {
  const page = await openPage(browser, TALL);
  await page.click('.tile[data-sym="Fe"]');
  const text = await page.$eval('#info', (n) => n.textContent);
  assert.match(text, /Number of protons26/);
  assert.match(text, /Weight55\.845/);
  assert.match(text, /Transition metal/);
  assert.match(text, /iron/);
  assert.match(text, /Eisen/);
  assert.match(text, /sắt/);
  assert.equal(await page.$$eval('g.atom', (n) => n.length), 0, 'tapping a tile never adds an atom');
  await page.click('.tile[data-sym="Hs"]');
  assert.match(await page.$eval('#info', (n) => n.textContent), /\(277\)/);
  await page.click('.tile[data-sym="La"]');
  assert.match(await page.$eval('#info', (n) => n.textContent), /Group—/);
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('#info', (n) => n.hidden), true);
});

check('FR-A3/A4', 'playable tile: info has hands + fact + Add button; drag from tile creates atom at the drop point', async (browser) => {
  const page = await openPage(browser, TALL);
  await page.click('.tile[data-sym="O"]');
  const text = await page.$eval('#info', (n) => n.textContent);
  assert.match(text, /Usually 2 hands/);
  assert.match(text, /We need oxygen to breathe/);
  await page.click('#info .info-add');
  assert.equal(await page.$$eval('g.atom', (n) => n.length), 1);
  assert.equal(await page.$eval('#info', (n) => n.hidden), true);

  const tile = await page.$eval('.tile[data-sym="C"]', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const stage = await page.$eval('#stage', (n) => { const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const drop = { x: stage.x + stage.w * 0.8, y: stage.y + stage.h * 0.7 };
  await dragTo(page, tile, drop);
  const atoms = await atomCenters(page);
  const c = atoms.find((a) => a.sym === 'C');
  assert.ok(c, 'C was created');
  assert.ok(Math.hypot(c.x - drop.x, c.y - drop.y) < 3, 'created where it was dropped');
  assert.equal(await page.$eval('#info', (n) => n.hidden), true, 'a drag does not open the info panel');

  // A non-playable tile cannot be dragged onto the canvas.
  const fe = await page.$eval('.tile[data-sym="Fe"]', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await dragTo(page, fe, { x: stage.x + 200, y: stage.y + 200 });
  assert.equal((await atomCenters(page)).length, 2);

  // Dropping outside the canvas creates nothing.
  await dragTo(page, tile, { x: 20, y: 20 });
  assert.equal((await atomCenters(page)).length, 2);
  assert.deepEqual(page.problems, []);
});

check('UT-5', 'language EN -> DE -> VI changes all text, diacritics correct, choice persists after reload', async (browser) => {
  const page = await openPage(browser, { ...TALL, context: { locale: 'en-US' } });
  const hands = () => page.$eval('.hands-counter span', (n) => n.textContent);
  const htmlLang = () => page.$eval('html', (n) => n.lang);
  assert.equal(await hands(), 'Free hands');
  assert.equal(await htmlLang(), 'en');

  await page.click('.lang-btn[data-lang="de"]');
  assert.equal(await hands(), 'Freie Hände');
  assert.equal(await htmlLang(), 'de');
  assert.equal(await page.$eval('.shelf-title', (n) => n.textContent), 'Atome');
  assert.equal(await page.$eval('#table-toggle', (n) => n.textContent), 'Tabelle ausblenden');
  assert.equal(await page.$eval('#canvas-hint', (n) => n.textContent), 'Tippe auf ein Atom im Regal, um es hier hinzulegen');

  await page.click('.lang-btn[data-lang="vi"]');
  assert.equal(await hands(), 'Số tay còn trống');
  assert.equal(await htmlLang(), 'vi');
  assert.equal(await page.$eval('#formula', (n) => n.textContent), 'Đặt nguyên tử lên bàn rồi cho chúng nắm tay nhau');
  await page.click('.tile[data-sym="Ca"]');
  const info = await page.$eval('#info', (n) => n.textContent);
  assert.match(info, /Số proton20/);
  assert.match(info, /Thường có 2 tay/);
  assert.match(info, /Canxi giúp xây dựng xương/);
  assert.equal(await page.$eval('.lang-btn[data-lang="vi"]', (n) => n.getAttribute('aria-pressed')), 'true');
  await shot(page, 'm2-vi.png');

  // The inspector and aria labels follow the language too.
  await page.click('#info .info-add');
  const atom = (await atomCenters(page))[0];
  await page.mouse.click(atom.x, atom.y);
  assert.equal(await page.$eval('#inspector', (n) => n.textContent), 'Ca có 2 tay: ? = 2 (còn 2 tay trống)');

  await page.reload();
  assert.equal(await hands(), 'Số tay còn trống', 'language persists after reload');
  assert.equal(await htmlLang(), 'vi');
  assert.deepEqual(page.problems, []);
});

check('FR-L1', 'default language follows navigator.language (de) and falls back to English', async (browser) => {
  const de = await openPage(browser, { ...TALL, context: { locale: 'de-DE' } });
  assert.equal(await de.$eval('.hands-counter span', (n) => n.textContent), 'Freie Hände');
  const fr = await openPage(browser, { ...TALL, context: { locale: 'fr-FR' } });
  assert.equal(await fr.$eval('.hands-counter span', (n) => n.textContent), 'Free hands');
});

(async () => {
  const only = process.argv.slice(2);
  const browser = await launch();
  let failed = 0;
  for (const c of checks) {
    if (only.length && !only.includes(c.id)) continue;
    try {
      await c.fn(browser);
      console.log(`PASS  ${c.id}  ${c.title}`);
    } catch (e) {
      failed++;
      console.log(`FAIL  ${c.id}  ${c.title}\n      ${String(e.message).split('\n').join('\n      ')}`);
    }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
