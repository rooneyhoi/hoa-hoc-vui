# Chemie Funny

A small offline website that helps an 11-year-old discover **why chemical formulas look the way they
do** (why CO₂ and not CO₃). Atoms have "hands"; the child connects them hand to hand and the formula
appears underneath. A periodic table (English, German, Vietnamese) is the ingredient shelf.

The model is a simplification on purpose. Read [SPEC.md](SPEC.md) section 9 before trusting any
sentence the app says: for example, the hands model does **not** forbid Ca₃CO or a CO₃ with an O–O
link, and the app says so ("does this substance really exist?").

## How to run

- **Use it:** double-click `index.html`. No server, no build step, no network (works from `file://`).
- **Unit tests:** `node --test` (Node 18+). Covers the chemistry (`logic.js`), data, i18n, physics and
  colour contrast.
- **UI checks** (real browser, optional, dev-only): they need `playwright-core` and an installed
  Edge or Chrome. Install `playwright-core` *outside* this repository, then run

  ```
  PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node tests/ui/run-ui-checks.js
  ```

  Add check ids to run only those, for example `... run-ui-checks.js UT-2 UT-5`. Set `SHOT_DIR` to
  save screenshots. The app itself has no `package.json` and no dependencies.

## Acceptance test results

Run on 2026-11-28 with Node 22.16 and Microsoft Edge (Chromium) driven by Playwright, from `file://`.

| Test | Result | Where |
|------|--------|-------|
| AT-1 element data (118 entries, grid positions, 9 playable, valences) | PASS | `tests/data.test.js` |
| AT-2 H₂O, AT-3 CO₂, AT-5 CaCO₃, AT-12 O₂ and N₂, AT-15 H₂ Cl₂ CaO | PASS | `tests/logic.test.js` (one test per structure) |
| AT-4 C + 3 O open, CO₃ not in library | PASS | `tests/logic.test.js` |
| AT-6 sets that can never close (exhaustive search) | PASS | `tests/logic.test.js` |
| AT-7 `CaO + CO2` ordered by x | PASS | `tests/logic.test.js` |
| AT-8 lone C=O; C≡O rejected | PASS | `tests/logic.test.js` |
| AT-9 `setBond` beyond free hands rejected | PASS | `tests/logic.test.js` |
| AT-10 `2 H2O`, `2 H2O + CO2` | PASS | `tests/logic.test.js` |
| AT-11 display order | PASS | `tests/logic.test.js` |
| AT-13 Ca₃CO closes, not in library | PASS | `tests/logic.test.js` |
| AT-14 CO₃ via O–O closes, not in library | PASS | `tests/logic.test.js` |
| AT-16 R3 / R5 basics | PASS | `tests/logic.test.js` |
| AT-17 `nextBondOrder` | PASS | `tests/logic.test.js` |
| AT-18 `handsBreakdown` | PASS | `tests/logic.test.js` |
| AT-19 i18n completeness, REVIEW markers | PASS | `tests/i18n.test.js` |
| AT-20 `snapCandidate` | PASS | `tests/logic.test.js` |
| AT-21 `hasBond` | PASS | `tests/logic.test.js` |
| UT-1 opens via `file://`, no console errors, no network requests | PASS | UI check (Edge) |
| UT-2 C + O + O, double-bond both → `CO₂` | PASS | UI check (Edge) |
| UT-3 tap bond cycles 1→2→3→removed, skipping impossible orders | PASS | UI check (Edge) |
| UT-4 CaCO₃ built by dragging; tap C → `C has 4 hands: 2 + 1 + 1 = 4` | PASS | UI check (Edge) |
| UT-5 EN → DE → VI, diacritics, persists after reload | PASS | UI check (Edge) |
| UT-6 iPad Safari touch | **NOT RUN** on a real iPad. A Chromium touch **emulation** passes (tap, drag, snap, tap badge, no scroll or zoom). | UI check `UT-6e` |
| UT-7 `localStorage` disabled | PASS | UI check (Edge) |
| UT-8 `prefers-reduced-motion` | PASS | UI check (Edge) |
| UT-9 child test (10 minutes, no explanation) | **NOT RUN**: needs the child. See "Child test notes". | — |
| Browsers: Chrome, Safari, iPad Safari, Firefox | **NOT RUN**. Only Edge (Chromium) was exercised. | — |
| Size < 500 KB | PASS: about 107 KB for `index.html`, `css/`, `js/` | measured |
| First paint < 1 s, ≥ 50 fps with 30 atoms | PASS in headless Chromium (about 60 ms; 58–60 fps). Informational: a mid-range tablet was **not** measured. | UI check `NFR-perf` |
| Touch targets ≥ 44 × 44 px | PASS | UI check `NFR-touch` |
| Contrast WCAG AA for text | PASS for atom labels and the main CSS colour tokens (computed). Not audited with a screen reader or on a real display. | `tests/contrast.test.js` |

## Project layout

```
index.html            the page
css/style.css
js/data.js            118 elements, playable atoms, substance library (pure data, UMD)
js/i18n.js            all UI strings in en / de / vi, t(), language detection (UMD)
js/logic.js           PURE chemistry rules R1-R7 (UMD, no DOM)
js/physics.js         layout relaxation (UMD, no DOM)
js/ui-table.js        periodic table and info panel
js/ui-canvas.js       SVG canvas: atoms, bonds, drag, inspector, group messages, undo, trash, keyboard
js/ui-collection.js   Collection strip (14 slots)
js/app.js             wiring, language, localStorage
tests/*.test.js       node --test
tests/ui/run-ui-checks.js   browser checks (Playwright, dev-only)
```

## How to add things

- **A playable atom.** The valence must be fixed. Add the symbol to `PLAYABLE_HANDS` in
  `js/data.js`, give it a colour in `ATOM_STYLE` (pick an ink colour with ≥ 4.5:1 contrast;
  `tests/contrast.test.js` checks it) and put it in `FORMULA_ORDER` at the conventional position.
  Add `atomfact.<Symbol>` in all three languages in `js/i18n.js`. Update the expectations in
  `tests/data.test.js` (AT-1 expects exactly 9 playable atoms) and the count in SPEC section 4.1.
  Check that every library formula still comes out in conventional order.
- **A substance.** Add `{ id, formula, tier }` to `LIBRARY` in `js/data.js` (formula as plain text in
  display order, e.g. `"C2H6"`), add `lib.<id>.name` and `lib.<id>.fact` in en, de and vi, and add a
  reference structure to `STRUCTURES` in `tests/logic.test.js`. The Collection grows by one slot
  automatically. Matching is by formula string only (isomers are not distinguished).
- **A language.** Add its code to `LANGS` in `js/i18n.js` and a full table (`tests/i18n.test.js` fails
  until every key is present), then add the name and a `lang.name.<code>` key, a button appears
  automatically. Element names live in `ELEMENT_ROWS` in `js/data.js` (the code reads `names.en`,
  `names.de`, `names.vi`, so a new language also needs a column there).

## Data source and what is not verified

- `js/data.js` was typed from knowledge of the IUPAC conventional standard atomic weights and then
  **cross-checked** against the open dataset *Periodic-Table-JSON* by Bowserinator (downloaded once for
  comparison only; nothing from it is copied into this repository, and its license was **not**
  re-checked). Symbols, English names, masses and grid positions agree for all but the following,
  which are classification or naming choices:
  - Hs (hassium) is `(277)` as in the SPEC example; the dataset lists 269. **Please confirm which
    isotope the school uses.**
  - Halogens are one category here; the dataset splits "diatomic nonmetal". At, Nh and Ts are
    classified as halogen / post-transition metal / halogen; the dataset says "unknown, probably ...".
  - "caesium" (IUPAC) versus "Cesium" (dataset).
- Group, period, grid cell and category are **derived** from Z by small functions and verified by
  tests; they were not read from a dataset.
- Masses in parentheses (no stable isotope) were only compared within ±3 against the dataset.
- Vietnamese and German element names and all fun facts are drafts (see below).

## Strings that still need a native speaker

Nothing German or Vietnamese has been reviewed by a native speaker. Every block in `js/i18n.js` is
marked `// REVIEW: needs native check`, and the same applies to **all 118 German and Vietnamese
element names** (including the traditional Vietnamese names such as *hiđro, cacbon, oxi*) in
`ELEMENT_ROWS` of `js/data.js`. Please have a native speaker read the complete list below, especially
the fun facts, which are the sentences the child actually reads.

### Interface

| Key | English | Deutsch | Tiếng Việt |
|---|---|---|---|
| `app.title` | Chemie Funny | Chemie Funny | Chemie Funny |
| `lang.label` | Language | Sprache | Ngôn ngữ |
| `lang.name.en` | English | English | English |
| `lang.name.de` | Deutsch | Deutsch | Deutsch |
| `lang.name.vi` | Tiếng Việt | Tiếng Việt | Tiếng Việt |
| `shelf.label` | Atoms | Atome | Nguyên tử |
| `shelf.add` | Add {sym} ({hands} hands) | {sym} hinzufügen ({hands} Hände) | Thêm {sym} ({hands} tay) |
| `table.open` | Periodic table | Periodensystem | Bảng tuần hoàn |
| `table.close` | Hide table | Tabelle ausblenden | Ẩn bảng |
| `table.hands` | Show hands per column | Hände pro Spalte zeigen | Hiện số tay theo cột |
| `table.handsRow` | hands | Hände | tay |
| `table.column` | Same column, same number of hands | Gleiche Spalte, gleich viele Hände | Cùng cột, cùng số tay |
| `table.tile` | {name} ({sym}), {z} protons | {name} ({sym}), {z} Protonen | {name} ({sym}), {z} proton |
| `table.tilePlayable` | {name} ({sym}), {z} protons, playable atom with {hands} hands | {name} ({sym}), {z} Protonen, spielbares Atom mit {hands} Händen | {name} ({sym}), {z} proton, nguyên tử chơi được có {hands} tay |
| `info.close` | Close | Schließen | Đóng |
| `info.protons` | Number of protons | Anzahl der Protonen | Số proton |
| `info.weight` | Weight | Gewicht | Khối lượng |
| `info.weightUnit` | in atomic mass units | in atomaren Masseneinheiten | tính theo đơn vị khối lượng nguyên tử |
| `info.group` | Group | Gruppe | Nhóm |
| `info.period` | Period | Periode | Chu kì |
| `info.category` | Category | Kategorie | Loại |
| `info.none` | — | — | — |
| `info.hands` | Usually {n} hands | Meistens {n} Hände | Thường có {n} tay |
| `info.add` | Add to canvas | Auf den Tisch legen | Đặt lên bàn thí nghiệm |
| `cat.alkali-metal` | Alkali metal | Alkalimetall | Kim loại kiềm |
| `cat.alkaline-earth-metal` | Alkaline earth metal | Erdalkalimetall | Kim loại kiềm thổ |
| `cat.transition-metal` | Transition metal | Übergangsmetall | Kim loại chuyển tiếp |
| `cat.post-transition-metal` | Post-transition metal | Post-Übergangsmetall | Kim loại sau chuyển tiếp |
| `cat.metalloid` | Metalloid | Halbmetall | Á kim |
| `cat.nonmetal` | Nonmetal | Nichtmetall | Phi kim |
| `cat.halogen` | Halogen | Halogen | Halogen |
| `cat.noble-gas` | Noble gas | Edelgas | Khí hiếm |
| `cat.lanthanide` | Lanthanide | Lanthanoid | Lanthanide |
| `cat.actinide` | Actinide | Actinoid | Actinide |
| `hands.label` | Free hands | Freie Hände | Số tay còn trống |
| `formula.empty` | Add atoms and connect them hand to hand | Lege Atome auf den Tisch und verbinde sie Hand in Hand | Đặt nguyên tử lên bàn rồi cho chúng nắm tay nhau |
| `canvas.hint` | Tap an atom on the shelf to add it here | Tippe auf ein Atom im Regal, um es hier hinzulegen | Chạm vào một nguyên tử trên kệ để đặt vào đây |
| `canvas.aria` | Experiment table | Experimentiertisch | Bàn thí nghiệm |
| `inspector.full` | {sym} has {hands} hands: {sum} = {hands} | {sym} hat {hands} Hände: {sum} = {hands} | {sym} có {hands} tay: {sum} = {hands} |
| `inspector.open` | {sym} has {hands} hands: {sum} = {hands} ({free} free) | {sym} hat {hands} Hände: {sum} = {hands} ({free} frei) | {sym} có {hands} tay: {sum} = {hands} (còn {free} tay trống) |
| `bond.aria` | Bond of order {order}. Tap to change. | Bindung mit {order} Händen. Tippen zum Ändern. | Liên kết bậc {order}. Chạm để đổi. |
| `atom.aria` | {sym} atom, {free} free hands | {sym}-Atom, {free} freie Hände | Nguyên tử {sym}, còn {free} tay trống |
| `controls.undo` | Undo | Rückgängig | Hoàn tác |
| `controls.clear` | Clear all | Alles löschen | Xóa hết |
| `controls.clearConfirm` | Remove all atoms? | Alle Atome entfernen? | Xóa tất cả nguyên tử? |
| `controls.trash` | Trash | Papierkorb | Thùng rác |
| `controls.trashAria` | Drag an atom here to delete it | Ziehe ein Atom hierher, um es zu löschen | Kéo nguyên tử vào đây để xóa |
| `group.open.one` | 1 hand still free | 1 Hand ist noch frei | Còn 1 tay trống |
| `group.open.many` | {n} hands still free | {n} Hände sind noch frei | Còn {n} tay trống |
| `group.unknown` | All hands are holding on, but does this substance really exist? Chemists have to experiment to find out. | Alle Hände halten fest, aber gibt es diesen Stoff wirklich? Das müssen Chemiker durch Experimente herausfinden. | Tất cả các tay đều đã nắm, nhưng chất này có thật không? Các nhà hóa học phải làm thí nghiệm mới biết. |
| `group.ooHint` | Here one O holds hands with another O. Our model allows it, but O–O links are rare: in most substances O holds hands with other elements. | Hier hält ein O die Hand eines anderen O. Unser Modell erlaubt das, aber O–O-Verbindungen sind selten: In den meisten Stoffen hält O die Hände anderer Elemente. | Ở đây một nguyên tử O nắm tay một nguyên tử O khác. Mô hình của chúng ta cho phép, nhưng liên kết O–O hiếm gặp: trong hầu hết các chất, O nắm tay các nguyên tố khác. |
| `group.separate` | Separate pieces, not one substance. | Getrennte Teile, kein einzelner Stoff. | Các phần riêng rẽ, không phải một chất. |
| `group.coLimit` | Carbon monoxide (CO) is a real, poisonous gas. Our simple hands model can't fully explain it. That is where you will learn more in higher grades. | Kohlenstoffmonoxid (CO) ist ein echtes, giftiges Gas. Unser einfaches Hände-Modell kann es nicht ganz erklären. Das lernst du in höheren Klassen. | Carbon monoxide (CO) là một chất khí có thật và rất độc. Mô hình bàn tay đơn giản của chúng ta chưa giải thích hết được. Em sẽ học thêm ở các lớp trên. |
| `collection.title` | Collection | Sammlung | Bộ sưu tập |
| `collection.hint` | Uses: {atoms} | Enthält: {atoms} | Dùng: {atoms} |
| `collection.found` | {name}: found | {name}: gefunden | {name}: đã tìm thấy |
| `collection.notFound` | Not found yet. Tap for a hint. | Noch nicht gefunden. Tippe für einen Hinweis. | Chưa tìm thấy. Chạm để xem gợi ý. |
| `footer.simplified` | This model is simplified. Higher grades will add more. | Dieses Modell ist vereinfacht. In höheren Klassen kommt mehr dazu. | Mô hình này đã được đơn giản hóa. Các lớp trên sẽ học thêm. |

### Substance names and fun facts

| Key | English | Deutsch | Tiếng Việt |
|---|---|---|---|
| `lib.water.name` | water | Wasser | nước |
| `lib.water.fact` | Most of Earth's surface (about 70%) is covered by water. | Etwa 70 % der Erdoberfläche sind von Wasser bedeckt. | Khoảng 70% bề mặt Trái Đất được bao phủ bởi nước. |
| `lib.carbonDioxide.name` | carbon dioxide | Kohlenstoffdioxid | carbon dioxide (khí cacbonic) |
| `lib.carbonDioxide.fact` | The bubbles in fizzy drinks are carbon dioxide gas. | Die Blasen im Sprudelwasser sind Kohlenstoffdioxid-Gas. | Các bọt khí trong nước có ga là khí carbon dioxide. |
| `lib.tableSalt.name` | table salt (sodium chloride) | Kochsalz (Natriumchlorid) | muối ăn (sodium chloride) |
| `lib.tableSalt.fact` | Most of the salt in sea water is NaCl. | Das meiste Salz im Meerwasser ist NaCl. | Phần lớn muối trong nước biển là NaCl. |
| `lib.methane.name` | methane | Methan | methane (khí metan) |
| `lib.methane.fact` | Methane is the main gas in natural gas, which many homes use for cooking and heating. | Methan ist der Hauptbestandteil von Erdgas, mit dem viele Haushalte kochen und heizen. | Methane là thành phần chính của khí thiên nhiên, được nhiều nhà dùng để nấu ăn và sưởi ấm. |
| `lib.calciumCarbonate.name` | limestone / chalk (calcium carbonate) | Kalkstein / Kreide (Calciumcarbonat) | đá vôi (calcium carbonate) |
| `lib.calciumCarbonate.fact` | Chalk and seashells are mostly CaCO₃. | Kreide und Muschelschalen bestehen größtenteils aus CaCO₃. | Phấn và vỏ sò chủ yếu là CaCO₃. |
| `lib.magnesiumOxide.name` | magnesium oxide | Magnesiumoxid | magnesium oxide (magie oxit) |
| `lib.magnesiumOxide.fact` | Magnesium burns with a bright white flame and leaves a white powder, magnesium oxide. | Magnesium verbrennt mit heller weißer Flamme und hinterlässt ein weißes Pulver, Magnesiumoxid. | Magnesium cháy với ngọn lửa trắng sáng và để lại bột trắng là magnesium oxide. |
| `lib.ammonia.name` | ammonia | Ammoniak | amoniac |
| `lib.ammonia.fact` | Ammonia has a sharp smell and is used to make fertilizers. | Ammoniak riecht stechend und wird zur Herstellung von Dünger gebraucht. | Amoniac có mùi hắc và được dùng để sản xuất phân bón. |
| `lib.hydrogenChloride.name` | hydrogen chloride | Chlorwasserstoff | hydrogen chloride |
| `lib.hydrogenChloride.fact` | Your stomach makes hydrochloric acid, which is HCl in water, to help digest food. | Dein Magen bildet Salzsäure, das ist HCl in Wasser, um das Essen zu verdauen. | Dạ dày của em tạo ra axit clohiđric, tức là HCl trong nước, để giúp tiêu hóa thức ăn. |
| `lib.hydrogenSulfide.name` | hydrogen sulfide | Schwefelwasserstoff | hydrogen sulfide |
| `lib.hydrogenSulfide.fact` | Hydrogen sulfide smells like rotten eggs. | Schwefelwasserstoff riecht nach faulen Eiern. | Hydrogen sulfide có mùi như trứng thối. |
| `lib.oxygen.name` | oxygen (the air we breathe) | Sauerstoff | oxygen (khí oxi) |
| `lib.oxygen.fact` | About one fifth of the air is oxygen. | Etwa ein Fünftel der Luft ist Sauerstoff. | Khoảng một phần năm không khí là khí oxi. |
| `lib.nitrogen.name` | nitrogen | Stickstoff | nitrogen (khí nitơ) |
| `lib.nitrogen.fact` | About four fifths of the air is nitrogen. | Etwa vier Fünftel der Luft sind Stickstoff. | Khoảng bốn phần năm không khí là khí nitơ. |
| `lib.hydrogen.name` | hydrogen (the lightest gas) | Wasserstoff | hydrogen (khí hiđro) |
| `lib.hydrogen.fact` | Hydrogen is the lightest gas there is. | Wasserstoff ist das leichteste Gas. | Hydrogen là chất khí nhẹ nhất. |
| `lib.chlorine.name` | chlorine | Chlor | chlorine (khí clo) |
| `lib.chlorine.fact` | Chlorine gas is yellow-green and has a sharp smell. | Chlorgas ist gelbgrün und riecht stechend. | Khí clo có màu vàng lục và mùi hắc. |
| `lib.quicklime.name` | quicklime (calcium oxide) | Branntkalk (Calciumoxid) | vôi sống (calcium oxide) |
| `lib.quicklime.fact` | Quicklime is made by heating limestone, and it gets hot when water is added. | Branntkalk entsteht beim Erhitzen von Kalkstein und wird heiß, wenn Wasser dazukommt. | Vôi sống được làm bằng cách nung đá vôi, và nó nóng lên khi gặp nước. |

### Playable atom facts

| Key | English | Deutsch | Tiếng Việt |
|---|---|---|---|
| `atomfact.H` | Hydrogen is the lightest atom. | Wasserstoff ist das leichteste Atom. | Hydrogen là nguyên tử nhẹ nhất. |
| `atomfact.C` | Diamonds and pencil lead are both made of carbon. | Diamanten und Bleistiftminen bestehen beide aus Kohlenstoff. | Kim cương và ruột chì bút chì đều được làm từ carbon. |
| `atomfact.N` | Most of the air we breathe is nitrogen. | Der größte Teil der Luft, die wir atmen, ist Stickstoff. | Phần lớn không khí chúng ta hít thở là nitơ. |
| `atomfact.O` | We need oxygen to breathe. | Wir brauchen Sauerstoff zum Atmen. | Chúng ta cần oxi để thở. |
| `atomfact.Na` | Sodium is a soft metal that reacts strongly with water. | Natrium ist ein weiches Metall, das heftig mit Wasser reagiert. | Natri là kim loại mềm, phản ứng mạnh khi gặp nước. |
| `atomfact.Mg` | Magnesium burns with a very bright white light. | Magnesium verbrennt mit sehr hellem weißem Licht. | Magnesium cháy với ánh sáng trắng rất sáng. |
| `atomfact.S` | Sulfur is a yellow solid, often found near volcanoes. | Schwefel ist ein gelber Feststoff, den man oft in der Nähe von Vulkanen findet. | Lưu huỳnh là chất rắn màu vàng, thường thấy gần núi lửa. |
| `atomfact.Cl` | Chlorine is a yellow-green gas. | Chlor ist ein gelbgrünes Gas. | Clo là chất khí màu vàng lục. |
| `atomfact.Ca` | Calcium helps build strong bones and teeth. | Calcium hilft beim Aufbau starker Knochen und Zähne. | Canxi giúp xây dựng xương và răng chắc khỏe. |

## Open question: Vietnamese element names

`SPEC.md` 5.1 asks for the IUPAC English-style name as the primary Vietnamese label and the traditional
name as the secondary one where they differ (hydrogen / hiđro, carbon / cacbon, oxygen / oxi,
calcium / canxi, sodium / natri). **This needs confirmation against the child's textbook.** The code
shows `names.vi` first and `viAlt` in brackets; changing the convention only needs `ELEMENT_ROWS`.

## Decisions and deviations from the SPEC

All of these are also in the SPEC changelog (v0.4).

- **FR-B4 (break by dragging, P1) is not implemented.** Bonds are removed by cycling the order badge
  (FR-B3), which the SPEC allows. With the springs, the molecule simply follows the dragged atom, so a
  deliberate "pull hard to break" gesture would only trigger on accidental flicks.
- **Bonds are created when the drag is released**, with a dashed preview line while a legal partner is
  within snap range, not the moment the atom enters the range.
- **Rest length is 100 px** (SPEC: about 90) so the order badge does not sit on the hand nubs.
- **Physics is overdamped relaxation without velocities.** The dragged atom pushes nobody, otherwise a
  target runs away just before it snaps. In reduced-motion mode the same relaxation runs to
  completion at once, so nothing animates.
- **Auto-bond picks the nearest legal partner**, which can surprise: if two atoms sit near the
  dropping point, the nearer one gets the bond (`O–O` instead of `C–O`, for example).
- **The Collection strip** lives in `js/ui-collection.js`, not in `app.js`; tapping a found slot shows
  its fun fact.
- **Hint rules.** The FR-B13 sentence ("O–O links are rare") is an editorial statement and needs the
  same review as the other facts. It also appears for H₂O₂, which is a real substance.
- **Hands-per-column and column highlight** (FR-A5, FR-A6): tapping pins a column (touch has no hover);
  tapping the same tile again unpins it.

## Known limitations

- Group messages sit next to their group and can overlap each other or the Undo / Trash controls on a
  crowded canvas.
- Only Edge was exercised; Safari and Firefox behaviour is untested. In particular `file://` +
  `localStorage` and SVG `tabindex` focus rings differ between browsers.
- Matching is by formula string, so a wrong structure with the right formula (for example Ca bonded
  straight to C in a CaCO₃-shaped molecule) is also called "calcium carbonate".
- S and N are playable although they form compounds with other valences (SO₂, NO₂ cannot be built).

## Child test notes

*(Empty on purpose. Give the app to the 11-year-old for 10 minutes without explaining anything and
write down where they get stuck: UT-9 in SPEC section 11. Things worth watching: is tapping the bond
badge to change its order discoverable? Does the Collection turn the play into a checklist? Is the
O–O hint read as a hint or as a verdict?)*

