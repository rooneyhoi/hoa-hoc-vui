/* Chemie Funny: UI strings (UMD).
 * All UI text goes through t(key, params). Missing keys fall back to English, then to the key.
 * Element names live in data.js; everything else the child reads is here.
 *
 * German and Vietnamese are DRAFTS. Every block below carries the marker
 * "REVIEW: needs native check"; tests/i18n.test.js checks that the marker is present.
 * That test finds each language block by its dashed section comment, so keep those comments.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CFI18n = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LANGS = ['en', 'de', 'vi'];

  var TABLES = {
    // ---- en
    en: {
      'app.title': 'Chemie Funny',
      'lang.label': 'Language',
      'lang.name.en': 'English',
      'lang.name.de': 'Deutsch',
      'lang.name.vi': 'Tiếng Việt',
      'shelf.label': 'Atoms',
      'shelf.add': 'Add {sym} ({hands} hands)',
      'table.open': 'Periodic table',
      'table.close': 'Hide table',
      'table.hands': 'Show hands per column',
      'table.handsRow': 'hands',
      'table.column': 'Same column, same number of hands',
      'table.tile': '{name} ({sym}), {z} protons',
      'table.tilePlayable': '{name} ({sym}), {z} protons, playable atom with {hands} hands',
      'info.close': 'Close',
      'info.protons': 'Number of protons',
      'info.weight': 'Weight',
      'info.weightUnit': 'in atomic mass units',
      'info.group': 'Group',
      'info.period': 'Period',
      'info.category': 'Category',
      'info.none': '—',
      'info.hands': 'Usually {n} hands',
      'info.add': 'Add to canvas',
      'cat.alkali-metal': 'Alkali metal',
      'cat.alkaline-earth-metal': 'Alkaline earth metal',
      'cat.transition-metal': 'Transition metal',
      'cat.post-transition-metal': 'Post-transition metal',
      'cat.metalloid': 'Metalloid',
      'cat.nonmetal': 'Nonmetal',
      'cat.halogen': 'Halogen',
      'cat.noble-gas': 'Noble gas',
      'cat.lanthanide': 'Lanthanide',
      'cat.actinide': 'Actinide',
      'hands.label': 'Free hands',
      'formula.empty': 'Add atoms and connect them hand to hand',
      'canvas.hint': 'Tap an atom on the shelf to add it here',
      'canvas.aria': 'Experiment table',
      'inspector.full': '{sym} has {hands} hands: {sum} = {hands}',
      'inspector.open': '{sym} has {hands} hands: {sum} = {hands} ({free} free)',
      'bond.aria': 'Bond of order {order}. Tap to change.',
      'atom.aria': '{sym} atom, {free} free hands',
      'controls.undo': 'Undo',
      'controls.clear': 'Clear all',
      'controls.clearConfirm': 'Remove all atoms?',
      'controls.trash': 'Trash',
      'controls.trashAria': 'Drag an atom here to delete it',
      'group.open.one': '1 hand still free',
      'group.open.many': '{n} hands still free',
      'group.closed': 'All hands are holding on',
      'group.unknown': 'All hands are holding on, but does this substance really exist? Chemists have to experiment to find out.',
      'group.ooHint': 'Here one O holds hands with another O. Our model allows it, but O–O links are rare: in most substances O holds hands with other elements.',
      'group.separate': 'Separate pieces, not one substance.',
      'group.coLimit': 'Carbon monoxide (CO) is a real, poisonous gas. Our simple hands model can\'t fully explain it. That is where you will learn more in higher grades.',
      'collection.title': 'Collection',
      'collection.hint': 'Uses: {atoms}',
      'collection.found': '{name}: found',
      'collection.notFound': 'Not found yet. Tap for a hint.',
      'footer.simplified': 'This model is simplified. Higher grades will add more.',
      'lib.water.name': 'water',
      'lib.water.fact': 'Most of Earth\'s surface (about 70%) is covered by water.',
      'lib.carbonDioxide.name': 'carbon dioxide',
      'lib.carbonDioxide.fact': 'The bubbles in fizzy drinks are carbon dioxide gas.',
      'lib.tableSalt.name': 'table salt (sodium chloride)',
      'lib.tableSalt.fact': 'Most of the salt in sea water is NaCl.',
      'lib.methane.name': 'methane',
      'lib.methane.fact': 'Methane is the main gas in natural gas, which many homes use for cooking and heating.',
      'lib.calciumCarbonate.name': 'limestone / chalk (calcium carbonate)',
      'lib.calciumCarbonate.fact': 'Chalk and seashells are mostly CaCO₃.',
      'lib.magnesiumOxide.name': 'magnesium oxide',
      'lib.magnesiumOxide.fact': 'Magnesium burns with a bright white flame and leaves a white powder, magnesium oxide.',
      'lib.ammonia.name': 'ammonia',
      'lib.ammonia.fact': 'Ammonia has a sharp smell and is used to make fertilizers.',
      'lib.hydrogenChloride.name': 'hydrogen chloride',
      'lib.hydrogenChloride.fact': 'Your stomach makes hydrochloric acid, which is HCl in water, to help digest food.',
      'lib.hydrogenSulfide.name': 'hydrogen sulfide',
      'lib.hydrogenSulfide.fact': 'Hydrogen sulfide smells like rotten eggs.',
      'lib.oxygen.name': 'oxygen (the air we breathe)',
      'lib.oxygen.fact': 'About one fifth of the air is oxygen.',
      'lib.nitrogen.name': 'nitrogen',
      'lib.nitrogen.fact': 'About four fifths of the air is nitrogen.',
      'lib.hydrogen.name': 'hydrogen (the lightest gas)',
      'lib.hydrogen.fact': 'Hydrogen is the lightest gas there is.',
      'lib.chlorine.name': 'chlorine',
      'lib.chlorine.fact': 'Chlorine gas is yellow-green and has a sharp smell.',
      'lib.quicklime.name': 'quicklime (calcium oxide)',
      'lib.quicklime.fact': 'Quicklime is made by heating limestone, and it gets hot when water is added.',
      'atomfact.H': 'Hydrogen is the lightest atom.',
      'atomfact.C': 'Diamonds and pencil lead are both made of carbon.',
      'atomfact.N': 'Most of the air we breathe is nitrogen.',
      'atomfact.O': 'We need oxygen to breathe.',
      'atomfact.Na': 'Sodium is a soft metal that reacts strongly with water.',
      'atomfact.Mg': 'Magnesium burns with a very bright white light.',
      'atomfact.S': 'Sulfur is a yellow solid, often found near volcanoes.',
      'atomfact.Cl': 'Chlorine is a yellow-green gas.',
      'atomfact.Ca': 'Calcium helps build strong bones and teeth.'
    },

    // ---- de
    // REVIEW: needs native check (every string in this block)
    de: {
      'app.title': 'Chemie Funny',
      'lang.label': 'Sprache',
      'lang.name.en': 'English',
      'lang.name.de': 'Deutsch',
      'lang.name.vi': 'Tiếng Việt',
      'shelf.label': 'Atome',
      'shelf.add': '{sym} hinzufügen ({hands} Hände)',
      'table.open': 'Periodensystem',
      'table.close': 'Tabelle ausblenden',
      'table.hands': 'Hände pro Spalte zeigen',
      'table.handsRow': 'Hände',
      'table.column': 'Gleiche Spalte, gleich viele Hände',
      'table.tile': '{name} ({sym}), {z} Protonen',
      'table.tilePlayable': '{name} ({sym}), {z} Protonen, spielbares Atom mit {hands} Händen',
      'info.close': 'Schließen',
      'info.protons': 'Anzahl der Protonen',
      'info.weight': 'Gewicht',
      'info.weightUnit': 'in atomaren Masseneinheiten',
      'info.group': 'Gruppe',
      'info.period': 'Periode',
      'info.category': 'Kategorie',
      'info.none': '—',
      'info.hands': 'Meistens {n} Hände',
      'info.add': 'Auf den Tisch legen',
      'cat.alkali-metal': 'Alkalimetall',
      'cat.alkaline-earth-metal': 'Erdalkalimetall',
      'cat.transition-metal': 'Übergangsmetall',
      'cat.post-transition-metal': 'Post-Übergangsmetall',
      'cat.metalloid': 'Halbmetall',
      'cat.nonmetal': 'Nichtmetall',
      'cat.halogen': 'Halogen',
      'cat.noble-gas': 'Edelgas',
      'cat.lanthanide': 'Lanthanoid',
      'cat.actinide': 'Actinoid',
      'hands.label': 'Freie Hände',
      'formula.empty': 'Lege Atome auf den Tisch und verbinde sie Hand in Hand',
      'canvas.hint': 'Tippe auf ein Atom im Regal, um es hier hinzulegen',
      'canvas.aria': 'Experimentiertisch',
      'inspector.full': '{sym} hat {hands} Hände: {sum} = {hands}',
      'inspector.open': '{sym} hat {hands} Hände: {sum} = {hands} ({free} frei)',
      'bond.aria': 'Bindung mit {order} Händen. Tippen zum Ändern.',
      'atom.aria': '{sym}-Atom, {free} freie Hände',
      'controls.undo': 'Rückgängig',
      'controls.clear': 'Alles löschen',
      'controls.clearConfirm': 'Alle Atome entfernen?',
      'controls.trash': 'Papierkorb',
      'controls.trashAria': 'Ziehe ein Atom hierher, um es zu löschen',
      'group.open.one': '1 Hand ist noch frei',
      'group.open.many': '{n} Hände sind noch frei',
      'group.closed': 'Alle Hände halten fest',
      'group.unknown': 'Alle Hände halten fest, aber gibt es diesen Stoff wirklich? Das müssen Chemiker durch Experimente herausfinden.',
      'group.ooHint': 'Hier hält ein O die Hand eines anderen O. Unser Modell erlaubt das, aber O–O-Verbindungen sind selten: In den meisten Stoffen hält O die Hände anderer Elemente.',
      'group.separate': 'Getrennte Teile, kein einzelner Stoff.',
      'group.coLimit': 'Kohlenstoffmonoxid (CO) ist ein echtes, giftiges Gas. Unser einfaches Hände-Modell kann es nicht ganz erklären. Das lernst du in höheren Klassen.',
      'collection.title': 'Sammlung',
      'collection.hint': 'Enthält: {atoms}',
      'collection.found': '{name}: gefunden',
      'collection.notFound': 'Noch nicht gefunden. Tippe für einen Hinweis.',
      'footer.simplified': 'Dieses Modell ist vereinfacht. In höheren Klassen kommt mehr dazu.',
      'lib.water.name': 'Wasser',
      'lib.water.fact': 'Etwa 70 % der Erdoberfläche sind von Wasser bedeckt.',
      'lib.carbonDioxide.name': 'Kohlenstoffdioxid',
      'lib.carbonDioxide.fact': 'Die Blasen im Sprudelwasser sind Kohlenstoffdioxid-Gas.',
      'lib.tableSalt.name': 'Kochsalz (Natriumchlorid)',
      'lib.tableSalt.fact': 'Das meiste Salz im Meerwasser ist NaCl.',
      'lib.methane.name': 'Methan',
      'lib.methane.fact': 'Methan ist der Hauptbestandteil von Erdgas, mit dem viele Haushalte kochen und heizen.',
      'lib.calciumCarbonate.name': 'Kalkstein / Kreide (Calciumcarbonat)',
      'lib.calciumCarbonate.fact': 'Kreide und Muschelschalen bestehen größtenteils aus CaCO₃.',
      'lib.magnesiumOxide.name': 'Magnesiumoxid',
      'lib.magnesiumOxide.fact': 'Magnesium verbrennt mit heller weißer Flamme und hinterlässt ein weißes Pulver, Magnesiumoxid.',
      'lib.ammonia.name': 'Ammoniak',
      'lib.ammonia.fact': 'Ammoniak riecht stechend und wird zur Herstellung von Dünger gebraucht.',
      'lib.hydrogenChloride.name': 'Chlorwasserstoff',
      'lib.hydrogenChloride.fact': 'Dein Magen bildet Salzsäure, das ist HCl in Wasser, um das Essen zu verdauen.',
      'lib.hydrogenSulfide.name': 'Schwefelwasserstoff',
      'lib.hydrogenSulfide.fact': 'Schwefelwasserstoff riecht nach faulen Eiern.',
      'lib.oxygen.name': 'Sauerstoff',
      'lib.oxygen.fact': 'Etwa ein Fünftel der Luft ist Sauerstoff.',
      'lib.nitrogen.name': 'Stickstoff',
      'lib.nitrogen.fact': 'Etwa vier Fünftel der Luft sind Stickstoff.',
      'lib.hydrogen.name': 'Wasserstoff',
      'lib.hydrogen.fact': 'Wasserstoff ist das leichteste Gas.',
      'lib.chlorine.name': 'Chlor',
      'lib.chlorine.fact': 'Chlorgas ist gelbgrün und riecht stechend.',
      'lib.quicklime.name': 'Branntkalk (Calciumoxid)',
      'lib.quicklime.fact': 'Branntkalk entsteht beim Erhitzen von Kalkstein und wird heiß, wenn Wasser dazukommt.',
      'atomfact.H': 'Wasserstoff ist das leichteste Atom.',
      'atomfact.C': 'Diamanten und Bleistiftminen bestehen beide aus Kohlenstoff.',
      'atomfact.N': 'Der größte Teil der Luft, die wir atmen, ist Stickstoff.',
      'atomfact.O': 'Wir brauchen Sauerstoff zum Atmen.',
      'atomfact.Na': 'Natrium ist ein weiches Metall, das heftig mit Wasser reagiert.',
      'atomfact.Mg': 'Magnesium verbrennt mit sehr hellem weißem Licht.',
      'atomfact.S': 'Schwefel ist ein gelber Feststoff, den man oft in der Nähe von Vulkanen findet.',
      'atomfact.Cl': 'Chlor ist ein gelbgrünes Gas.',
      'atomfact.Ca': 'Calcium hilft beim Aufbau starker Knochen und Zähne.'
    },

    // ---- vi
    // REVIEW: needs native check (every string in this block)
    vi: {
      'app.title': 'Chemie Funny',
      'lang.label': 'Ngôn ngữ',
      'lang.name.en': 'English',
      'lang.name.de': 'Deutsch',
      'lang.name.vi': 'Tiếng Việt',
      'shelf.label': 'Nguyên tử',
      'shelf.add': 'Thêm {sym} ({hands} tay)',
      'table.open': 'Bảng tuần hoàn',
      'table.close': 'Ẩn bảng',
      'table.hands': 'Hiện số tay theo cột',
      'table.handsRow': 'tay',
      'table.column': 'Cùng cột, cùng số tay',
      'table.tile': '{name} ({sym}), {z} proton',
      'table.tilePlayable': '{name} ({sym}), {z} proton, nguyên tử chơi được có {hands} tay',
      'info.close': 'Đóng',
      'info.protons': 'Số proton',
      'info.weight': 'Khối lượng',
      'info.weightUnit': 'tính theo đơn vị khối lượng nguyên tử',
      'info.group': 'Nhóm',
      'info.period': 'Chu kì',
      'info.category': 'Loại',
      'info.none': '—',
      'info.hands': 'Thường có {n} tay',
      'info.add': 'Đặt lên bàn thí nghiệm',
      'cat.alkali-metal': 'Kim loại kiềm',
      'cat.alkaline-earth-metal': 'Kim loại kiềm thổ',
      'cat.transition-metal': 'Kim loại chuyển tiếp',
      'cat.post-transition-metal': 'Kim loại sau chuyển tiếp',
      'cat.metalloid': 'Á kim',
      'cat.nonmetal': 'Phi kim',
      'cat.halogen': 'Halogen',
      'cat.noble-gas': 'Khí hiếm',
      'cat.lanthanide': 'Lanthanide',
      'cat.actinide': 'Actinide',
      'hands.label': 'Số tay còn trống',
      'formula.empty': 'Đặt nguyên tử lên bàn rồi cho chúng nắm tay nhau',
      'canvas.hint': 'Chạm vào một nguyên tử trên kệ để đặt vào đây',
      'canvas.aria': 'Bàn thí nghiệm',
      'inspector.full': '{sym} có {hands} tay: {sum} = {hands}',
      'inspector.open': '{sym} có {hands} tay: {sum} = {hands} (còn {free} tay trống)',
      'bond.aria': 'Liên kết bậc {order}. Chạm để đổi.',
      'atom.aria': 'Nguyên tử {sym}, còn {free} tay trống',
      'controls.undo': 'Hoàn tác',
      'controls.clear': 'Xóa hết',
      'controls.clearConfirm': 'Xóa tất cả nguyên tử?',
      'controls.trash': 'Thùng rác',
      'controls.trashAria': 'Kéo nguyên tử vào đây để xóa',
      'group.open.one': 'Còn 1 tay trống',
      'group.open.many': 'Còn {n} tay trống',
      'group.closed': 'Tất cả các tay đều đang nắm',
      'group.unknown': 'Tất cả các tay đều đã nắm, nhưng chất này có thật không? Các nhà hóa học phải làm thí nghiệm mới biết.',
      'group.ooHint': 'Ở đây một nguyên tử O nắm tay một nguyên tử O khác. Mô hình của chúng ta cho phép, nhưng liên kết O–O hiếm gặp: trong hầu hết các chất, O nắm tay các nguyên tố khác.',
      'group.separate': 'Các phần riêng rẽ, không phải một chất.',
      'group.coLimit': 'Carbon monoxide (CO) là một chất khí có thật và rất độc. Mô hình bàn tay đơn giản của chúng ta chưa giải thích hết được. Em sẽ học thêm ở các lớp trên.',
      'collection.title': 'Bộ sưu tập',
      'collection.hint': 'Dùng: {atoms}',
      'collection.found': '{name}: đã tìm thấy',
      'collection.notFound': 'Chưa tìm thấy. Chạm để xem gợi ý.',
      'footer.simplified': 'Mô hình này đã được đơn giản hóa. Các lớp trên sẽ học thêm.',
      'lib.water.name': 'nước',
      'lib.water.fact': 'Khoảng 70% bề mặt Trái Đất được bao phủ bởi nước.',
      'lib.carbonDioxide.name': 'carbon dioxide (khí cacbonic)',
      'lib.carbonDioxide.fact': 'Các bọt khí trong nước có ga là khí carbon dioxide.',
      'lib.tableSalt.name': 'muối ăn (sodium chloride)',
      'lib.tableSalt.fact': 'Phần lớn muối trong nước biển là NaCl.',
      'lib.methane.name': 'methane (khí metan)',
      'lib.methane.fact': 'Methane là thành phần chính của khí thiên nhiên, được nhiều nhà dùng để nấu ăn và sưởi ấm.',
      'lib.calciumCarbonate.name': 'đá vôi (calcium carbonate)',
      'lib.calciumCarbonate.fact': 'Phấn và vỏ sò chủ yếu là CaCO₃.',
      'lib.magnesiumOxide.name': 'magnesium oxide (magie oxit)',
      'lib.magnesiumOxide.fact': 'Magnesium cháy với ngọn lửa trắng sáng và để lại bột trắng là magnesium oxide.',
      'lib.ammonia.name': 'amoniac',
      'lib.ammonia.fact': 'Amoniac có mùi hắc và được dùng để sản xuất phân bón.',
      'lib.hydrogenChloride.name': 'hydrogen chloride',
      'lib.hydrogenChloride.fact': 'Dạ dày của em tạo ra axit clohiđric, tức là HCl trong nước, để giúp tiêu hóa thức ăn.',
      'lib.hydrogenSulfide.name': 'hydrogen sulfide',
      'lib.hydrogenSulfide.fact': 'Hydrogen sulfide có mùi như trứng thối.',
      'lib.oxygen.name': 'oxygen (khí oxi)',
      'lib.oxygen.fact': 'Khoảng một phần năm không khí là khí oxi.',
      'lib.nitrogen.name': 'nitrogen (khí nitơ)',
      'lib.nitrogen.fact': 'Khoảng bốn phần năm không khí là khí nitơ.',
      'lib.hydrogen.name': 'hydrogen (khí hiđro)',
      'lib.hydrogen.fact': 'Hydrogen là chất khí nhẹ nhất.',
      'lib.chlorine.name': 'chlorine (khí clo)',
      'lib.chlorine.fact': 'Khí clo có màu vàng lục và mùi hắc.',
      'lib.quicklime.name': 'vôi sống (calcium oxide)',
      'lib.quicklime.fact': 'Vôi sống được làm bằng cách nung đá vôi, và nó nóng lên khi gặp nước.',
      'atomfact.H': 'Hydrogen là nguyên tử nhẹ nhất.',
      'atomfact.C': 'Kim cương và ruột chì bút chì đều được làm từ carbon.',
      'atomfact.N': 'Phần lớn không khí chúng ta hít thở là nitơ.',
      'atomfact.O': 'Chúng ta cần oxi để thở.',
      'atomfact.Na': 'Natri là kim loại mềm, phản ứng mạnh khi gặp nước.',
      'atomfact.Mg': 'Magnesium cháy với ánh sáng trắng rất sáng.',
      'atomfact.S': 'Lưu huỳnh là chất rắn màu vàng, thường thấy gần núi lửa.',
      'atomfact.Cl': 'Clo là chất khí màu vàng lục.',
      'atomfact.Ca': 'Canxi giúp xây dựng xương và răng chắc khỏe.'
    }
  };

  var lang = 'en';

  function setLang(next) {
    if (LANGS.indexOf(next) !== -1) lang = next;
    return lang;
  }

  function getLang() { return lang; }

  // FR-L1: default from navigator.language, fallback English.
  function detectLang(navigatorLanguage) {
    var code = String(navigatorLanguage || '').toLowerCase().slice(0, 2);
    return LANGS.indexOf(code) !== -1 ? code : 'en';
  }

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

  return {
    LANGS: LANGS, TABLES: TABLES, t: t, setLang: setLang, getLang: getLang,
    detectLang: detectLang, applyToDom: applyToDom
  };
}));
