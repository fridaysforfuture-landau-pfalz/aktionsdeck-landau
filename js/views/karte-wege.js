// js/views/karte-wege.js
// Echte Wege zu Fuß oder mit dem Rad für die Route auf der Karte in Mobi (seit 1.3.5, Etappe 16).
// Dienst: OSRM auf routing.openstreetmap.de vom Verein FOSSGIS (in der Content-Security-Policy freigegeben).
// Regeln dort: höchstens eine Anfrage pro Sekunde, keine starke Nutzung, Hinweis auf OpenStreetMap und Link „fixthemap“.
// Darum laufen alle Anfragen hier nacheinander mit Pause, und nur für eine Route, die jemand berechnet oder öffnet.
// Ist der Dienst nicht erreichbar, rechnet karte-runde.js mit Luftlinie weiter.

import { abstand } from './karte-route.js';

const DIENST = 'https://routing.openstreetmap.de/';
const PAUSE_MS = 1100;
const WARTEN_MS = 20000;
const GRUPPE = 50;             // Eine Tabelle fasst höchstens 100 Punkte, also zwei Gruppen je Anfrage
export const MAX_PUNKTE = 200;

// tempo: Meter pro Minute, nur für die geschätzte Zeit
export const WEGE = [
  { id: 'fuss', name: 'Zu Fuß', pfad: 'routed-foot', tempo: 80, zeit: 'zu Fuß' },
  { id: 'rad', name: 'Mit dem Rad', pfad: 'routed-bike', tempo: 230, zeit: 'mit dem Rad' }
];

export function wegInfo(id) {
  return WEGE.find(function (w) { return w.id === id; }) || null;
}

let schlange = Promise.resolve();
let letzte = 0;

function warte(ms) {
  return new Promise(function (ok) { setTimeout(ok, ms); });
}

async function hole(url) {
  const pause = letzte + PAUSE_MS - Date.now();
  if (pause > 0) await warte(pause);
  const ab = new AbortController();
  const uhr = setTimeout(function () { ab.abort(); }, WARTEN_MS);
  try {
    const r = await fetch(url, { signal: ab.signal });
    const d = await r.json();
    if (!r.ok || d.code !== 'Ok') throw new Error('Routendienst: ' + (d.code || r.status));
    return d;
  } finally {
    clearTimeout(uhr);
    letzte = Date.now();
  }
}

// Eine Anfrage nach der anderen
function anfrage(url) {
  const p = schlange.then(function () { return hole(url); });
  schlange = p.catch(function () { /* die nächste Anfrage läuft trotzdem */ });
  return p;
}

function punkteText(lagen) {
  return lagen.map(function (l) { return l.lng.toFixed(5) + ',' + l.lat.toFixed(5); }).join(';');
}

// Entfernungen in Metern zwischen allen Lagen: [[m]]. Einbahnstraßen: Mittel aus Hin- und Rückweg.
export async function holeEntfernungen(weg, lagen) {
  const n = lagen.length;
  const D = lagen.map(function () { return new Array(n).fill(null); });
  const gruppen = [];
  for (let i = 0; i < n; i += GRUPPE) {
    gruppen.push(lagen.slice(i, i + GRUPPE).map(function (l, k) { return i + k; }));
  }
  const paare = [];
  if (gruppen.length === 1) paare.push(gruppen[0]);
  for (let a = 0; a < gruppen.length; a++) {
    for (let b = a + 1; b < gruppen.length; b++) paare.push(gruppen[a].concat(gruppen[b]));
  }
  for (const idx of paare) {
    const d = await anfrage(DIENST + wegInfo(weg).pfad + '/table/v1/driving/' +
      punkteText(idx.map(function (i) { return lagen[i]; })) + '?annotations=distance');
    if (!Array.isArray(d.distances)) throw new Error('Routendienst: keine Entfernungen');
    idx.forEach(function (i, x) { idx.forEach(function (j, y) { D[i][j] = d.distances[x][y]; }); });
  }
  return D.map(function (zeile, i) {
    return zeile.map(function (hin, j) {
      if (i === j) return 0;
      const zurueck = D[j][i];
      const da = [hin, zurueck].filter(function (m) { return typeof m === 'number'; });
      // Kein Weg gefunden: Luftlinie mit Umweg
      if (!da.length) return abstand(lagen[i], lagen[j]) * 1.4;
      return da.reduce(function (s, m) { return s + m; }, 0) / da.length;
    });
  });
}

// Linie entlang der Straßen durch alle Lagen in dieser Reihenfolge: [Lage]
export async function holeLinie(weg, lagen) {
  const d = await anfrage(DIENST + wegInfo(weg).pfad + '/route/v1/driving/' + punkteText(lagen) +
    '?overview=full&geometries=geojson&steps=false');
  const g = d.routes && d.routes[0] && d.routes[0].geometry;
  if (!g || !Array.isArray(g.coordinates) || g.coordinates.length < 2) throw new Error('Routendienst: keine Linie');
  return g.coordinates.map(function (c) { return { lat: c[1], lng: c[0] }; });
}

export function linienSchluessel(weg, lagen) {
  return weg + ':' + punkteText(lagen);
}

// "etwa 35 Min. zu Fuß" (reine Wegzeit)
export function zeitSchaetzung(weg, meter) {
  const w = wegInfo(weg);
  const min = Math.max(1, Math.round(meter / w.tempo));
  const text = min < 60 ? min + ' Min.' : Math.floor(min / 60) + ' Std.' + (min % 60 ? ' ' + (min % 60) + ' Min.' : '');
  return text + ' ' + w.zeit;
}
