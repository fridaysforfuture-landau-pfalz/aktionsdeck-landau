// js/views/karte-haken.js
// Gespeicherte Runden der Karte in Mobi (Tab Karte_Runden, seit 1.3.4, Etappe 16): Umwandeln und gemeinsam abhaken.
//
// Zeile im Sheet: projekt_id, titel, material ("plakat_a3;flyer_a5"), start ("o:<id>" oder "standort"),
// ende ("offen", "start" oder "o:<id>"), teile ("id,id|id,id", ein Abschnitt je Teil), meter ("fuss;1830|2100", vor dem Strichpunkt fuss oder rad, ohne = Luftlinie), abgehakt ("id,id").
// Der eigene Standort wird nie mitgespeichert, nur das Wort „standort“.
//
// Abhaken: Jedes Handy merkt sich nur seine eigenen Änderungen ({ ortId: true|false }), bis man speichert.
// Beim Speichern kommen sie zum Stand aus dem Sheet dazu. So gehen Haken von anderen nicht verloren.

import { txt } from '../ui/dom.js';
import { lageVon } from '../karte-arten.js';
import { wegInfo } from './karte-wege.js';

const VERSUCHE = 4;

function teileListe(text, trenner) {
  return txt(text).split(trenner).map(function (x) { return x.trim(); }).filter(Boolean);
}

// Runde (merk.ergebnis in karte-runde.js) -> Felder für das Sheet
export function zeileAusRunde(e, titel) {
  return {
    projekt_id: e.projekt || '',
    titel: titel.slice(0, 300),
    material: e.material.join(';'),
    start: e.startId ? 'o:' + e.startId : 'standort',
    ende: e.ende === 'start' ? 'start' : (e.ende ? 'o:' + e.ende : 'offen'),
    teile: e.teile.map(function (t) { return t.ids.join(','); }).join('|'),
    meter: (e.weg ? e.weg + ';' : '') + e.teile.map(function (t) { return String(Math.round(t.meter)); }).join('|'),
    abgehakt: ''
  };
}

// Zeile aus dem Sheet -> Runde. findeOrt(id) gibt die Zeile des Orts oder null.
export function rundeAusZeile(r, findeOrt) {
  const start = txt(r.start), ende = txt(r.ende);
  const startId = start.indexOf('o:') === 0 ? start.slice(2) : '';
  const endeId = ende.indexOf('o:') === 0 ? ende.slice(2) : '';
  const startOrt = startId ? findeOrt(startId) : null;
  const endeOrt = endeId ? findeOrt(endeId) : null;
  const startLage = startOrt ? lageVon(startOrt) : null;
  const strecke = txt(r.meter).split(';');
  const meter = strecke[strecke.length - 1].split('|');
  return {
    rundeId: String(r.id),
    titel: txt(r.titel),
    material: teileListe(r.material, ';'),
    projekt: txt(r.projekt_id),
    weg: strecke.length > 1 && wegInfo(strecke[0]) ? strecke[0] : '',
    start: startLage, startId: startId,
    ende: ende === 'start' ? 'start' : endeId,
    endeLage: ende === 'start' ? startLage : (endeOrt ? lageVon(endeOrt) : null),
    teile: txt(r.teile).split('|').map(function (t, i) {
      return { ids: teileListe(t, ','), meter: Number(meter[i]) || 0 };
    }),
    am: txt(r.erstellt_am).slice(0, 10)
  };
}

// Stand aus dem Sheet mit den eigenen, noch nicht gespeicherten Änderungen: { ortId: true }
export function hakenStand(zeile, offen) {
  const s = {};
  teileListe(zeile ? zeile.abgehakt : '', ',').forEach(function (id) { s[id] = true; });
  Object.keys(offen || {}).forEach(function (id) {
    if (offen[id]) s[id] = true;
    else delete s[id];
  });
  return s;
}

// Speichert die eigenen Änderungen. Hat inzwischen jemand anderes gespeichert, kommen sie zu dessen Stand dazu.
// schreibe(aktion, daten) ruft die Schnittstelle auf. Gibt die neue Zeile zurück.
export async function speichereHaken(zeile, offen, schreibe) {
  let z = zeile;
  for (let v = 1; ; v++) {
    const abgehakt = Object.keys(hakenStand(z, offen)).join(',');
    try {
      const res = await schreibe('update', { tabelle: 'Karte_Runden', id: z.id, daten: { abgehakt: abgehakt }, bekannt: z.geaendert_am });
      return (res && res.eintrag) || Object.assign({}, z, { abgehakt: abgehakt });
    } catch (e) {
      if (e.code !== 'konflikt' || !e.data || !e.data.aktuell || v >= VERSUCHE) throw e;
      z = e.data.aktuell;
    }
  }
}
