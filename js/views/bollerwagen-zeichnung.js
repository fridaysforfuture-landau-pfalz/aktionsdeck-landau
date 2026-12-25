// js/views/bollerwagen-zeichnung.js
// Vereinfachte Zeichnungen (SVG) für die Aufbau-Anleitung des Bollerwagens (Etappe 15, seit 1.6.2).
// Steckplan (zeichnung): Alle Teile haben einen festen Platz. Jeder Schritt zeigt, was schon steckt, und hebt
// hervor, was dazukommt (grün) oder abgezogen wird (rot gestrichelt).
// Eigene Bilder (eigenesBild, seit 1.6.4): Wagen leer und beladen, Klemmen, Schalter an/aus, Regler, Mischpult, Test, Pfeifen.
// Kabelfarben: Plus rot, Minus blau, Strom orange, Ton lila.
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

function wagenRad(x, y, r) {
  const d = Math.round(r * 0.7);
  return s('g', { class: 'bz-rad' },
    s('circle', { cx: x, cy: y, r: r }),
    s('path', { d: 'M' + (x - r) + ' ' + y + ' h' + 2 * r + ' M' + x + ' ' + (y - r) + ' v' + 2 * r +
      ' M' + (x - d) + ' ' + (y - d) + ' l' + 2 * d + ' ' + 2 * d + ' M' + (x + d) + ' ' + (y - d) + ' l-' + 2 * d + ' ' + 2 * d }),
    s('circle', { cx: x, cy: y, r: 6 }));
}

// Leerer Wagen aus Holz, schräg von oben: So sind alle vier Wände zu sehen
function wagenLeer() {
  const g = s('g', null, s('path', { d: 'M340 150 L378 66 M364 59 L392 73', class: 'bz-griff' }),
    wagenRad(142, 176, 20), wagenRad(310, 176, 20),
    s('path', { d: 'M52 122 L112 62 H344 L284 122 Z', class: 'bz-innen' }));
  // hinten, links, rechts, vorne: je drei Bretter
  [0, 1, 2].forEach(function (i) {
    const y = i * 20;
    g.append(s('rect', { x: 112, y: 62 + y, width: 232, height: 19, rx: 2, class: 'bz-holz' }));
  });
  [0, 1, 2].forEach(function (i) {
    const y = i * 20;
    g.append(s('path', { d: 'M52 ' + (122 + y) + ' L112 ' + (62 + y) + ' v19 L52 ' + (141 + y) + ' Z', class: 'bz-holz' }));
  });
  [0, 1, 2].forEach(function (i) {
    const y = i * 20;
    g.append(s('path', { d: 'M284 ' + (122 + y) + ' L344 ' + (62 + y) + ' v19 L284 ' + (141 + y) + ' Z', class: 'bz-holz' }));
  });
  [0, 1, 2].forEach(function (i) {
    g.append(s('rect', { x: 52, y: 122 + i * 20, width: 232, height: 19, rx: 2, class: 'bz-holz' }));
  });
  [58, 161, 264].forEach(function (x) { g.append(s('rect', { x: x, y: 117, width: 14, height: 70, rx: 2, class: 'bz-holz' })); });
  g.append(wagenRad(100, 212, 26), wagenRad(236, 212, 26));
  return rahmen('leerer Bollerwagen mit allen vier Wänden', g);
}

// Beladener Wagen aus Holz: Box, Akku, Box (bei einer Box: Box, Akku). mitPult: Mischpult liegt auf dem Konverter
function wagen(alle, mitPult) {
  const zwei = alle.indexOf('box2') >= 0;
  const g = s('g', null, s('path', { d: 'M322 186 L368 92 M354 85 L382 99', class: 'bz-griff' }));
  if (zwei) {
    g.append(lautsprecher(80, 44, 74, 110, 'Box'), kiste(160, 106, 76, 48, 'Akku'), lautsprecher(242, 44, 74, 110, 'Box'));
    if (mitPult) {
      const pult = kiste(160, 48, 76, 28, 'Mischpult');
      pult.setAttribute('class', 'bz-teil neu');
      g.append(kiste(160, 78, 76, 26, 'Konverter'), pult);
    }
  } else {
    g.append(lautsprecher(100, 44, 82, 110, 'Box'), kiste(200, 106, 90, 48, 'Akku'));
  }
  // Seitenwand aus drei Brettern mit Pfosten
  [150, 168, 186].forEach(function (y) { g.append(s('rect', { x: 72, y: y, width: 252, height: 16, rx: 2, class: 'bz-holz' })); });
  [84, 191, 298].forEach(function (x) { g.append(s('rect', { x: x, y: 146, width: 14, height: 60, rx: 2, class: 'bz-holz' })); });
  g.append(wagenRad(122, 222, 26), wagenRad(274, 222, 26));
  return rahmen('Bollerwagen, beladen mit ' + (zwei ? 'Box, Akku, Box' : 'Box und Akku') + (mitPult ? ' und Mischpult' : ''), g);
}

// Konverter und Akku mit dem roten (Plus) und dem blauen Kabel (Minus).
// stand: 'konverter' (Klemmen am Konverter), 'liegt' (Konverter auf dem Akku), 'plus', 'minus' (am Akku angeklemmt)
function klemmen(stand) {
  const akku = stand !== 'konverter';
  const plusAn = stand === 'plus' || stand === 'minus';
  const minusAn = stand === 'minus';
  const y = akku ? 62 : 84;   // Oberkante des Konverters
  const g = s('g', null);
  if (akku) {
    g.append(s('g', { class: 'bz-teil' }, s('rect', { x: 60, y: 148, width: 280, height: 104, rx: 8 })),
      s('text', { x: 200, y: 214, class: 'bz-gross' }, 'Akku'),
      s('text', { x: 88, y: 186, class: 'bz-gross bz-plus' }, '+'), s('text', { x: 312, y: 186, class: 'bz-gross bz-minus' }, '−'),
      s('g', { class: 'bz-klemme plus' }, s('rect', { x: 76, y: 132, width: 24, height: 16 })),
      s('g', { class: 'bz-klemme minus' }, s('rect', { x: 300, y: 132, width: 24, height: 16 })));
  }
  g.append(s('g', { class: 'bz-teil' + (stand === 'liegt' ? ' neu' : '') }, s('rect', { x: 125, y: y, width: 150, height: 84, rx: 8 })),
    s('text', { x: 200, y: y + 34, class: 'bz-gross' }, 'Konverter'),
    s('text', { x: 158, y: y + 66, class: 'bz-gross bz-plus' }, '+'), s('text', { x: 242, y: y + 66, class: 'bz-gross bz-minus' }, '−'));
  function seite(art, links, an) {
    const x = function (v) { return links ? v : 400 - v; };
    const k = s('g', { class: 'bz-klemme ' + art });
    // Kabel vom Konverter zum Pol am Akku oder lose daneben
    k.append(s('path', { d: 'M' + x(125) + ' ' + (y + 60) + (an ? ' C' + x(96) + ' ' + (y + 60) + ' ' + x(60) + ' 60 ' + x(88) + ' 126' : ' C' + x(80) + ' ' + (y + 60) + ' ' + x(90) + ' ' + (y - 10) + ' ' + x(34) + ' ' + (y - 6)), class: 'bz-' + art }));
    k.append(s('circle', { cx: x(125), cy: y + 60, r: 9 }));
    if (an) k.append(s('rect', { x: x(88) - 9, y: 110, width: 18, height: 26, rx: 4 }));
    else k.append(s('path', { d: 'M' + x(34) + ' ' + (y - 6) + ' L' + x(14) + ' ' + (y - 16) + ' M' + x(34) + ' ' + (y - 6) + ' L' + x(14) + ' ' + (y + 6), class: 'bz-' + art }));
    if (stand === 'konverter') k.append(s('circle', { cx: x(125), cy: y + 60, r: 18, class: 'bz-ziel' }));
    if (stand === art) k.append(s('circle', { cx: x(88), cy: 126, r: 26, class: 'bz-ziel' }));
    return k;
  }
  g.append(seite('plus', true, plusAn), seite('minus', false, minusAn));
  if (stand === 'liegt') g.append(s('path', { d: 'M200 10 V44 M186 31 L200 46 L214 31', class: 'bz-pfeil' }));
  const wort = {
    konverter: 'rotes Kabel an Plus und blaues Kabel an Minus vom Konverter',
    liegt: 'Konverter liegt auf dem Akku',
    plus: 'rotes Kabel am Pluspol vom Akku',
    minus: 'blaues Kabel am Minuspol vom Akku'
  };
  return rahmen(wort[stand], g);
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

// Mischpult: je Quelle ein Schieber
function pult(namen) {
  const b = 320 / namen.length;
  return rahmen('Mischpult, Regler für ' + namen.join(', '),
    s('g', { class: 'bz-teil' }, s('rect', { x: 28, y: 20, width: 344, height: 230, rx: 12 })),
    ...namen.map(function (name, i) {
      const x = 40 + b * i + b / 2;
      const y = [92, 122, 82][i % 3];
      return s('g', null,
        s('path', { d: 'M' + x + ' 48 V188', class: 'bz-schiene' }),
        s('rect', { x: x - 24, y: y, width: 48, height: 26, rx: 5, class: 'bz-griffel' }),
        s('text', { x: x, y: 228, class: 'bz-gross' }, name));
    }));
}

// Kommt aus der Box, was in Mikro und Handy hineingeht?
function test() {
  return rahmen('Mikro und Handy testen',
    lautsprecher(270, 66, 90, 140, 'Box'),
    s('g', { class: 'bz-mikro' }, s('path', { d: 'M64 64 V112' }), s('circle', { cx: 64, cy: 48, r: 17 })),
    s('text', { x: 64, y: 140, class: 'bz-gross' }, 'Mikro'),
    s('g', { class: 'bz-teil' }, s('rect', { x: 44, y: 160, width: 40, height: 64, rx: 6 })),
    s('path', { d: 'M58 204 V178 L72 174 V200', class: 'bz-note' }), s('circle', { cx: 55, cy: 205, r: 5, class: 'bz-notenkopf' }), s('circle', { cx: 69, cy: 201, r: 5, class: 'bz-notenkopf' }),
    s('text', { x: 64, y: 250, class: 'bz-gross' }, 'Handy'),
    s('path', { d: 'M112 82 L238 118 M220 100 L240 119 L214 127', class: 'bz-pfeil' }),
    s('path', { d: 'M112 194 L238 158 M214 149 L240 157 L220 176', class: 'bz-pfeil' }),
    s('g', { class: 'bz-wellen' }, s('path', { d: 'M370 120 q10 18 0 36' }), s('path', { d: 'M380 110 q16 28 0 56' })));
}

// Zusammengerolltes Kabel mit Band
function rolle() {
  return rahmen('Kabel ordentlich zusammengerollt',
    s('g', { class: 'bz-rolle' },
      ...[88, 74, 60].map(function (r) { return s('circle', { cx: 200, cy: 130, r: r }); }),
      s('path', { d: 'M263 192 C290 226 318 226 340 214' }),
      s('rect', { x: 336, y: 200, width: 34, height: 24, rx: 5 })),
    s('rect', { x: 188, y: 34, width: 24, height: 44, rx: 5, class: 'bz-griffel' }));
}

// Regal im Keller: Jedes Teil hat seinen Platz
function keller() {
  const brett = function (y) { return s('rect', { x: 40, y: y, width: 320, height: 12, rx: 2, class: 'bz-holz' }); };
  return rahmen('Regal im Keller, alles an seinem Platz',
    s('rect', { x: 40, y: 20, width: 12, height: 236, rx: 2, class: 'bz-holz' }),
    s('rect', { x: 348, y: 20, width: 12, height: 236, rx: 2, class: 'bz-holz' }),
    lautsprecher(70, 24, 72, 96, 'Box'), kiste(166, 76, 80, 44, 'Konverter'),
    s('g', { class: 'bz-rolle duenn' }, s('circle', { cx: 298, cy: 92, r: 27 }), s('circle', { cx: 298, cy: 92, r: 18 })),
    kiste(70, 178, 110, 54, 'Akku'), kiste(204, 192, 110, 40, 'Mikros'),
    brett(120), brett(232),
    s('path', { d: 'M184 44 l16 17 l30 -36', class: 'bz-ja' }));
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
  const namen = m[2].split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 3);
  if (art === 'wagen') return m[2] === 'leer' ? wagenLeer() : wagen(alle, m[2] === 'mischpult');
  if (art === 'klemmen' && ['konverter', 'liegt', 'plus', 'minus'].indexOf(m[2]) >= 0) return klemmen(m[2]);
  if (art === 'pult' && namen.length) return pult(namen);
  if (art === 'test') return test();
  if (art === 'rolle') return rolle();
  if (art === 'keller') return keller();
  if ((art === 'an' || art === 'aus') && namen.length) return schalter(namen.slice(0, 2), art === 'an');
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
