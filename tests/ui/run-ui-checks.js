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
