// js/views/bollerwagen-zeichnung.js
// Vereinfachte Zeichnungen (SVG) für die Aufbau-Anleitung des Bollerwagens (Etappe 15, seit 1.6.2).
// Steckplan (zeichnung): Alle Teile haben einen festen Platz. Jeder Schritt zeigt, was schon steckt, und hebt
// hervor, was dazukommt (grün) oder abgezogen wird (rot gestrichelt).
// Eigene Bilder (eigenesBild, seit 1.6.4): beladener Wagen, Schalter an/aus, Regler, Pfeifen.
// Farben nur über Klassen (css/components.css, „bz-…“), damit es hell und dunkel passt.

const NS = 'http://www.w3.org/2000/svg';

function s(tag, attr, ...kinder) {
  const e = document.createElementNS(NS, tag);
  Object.keys(attr || {}).forEach(function (k) { e.setAttribute(k, attr[k]); });
  kinder.forEach(function (k) { if (k) e.append(k); });
  return e;
}

// Teile: [x, y, Breite, Höhe, Beschriftung (Zeilen), Name zum Vorlesen]
const TEILE = {
  akku: [10, 212, 84, 48, ['LKW-Akku'], 'Akku'],
  konverter: [140, 212, 84, 48, ['Konverter'], 'Konverter'],
  leiste: [272, 212, 104, 48, ['Mehrfach-', 'steckdose'], 'Mehrfachsteckdose'],
  box1: [290, 8, 74, 80, ['Box vorne'], 'vordere Box'],
  box2: [290, 108, 74, 80, ['Box hinten'], 'hintere Box'],
  mischpult: [146, 66, 90, 56, ['Mischpult'], 'Mischpult'],
  funk: [8, 14, 92, 38, ['Funkmikro'], 'Funkmikro mit Adapter'],
  mikro: [8, 74, 92, 38, ['Kabelmikro'], 'Kabelmikro'],
  handy: [8, 134, 92, 38, ['Handy'], 'Handy oder Laptop'],
  zweites: [8, 74, 92, 44, ['Kabelmikro', 'oder Handy'], 'Kabelmikro oder Handy']
};

// Kabel: [Art, Weg, Name zum Vorlesen]
const KABEL = {
  'klemme-plus': [['plus', 'M94 226 H140'], 'Plus vom Akku zum Konverter'],
  'klemme-minus': [['minus', 'M94 246 H140'], 'Minus vom Akku zum Konverter'],
  'strom-leiste': [['strom', 'M224 236 H272'], 'Strom vom Konverter zur Mehrfachsteckdose'],
  'strom-box1': [['strom', 'M366 212 V204 H388 V48 H364'], 'Strom für die vordere Box'],
  'strom-box2': [['strom', 'M336 212 V188'], 'Strom für die hintere Box'],
  'strom-mischpult': [['strom', 'M288 212 V200 H190 V122'], 'Strom für das Mischpult'],
  'strom-direkt': [['strom', 'M224 236 H388 V48 H364'], 'Strom vom Konverter direkt zur Box'],
  'ton-box1': [['ton', 'M236 82 C264 82 262 48 290 48'], 'XLR-Kabel vom Mischpult zur vorderen Box'],
  'ton-box2': [['ton', 'M236 106 C264 106 262 148 290 148'], 'XLR-Kabel vom Mischpult zur hinteren Box'],
  'ton-durch': [['ton', 'M290 72 C256 78 256 126 290 132'], 'XLR-Kabel von der vorderen zur hinteren Box'],
  'funk-mischpult': [['ton', 'M100 33 C128 33 120 78 146 78'], 'Funkmikro am Mischpult'],
  'mikro-mischpult': [['ton', 'M100 93 H146'], 'Kabelmikro am Mischpult'],
  'handy-mischpult': [['ton', 'M100 153 C128 153 120 110 146 110'], 'Handy am Mischpult'],
  'funk-box': [['ton', 'M100 33 C180 33 210 28 290 28'], 'Funkmikro an der Box'],
  'mikro-box': [['ton', 'M100 93 C190 93 200 46 290 46'], 'Kabelmikro an der vorderen Box'],
  'zweites-box': [['ton', 'M100 96 C190 96 200 56 290 56'], 'Kabelmikro oder Handy an der Box'],
  'handy-box': [['ton', 'M100 153 C200 153 200 62 290 62'], 'Handy an der vorderen Box']
};

export const WOERTER = Object.keys(TEILE).concat(Object.keys(KABEL));

// Sammelwörter für „Weg: …“
export const GRUPPEN = {
  ton: WOERTER.filter(function (w) { return /^(ton-|funk|mikro|handy|zweites)/.test(w); }),
  strom: WOERTER.filter(function (w) { return /^strom-/.test(w); })
};

function teil(name, marke, ohneZweite) {
  const t = TEILE[name];
  const x = t[0], y = t[1], b = t[2], h = t[3];
  const g = s('g', { class: 'bz-teil' + marke },
    s('rect', { x: x, y: y, width: b, height: h, rx: 6 }));
  const box = name === 'box1' || name === 'box2';
  if (box) {
    g.append(s('circle', { cx: x + b / 2, cy: y + 16, r: 7 }), s('circle', { cx: x + b / 2, cy: y + 43, r: 16 }));
  }
  if (name === 'akku') {
    g.append(s('text', { x: x + b - 10, y: y + 18, class: 'bz-plus' }, '+'), s('text', { x: x + b - 10, y: y + 39, class: 'bz-minus' }, '−'));
  }
  const zeilen = ohneZweite && name === 'box1' ? ['Box'] : t[4];
  zeilen.forEach(function (z, i) {
    g.append(s('text', {
      x: name === 'akku' ? x + 35 : x + b / 2,
      y: box ? y + h - 7 : y + h / 2 + 4 + (i - (zeilen.length - 1) / 2) * 14
    }, z));
  });
  return g;
}

function kabel(name, marke) {
  const g = s('g', { class: 'bz-kabel' + marke });
  KABEL[name].forEach(function (k) {
    if (Array.isArray(k)) g.append(s('path', { d: k[1], class: 'bz-' + k[0] }));
  });
  return g;
}

// ---- Eigene Bilder ----

function rahmen(name, ...kinder) {
  return s('svg', { viewBox: '0 0 400 270', role: 'img', class: 'bz', 'aria-label': 'Zeichnung: ' + name }, ...kinder);
}

function kiste(x, y, b, h, text) {
  return s('g', { class: 'bz-teil' },
    s('rect', { x: x, y: y, width: b, height: h, rx: 6 }),
    s('text', { x: x + b / 2, y: y + h / 2 + 4 }, text));
}

function lautsprecher(x, y, b, h, text) {
  const g = s('g', { class: 'bz-teil' },
    s('rect', { x: x, y: y, width: b, height: h, rx: 6 }),
    s('circle', { cx: x + b / 2, cy: y + h * 0.2, r: b * 0.1 }),
    s('circle', { cx: x + b / 2, cy: y + h * 0.52, r: b * 0.25 }));
  if (text) g.append(s('text', { x: x + b / 2, y: y + h - 14 }, text));
  return g;
}

// Beladener Wagen aus Holz: Box, Akku, Box (bei einer Box: Box, Akku), das Mischpult liegt auf dem Akku
function wagen(alle) {
  const zwei = alle.indexOf('box2') >= 0;
  const pult = alle.indexOf('mischpult') >= 0;
  const g = s('g', null, s('path', { d: 'M322 186 L368 92 M354 85 L382 99', class: 'bz-griff' }));
  if (zwei) {
    g.append(lautsprecher(80, 44, 74, 110, 'Box'), kiste(160, 106, 76, 48, 'Akku'), lautsprecher(242, 44, 74, 110, 'Box'));
    if (pult) g.append(kiste(160, 66, 76, 34, 'Mischpult'));
  } else {
    g.append(lautsprecher(100, 44, 82, 110, 'Box'), kiste(200, 106, 90, 48, 'Akku'));
  }
  // Seitenwand aus drei Brettern mit Pfosten
  [150, 168, 186].forEach(function (y) { g.append(s('rect', { x: 72, y: y, width: 252, height: 16, rx: 2, class: 'bz-holz' })); });
  [84, 191, 298].forEach(function (x) { g.append(s('rect', { x: x, y: 146, width: 14, height: 60, rx: 2, class: 'bz-holz' })); });
  [122, 274].forEach(function (x) {
    g.append(s('g', { class: 'bz-rad' },
      s('circle', { cx: x, cy: 222, r: 26 }),
      s('path', { d: 'M' + (x - 26) + ' 222 h52 M' + x + ' 196 v52 M' + (x - 18) + ' 204 l36 36 M' + (x + 18) + ' 204 l-36 36' }),
      s('circle', { cx: x, cy: 222, r: 6 })));
  });
  return rahmen('Bollerwagen, beladen mit ' + (zwei ? 'Box, Akku, Box' : 'Box und Akku') + (pult ? ' und Mischpult' : ''), g);
}

// Kleines Bild für den Knopf „Bollerwagen“ im Material
export function holzwagenSymbol() {
  return s('svg', { viewBox: '0 0 40 28', class: 'boller-symbol', 'aria-hidden': 'true' },
    s('path', { d: 'M29 13 L36 3 M33.5 1.5 L38.5 4.5', class: 'bz-griff' }),
    s('rect', { x: 3, y: 8, width: 27, height: 5, rx: 1, class: 'bz-holz' }),
    s('rect', { x: 3, y: 13, width: 27, height: 5, rx: 1, class: 'bz-holz' }),
    s('rect', { x: 5, y: 6, width: 3, height: 13, rx: 0.5, class: 'bz-holz' }),
    s('rect', { x: 25, y: 6, width: 3, height: 13, rx: 0.5, class: 'bz-holz' }),
    ...[9, 24].map(function (x) {
      return s('g', { class: 'bz-rad' }, s('circle', { cx: x, cy: 21.5, r: 4.5 }), s('path', { d: 'M' + (x - 4.5) + ' 21.5 h9 M' + x + ' 17 v9' }));
    }));
}

// Geräte mit großem Schalter
function schalter(namen, an) {
  const b = namen.length > 1 ? 160 : 200;
  const luecke = 24;
  const start = 200 - (namen.length * b + (namen.length - 1) * luecke) / 2;
  return rahmen(namen.join(' und ') + (an ? ' einschalten' : ' ist aus'), ...namen.map(function (name, i) {
    const x = start + i * (b + luecke);
    const m = x + b / 2;
    return s('g', { class: 'bz-schalter ' + (an ? 'an' : 'aus') },
      s('g', { class: 'bz-teil' }, s('rect', { x: x, y: 24, width: b, height: 222, rx: 12 })),
      s('text', { x: m, y: 62, class: 'bz-gross' }, name),
      s('rect', { x: m - 36, y: 84, width: 72, height: 108, rx: 12, class: 'bz-wippe' }),
      s('rect', { x: m - 28, y: an ? 92 : 140, width: 56, height: 44, rx: 8, class: 'bz-taste' }),
      s('text', { x: m, y: 228, class: 'bz-gross bz-stand' }, an ? 'AN' : 'AUS'));
  }));
}

// Drehregler: ganz runter oder langsam lauter
function regler(leise) {
  return rahmen(leise ? 'Lautstärke ganz runter' : 'Lautstärke langsam lauter',
    s('g', { class: 'bz-regler' },
      s('path', { d: 'M137 188 A90 90 0 1 1 263 188', class: 'bz-skala' }),
      leise ? null : s('path', { d: 'M137 188 A90 90 0 0 1 155 46', class: 'bz-bogen' }),
      leise ? null : s('path', { d: 'M138 44 L158 44 L153 63', class: 'bz-bogen' }),
      s('circle', { cx: 200, cy: 125, r: 62 }),
      s('path', { d: leise ? 'M172 153 L157 168' : 'M178 91 L167 74', class: 'bz-zeiger' })),
    s('text', { x: 118, y: 214, class: 'bz-gross' }, '0'),
    s('text', { x: 284, y: 214, class: 'bz-gross' }, '10'));
}

// Rückkopplung: Mikro nicht vor die Box
function pfeifen() {
  function mikro(x) {
    return s('g', { class: 'bz-mikro' },
      s('path', { d: 'M' + x + ' 120 V206' }),
      s('circle', { cx: x, cy: 104, r: 17 }));
  }
  return rahmen('Mikro nicht vor die Box halten, sondern dahinter',
    lautsprecher(168, 62, 84, 130, 'Box'),
    s('g', { class: 'bz-wellen' }, s('path', { d: 'M264 106 q12 22 0 44' }), s('path', { d: 'M276 94 q20 34 0 68' })),
    mikro(334), mikro(74),
    s('path', { d: 'M318 34 l32 32 M350 34 l-32 32', class: 'bz-nein' }),
    s('path', { d: 'M56 50 l13 14 l24 -28', class: 'bz-ja' }));
}

// text = Zeile hinter „Bild:“; alle = alles, was der Aufbau braucht. Unbekannt -> null
export function eigenesBild(text, alle) {
  const m = String(text || '').trim().match(/^(\S+)\s*(.*)$/);
  if (!m) return null;
  const art = m[1].toLowerCase();
  const namen = m[2].split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2);
  if (art === 'wagen') return wagen(alle);
  if ((art === 'an' || art === 'aus') && namen.length) return schalter(namen, art === 'an');
  if (art === 'leise' || art === 'lauter') return regler(art === 'leise');
  if (art === 'pfeifen') return pfeifen();
  return null;
}

// ---- Steckplan ----

// da = alles, was in diesem Schritt zu sehen ist; neu = kommt dazu; weg = wird abgezogen;
// alle = alles, was der Aufbau überhaupt braucht (daran erkennt die Zeichnung, ob es eine zweite Box gibt)
export function zeichnung(da, neu, weg, alle) {
  const hat = function (w) { return da.indexOf(w) >= 0; };
  const marke = function (w) { return neu.indexOf(w) >= 0 ? ' neu' : (weg.indexOf(w) >= 0 ? ' weg' : ''); };
  const zwei = alle.indexOf('box2') >= 0;
  const namen = neu.concat(weg).map(function (w) {
    if (TEILE[w]) return TEILE[w][5];
    const k = KABEL[w];
    return k ? k[k.length - 1] : '';
  }).filter(Boolean);
  const bild = rahmen('Steckplan. ' + (neu.length ? 'Neu: ' : 'Abziehen: ') + namen.join(', '));
  Object.keys(KABEL).filter(hat).forEach(function (w) { bild.append(kabel(w, marke(w))); });
  Object.keys(TEILE).filter(hat).forEach(function (w) { bild.append(teil(w, marke(w), !zwei)); });
  return bild;
}
