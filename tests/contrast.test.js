'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Data = require('../js/data.js');

// SPEC section 10: contrast WCAG AA for text (4.5:1 for normal text).
function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const CSS = fs.readFileSync(path.join(__dirname, '../css/style.css'), 'utf8');
const token = (name) => {
  const m = CSS.match(new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{6})'));
  assert.ok(m, 'CSS token --' + name + ' not found');
  return m[1];
};

test('text on every playable atom meets WCAG AA (4.5:1)', () => {
  for (const [sym, s] of Object.entries(Data.ATOM_STYLE)) {
    assert.ok(ratio(s.ink, s.fill) >= 4.5, `${sym}: ${ratio(s.ink, s.fill).toFixed(2)}`);
  }
});

test('main CSS text colours meet WCAG AA on the surfaces they are used on', () => {
  const ink = token('ink'), soft = token('ink-soft'), muted = token('muted');
  const bg = token('bg'), panel = token('panel'), accent = token('accent'), ok = token('ok');
  const checks = [
    ['ink on panel', ink, panel], ['ink on bg', ink, bg],
    ['ink-soft on panel', soft, panel], ['ink-soft on bg', soft, bg],
    ['muted on panel (formula)', muted, panel], ['muted on bg (locked slot)', muted, bg],
    ['white on accent (buttons)', '#ffffff', accent],
    ['ok on known label', ok, '#f0fdf4']
  ];
  for (const [name, fg, back] of checks) assert.ok(ratio(fg, back) >= 4.5, `${name}: ${ratio(fg, back).toFixed(2)}`);
});
