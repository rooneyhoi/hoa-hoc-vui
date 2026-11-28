'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
const Data = require('../js/data.js');

const SOURCE = fs.readFileSync(path.join(__dirname, '../js/i18n.js'), 'utf8');

// AT-19: i18n completeness.
test('AT-19: every English key exists in de and vi, and nothing extra exists', () => {
  const en = Object.keys(I.TABLES.en);
  for (const lang of ['de', 'vi']) {
    const keys = Object.keys(I.TABLES[lang]);
    assert.deepEqual(en.filter((k) => !keys.includes(k)), [], `${lang} is missing keys`);
    assert.deepEqual(keys.filter((k) => !en.includes(k)), [], `${lang} has unknown keys`);
    for (const k of keys) assert.ok(I.TABLES[lang][k].trim().length > 0, `${lang}.${k} is empty`);
  }
});

test('AT-19: every library entry has a name and a fun fact; every playable atom has a fact', () => {
  for (const s of Data.LIBRARY) {
    for (const part of ['name', 'fact']) assert.ok(I.TABLES.en[`lib.${s.id}.${part}`], `lib.${s.id}.${part}`);
  }
  for (const sym of Object.keys(Data.VALENCE)) assert.ok(I.TABLES.en[`atomfact.${sym}`], `atomfact.${sym}`);
  // Every element category has a label.
  for (const e of Data.ELEMENTS) assert.ok(I.TABLES.en['cat.' + e.category.replace(/ /g, '-')], e.category);
});

test('AT-19: placeholders match between languages', () => {
  const holders = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
  for (const k of Object.keys(I.TABLES.en)) {
    for (const lang of ['de', 'vi']) assert.equal(holders(I.TABLES[lang][k]), holders(I.TABLES.en[k]), `${lang}.${k}`);
  }
});

test('AT-19: the de and vi blocks carry the REVIEW marker (CLAUDE.md rule)', () => {
  const marker = 'REVIEW: needs native check';
  const de = SOURCE.slice(SOURCE.indexOf('// ---- de'), SOURCE.indexOf('// ---- vi'));
  const vi = SOURCE.slice(SOURCE.indexOf('// ---- vi'));
  assert.ok(de.includes(marker), 'de block');
  assert.ok(vi.includes(marker), 'vi block');
  assert.ok(de.length > 1000 && vi.length > 1000, 'blocks were located correctly');
});

test('FR-L2: Vietnamese diacritics survive in the strings', () => {
  assert.equal(I.TABLES.vi['hands.label'], 'Số tay còn trống');
  assert.equal(I.TABLES.vi['lib.calciumCarbonate.name'].toLowerCase().startsWith('đá vôi'), true);
  // The source file is UTF-8 without replacement characters.
  assert.ok(!SOURCE.includes('�'));
});

test('t() substitutes params, falls back to English and then to the key', () => {
  I.setLang('de');
  assert.equal(I.t('inspector.full', { sym: 'C', hands: 4, sum: '2 + 1 + 1' }), 'C hat 4 Hände: 2 + 1 + 1 = 4');
  assert.equal(I.t('no.such.key'), 'no.such.key');
  I.setLang('vi');
  assert.equal(I.t('hands.label'), 'Số tay còn trống');
  I.setLang('xx');
  assert.equal(I.getLang(), 'vi', 'unknown language is ignored');
  I.setLang('en');
});

test('detectLang maps navigator.language, default English', () => {
  assert.equal(I.detectLang('de-DE'), 'de');
  assert.equal(I.detectLang('vi'), 'vi');
  assert.equal(I.detectLang('en-US'), 'en');
  assert.equal(I.detectLang('fr-FR'), 'en');
  assert.equal(I.detectLang(undefined), 'en');
});
