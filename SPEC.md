# Chemie Funny: Specification (Spec-Driven Development)

Version: 0.4 (implemented M0-M5; see "Changelog" at the end)
Owner: Binh
Primary user: an 11-year-old child (lives in Hamburg, speaks Vietnamese, German, English)
Secondary user: the parent sitting next to the child

---

## 1. Purpose

A tiny, offline, single-page website that lets a child **discover why chemical formulas look the way they do** (CO₂ not CO₃, CaCO₃ not Ca₃CO) by playing with atoms.

The seed question from the child: *"Why is it CO₂ and not CO₃?"*

The site has exactly **two parts**:

- **Part A: Periodic table.** The "ingredient shelf". Browse all 118 elements, see names in EN/DE/VI, and drag a small set of playable atoms out of it.
- **Part B: Canvas.** The "experiment table". Drop atoms, connect them "hand to hand", and see the chemical formula appear underneath, computed live from what the child built.

## 2. Principles (use these to settle any ambiguity)

1. **One question, one way to play.** Everything on screen serves "why this formula?".
2. **The formula is a result, not a question.** It is derived from the picture. Never shown as an exercise to solve.
3. **No scores, no losing.** The child discovers mistakes visually (free hands pulse). No red X, no points, no timers.
4. **Very little text.** Short labels, icons, colors. Text must be easy to translate to 3 languages.
5. **Honest science.** The model is simplified. The UI never claims more than it knows (see section 9).
6. **Simple to run.** Double-click `index.html` and it works. No server, no build step, no network.

## 3. Scope

### In scope (v1)

- Interactive periodic table (118 elements, 3 languages, info panel).
- Canvas with 9 playable atoms, bonds of order 1, 2, 3, live "free hands" counter, live formula.
- Library of 14 known substances with names and one fun fact each.
- "Collection" strip of discovered substances (stored in `localStorage`).
- Language switch EN / DE / VI.
- Touch support (iPad) and mouse.

### Out of scope (v1). Do not build these

- Balancing chemical equations, moles, concentrations, ions with charges, reactions animation.
- Accounts, backend, analytics, ads, sound.
- Organic chains beyond what the 9 atoms allow.
- Transition metals as playable atoms (they have multiple valences).
- Quizzes, scores, levels, timers.

(Equation balancing is the planned v2, so keep chemistry logic separate from UI so it can be extended.)

## 4. Domain model: the "hands" model

The child-friendly model of valence. Implement exactly as written.

| Rule | Statement |
|------|-----------|
| R1 | Each playable atom has a fixed **valence v** = its number of "hands". |
| R2 | A **bond** between atoms A and B has **order k ∈ {1, 2, 3}** and uses k hands from A and k hands from B. |
| R3 | An atom cannot bond to itself. Between a pair of atoms there is at most one bond object; its `order` stores the multiplicity (a double bond is one bond with order 2, never two bonds). |
| R4 | `freeHands(atom) = v − Σ order(bonds of atom)`. It must never be negative. |
| R5 | A **group** is a connected component of atoms. A group is **closed** iff it has ≥ 2 atoms and `Σ freeHands = 0`. |
| R6 | The formula of a group is its element counts, written in the display order below, with subscripts for counts > 1. |
| R7 | The canvas formula is the groups joined with " + ", ordered left to right by the x-position of each group's leftmost atom (ties: lower atom id first). Groups with the same formula string are merged at the position of the first one and shown with a count prefix: two water groups show `2 H₂O`, and `H₂O + CO₂ + H₂O` shows `2 H₂O + CO₂`. Identity is by formula string, not by structure (isomers are out of scope). Open groups are included; a lone atom is a group whose formula is its symbol (e.g. `C`). |

### 4.1 Playable atoms and valences

| Symbol | Z | Hands (v) | Suggested color (with text label always shown) |
|--------|---|-----------|------------------------------------------------|
| H  | 1  | 1 | white / light gray |
| C  | 6  | 4 | dark gray |
| N  | 7  | 3 | blue |
| O  | 8  | 2 | red |
| Na | 11 | 1 | purple |
| Mg | 12 | 2 | dark green |
| S  | 16 | 2 | yellow |
| Cl | 17 | 1 | light green |
| Ca | 20 | 2 | orange |

All other elements are shown in the periodic table for reading only (not draggable).

Text on atoms uses dark or light ink chosen per fill so it meets WCAG AA (e.g. dark text on H, S, Cl).

### 4.2 Formula display order

Fixed order used when composing a formula string:

`Na, Mg, Ca, C, N, H, S, Cl, O`

Check against the library: NH₃ (N before H), CH₄ (C before H), H₂O (H before O), H₂S, HCl, CO₂, NaCl, CaCO₃, MgO. All must come out in conventional order with this rule.

### 4.3 Substance library (14 entries)

Matching is by **formula string of a closed group** (isomers are out of scope in v1).

| Formula | EN name | DE name | VI name | Tier |
|---------|---------|---------|---------|------|
| H₂O   | water | Wasser | nước | core |
| CO₂   | carbon dioxide | Kohlenstoffdioxid | carbon dioxide (khí cacbonic) | core |
| NaCl  | table salt (sodium chloride) | Kochsalz (Natriumchlorid) | muối ăn (sodium chloride) | core |
| CH₄   | methane | Methan | methane (khí metan) | core |
| CaCO₃ | limestone / chalk (calcium carbonate) | Kalkstein / Kreide (Calciumcarbonat) | đá vôi (calcium carbonate) | core |
| MgO   | magnesium oxide | Magnesiumoxid | magnesium oxide (magie oxit) | core |
| NH₃   | ammonia | Ammoniak | amoniac | bonus |
| HCl   | hydrogen chloride | Chlorwasserstoff | hydrogen chloride | bonus |
| H₂S   | hydrogen sulfide | Schwefelwasserstoff | hydrogen sulfide | bonus |
| O₂    | oxygen (the air we breathe) | Sauerstoff | oxygen (khí oxi) | bonus |
| N₂    | nitrogen | Stickstoff | nitrogen (khí nitơ) | bonus |
| H₂    | hydrogen (the lightest gas) | Wasserstoff | hydrogen (khí hiđro) | bonus |
| Cl₂   | chlorine | Chlor | chlorine (khí clo) | bonus |
| CaO   | quicklime (calcium oxide) | Branntkalk (Calciumoxid) | vôi sống (calcium oxide) | bonus |

H₂, Cl₂ and CaO were added in v0.2: a child will try H–H almost immediately, and `Ca=O` is the example used in AT-7. Without them the app would answer "does this exist?" about hydrogen gas.

Each entry has a one-sentence everyday fun fact in 3 languages. Draft the English; draft DE and VI too but mark them with `// REVIEW: needs native check` in the strings file. Do not invent scientific claims; keep facts basic and verifiable (e.g. "Chalk and seashells are mostly CaCO₃").

Reference structures the app must accept as valid (all must produce a closed group with the right formula):

- **H₂O:** H–O–H (two single bonds).
- **CO₂:** O=C=O (two double bonds).
- **CaCO₃:** C has one double bond to O₁ and single bonds to O₂ and O₃. O₂ and O₃ each have a single bond to Ca. (Hands check: C 2+1+1 = 4; O₂ 1+1 = 2; O₃ 1+1 = 2; Ca 1+1 = 2.)
- **O₂:** O=O. **N₂:** N≡N. **H₂:** H–H. **Cl₂:** Cl–Cl. **CaO:** Ca=O (one bond of order 2). **CH₄, NH₃, HCl, H₂S, NaCl, MgO:** as expected.

## 5. Data requirements

### 5.1 Elements data (`js/data.js`)

For all 118 elements:

```
{ z, symbol, names: {en, de, vi}, mass, massIsApprox, group, period, category, playable, hands? }
```

- `mass`: standard atomic weight. For elements with no stable isotope, use the mass number of the most stable isotope and set `massIsApprox: true` (the UI shows it in parentheses, e.g. Hs `(277)`).
- `group`: 1–18, or `null` for lanthanides/actinides (placed in the two detached rows).
- `category`: alkali metal, alkaline earth metal, transition metal, post-transition metal, metalloid, nonmetal, halogen, noble gas, lanthanide, actinide.
- Source from a reputable open dataset (IUPAC-based). Record the source **and its license** in the README. **Validate with a script/test**: 118 entries, unique Z and symbol, correct grid positions, `playable` true for exactly the 9 atoms above.
- **Vietnamese names:** use the style of the current Vietnamese school curriculum (IUPAC English-style names such as hydrogen, carbon, oxygen, calcium, sodium) as the primary label and the traditional Vietnamese name as secondary where it differs (hiđro, cacbon, oxi, canxi, natri). Flag this choice in the README as **needs confirmation against the child's textbook**.
- **German names:** standard German (Wasserstoff, Kohlenstoff, Sauerstoff, Calcium, Natrium...).

### 5.2 Kid-friendly labels for the two numbers per element

Every element tile has two numbers which children confuse. The info panel must label them in plain words:

- **Z → "Number of protons"** (this is the position in the table).
- **Mass → "Weight"** (average weight of an atom, in atomic mass units).

## 6. Functional requirements

Priority: **P0** = must ship in v1, **P1** = should ship, **P2** = nice to have.

### Part A: Periodic table

- **FR-A1 (P0)** Render the standard 18-column table plus the detached lanthanide and actinide rows, with colors by category.
- **FR-A2 (P0)** Tap or click a tile opens an **info panel**: symbol, name in all 3 languages (current language first), number of protons, weight, group, period, category. For playable atoms also: number of hands, one everyday fact, and an **Add to canvas** button. Tapping a tile never adds an atom by itself (see FR-A4).
- **FR-A3 (P0)** The 9 playable atoms are visually distinct (e.g. a small hand icon badge and a highlighted border). Non-playable tiles are readable but not draggable.
- **FR-A4 (P0)** Drag a playable tile onto the canvas to create an atom. The always-visible **shelf** of the 9 playable atoms (section 7) also supports **tap to add** one atom at a free spot (needed for touch and accessibility). Tapping a tile in the full table only opens the info panel (FR-A2); the panel's **Add to canvas** button does the same as tapping the shelf.
- **FR-A5 (P1)** Toggle "Show hands per column": a row above main-group columns showing hands (group 1 → 1, 2 → 2, 13 → 3, 14 → 4, 15 → 3, 16 → 2, 17 → 1, 18 → 0). Transition metals show no number. This is what makes the periodic table answer the child's original question.
- **FR-A6 (P1)** Hovering or tapping a column highlights it ("same column, same number of hands").

### Part B: Canvas

- **FR-B1 (P0)** Atoms are circles with the symbol inside, and small "hand" nubs around the edge (count = valence, evenly spaced). Free hands pulse gently. Used hands are filled.
- **FR-B2 (P0)** **Auto-bond:** when an atom is dragged so that its edge is within the snap radius (~24 px) of another atom, and both have ≥ 1 free hand and are not already bonded, create an order-1 bond with a short snap animation. If several candidates exist, pick the nearest.
- **FR-B3 (P0)** **Tap a bond to cycle its order:** 1 → 2 → 3 → removed, skipping orders not possible due to free hands (if the next order is impossible, the next step is "removed"). Bonds are drawn as 1, 2 or 3 parallel lines. Each bond has an **order badge** (small circle at the midpoint showing 1, 2 or 3). The badge and the bond line share one hit area of at least 44 × 44 px, because the visible gap between two atoms is only about 30 px. The cycle rule lives in `logic.js` as `nextBondOrder` and is unit-tested.
- **FR-B4 (P1)** **Breaking by dragging** *(not implemented in v1, see changelog v0.4; bonds are removed with FR-B3)*: dragging an atom moves only that atom; bonded neighbors follow via springs when physics is on (FR-B11). If the distance to a bonded partner exceeds the break distance (~3× rest length), that bond breaks. Without physics (fallback), dragging an atom moves its whole group rigidly and bonds are removed only through FR-B3. Breaking is always possible through FR-B3, which is why this is P1 and may be dropped if it fights with physics.
- **FR-B5 (P0)** **Free hands counter** (large, always visible): "Free hands: n", n = sum over all atoms. Plus per-group status (see FR-B8).
- **FR-B6 (P0)** **Formula bar under the canvas:** live formula per R6/R7, big type with proper subscripts. Muted style while any group is open, full-strength once all groups are closed.
- **FR-B7 (P0)** **Atom inspector:** tap an atom shows a small popover with its hands accounting, for example for C in CaCO₃: `C has 4 hands: 2 + 1 + 1 = 4`, and with a free hand: `O has 2 hands: 1 + ? = 2 (1 free)`. This is the direct answer to "why 2? why 3?".
- **FR-B8 (P0)** **Group states** (shown next to the group, in the current language):
  - open: "n hands still free" (hands pulse);
  - closed and in library: name of the substance plus its fun fact, soft green glow, add to Collection;
  - closed and not in library: *"All hands are holding on, but does this substance really exist? Chemists have to experiment to find out."*;
  - multiple disconnected groups: each shows its own state. If the child builds Ca=O plus O=C=O, they see `CaO + CO₂` and the note *"Separate pieces, not one substance."* (only when 2+ closed groups with **different** formulas exist side by side with no bond between them; two identical groups, shown as `2 H₂O`, get no note).
- **FR-B9 (P0)** Controls: Undo (last 20 actions), Clear all (with confirm), Delete atom (drag to a trash zone, or select + Delete key).
- **FR-B10 (P1)** **Collection strip:** 14 slots. Undiscovered slots show a silhouette and the name only (formula hidden). Tapping an undiscovered slot shows a hint such as *"Uses: Ca, C, O"*. Discovered slots show the formula. Persist in `localStorage` (wrap in try/catch; app must work if storage fails).
- **FR-B11 (P1)** **Light physics:** springs pull bonded atoms to a rest length (~90 px), non-bonded atoms repel slightly, damping, and the simulation stops when settled. Keep physics code separate from chemistry logic, and degrade gracefully (if physics is unstable, snap-to-grid layout is acceptable).
- **FR-B13 (P1)** **"O holds O" hint:** when a group is closed, not in the library, and contains a bond between two O atoms, show under the "does it exist?" message: *"Here one O holds hands with another O. Our model allows it, but O–O links are rare: in most substances O holds hands with other elements."* This is the app's honest partial answer to "why not CO₃": the hands add up only if O holds O. Never red, never a verdict; the group keeps the neutral style of FR-B8. Detection is a pure function in `logic.js` (`hasBond(group, symA, symB)`).
- **FR-B12 (P2)** **"Model limit" card:** if the child builds an open group whose formula is `CO` (the only possible shape is C=O, which leaves 2 free hands on C; C≡O is impossible because O has only 2 hands), show: *"Carbon monoxide (CO) is a real, poisonous gas. Our simple hands model can't fully explain it. That is where you will learn more in higher grades."*

### Language and shell

- **FR-L1 (P0)** Language switch EN / DE / VI (3 visible buttons). Default from `navigator.language` (fallback EN). Persist choice. All UI strings come from one i18n table; no hard-coded text in logic.
- **FR-L2 (P0)** Vietnamese diacritics must render correctly (test with "Số tay còn trống", "Đá vôi").
- **FR-L3 (P1)** A footer line, translated: *"This model is simplified. Higher grades will add more."*

## 7. UX and layout

- **Layout (landscape, desktop / iPad):** vertical stack. Top: the **shelf** of the 9 playable atoms (always visible) with a button that opens the full periodic table in a collapsible drawer or sheet. Middle: canvas (takes most space). Bottom: formula bar with free-hands counter. Collection strip sits between canvas and formula bar or as a collapsible drawer. Header: logo "Chemie Funny" + language switch.
- **Why the table is collapsed by default:** 10 rows at the 44 px touch size is already about 440 px, which together with canvas, formula bar and header does not fit an iPad in landscape. The full table is shown expanded only when the viewport is tall enough (decide the breakpoint in M2).
- **Small screens:** same as above; the drawer becomes a full-screen sheet.
- **Touch:** all targets ≥ 44 × 44 px. Use Pointer Events (one code path for mouse and touch). Prevent page scroll/zoom during drags on the canvas (`touch-action: none` on the canvas).
- **Tone:** friendly, playful, never childish. Rounded shapes, generous spacing, large type for the formula.
- **Color is never the only signal:** free hands also differ by shape/animation (pulse); closed groups also show a check icon.
- **Motion:** respect `prefers-reduced-motion` (no pulsing or spring animation; use static indicators).

## 8. Architecture

Constraint: must work by double-clicking `index.html` (`file://`). Therefore **no ES modules** (blocked on `file://` in some browsers). Use classic `<script src>` files with a small UMD-style wrapper so the logic can also be `require`d by Node tests. **Every file that tests need to load (`data.js`, `i18n.js`, `logic.js`, `physics.js`) uses the UMD wrapper**, not only the logic files. `index.html` declares `<meta charset="utf-8">` and all files are saved as UTF-8 so Vietnamese diacritics survive `file://`.

The project root is the repository root (`hoa-hoc-vui/`); the tree below is relative to it. There is no `package.json` for the app (Node treats `.js` as CommonJS, which is what `node --test` needs). Playwright, if used, is a dev-only tool installed outside the repo.

```
./
  index.html
  css/style.css
  js/data.js        // elements + library (pure data)
  js/i18n.js        // strings en/de/vi, t(key), setLang()
  js/logic.js       // PURE chemistry logic, no DOM (UMD)
  js/physics.js     // optional light physics, no DOM (UMD)
  js/ui-table.js    // periodic table + info panel
  js/ui-canvas.js   // SVG canvas, drag, bonds, inspector, group messages, formula bar, undo, trash, keyboard
  js/ui-collection.js  // Collection strip (added in v0.4)
  js/app.js         // wiring, language, localStorage
  tests/logic.test.js  // run all tests with: node --test
  tests/data.test.js   // AT-1 data checks
  tests/i18n.test.js   // AT-19: every key present in en/de/vi
  tests/physics.test.js, tests/contrast.test.js
  tests/ui/run-ui-checks.js  // browser checks (Playwright, dev-only, not part of node --test)
  README.md
```

- Rendering: **SVG** for the canvas (easy hit-testing, crisp on iPad). Vanilla JS, **no frameworks, no CDN, no network requests**.
- `logic.js` API (suggested; keep names stable for tests):
  - `createState()`, `addAtom(state, symbol, x, y)`, `removeAtom(state, id)`
  - `canBond(state, idA, idB, order)`, `setBond(state, idA, idB, order)` (order 0 removes)
  - `freeHands(state, id)`, `totalFreeHands(state)`
  - `groups(state)` returns connected components
  - `isClosed(group)`, `formulaOf(group)` (plain string like `"CaCO3"`), `formatFormula(str)` (subscript rendering)
  - `canvasFormula(state)` (R7)
  - `matchLibrary(formulaString)`
  - `nextBondOrder(state, idA, idB)` (FR-B3 cycle: returns 1, 2, 3 or 0 for "removed", skipping impossible orders)
  - `handsBreakdown(state, id)` (FR-B7: `{ hands, orders: [..], free }`, the UI turns it into `2 + 1 + 1 = 4`)
  - `snapCandidate(state, id, atomRadius, snapRadius)` (FR-B2: nearest legal bond partner or `null`; pure geometry, no DOM)
  - `hasBond(group, symA, symB)` (FR-B13: true if the group has a bond between an atom `symA` and an atom `symB`)
- State is a plain serializable object (supports undo by snapshot).

## 9. Scientific honesty (copy and behavior)

- The hands model is a teaching simplification. Real bonding is more nuanced: for example Ca–O in CaCO₃ is an **ionic** interaction (NaCl, MgO and CaO are ionic too: they are not molecules, "group" there means one formula unit), and some elements have more than one valence (Fe, Cu, S, N...). The app offers only atoms with one common valence, **but S and N are on that list although they also form compounds with other valences** (for example SO₂ and NO₂ cannot be built in v1). The info panel and README state this; do not claim the playable atoms are free of exceptions.
- The footer line (FR-L3) says so. The info panel for a playable atom must not claim "always has N hands"; phrase it as *"usually N hands"*.
- Matching the library is **not** proof that a chemist would call every arrangement valid. Closed-but-unknown shows the "does it exist?" message (FR-B8).
- **The hands model does not forbid wrong formulas, and the app must not pretend it does.** Verified by exhaustive search (v0.2): 3 Ca + C + O *can* be closed (for example Ca–C, Ca–O, Ca–C, Ca–O, Ca=C), and C + 3 O *can* be closed when two O atoms hold each other (C=O, C–O, C–O, O–O). Both produce a closed group that is not in the library, so the app shows the "does it exist?" message (plus the O–O hint of FR-B13 for CO₃). What the model does show is *what has to hold on to what*: in CO₂ nothing is left over, in a three-O carbon every extra O needs a partner that is not carbon. Whether such a substance exists is a question for experiments, not for this model.
- The sum rules (2 + 4 = 3 × 2) are **not** used as a validity test, because they do not capture who bonds to whom. Validity is **only** R4/R5: every hand holds another hand. (Note: a closed group needs an even total number of hands and enough partners to bond with; that is a *consequence* of R4/R5, not a separate rule, and the code must not use it as a shortcut.)

## 10. Non-functional requirements

- Runs offline from `file://` in current Chrome, Safari (including iPad Safari), Firefox, Edge.
- Total size < 500 KB, no external assets or fonts (system font stack that supports Vietnamese and German).
- First paint < 1 s on a mid-range tablet. Canvas stays smooth (≥ 50 fps) with up to 30 atoms.
- Keyboard fallback (P1): Tab to focus an atom, `Enter` to select, then select a second atom and press `B` to bond (cycles order like FR-B3), `Delete` to remove.
- Contrast WCAG AA for text. `lang` attribute updates with the language switch.
- No tracking, no cookies. Only `localStorage` keys: `cf.lang`, `cf.collection`.
- Playwright (UT-1, UT-2, UT-5) is a dev-only tool: it needs a browser download, so install it outside the repo. If it cannot be installed, those tests are reported as NOT RUN with the reason, never as PASS.

## 11. Acceptance tests

Logic tests (automated in `tests/logic.test.js`, run by `node --test`):

| ID | Scenario | Expected |
|----|----------|----------|
| AT-1 | Element data validation | 118 entries, unique Z and symbol, correct grid positions, exactly 9 playable, valences as in 4.1 |
| AT-2 | H–O–H with single bonds | one group, closed, formula `H2O`, library match water |
| AT-3 | O=C=O with two double bonds | closed, formula `CO2`, library match |
| AT-4 | C + 3 O, with C=O, C–O, C–O only | not closed (O hands free), formula `CO3` not in library |
| AT-5 | CaCO₃ reference structure (4.3) | closed, formula `CaCO3`, library match |
| AT-6 | Atom sets that can **never** form one closed group: Ca + C (a bond has order ≤ 3 but C has 4 hands, so C always keeps a free hand); C + 3 H (odd total hands, 7) | not closable. Assert by exhaustive search over all legal bond sets (small atom counts only). *(Replaces the v0.1 example 3 Ca + C + O, which is in fact closable, see AT-13.)* |
| AT-7 | Ca=O (one bond of order 2) plus separate O=C=O | two groups, both closed, canvas formula `CaO + CO2` (order by x), both match the library |
| AT-8 | Lone C=O; and an attempt to set C≡O | C=O: open, 2 free hands on C, formula `CO`. Setting order 3 between C and O is rejected (O has only 2 hands), state unchanged |
| AT-9 | `setBond` beyond free hands | rejected, state unchanged, free hands never negative |
| AT-10 | Two separate H₂O groups; and `H₂O + CO₂ + H₂O` ordered by x | canvas formula `2 H2O`; and `2 H2O + CO2` (R7 merge) |
| AT-11 | Display order | NH₃, CH₄, H₂O, H₂S, HCl, NaCl, MgO, CaO, CaCO₃ all conventional |
| AT-12 | O=O and N≡N | closed, library matches O₂ and N₂ |
| AT-13 | 3 Ca + 1 C + 1 O with Ca–C, Ca–O, Ca–C, Ca–O, Ca=C | closed, formula `Ca3CO`, **no** library match. Documents that the hands model alone does not rule it out (section 9) |
| AT-14 | C + 3 O with C=O, C–O, C–O and O–O | closed, formula `CO3`, **no** library match |
| AT-15 | H–H, Cl–Cl, Ca=O | closed, library matches H₂, Cl₂, CaO |
| AT-16 | R3 and R5 basics | atom bonded to itself is rejected; setting a bond on the same pair twice updates the one bond (no second object); `removeAtom` deletes its bonds and returns hands to partners; a single atom is never closed |
| AT-17 | `nextBondOrder` | sequence 1→2→3→0 when hands allow; skips to 0 when the next order is impossible (e.g. O–O with both ends full: 2 → 0); never returns an order that would make free hands negative |
| AT-18 | `handsBreakdown` | C in CaCO₃ → `orders [2,1,1]`, free 0; O with one bond of order 1 → `hands 2, orders [1], free 1` |
| AT-19 | i18n completeness (`tests/i18n.test.js`) | every key exists in en, de and vi; every library entry has name and fun fact in all three languages; all DE and VI strings carry the REVIEW marker |
| AT-20 | `snapCandidate` | returns the nearest legal partner within the snap radius; ignores atoms with no free hand and already-bonded pairs; `null` when none |
| AT-21 | `hasBond` (FR-B13) | true for `O`,`O` in the AT-14 CO₃ structure and in H–O–O–H; false for O=C=O, for the AT-5 CaCO₃ structure, and for a group with two O atoms that are not bonded to each other |

Manual and UI checks (use Playwright for the ones marked ★ if available; otherwise do by hand and report):

| ID | Scenario | Expected |
|----|----------|----------|
| UT-1 ★ | Open `index.html` via `file://` | no console errors, no network requests |
| UT-2 ★ | Add C, then O, O onto canvas (tap on the shelf in M1; drag from the table from M2), connect and double-bond both | formula bar shows `CO₂` after double-bonding both |
| UT-3 | Tap bond cycles 1→2→3→removed, skipping impossible orders | as FR-B3 |
| UT-4 | Tap C in CaCO₃ | popover shows `C has 4 hands: 2 + 1 + 1 = 4` |
| UT-5 ★ | Switch language EN→DE→VI | all UI text changes, diacritics correct, choice persists after reload |
| UT-6 | iPad Safari touch: drag from table, snap, tap bond | works, page does not scroll or zoom |
| UT-7 | `localStorage` disabled | app still works, Collection just doesn't persist |
| UT-8 | `prefers-reduced-motion` | no pulsing or springs |
| UT-9 | Child test: give it to the 11-year-old without explanation for 10 minutes | note where they get stuck; add findings to README under "Child test notes" |

## 12. Milestones (build in this order, commit after each)

1. **M0, Foundations:** folder structure; `data.js` with the 9 playable atoms and the 14-entry library (full 118 elements move to M2); `logic.js` with R1–R7 plus `nextBondOrder`, `handsBreakdown`, `snapCandidate`; tests AT-2…AT-18, AT-20 and AT-21 passing (AT-1 runs on the 9-atom subset until M2). No UI yet.
2. **M1, Playable core:** SVG canvas, shelf of the 9 playable atoms (tap to add), manual drag, auto-bond, **bond order cycling with order badge (FR-B3)**, **atom inspector (FR-B7)**, free-hands counter, live formula. UT-2 and UT-4 pass. *Then run UT-9 (child test) before building anything else:* this is the first point where the child can actually make CO₂ and see why 2.
3. **M2, Periodic table and language:** all 118 elements (AT-1 in full), full table in a drawer, info panel with Add button, drag from tiles, i18n EN/DE/VI (AT-19), language persistence. UT-5.
4. **M3, Depth:** undo/clear/trash, light physics, optional break-by-drag (FR-B4, P1). UT-3.
5. **M4, Delight and honesty:** group states and messages, O–O hint (FR-B13), Collection strip, hands-per-column toggle, CO model-limit card, footer, reduced motion, keyboard fallback. UT-7, UT-8.
6. **M5, QA and docs:** run all acceptance tests, fix, write README (how to run, how to add an atom or substance, data source and license, translation review list, child test notes).

Stop after each milestone and summarize what works and what is still open. Update the plan with what UT-9 revealed before starting M2.

## 13. Open questions and risks

1. Vietnamese element naming convention to match the child's textbook (see 5.1).2. Is "tap bond to cycle order" easy for an 11-year-old? Verify in UT-9. Alternatives to try if not: a visible "double bond" button when an atom is selected, or dropping an atom next to an already bonded partner upgrades the bond order.
3. Physics may fight the user's dragging. If so, simplify to snap-to-rest-length without simulation (FR-B4 fallback already defined).
4. DE and VI fun facts require native review before the child relies on them.
5. **The app does not answer "why not CO₃" by itself** (section 9): a closed CO₃ exists in the model via O–O. Decided in v0.3: show a gentle, non-judging hint (FR-B13). Check in UT-9 that the child reads it as a hint and not as a verdict.
6. Collection (FR-B10) shows names of undiscovered substances. Watch in UT-9 that it does not turn the play into a checklist, which would conflict with principle 3.
7. v2 candidates: equation balancing (where multiplication appears; `CaCO₃ → CaO + CO₂` is a natural first equation since both sides are in the library), more atoms with fixed valence (K, Al, F, Li), ions, organic chains.

## 14. Working agreements for the AI coding agent

- This document is the source of truth. If code and spec disagree, fix the code or ask; do not silently change the spec.
- Do not add features outside section 3 "In scope". Propose them in the milestone summary instead.
- Keep `logic.js` free of DOM access. Every FR-B rule that is chemistry (not drawing) must have a unit test.
- Prefer boring, readable code over clever code. Comments explain *why*.
- When a requirement is ambiguous, ask at most 3 focused questions before starting, then proceed with stated assumptions.
- Never present something as verified if it was not run.

## Changelog

### v0.4 (implementation notes, M0-M5 built)
- **FR-B4 (break by dragging) not implemented.** With springs the molecule follows the dragged atom, so a break would only happen on accidental flicks. Bonds are removed with FR-B3 (cycle to "removed"), as v0.2 allowed.
- **Bonds are created on release** of the drag (dashed preview while a legal partner is in range), not when the range is entered. The nearest legal partner wins.
- **Rest length 100 px** instead of about 90, so the order badge stays clear of the hand nubs. Atom radius 26 px.
- **Physics** (FR-B11) is overdamped position-based relaxation with no velocities (stable by construction). The dragged atom pushes nobody; this is what makes snapping reliable and rings such as CaCO₃ buildable. Under `prefers-reduced-motion` the relaxation runs to completion immediately instead of animating.
- **Group messages (FR-B8):** a lone atom counts as an open group ("n hands still free"). "Separate pieces" appears when two or more closed groups with different formulas exist, even if one of them is unknown to the library. The closed-unknown sentence carries the check icon itself.
- **Added `libraryMatches`, `symbolsOfFormula`** to `logic.js` (AT-22, AT-23) and `snapCandidate(..., exclude)`. Added `js/ui-collection.js`.
- **Tooling:** a Playwright suite (`tests/ui/run-ui-checks.js`) is kept in the repo as a dev-only script; it needs `playwright-core` installed outside the repo. Contrast of atom labels and CSS tokens is a unit test (`tests/contrast.test.js`); two low-contrast greys found by it were darkened.
- **C≡O correction** (v0.3) stays: O has only 2 hands, so order 3 between C and O is rejected.
- **Not run:** UT-6 on a real iPad Safari (only a Chromium touch emulation), UT-9 (child test), browsers other than Edge. See README.

### v0.3
- **Added FR-B13 (P1):** gentle "O holds O" hint for closed, unknown groups with an O–O bond (answers the CO₃ question partially). New API `hasBond`, new AT-21, added to M4.
- **Reverted the v0.2 German-school assumption:** the child is not tied to a German curriculum (learns globally). Section 5.2 labels are back to the plain-language ones and open question 1 no longer mentions German school terms. Line 5 ("lives in Hamburg") is the owner's original text and is left unchanged; edit it if it is no longer true.

### v0.2
- **Fixed AT-6 and section 9:** 3 Ca + C + O is closable under R4/R5 (checked by exhaustive search). AT-6 now uses atom sets that truly cannot close; the old example became AT-13 (closed, not in library). Section 9 now says openly that the model does not forbid wrong formulas, including CO₃ via O–O (AT-14).
- **Fixed AT-7:** `Ca=O` is one bond of order 2, not "single bonds ×2" (R3).
- **Fixed milestones:** FR-B3 (bond cycling) and FR-B7 (inspector) moved from M3 to M1, otherwise UT-2 cannot pass and the child test after M1 is meaningless. The full 118-element data moved to M2.
- **Resolved FR-A2 / FR-A4:** tap on a table tile opens the info panel only; adding atoms is by shelf tap, drag, or the panel's Add button.
- **FR-B4** downgraded to P1 with a defined fallback (rigid group drag, break only via FR-B3). **FR-B3** gained an order badge and a 44 px hit area.
- **Layout:** shelf of 9 is the default; the full table lives in a drawer (does not fit iPad landscape at 44 px tiles).
- **Library:** 11 → 14 entries (H₂, Cl₂, CaO added). *Scope decision, revert here if unwanted.*
- **R7** clarified (merge rule, ties, lone atoms). "Separate pieces" note only for different formulas. FR-B12 triggers on any open group with formula `CO`. *(v0.2 wrongly claimed C≡O was buildable; corrected in v0.3: O has only 2 hands.)*
- **API/tests:** added `nextBondOrder`, `handsBreakdown`, `snapCandidate`; added AT-13…AT-20, `tests/data.test.js`, `tests/i18n.test.js`; UMD wrapper required for `data.js` and `i18n.js` too.
- **Labels:** *(German school terms added here were reverted in v0.3.)* Contrast rule for atom text. Data license recorded in README. Playwright is dev-only.
- Section 9 now admits S and N are playable despite having several valences.

### v0.1
- Initial draft.
