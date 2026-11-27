# Chemie Funny: Prompts for Claude Code

Matches SPEC.md v0.2.

## Setup (once)

1. Work in the repository root (`hoa-hoc-vui/`). `SPEC.md` and `CLAUDE.md` are already there (Claude Code reads `CLAUDE.md` automatically at the start of every session).
2. Open a terminal in that folder and run `claude`.
3. Paste **Prompt 1** below.

`CLAUDE.md` is the only copy of the project rules. Do not duplicate it here.

---

## Prompt 1: Kickoff (plan first, no code yet)

```
You are building "Chemie Funny", a small offline website for an 11-year-old
to learn why chemical formulas look the way they do (why CO2, not CO3).

Read SPEC.md in this folder completely. It is the source of truth.

Before writing any code:
1. Summarize the product in 5 lines, in your own words, so I can check you understood it.
2. List any ambiguities or conflicts you found in the spec. Ask at most 3 questions;
   for anything else, state your assumption and continue.
3. Propose a concrete plan for Milestone M0 and M1 (files you will create, tests you will write).

Then wait for my "go".

Rules:
- Follow SPEC.md section 3 (scope) and section 14 (working agreements) strictly.
- No frameworks, no CDN, no ES modules. It must work by double-clicking index.html.
- Do not claim anything works unless you ran it.
```

---

## Prompt 2: Build M0 (foundations)

```
Go. Implement Milestone M0 from SPEC.md section 12:
- Folder structure from section 8 (project root is the repo root).
- js/data.js with the 9 playable atoms and the 14-substance library
  (the full 118-element table comes in M2).
- js/logic.js (pure, UMD, no DOM) implementing rules R1-R7 plus
  nextBondOrder, handsBreakdown, snapCandidate and hasBond.
- tests/logic.test.js covering AT-2 to AT-18, AT-20 and AT-21, and tests/data.test.js for AT-1
  on the subset. Run them with `node --test`.

Note AT-6, AT-13 and AT-14: the hands model does NOT forbid Ca3CO or CO3-with-O-O.
Assert exactly what the spec says, do not "fix" the logic to reject them.

When finished: show me the test output and commit. Then stop and wait.
```

## Prompt 3: Build M1 (playable core)

```
Implement Milestone M1: SVG canvas, a shelf of the 9 playable atoms (tap to add),
manual drag, auto-bond on proximity, bond order cycling with an order badge (FR-B3),
the atom inspector (FR-B7), the "Free hands: n" counter, and the live formula bar
with subscripts. Use only the logic.js API; do not put chemistry rules into UI code.
UI strings go through a minimal i18n table (EN only is fine until M2, but no hard-coded text).

Verify UT-2 and UT-4. If you can, use Playwright (installed outside the repo) to verify
UT-2 headlessly via file://; otherwise explain exactly what I should click to verify.
Commit, summarize what works and what is still open, then stop.
I will run the child test (UT-9) before we continue.
```

## Prompt 4: Build M2 (periodic table and languages)

```
Update the plan with the child-test notes I paste below, then implement Milestone M2:
all 118 elements in data.js (tell me the source and its license, and list anything you
could not verify), the full table (18 columns plus lanthanide/actinide rows) in a drawer,
category colors, the info panel (plain-language labels and an "Add to canvas" button), drag from playable tiles, and EN/DE/VI i18n with persistence.
Mark all German and Vietnamese strings that need a native check with "// REVIEW: needs native check".
Verify AT-1 (full), AT-19, UT-5 and the Vietnamese diacritics (FR-L2). Commit and stop.

Child test notes: <paste here>
```

## Prompt 5: Build M3 (depth)

```
Implement Milestone M3: undo / clear / trash (FR-B9) and light physics (FR-B11) in js/physics.js.
Break-by-drag (FR-B4) is P1: implement it only if it works with the physics; otherwise use
the rigid-group fallback described in the spec and tell me what you changed.
Verify UT-3. Commit and stop.
```

## Prompt 6: Build M4 (delight and honesty)

```
Implement Milestone M4: group states and messages (FR-B8, including the separate-pieces case
from AT-7), the O-O hint (FR-B13), the Collection strip (FR-B10, 14 slots), hands-per-column toggle and column highlight
(FR-A5, FR-A6), the CO model-limit card (FR-B12, for C=O), the footer (FR-L3),
prefers-reduced-motion, and the keyboard fallback. Verify UT-7 and UT-8. Commit and stop.
```

## Prompt 7: Build M5 (QA and docs)

```
Implement Milestone M5. Run every acceptance test in SPEC.md section 11 and report a table
of PASS / FAIL / NOT RUN (with reason) for each. Fix failures. Then write README.md:
how to run, how to add an atom or substance, data source and license, a list of every string
that still needs a native speaker review (DE and VI), the Vietnamese naming-convention question,
and an empty "Child test notes" section. Do not mark any test PASS that you did not run.
```

---

## Tips

- Use Prompt 1 even if you are in a hurry. Reading the summary it writes is the cheapest way to catch misunderstandings.
- After M1, **give it to your son for 10 minutes without explaining anything** and watch where he gets stuck. That feedback is worth more than any spec change. Write what you see in the README under "Child test notes" and paste it into Prompt 4.
- German and Vietnamese texts are drafts. Let a native speaker (or his teacher) review them before he relies on them.
