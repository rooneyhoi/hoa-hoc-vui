# Chemie Funny: project rules

Small offline website that helps an 11-year-old learn why chemical formulas look the way they do (why CO2, not CO3). Two parts: periodic table (EN/DE/VI) and a canvas where atoms connect "hand to hand" with a live formula underneath.

## Source of truth
- Read `SPEC.md` before doing anything. If code and spec disagree, ask or fix the code. Never silently change the spec.
- Do not add scope beyond SPEC.md section 3. Propose extras in the milestone summary instead.

## Technical constraints
- Offline, single-page, no build step, no frameworks, no CDN, no network requests.
- No ES modules (must work by double-clicking `index.html` from `file://`). Use classic `<script src>` files; `data.js`, `i18n.js`, `logic.js` and `physics.js` use a small UMD wrapper so Node can `require` them. UTF-8 everywhere, `<meta charset="utf-8">` in `index.html`.
- No `package.json` for the app. Playwright, if used, is installed outside the repo.
- Canvas rendering is SVG. Use Pointer Events (mouse and touch share one code path).

## Code rules
- `js/logic.js` stays pure (no DOM access). Every chemistry rule (R1-R7 in the spec) has a unit test. Run tests with `node --test`.
- All UI text goes through the i18n table (`js/i18n.js`). No hard-coded strings in logic or UI code.
- German and Vietnamese strings are drafts: mark them `// REVIEW: needs native check`.
- Validity of a molecule is only "every hand holds another hand" (R4/R5). Never use sum rules like 2 + 4 = 3 x 2 as a validity test, and do not add shortcuts such as parity checks to the app logic. The model does NOT forbid wrong formulas (Ca3CO and CO3 with O-O are closable, see SPEC section 9): never write copy or tests that claim otherwise.
- Prefer boring, readable code. Comments explain why, not what.

## Process
- Work milestone by milestone (SPEC.md section 12). Commit after each milestone, then stop and summarize what works and what is still open.
- After M1, stop for the child test (UT-9) and update the plan before starting M2.
- When something is ambiguous, ask at most 3 focused questions, then proceed with stated assumptions.
- Never present something as verified if it was not run. Report acceptance tests as PASS / FAIL / NOT RUN (with reason).
