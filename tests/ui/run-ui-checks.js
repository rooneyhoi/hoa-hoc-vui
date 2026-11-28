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
  await page.waitForTimeout(250); // let the snap animation finish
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

check('UT-4', 'tap an atom: popover shows its hands accounting while hands are free', async (browser) => {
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
