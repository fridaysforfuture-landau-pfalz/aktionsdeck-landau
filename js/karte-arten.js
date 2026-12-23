// js/karte-arten.js
// Feste Listen für die Karte in Mobi (seit 1.3.1, Etappe 16): Arten von Orten und was ein Ort nimmt (Material).
// Im Sheet (Tab Karte_Orte) steht das Material als Text, zum Beispiel "plakat_a3=2;flyer_a5=20;kreide=1".
// Neue Einträge nur hinten anhängen und die Kennung nie ändern: Sie steht so im Sheet.

import { txt } from './ui/dom.js';

// Arten von Orten
export const ORT_ARTEN = [
  { id: 'treffpunkt', name: 'Treffpunkt' },
  { id: 'laden', name: 'Laden' },
  { id: 'cafe', name: 'Café' },
  { id: 'restaurant', name: 'Restaurant / Kneipe' },
  { id: 'uni', name: 'Uni / Schule' },
  { id: 'brett', name: 'Schwarzes Brett' },
  { id: 'plakatstelle', name: 'Plakatstelle draußen' },
  { id: 'kreide', name: 'Stelle für Kreide' },
  { id: 'sonstiges', name: 'Sonstiges' }
];

// Gruppen von Material: Buchstabe auf dem Punkt und Farbe (CSS-Klasse karte-punkt-<gruppe>)
export const MATERIAL_GRUPPEN = [
  { id: 'plakat', name: 'Plakate', zeichen: 'P' },
  { id: 'flyer', name: 'Flyer', zeichen: 'F' },
  { id: 'kreide', name: 'Kreide', zeichen: 'K' }
];

// Was ein Ort nehmen kann. ohneZahl: nur ja/nein (Kreide), in der Liste ohne Anzahl.
export const MATERIALIEN = [
  { id: 'plakat_a1', name: 'Plakat A1', gruppe: 'plakat' },
  { id: 'plakat_a2', name: 'Plakat A2', gruppe: 'plakat' },
  { id: 'plakat_a3', name: 'Plakat A3', gruppe: 'plakat' },
  { id: 'plakat_a4', name: 'Plakat A4', gruppe: 'plakat' },
  { id: 'flyer_a5', name: 'Flyer A5', gruppe: 'flyer' },
  { id: 'flyer_a6', name: 'Flyer A6', gruppe: 'flyer' },
  { id: 'kreide', name: 'Kreide', gruppe: 'kreide', ohneZahl: true }
];

// Mitte von Landau (Start der Karte, solange es keine Orte gibt)
export const LANDAU = { lat: 49.1985, lng: 8.1180 };

export function ortArtName(id) {
  const a = ORT_ARTEN.find(function (x) { return x.id === txt(id); });
  return a ? a.name : '';
}

export function materialInfo(id) {
  return MATERIALIEN.find(function (m) { return m.id === id; }) || null;
}

// "plakat_a3=2;flyer_a5=20" -> { plakat_a3: 2, flyer_a5: 20 }. Unbekanntes und Anzahl 0 fallen weg.
export function leseMaterial(text) {
  const aus = {};
  txt(text).split(';').forEach(function (teil) {
    const p = teil.split('=');
    const id = txt(p[0]);
    const n = Math.round(Number(txt(p[1]) || '1'));
    if (materialInfo(id) && n > 0) aus[id] = materialInfo(id).ohneZahl ? 1 : Math.min(n, 9999);
  });
  return aus;
}

// Umkehrung von leseMaterial, in der Reihenfolge von MATERIALIEN
export function schreibeMaterial(obj) {
  return MATERIALIEN.filter(function (m) { return obj[m.id] > 0; }).map(function (m) {
    return m.id + '=' + (m.ohneZahl ? 1 : obj[m.id]);
  }).join(';');
}

// Kurzer Text, zum Beispiel "2 × Plakat A3 · 20 × Flyer A5 · Kreide"
export function materialText(obj) {
  return MATERIALIEN.filter(function (m) { return obj[m.id] > 0; }).map(function (m) {
    return m.ohneZahl ? m.name : obj[m.id] + ' × ' + m.name;
  }).join(' · ');
}

// Gruppen, die ein Ort nimmt, in der Reihenfolge von MATERIAL_GRUPPEN (zum Beispiel ['plakat', 'flyer'])
export function gruppenVon(obj) {
  return MATERIAL_GRUPPEN.filter(function (g) {
    return MATERIALIEN.some(function (m) { return m.gruppe === g.id && obj[m.id] > 0; });
  }).map(function (g) { return g.id; });
}

// Lage als Zahlen oder null (Breite -90 bis 90, Länge -180 bis 180)
export function lageVon(r) {
  const lat = Number(txt(r.lat).replace(',', '.'));
  const lng = Number(txt(r.lng).replace(',', '.'));
  if (!txt(r.lat) || !txt(r.lng) || !isFinite(lat) || !isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: lat, lng: lng };
}
