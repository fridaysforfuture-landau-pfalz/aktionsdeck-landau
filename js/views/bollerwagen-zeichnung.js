// js/views/bollerwagen-zeichnung.js
// Vereinfachte Zeichnungen (SVG) für die Aufbau-Anleitung des Bollerwagens (Etappe 15, seit 1.6.2).
// Alle Teile haben einen festen Platz. Jeder Schritt zeigt, was schon steht, und hebt das Neue hervor.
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
  'klemmen': [['plus', 'M94 226 H140'], ['minus', 'M94 246 H140'], 'zwei Klemmkabel vom Akku zum Konverter'],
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

export const WOERTER = Object.keys(TEILE).concat(Object.keys(KABEL), ['wagen', 'an']);

function teil(name, neu, ohneZweite) {
  const t = TEILE[name];
  const x = t[0], y = t[1], b = t[2], h = t[3];
  const g = s('g', { class: 'bz-teil' + (neu ? ' neu' : '') },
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

function kabel(name, neu) {
  const g = s('g', { class: 'bz-kabel' + (neu ? ' neu' : '') });
  KABEL[name].forEach(function (k) {
    if (Array.isArray(k)) g.append(s('path', { d: k[1], class: 'bz-' + k[0] }));
  });
  return g;
}

// Der beladene Wagen (erster Schritt)
function wagen(zweiBoxen) {
  const g = s('g', { class: 'bz-teil' },
    s('path', { d: 'M318 150 L372 70 M360 62 L384 78', class: 'bz-griff' }));
  const kisten = zweiBoxen
    ? [[90, 62, 64, 84, 'Box'], [162, 62, 64, 84, 'Box'], [234, 100, 76, 46, 'Akku']]
    : [[104, 62, 72, 84, 'Box'], [196, 100, 90, 46, 'Akku']];
  kisten.forEach(function (k) {
    g.append(s('rect', { x: k[0], y: k[1], width: k[2], height: k[3], rx: 6 }));
    if (k[4] === 'Box') g.append(s('circle', { cx: k[0] + k[2] / 2, cy: k[1] + 34, r: 16 }));
    g.append(s('text', { x: k[0] + k[2] / 2, y: k[1] + (k[4] === 'Box' ? 72 : 28) }, k[4]));
  });
  g.append(
    s('rect', { x: 76, y: 146, width: 244, height: 48, rx: 6, class: 'bz-wanne' }),
    s('text', { x: 198, y: 175 }, 'Bollerwagen'),
    s('circle', { cx: 122, cy: 210, r: 22 }), s('circle', { cx: 122, cy: 210, r: 5 }),
    s('circle', { cx: 274, cy: 210, r: 22 }), s('circle', { cx: 274, cy: 210, r: 5 })
  );
  return g;
}

function wellen(name) {
  const t = TEILE[name];
  const x = t[0], y = t[1] + 43;
  return s('g', { class: 'bz-wellen' },
    s('path', { d: 'M' + (x - 5) + ' ' + (y - 12) + ' q-8 12 0 24' }),
    s('path', { d: 'M' + (x - 12) + ' ' + (y - 19) + ' q-13 19 0 38' }));
}

// da = alles, was nach diesem Schritt steht; neu = was in diesem Schritt dazukommt;
// alle = alles, was der Aufbau überhaupt braucht (daran erkennt die Zeichnung, ob es eine zweite Box gibt)
export function zeichnung(da, neu, alle) {
  const hat = function (w) { return da.indexOf(w) >= 0; };
  const istNeu = function (w) { return neu.indexOf(w) >= 0; };
  const zwei = alle.indexOf('box2') >= 0;
  if (istNeu('wagen')) {
    return s('svg', { viewBox: '0 0 400 270', role: 'img', class: 'bz', 'aria-label': 'Zeichnung: Bollerwagen, beladen mit ' + (zwei ? 'zwei Boxen' : 'einer Box') + ' und Akku' },
      wagen(zwei));
  }
  const namen = neu.map(function (w) {
    if (TEILE[w]) return TEILE[w][5];
    const k = KABEL[w];
    return k ? k[k.length - 1] : '';
  }).filter(Boolean);
  const bild = s('svg', {
    viewBox: '0 0 400 270', role: 'img', class: 'bz',
    'aria-label': 'Zeichnung: ' + (namen.length ? 'neu in diesem Schritt: ' + namen.join(', ') : 'der ganze Aufbau')
  });
  Object.keys(KABEL).filter(hat).forEach(function (w) { bild.append(kabel(w, istNeu(w))); });
  Object.keys(TEILE).filter(hat).forEach(function (w) { bild.append(teil(w, istNeu(w), !zwei)); });
  if (istNeu('an')) ['box1', 'box2'].filter(hat).forEach(function (w) { bild.append(wellen(w)); });
  return bild;
}
