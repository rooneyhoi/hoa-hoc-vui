/* Chemie Funny: UI strings (UMD).
 * All UI text goes through t(key, params). Missing keys fall back to English, then to the key.
 * M1 ships English only; German and Vietnamese tables are added in M2.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CFI18n = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LANGS = ['en', 'de', 'vi'];

  var TABLES = {
    en: {
      'app.title': 'Chemie Funny',
      'shelf.label': 'Atoms',
      'shelf.add': 'Add {sym} ({hands} hands)',
      'hands.label': 'Free hands',
      'formula.empty': 'Add atoms and connect them hand to hand',
      'canvas.hint': 'Tap an atom on the shelf to add it here',
      'canvas.aria': 'Experiment table',
      'inspector.full': '{sym} has {hands} hands: {sum} = {hands}',
      'inspector.open': '{sym} has {hands} hands: {sum} = {hands} ({free} free)',
      'bond.aria': 'Bond of order {order}. Tap to change.',
      'atom.aria': '{sym} atom, {free} free hands'
    },
    de: {},
    vi: {}
  };

  var lang = 'en';

  function setLang(next) {
    if (LANGS.indexOf(next) !== -1) lang = next;
    return lang;
  }

  function getLang() { return lang; }

  function lookup(key, l) {
    var table = TABLES[l];
    return table && Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
  }

  function t(key, params) {
    var s = lookup(key, lang);
    if (s === undefined) s = lookup(key, 'en');
    if (s === undefined) return key;
    if (params) {
      s = s.replace(/\{(\w+)\}/g, function (m, name) {
        return Object.prototype.hasOwnProperty.call(params, name) ? params[name] : m;
      });
    }
    return s;
  }

  // Fill every [data-i18n] element (text) and [data-i18n-aria] (aria-label) under `rootEl`.
  function applyToDom(rootEl) {
    var scope = rootEl || document;
    Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n]'), function (n) {
      n.textContent = t(n.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n-aria]'), function (n) {
      n.setAttribute('aria-label', t(n.getAttribute('data-i18n-aria')));
    });
    if (typeof document !== 'undefined') document.documentElement.setAttribute('lang', lang);
  }

  return { LANGS: LANGS, TABLES: TABLES, t: t, setLang: setLang, getLang: getLang, applyToDom: applyToDom };
}));
