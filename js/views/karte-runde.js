// js/views/karte-runde.js
// Teil „Route planen“ im Unterreiter Karte von Mobi (seit 1.3.3, Etappe 16).
// Auswahl: was verteilt wird (Material), Projekt (für die Überschrift), Start, Ende, auf wie viele Personen.
// Ergebnis: schnellste Reihenfolge (js/views/karte-route.js), seit 1.3.5 auf echten Wegen (js/views/karte-wege.js), Nummern und Linien auf der Karte,
// Liste je Teil mit Summen und „Als Nachricht kopieren“.
//
// Seit 1.3.4: Runde speichern, wieder öffnen und gemeinsam abhaken (Tab Karte_Runden, js/views/karte-haken.js).
// Haken bleiben im Gerät (merk.haken, auch im Zwischenspeicher), bis jemand auf „Speichern“ drückt.
//
// Seit 1.3.6: Standard-Route = alle aktiven Orte ab dem ersten Treffpunkt, zu Fuß. Sie erscheint beim Öffnen der Karte von selbst
// und wird nur neu gerechnet, wenn sich die Orte ändern (Ergebnis liegt im Zwischenspeicher des Geräts).
//
// baueRunde(opt) -> { element, zeichne(), haken(zeile), auswahl(zeile), hatStandard(), standard() }
// opt: { karte, kurzname, holeOrte() -> [Zeile], holeProjekte() -> [Zeile], holeStandort() -> Promise<Lage>,
//        zeigeOrt(zeile), merk (Objekt, bleibt beim Reiterwechsel erhalten),
//        holeRunden() -> [Zeile] oder null (Tab fehlt noch), setzeRunde(zeile), istFrisch(), schreibe(aktion, daten),
//        behandleFehler(e), neuLaden(), merkeHaken(), holeStandard() -> Promise, merkeStandard(wert),
//        merkeOhneSchulen() }.
//
// Seit 1.6.8: Orte an- und abwählen. In einer noch nicht gespeicherten Route hat jeder Ort einen Haken (dabei oder diesmal nicht).
// merk.aus = { ortId: true }: abgewählt. merk.wahl = { ortId: true|false }: gerade geändert, gilt ab „Neu berechnen“.
// Beides bleibt nur bis zum Neuladen der App oder bis die Route als Runde gespeichert ist. Der Ort selbst ändert sich nie.
//
// merk.ohneSchulen: Orte der Art „Uni / Schule“ auslassen (gilt je Gerät)

import { el, leeren, txt } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { istFalsch } from '../schema.js';
import { normDatum, datumText, heuteIso } from './todos-rechnen.js';
import { istAbgeschlossen } from './projekt-rechnen.js';
import { MATERIALIEN, leseMaterial, lageVon } from '../karte-arten.js';
import { teileRoute, streckeText } from './karte-route.js';
import { WEGE, MAX_PUNKTE, holeEntfernungen, holeLinie, linienSchluessel, zeitSchaetzung } from './karte-wege.js';
import { zeileAusRunde, rundeAusZeile, hakenStand, speichereHaken } from './karte-haken.js';

const BUCHSTABEN = 'ABCDEFGH';
const MAX_TEILE = 8;

function kopieren(text, meldung) {
  const fehlt = function () { toast('Kopieren hat nicht geklappt. Bitte den Text in der Liste markieren.'); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { toast(meldung || 'Text kopiert.'); }, fehlt);
  } else {
    fehlt();
  }
}

// Nur das gewählte Material eines Orts: { id: anzahl }
function gewaehltVon(r, wahl) {
  const m = leseMaterial(r.material);
  const aus = {};
  wahl.forEach(function (id) { if (m[id] > 0) aus[id] = m[id]; });
  return aus;
}

function materialKurz(obj) {
  return MATERIALIEN.filter(function (m) { return obj[m.id] > 0; }).map(function (m) {
    return m.ohneZahl ? m.name : obj[m.id] + ' × ' + m.name;
  }).join(', ');
}

export function baueRunde(opt) {
  const merk = opt.merk;
  if (!merk.runde) merk.runde = { material: [], projekt: '', start: '', ende: 'offen', teile: 1, weg: 'fuss' };
  if (!merk.wege) merk.wege = {};      // Linien entlang der Straßen, je Schlüssel aus Weg und Punkten
  if (!merk.aus) merk.aus = {};
  if (!merk.wahl) merk.wahl = {};
  const w = merk.runde;

  const matBox = el('div', { class: 'karte-runde-material' });
  const projektWahl = el('select', { class: 'feld', name: 'projekt' });
  const startWahl = el('select', { class: 'feld', name: 'start' });
  const endeWahl = el('select', { class: 'feld', name: 'ende' });
  const wegWahl = el('select', { class: 'feld', name: 'weg' },
    ...WEGE.map(function (x) { return el('option', { value: x.id, text: x.name }); }),
    el('option', { value: '', text: 'Luftlinie (ohne Routendienst)' })
  );
  wegWahl.value = w.weg;
  const teileWahl = el('select', { class: 'feld', name: 'teile' });
  for (let k = 1; k <= MAX_TEILE; k++) {
    teileWahl.append(el('option', { value: String(k), text: k === 1 ? '1 Person (eine Route)' : k + ' Personen oder Gruppen' }));
  }
  teileWahl.value = String(w.teile || 1);
  const fehler = el('p', { class: 'fehler', role: 'alert' });
  const rechneKnopf = el('button', { class: 'knopf', type: 'button', text: 'Route berechnen', onclick: function () { rechnen(); } });
  const ergebnisBox = el('div', { class: 'karte-runde-ergebnis', 'aria-live': 'polite' });

  const schulPlan = el('div');
  const rundenBox = el('div', { class: 'karte-runden' });
  const planBox = el('div', { class: 'karte' },
    el('h2', { class: 'liste-titel', text: 'Route planen' }),
    el('fieldset', { class: 'karte-form-teil' },
      el('legend', { text: 'Was verteilt ihr?' }),
      matBox,
      el('p', { class: 'leise karte-klein', text: 'Kreide plant ihr am besten als eigene Runde: nur „Kreide“ anhaken.' })
    ),
    el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Projekt (für die Überschrift)' }), projektWahl),
    el('div', { class: 'karte-plan-felder' },
      el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Start' }), startWahl),
      el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Ende' }), endeWahl),
      el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Unterwegs' }), wegWahl),
      el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Aufteilen auf' }), teileWahl)
    ),
    schulPlan,
    fehler,
    el('div', { class: 'form-knoepfe' }, rechneKnopf)
  );
  const element = el('div', { class: 'karte-runde' }, rundenBox, planBox, ergebnisBox);

  let speichert = false;      // gerade läuft „Speichern“
  let standardLaeuft = false; // Standard-Route wird gerade gerechnet
  let anzeige = null;         // Teile der gezeigten Runde, die sich beim Abhaken ändern

  function aktiveOrte() {
    return opt.holeOrte().filter(function (r) { return !istFalsch(r.aktiv) && lageVon(r); });
  }

  function findeOrt(id) {
    return opt.holeOrte().find(function (r) { return String(r.id) === String(id); }) || null;
  }

  function istSchule(r) {
    return txt(r.ort_art) === 'uni';
  }

  // Haken „Schulen auslassen“ beim Planen oder null, wenn es keine Schulen gibt.
  function schulHaken() {
    const zahl = aktiveOrte().filter(istSchule).length;
    if (!zahl) return null;
    const cb = el('input', { type: 'checkbox', name: 'ohneSchulen' });
    cb.checked = Boolean(merk.ohneSchulen);
    cb.addEventListener('change', function () {
      merk.ohneSchulen = cb.checked;
      opt.merkeOhneSchulen();
    });
    return el('label', { class: 'formfeld-bool' }, cb,
      el('span', { text: 'Schulen auslassen (' + (zahl === 1 ? '1 Ort' : zahl + ' Orte') + ' der Art „Uni / Schule“)' }));
  }

  // ---- Orte an- und abwählen (nur für diese Route) ----

  function istDabei(id) {
    return id in merk.wahl ? merk.wahl[id] : !merk.aus[id];
  }

  function setzeDabei(id, an) {
    if (!merk.aus[id] === an) delete merk.wahl[id];
    else merk.wahl[id] = an;
  }

  // Geänderte Haken gelten ab jetzt
  function wahlUebernehmen() {
    Object.keys(merk.wahl).forEach(function (id) {
      if (merk.wahl[id]) delete merk.aus[id];
      else merk.aus[id] = true;
    });
    merk.wahl = {};
  }

  // Ohne die abgewählten Orte. Bliebe keiner übrig, sind wieder alle dabei.
  function nurDabei(orte) {
    const rest = orte.filter(function (r) { return !merk.aus[String(r.id)]; });
    if (rest.length) return rest;
    orte.forEach(function (r) { delete merk.aus[String(r.id)]; });
    return orte;
  }

  // Abgewählte Orte, die sonst in dieser Route wären
  function abgewaehlte(e) {
    if (e.rundeId) return [];
    const drin = {};
    e.teile.forEach(function (t) { t.ids.forEach(function (id) { drin[id] = true; }); });
    return aktiveOrte().filter(function (r) {
      const id = String(r.id);
      return merk.aus[id] && !drin[id] && id !== e.startId && id !== e.ende && !(e.ohneSchulen && istSchule(r)) &&
        Object.keys(gewaehltVon(r, e.material)).length > 0;
    }).sort(function (a, b) { return txt(a.name).localeCompare(txt(b.name), 'de'); });
  }

  // Haken „Ohne Schulen“ über der Liste: rechnet gleich neu
  async function schulenUmschalten(ohne) {
    merk.ohneSchulen = ohne;
    opt.merkeOhneSchulen();
    const e = merk.ergebnis;
    if (!e) return;
    if (e.standard) {
      wahlUebernehmen();
      await standard();
    } else {
      auswahlAufbauen();
      await rechnen();
      if (fehler.textContent) toast(fehler.textContent);
    }
    if (merk.ergebnis === e && merk.modus === 'route') zeichne();     // nichts Neues gerechnet: Haken wieder passend zeigen
  }

  // Kopiert die Orte, die gerade angehakt sind, auch wenn noch nicht neu berechnet ist. nur: Nummer des Teils oder undefined
  function auswahlKopieren(e, teile, nur) {
    const was = nur === undefined ? 'Route' : 'Teil ' + BUCHSTABEN[nur];
    const eintraege = anzeige.eintraege;
    if (e.rundeId || !eintraege.some(function (x) { return x.id in merk.wahl; })) {
      kopieren(nachrichtText(e, teile, nur), was + ' kopiert.' + (nur === undefined ? ' Du kannst sie jetzt in Signal einfügen.' : ''));
      return;
    }
    const dabei = teile.map(function (t) {
      return { orte: t.orte.filter(function (r) { return istDabei(String(r.id)); }), meter: 0 };
    });
    const dazu = abgewaehlte(e).filter(function (r) { return istDabei(String(r.id)); });
    const zahl = nur === undefined ? alleOrte(dabei, []).length + dazu.length : dabei[nur].orte.length;
    if (!zahl) { toast('Kein Ort ausgewählt.'); return; }
    const aus = eintraege.filter(function (x) { return !istDabei(x.id); }).length;
    kopieren(nachrichtText(Object.assign({}, e, { aus: aus }), dabei, nur, dazu), was + ' mit ' + (zahl === 1 ? '1 Ort' : zahl + ' Orten') + ' kopiert.');
  }

  async function neuBerechnen() {
    const e = merk.ergebnis;
    if (!e || !anzeige) return;
    if (!anzeige.eintraege.some(function (x) { return x.box.checked; })) {
      toast('Mindestens ein Ort muss dabei bleiben.');
      return;
    }
    if (!e.standard) {
      await rechnen();
      if (fehler.textContent) toast(fehler.textContent);
      return;
    }
    wahlUebernehmen();
    standZeigen();
    await standard();
    if (merk.modus === 'route') zurRoute();
  }

  // Am Handy zum Kasten der Route rollen
  function zurRoute() {
    if (window.matchMedia && window.matchMedia('(max-width: 959px)').matches) {
      ergebnisBox.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  // ---- Auswahl aufbauen (bei jedem neuen Laden, die Wahl bleibt) ----

  function auswahlAufbauen() {
    const orte = aktiveOrte();
    leeren(matBox);
    schulPlan.replaceChildren(...[schulHaken()].filter(Boolean));
    MATERIALIEN.forEach(function (m) {
      const zahl = orte.filter(function (r) { return leseMaterial(r.material)[m.id] > 0; }).length;
      if (!zahl && w.material.indexOf(m.id) < 0) return;   // nimmt kein Ort: nicht anbieten
      const cb = el('input', { type: 'checkbox', value: m.id });
      cb.checked = w.material.indexOf(m.id) >= 0;
      cb.addEventListener('change', function () {
        w.material = MATERIALIEN.map(function (x) { return x.id; }).filter(function (id) {
          const e = matBox.querySelector('input[value="' + id + '"]');
          return e && e.checked;
        });
      });
      matBox.append(el('label', { class: 'formfeld-bool' + (zahl ? '' : ' leise') }, cb,
        el('span', { text: m.name + ' (' + zahl + ')' })));
    });

    leeren(projektWahl);
    projektWahl.append(el('option', { value: '', text: '– ohne Projekt –' }));
    opt.holeProjekte().filter(function (p) { return !istAbgeschlossen(p); })
      .sort(function (a, b) { return (normDatum(a.aktionsdatum) || '9999').localeCompare(normDatum(b.aktionsdatum) || '9999'); })
      .forEach(function (p) {
        const d = normDatum(p.aktionsdatum);
        projektWahl.append(el('option', { value: String(p.id), text: txt(p.titel) + (d ? ' (Aktion ' + datumText(d) + ')' : '') }));
      });
    projektWahl.value = w.projekt;
    if (projektWahl.selectedIndex < 0) projektWahl.value = '';

    const sortiert = orte.slice().sort(function (a, b) {
      const ta = txt(a.ort_art) === 'treffpunkt' ? 0 : 1, tb = txt(b.ort_art) === 'treffpunkt' ? 0 : 1;
      return ta - tb || txt(a.name).localeCompare(txt(b.name), 'de');
    });
    leeren(startWahl);
    sortiert.forEach(function (r) {
      startWahl.append(el('option', { value: 'o:' + r.id, text: (txt(r.ort_art) === 'treffpunkt' ? '★ ' : '') + txt(r.name) }));
    });
    startWahl.append(el('option', { value: 'standort', text: '📍 Mein Standort' }));
    startWahl.value = w.start;
    if (startWahl.selectedIndex < 0) startWahl.value = sortiert.length ? 'o:' + sortiert[0].id : 'standort';

    leeren(endeWahl);
    endeWahl.append(el('option', { value: 'offen', text: 'Offen (wo es am kürzesten ist)' }));
    endeWahl.append(el('option', { value: 'start', text: 'Zurück zum Start' }));
    sortiert.forEach(function (r) {
      endeWahl.append(el('option', { value: 'o:' + r.id, text: 'Bei: ' + txt(r.name) }));
    });
    endeWahl.value = w.ende;
    if (endeWahl.selectedIndex < 0) endeWahl.value = 'offen';
  }

  // ---- Rechnen ----

  async function rechnen() {
    fehler.textContent = '';
    w.projekt = projektWahl.value;
    w.start = startWahl.value;
    w.ende = endeWahl.value;
    w.teile = Number(teileWahl.value) || 1;
    w.weg = wegWahl.value;
    if (!w.material.length) { fehler.textContent = 'Bitte oben anhaken, was ihr verteilt.'; return; }

    let startLage = null;
    let startId = '';
    if (w.start === 'standort') {
      rechneKnopf.disabled = true;
      try {
        startLage = await opt.holeStandort();
        opt.karte.setzeStandort(startLage);
      } catch (e) {
        rechneKnopf.disabled = false;
        fehler.textContent = e.message;
        return;
      }
      rechneKnopf.disabled = false;
    } else {
      const r = findeOrt(w.start.slice(2));
      if (!r) { fehler.textContent = 'Bitte einen Start wählen.'; return; }
      startLage = lageVon(r);
      startId = String(r.id);
    }
    let endeLage = null;
    let endeId = '';
    if (w.ende === 'start') endeLage = startLage;
    else if (w.ende.indexOf('o:') === 0) {
      const r = findeOrt(w.ende.slice(2));
      if (r) { endeLage = lageVon(r); endeId = String(r.id); }
    }

    const ohneSchulen = Boolean(merk.ohneSchulen) && aktiveOrte().some(istSchule);
    wahlUebernehmen();
    const halte = nurDabei(aktiveOrte().filter(function (r) {
      return String(r.id) !== startId && String(r.id) !== endeId && !(merk.ohneSchulen && istSchule(r)) &&
        Object.keys(gewaehltVon(r, w.material)).length > 0;
    }));
    if (!halte.length) { fehler.textContent = 'Kein aktiver Ort nimmt das gewählte Material.'; return; }
    // Echte Wege. Klappt das nicht, geht es mit Luftlinie weiter.
    const lagen = halte.map(lageVon);
    const punkte = [startLage].concat(lagen, endeLage ? [endeLage] : []);
    let weg = w.weg;
    let entf = null;
    if (weg && punkte.length > MAX_PUNKTE) {
      weg = '';
      toast('Mehr als ' + MAX_PUNKTE + ' Punkte: gerechnet in Luftlinie.');
    } else if (weg) {
      rechneKnopf.disabled = true;
      rechneKnopf.textContent = 'Rechnet …';
      try {
        entf = await holeEntfernungen(weg, punkte);
      } catch (e) {
        weg = '';
        toast('Der Routendienst ist gerade nicht erreichbar. Gerechnet in Luftlinie.');
      }
      rechneKnopf.disabled = false;
      rechneKnopf.textContent = 'Route berechnen';
    }
    const teile = teileRoute(startLage, lagen, endeLage, w.teile, entf);
    merk.ergebnis = {
      material: w.material.slice(),
      projekt: w.projekt, weg: weg, ohneSchulen: ohneSchulen,
      start: startLage, startId: startId,
      ende: w.ende === 'start' ? 'start' : (endeId ? endeId : ''), endeLage: endeLage,
      teile: teile.map(function (t) {
        return { ids: t.orte.map(function (i) { return String(halte[i].id); }), meter: t.meter };
      }),
      am: heuteIso()
    };
    if (merk.modus !== 'route') return;       // inzwischen zurück zu „Alle Orte“
    zeichne(true);
    zurRoute();
  }

  // ---- Standard-Route ----

  function standardOrte() {
    const alle = MATERIALIEN.map(function (m) { return m.id; });
    const orte = aktiveOrte();
    const start = orte.filter(function (r) { return txt(r.ort_art) === 'treffpunkt'; })
      .sort(function (a, b) { return txt(a.name).localeCompare(txt(b.name), 'de'); })[0];
    const alleHalte = start ? orte.filter(function (r) { return r !== start && !(merk.ohneSchulen && istSchule(r)) && Object.keys(gewaehltVon(r, alle)).length; }) : [];
    if (!alleHalte.length) return null;
    const halte = nurDabei(alleHalte);
    halte.sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
    const material = alle.filter(function (id) {
      return alleHalte.concat([start]).some(function (r) { return leseMaterial(r.material)[id] > 0; });
    });
    const schluessel = JSON.stringify([material].concat([start].concat(halte).map(function (r) {
      const l = lageVon(r);
      return [String(r.id), l.lat, l.lng];
    })));
    return { start: start, halte: halte, material: material, schluessel: schluessel, aus: alleHalte.length - halte.length };
  }

  function hatStandard() {
    return Boolean(standardOrte());
  }

  // Zeigt die Standard-Route. Sind die Orte noch dieselben, kommt sie ohne Rechnen aus dem Zwischenspeicher.
  async function standard() {
    const s = standardOrte();
    if (!s) {
      if (merk.ergebnis && merk.ergebnis.standard) schliessen();
      return;
    }
    if (standardLaeuft || (merk.ergebnis && merk.ergebnis.standard === s.schluessel)) return;
    const vorher = merk.ergebnis;
    standardLaeuft = true;
    if (merk.modus === 'route') zeichne();
    let e = null;
    try {
      // Im Zwischenspeicher liegen beide Fassungen: { mit, ohne } Schulen
      const fach = merk.ohneSchulen ? 'ohne' : 'mit';
      const speicher = (await opt.holeStandard()) || {};
      const alt = speicher[fach];
      if (alt && alt.standard === s.schluessel) {
        e = Object.assign({}, alt, { am: heuteIso(), aus: s.aus });
      } else {
        const start = lageVon(s.start);
        const lagen = s.halte.map(lageVon);
        let weg = lagen.length < MAX_PUNKTE ? 'fuss' : '';
        let entf = null;
        if (weg) {
          try { entf = await holeEntfernungen(weg, [start].concat(lagen)); } catch (f) { weg = ''; }
        }
        e = {
          standard: s.schluessel, aus: s.aus, material: s.material, projekt: '', weg: weg,
          ohneSchulen: fach === 'ohne' && aktiveOrte().some(istSchule),
          start: start, startId: String(s.start.id), ende: '', endeLage: null,
          teile: teileRoute(start, lagen, null, 1, entf).map(function (t) {
            return { ids: t.orte.map(function (i) { return String(s.halte[i].id); }), meter: t.meter };
          }),
          am: heuteIso()
        };
        speicher[fach] = e;
        // Nur die Route durch alle Orte merken. Luftlinie nicht merken: beim nächsten Öffnen noch einmal versuchen
        if (weg && !s.aus) opt.merkeStandard(speicher);
      }
    } finally {
      standardLaeuft = false;
    }
    if (merk.ergebnis !== vorher) return;      // inzwischen etwas anderes gerechnet oder geöffnet
    merk.ergebnis = e;
    if (merk.modus === 'route') zeichne(true);
    await standard();                          // Orte in der Zwischenzeit geändert? Sonst passiert hier nichts.
  }

  // ---- Anzeigen ----

  function titelText(e) {
    if (e.titel) return e.titel;
    if (e.standard) return (e.aus ? 'Orte ab ' : 'Alle Orte ab ') + startName(e) + (e.aus ? ', ' + e.aus + ' ausgelassen' : '') + (e.ohneSchulen ? ', ohne Schulen' : '');
    const p = e.projekt ? opt.holeProjekte().find(function (x) { return String(x.id) === e.projekt; }) : null;
    const was = MATERIALIEN.filter(function (m) { return e.material.indexOf(m.id) >= 0; }).map(function (m) { return m.name; }).join(', ');
    const d = p ? normDatum(p.aktionsdatum) : '';
    return (p ? txt(p.titel) + (d ? ' (Aktion ' + datumText(d) + ')' : '') + ': ' : '') + was + (e.ohneSchulen ? ', ohne Schulen' : '');
  }

  function streckeInfo(e, meter) {
    return 'etwa ' + streckeText(meter) + (e.weg ? ', ' + zeitSchaetzung(e.weg, meter) : ' (Luftlinie)');
  }

  // Linien auf der Karte: zuerst gerade Striche, dann nach und nach entlang der Straßen
  function linienZeigen(e, linien) {
    const zeigen = function () {
      opt.karte.setzeLinien(linien.map(function (l) {
        return { lagen: (e.weg && merk.wege[linienSchluessel(e.weg, l.lagen)]) || l.lagen, klasse: l.klasse };
      }));
    };
    zeigen();
    if (!e.weg) return;
    linien.forEach(function (l) {
      if (l.lagen.length < 2) return;
      const k = linienSchluessel(e.weg, l.lagen);
      if (k in merk.wege) return;
      merk.wege[k] = null;                    // läuft gerade
      holeLinie(e.weg, l.lagen).then(function (lagen) {
        merk.wege[k] = lagen;
        if (merk.ergebnis === e && merk.modus === 'route') zeigen();
      }, function () { delete merk.wege[k]; });    // gerade Linie bleibt, nächster Versuch beim nächsten Öffnen
    });
  }

  function startName(e) {
    const r = e.startId ? findeOrt(e.startId) : null;
    if (e.startId && !r) return 'Ort gelöscht';
    return r ? txt(r.name) : 'Mein Standort';
  }

  function endeName(e) {
    if (e.ende === 'start') return 'zurück zum Start';
    const r = e.ende ? findeOrt(e.ende) : null;
    return r ? txt(r.name) : '';
  }

  // Ein Ort mit Material, das er bei Start oder Ende nimmt (wird nur einmal gezählt, im ersten Teil)
  function extraOrte(e) {
    const l = [];
    [e.startId, e.ende !== 'start' ? e.ende : ''].forEach(function (id, i) {
      const r = id ? findeOrt(id) : null;
      if (r && Object.keys(gewaehltVon(r, e.material)).length) l.push({ r: r, rolle: i === 0 ? 'Start' : 'Ende' });
    });
    return l;
  }

  // Teile mit den Orten, die es noch gibt und die das Material noch nehmen
  function teileVon(e) {
    return e.teile.map(function (t) {
      return {
        orte: t.ids.map(findeOrt).filter(function (r) {
          return r && lageVon(r) && !istFalsch(r.aktiv) && Object.keys(gewaehltVon(r, e.material)).length;
        }),
        meter: t.meter
      };
    }).filter(function (t) { return t.orte.length; });
  }

  function alleOrte(teile, extra) {
    return teile.reduce(function (a, t) { return a.concat(t.orte); }, []).concat(extra.map(function (x) { return x.r; }));
  }

  // ---- Gespeicherte Runden und Haken ----

  function rundeZeile(id) {
    return id ? (opt.holeRunden() || []).find(function (r) { return String(r.id) === String(id); }) || null : null;
  }

  function offeneHaken(id) {
    return merk.haken[id] || {};
  }

  function standVon(id) {
    return hakenStand(rundeZeile(id), offeneHaken(id));
  }

  function zaehle(orte, stand) {
    return orte.filter(function (r) { return stand[String(r.id)]; }).length;
  }

  function setzeHaken(rundeId, ortId, an) {
    const o = Object.assign({}, offeneHaken(rundeId));
    // Wieder wie im Sheet: nichts zu speichern (während des Speicherns immer merken, dort ändert sich der Stand gerade)
    if (!speichert && Boolean(hakenStand(rundeZeile(rundeId), {})[ortId]) === an) delete o[ortId];
    else o[ortId] = an;
    if (Object.keys(o).length) merk.haken[rundeId] = o;
    else delete merk.haken[rundeId];
    opt.merkeHaken();
    standZeigen();
  }

  async function hakenSpeichern(rundeId) {
    const zeile = rundeZeile(rundeId);
    if (!zeile || speichert) return;
    const weg = Object.assign({}, offeneHaken(rundeId));
    speichert = true;
    standZeigen();
    let ok = false;
    try {
      if (Object.keys(weg).length) {
        opt.setzeRunde(await speichereHaken(zeile, weg, opt.schreibe));
        // Nur wegnehmen, was gespeichert ist. Was in der Zwischenzeit anders abgehakt wurde, bleibt offen.
        const rest = Object.assign({}, offeneHaken(rundeId));
        Object.keys(weg).forEach(function (id) { if (rest[id] === weg[id]) delete rest[id]; });
        if (Object.keys(rest).length) merk.haken[rundeId] = rest;
        else delete merk.haken[rundeId];
        opt.merkeHaken();
        toast('Gespeichert. Alle sehen jetzt den Stand.');
      }
      ok = true;
    } catch (e) {
      if (opt.behandleFehler(e)) return;
      if (e.code === 'netz') toast('Keine Verbindung. Deine Haken bleiben im Handy. Drücke später noch einmal auf „Speichern“.');
      else toast(e.code === 'nicht_gefunden' ? 'Diese Runde wurde gelöscht.' : e.message);
      ok = e.code === 'nicht_gefunden' || e.code === 'konflikt';
    } finally {
      speichert = false;
      standZeigen();
    }
    if (ok) await opt.neuLaden();
  }

  async function rundeSpeichern(e, knopf) {
    knopf.disabled = true;
    try {
      const neu = await opt.schreibe('create', { tabelle: 'Karte_Runden', daten: zeileAusRunde(e, titelText(e)) });
      opt.setzeRunde(neu);
      merk.aus = {};              // „diesmal nicht“ ist mit dem Speichern vorbei
      merk.wahl = {};
      if (merk.ergebnis === e) merk.ergebnis = rundeAusZeile(neu, findeOrt);
      toast('Runde gespeichert. Jetzt könnt ihr gemeinsam abhaken.');
      if (merk.modus === 'route') zeichne();
      await opt.neuLaden();
    } catch (f) {
      knopf.disabled = false;
      if (!opt.behandleFehler(f)) toast(f.message);
    }
  }

  async function rundeLoeschen(id) {
    const zeile = rundeZeile(id);
    if (!zeile || !window.confirm('Diese Runde für alle in der Gruppe löschen?\n\n„' + txt(zeile.titel) + '“\n\nDie Orte bleiben.')) return;
    try {
      await opt.schreibe('delete', { tabelle: 'Karte_Runden', id: zeile.id });
      delete merk.haken[id];
      opt.merkeHaken();
      schliessen();
      toast('Runde gelöscht.');
      await opt.neuLaden();
    } catch (e) {
      if (!opt.behandleFehler(e)) toast(e.message);
    }
  }

  function oeffnen(zeile) {
    merk.ergebnis = rundeAusZeile(zeile, findeOrt);
    opt.karte.setzeStandort(null);
    zeichne(true);
    zurRoute();
  }

  function schliessen() {
    merk.ergebnis = null;
    opt.karte.setzeStandort(null);
    zeichne();
  }

  function rundenZeigen() {
    leeren(rundenBox);
    const runden = opt.holeRunden();
    if (!runden || !runden.length || (merk.ergebnis && merk.ergebnis.rundeId)) return;
    const liste = el('ul', { class: 'karte-liste' });
    runden.slice().sort(function (a, b) { return txt(b.erstellt_am).localeCompare(txt(a.erstellt_am)); }).forEach(function (r) {
      const e = rundeAusZeile(r, findeOrt);
      const orte = alleOrte(teileVon(e), extraOrte(e));
      const offen = Object.keys(offeneHaken(e.rundeId)).length;
      liste.append(el('li', null, el('button', { class: 'karte-eintrag', type: 'button', onclick: function () { oeffnen(r); } },
        el('span', { class: 'karte-eintrag-text' },
          el('strong', { text: e.titel || 'Runde' }),
          el('span', { text: zaehle(orte, standVon(e.rundeId)) + ' von ' + orte.length + ' abgehakt' + (offen ? ' · ' + offen + ' noch nicht gespeichert' : '') }),
          el('span', { class: 'leise', text: datumText(e.am) + (txt(r.erstellt_von) ? ' · ' + txt(r.erstellt_von) : '') })
        ))));
    });
    const teil = el('details', { class: 'projekt-teil' });
    if (merk.rundenAuf) teil.open = true;
    teil.addEventListener('toggle', function () { merk.rundenAuf = teil.open; });
    teil.append(
      el('summary', null,
        el('span', { class: 'teil-pfeil', 'aria-hidden': 'true', text: '▸' }),
        el('strong', { text: 'Gespeicherte Runden (' + runden.length + ')' })
      ),
      el('div', { class: 'projekt-teil-body' }, liste)
    );
    rundenBox.append(teil);
  }

  // Haken, Zahlen und Punkte auf der Karte nachziehen, ohne die Liste neu zu bauen
  function standZeigen() {
    if (!anzeige) return;
    const a = anzeige;
    const stand = a.rundeId ? standVon(a.rundeId) : {};
    opt.karte.setzePunkte(a.punkte.map(function (p) {
      if (!a.rundeId && p.waehlbar && !istDabei(p.ortId)) {
        return Object.assign({}, p, { klasse: p.klasse + ' karte-punkt-aus', titel: p.titel + ' (abgewählt)' });
      }
      if (!p.ortId || !stand[p.ortId]) return p;
      return Object.assign({}, p, { zeichen: '✓', klasse: p.klasse + ' karte-punkt-erledigt', titel: p.titel + ' (abgehakt)' });
    }));
    if (!a.rundeId) {
      let dabei = 0, neu = 0;
      a.eintraege.forEach(function (x) {
        x.box.checked = istDabei(x.id);
        x.li.classList.toggle('abgewaehlt', !x.box.checked);
        if (x.box.checked) dabei++;
        if (x.id in merk.wahl) neu++;
      });
      a.alleBox.checked = dabei === a.eintraege.length;
      a.alleBox.indeterminate = dabei > 0 && dabei < a.eintraege.length;
      a.leiste.hidden = !neu;
      a.leisteText.textContent = dabei + ' von ' + a.eintraege.length + ' dabei';
      a.sperren.forEach(function (k) { k.disabled = neu > 0; });     // erst neu berechnen, dann speichern
      return;
    }
    a.eintraege.forEach(function (x) {
      x.box.checked = Boolean(stand[x.id]);
      x.li.classList.toggle('erledigt', x.box.checked);
    });
    a.zahlen.forEach(function (z) { z.element.textContent = zaehle(z.orte, stand) + ' von ' + z.orte.length + ' abgehakt'; });
    const offen = Object.keys(offeneHaken(a.rundeId)).length;
    a.leisteText.textContent = offen ? (offen === 1 ? '1 Änderung' : offen + ' Änderungen') + ' noch nicht gespeichert' : 'Alles gespeichert';
    a.leisteKnopf.textContent = speichert ? 'Speichert …' : (offen ? '💾 Speichern' : '↻ Neuen Stand holen');
    a.leisteKnopf.disabled = speichert;
  }

  // Für das Fenster eines Orts: { an, schalte() } oder null, wenn er in keiner offenen, gespeicherten Runde ist
  function haken(r) {
    if (!anzeige || !anzeige.rundeId) return null;
    const id = String(r.id), rundeId = anzeige.rundeId;
    if (!anzeige.eintraege.some(function (x) { return x.id === id; })) return null;
    const an = Boolean(standVon(rundeId)[id]);
    return { an: an, schalte: function () { setzeHaken(rundeId, id, !an); } };
  }

  // Für das Fenster eines Orts: { an, schalte() } oder null, wenn er in der gezeigten Route nicht wählbar ist
  function auswahl(r) {
    const id = String(r.id);
    if (!anzeige || anzeige.rundeId || !anzeige.eintraege.some(function (x) { return x.id === id; })) return null;
    const an = istDabei(id);
    return { an: an, schalte: function () { setzeDabei(id, !an); standZeigen(); } };
  }

  function summe(zeilen, wahl) {
    const s = {};
    zeilen.forEach(function (r) {
      const g = gewaehltVon(r, wahl);
      Object.keys(g).forEach(function (id) { s[id] = (s[id] || 0) + g[id]; });
    });
    return s;
  }

  // dazu: nur bei geänderten Haken: wieder dazugenommene Orte ohne Platz in der Route. Dann fehlt auch die Strecke (noch nicht gerechnet).
  function nachrichtText(e, teile, nur, dazu) {
    const extra = extraOrte(e);
    const alle = alleOrte(teile, extra).concat(dazu || []);
    const strecke = function (vor, meter) { return dazu ? '' : vor + streckeInfo(e, meter); };
    const stand = e.rundeId ? standVon(e.rundeId) : {};
    const hakenVor = function (r) { return stand[String(r.id)] ? '✅ ' : ''; };
    const zeilen = [];
    zeilen.push('🧭 ' + titelText(e));
    zeilen.push('Stand ' + datumText(e.rundeId ? heuteIso() : e.am) + ' · Start: ' + startName(e) + (endeName(e) ? ' · Ende: ' + endeName(e) : ''));
    if (nur === undefined) {
      const gesamt = teile.reduce(function (a, t) { return a + t.meter; }, 0);
      zeilen.push('Insgesamt: ' + (alle.length === 1 ? '1 Ort' : alle.length + ' Orte') + ' · ' + materialKurz(summe(alle, e.material)) +
        strecke(' · ', gesamt));
      const fertig = zaehle(alle, stand);
      if (fertig) zeilen.push('Schon abgehakt: ' + fertig + ' von ' + alle.length);
    }
    teile.forEach(function (t, ti) {
      if (nur !== undefined && nur !== ti) return;
      if (!t.orte.length && !(ti === 0 && extra.length)) return;
      zeilen.push('');
      if (teile.length > 1) {
        const mit = t.orte.concat(ti === 0 ? extra.map(function (x) { return x.r; }) : []);
        zeilen.push('Teil ' + BUCHSTABEN[ti] + ' (' + (mit.length === 1 ? '1 Ort' : mit.length + ' Orte') + strecke(', ', t.meter) + '): ' +
          materialKurz(summe(mit, e.material)));
      }
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Start'; }).forEach(function (x) { zeilen.push('Start: ' + hakenVor(x.r) + ortZeile(x.r, e)); });
      t.orte.forEach(function (r, i) { zeilen.push((i + 1) + '. ' + hakenVor(r) + ortZeile(r, e)); });
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Ende'; }).forEach(function (x) { zeilen.push('Ende: ' + hakenVor(x.r) + ortZeile(x.r, e)); });
    });
    if (dazu && dazu.length && nur === undefined) {
      zeilen.push('');
      zeilen.push('Außerdem:');
      dazu.forEach(function (r) { zeilen.push('- ' + ortZeile(r, e)); });
    }
    zeilen.push('');
    zeilen.push('Karte: ' + location.origin + location.pathname + '#/g/' + encodeURIComponent(opt.kurzname) + '/mobi/karte');
    return zeilen.join('\n');
  }

  function ortZeile(r, e) {
    const teile = [txt(r.name)];
    if (txt(r.adresse)) teile.push(txt(r.adresse));
    return teile.join(', ') + ': ' + materialKurz(gewaehltVon(r, e.material)) + (txt(r.notiz) ? ' (' + txt(r.notiz).replace(/\s+/g, ' ') + ')' : '');
  }

  // fest: Start oder Ende, in einer neuen Route nicht abwählbar
  function eintrag(r, zeichen, klasse, e, fest) {
    const zusatz = [txt(r.adresse), txt(r.notiz)].filter(Boolean).join(' · ');
    const id = String(r.id);
    const li = el('li', { class: 'karte-runde-ort' });
    if (e.rundeId) {
      const box = el('input', { type: 'checkbox', class: 'auswahl-box', 'aria-label': 'Abhaken: ' + txt(r.name) });
      box.addEventListener('change', function () { setzeHaken(e.rundeId, id, box.checked); });
      anzeige.eintraege.push({ id: id, li: li, box: box });
      li.append(el('label', { class: 'karte-haken' }, box));
    } else if (!fest) {
      const box = el('input', { type: 'checkbox', class: 'auswahl-box', 'aria-label': 'In der Route: ' + txt(r.name) });
      box.addEventListener('change', function () { setzeDabei(id, box.checked); standZeigen(); });
      anzeige.eintraege.push({ id: id, li: li, box: box });
      li.append(el('label', { class: 'karte-haken' }, box));
    }
    li.append(
      el('button', {
        class: 'karte-eintrag', type: 'button',
        onclick: function () { opt.karte.zeige(lageVon(r), Math.max(opt.karte.ansicht().zoom, 17)); opt.zeigeOrt(r); }
      },
        el('span', { class: 'karte-punkt-mini ' + klasse, 'aria-hidden': 'true', text: zeichen }),
        el('span', { class: 'karte-eintrag-text' },
          el('strong', { text: txt(r.name) }),
          el('span', { text: materialKurz(gewaehltVon(r, e.material)) }),
          zusatz ? el('span', { class: 'leise', text: zusatz }) : null
        )
      )
    );
    return li;
  }

  // neu: frisch berechnet oder geöffnet (Karte auf die Route einstellen)
  function zeichne(neu) {
    if (merk.ergebnis && merk.ergebnis.rundeId && opt.holeRunden() && !rundeZeile(merk.ergebnis.rundeId) && opt.istFrisch()) {
      merk.ergebnis = null;
      toast('Die geöffnete Runde wurde gelöscht.');
    }
    const e = merk.ergebnis;
    anzeige = null;
    auswahlAufbauen();
    rundenZeigen();
    schulPlan.hidden = Boolean(e && !e.rundeId);     // dann steht der Haken über der Liste
    planBox.hidden = Boolean(e && (e.rundeId || e.standard)) || standardLaeuft;
    if (!e) {
      opt.karte.setzeLinien([]);
      opt.karte.setzePunkte(aktiveOrte().map(function (r) {
        const l = lageVon(r);
        return { id: String(r.id), lat: l.lat, lng: l.lng, zeichen: '•', klasse: 'karte-punkt-leer', titel: txt(r.name) };
      }));
      if (standardLaeuft) {
        ergebnisBox.replaceChildren(el('p', { class: 'leise', role: 'status', text: 'Die Route durch alle Orte wird berechnet …' }));
        return;
      }
      ergebnisBox.replaceChildren(el('p', { class: 'leise', text: 'Wähle oben aus und tippe auf „Route berechnen“. Die App rechnet die kürzeste Reihenfolge selbst, ohne Grenze für die Zahl der Orte.' }),
        ...(hatStandard() ? [el('button', { class: 'knopf knopf-hell', type: 'button', text: '★ Alle Orte ab Treffpunkt', onclick: function () { standard(); } })] : []));
      return;
    }
    const teile = teileVon(e);
    const extra = extraOrte(e);
    const mehrere = teile.length > 1;

    // Karte: Start, Ende, Orte mit Nummern, Linien je Teil
    const punkte = [];
    const linien = [];
    const startOrt = e.startId ? findeOrt(e.startId) : null;
    if (startOrt && e.start) punkte.push({ id: 'start', ortId: e.startId, lat: e.start.lat, lng: e.start.lng, zeichen: '★', klasse: 'karte-punkt-treffpunkt', titel: 'Start: ' + txt(startOrt.name) });
    else if (e.start) opt.karte.setzeStandort(e.start);
    const endeOrt = e.ende && e.ende !== 'start' ? findeOrt(e.ende) : null;
    if (endeOrt && e.endeLage) punkte.push({ id: 'ende', ortId: e.ende, lat: e.endeLage.lat, lng: e.endeLage.lng, zeichen: '⚑', klasse: 'karte-punkt-ende', titel: 'Ende: ' + txt(endeOrt.name) });
    teile.forEach(function (t, ti) {
      const lagen = e.start ? [e.start] : [];
      t.orte.forEach(function (r, i) {
        const l = lageVon(r);
        lagen.push(l);
        punkte.push({
          id: String(r.id), ortId: String(r.id), waehlbar: true, lat: l.lat, lng: l.lng,
          zeichen: (mehrere ? BUCHSTABEN[ti] : '') + (i + 1),
          klasse: 'karte-punkt-route karte-teil-' + (ti % 4),
          titel: (mehrere ? 'Teil ' + BUCHSTABEN[ti] + ', ' : '') + 'Nummer ' + (i + 1) + ': ' + txt(r.name)
        });
      });
      if (e.endeLage) lagen.push(e.endeLage);
      linien.push({ lagen: lagen, klasse: 'karte-teil-' + (ti % 4) });
    });
    linienZeigen(e, linien);
    if (neu) opt.karte.passeAn(punkte.map(function (p) { return { lat: p.lat, lng: p.lng }; }).concat(e.start ? [e.start] : []));
    // Abgewählte Orte blass auf der Karte (liegen unter den anderen), damit man sie wieder antippen kann
    const weg = abgewaehlte(e);
    const blass = weg.map(function (r) {
      const l = lageVon(r);
      return { id: String(r.id), ortId: String(r.id), waehlbar: true, lat: l.lat, lng: l.lng, zeichen: '•', klasse: 'karte-punkt-leer', titel: txt(r.name) };
    });
    anzeige = {
      rundeId: e.rundeId || '', punkte: blass.concat(punkte), eintraege: [], zahlen: [],
      leiste: null, leisteText: null, leisteKnopf: null, alleBox: null, sperren: []
    };
    const sperre = function (knopf) { anzeige.sperren.push(knopf); return knopf; };

    // Liste
    const alle = alleOrte(teile, extra);
    const gesamt = teile.reduce(function (a, t) { return a + t.meter; }, 0);
    const zahl = function (orte) {
      if (!e.rundeId) return null;
      const z = el('span', { class: 'karte-stand' });
      anzeige.zahlen.push({ element: z, orte: orte });
      return z;
    };
    const inhalt = [];
    // Kasten oben: was, wie viel, wie weit. Darunter eine Reihe Knöpfe
    inhalt.push(el('section', { class: 'karte karte-runde-kasten' },
      el('h3', { class: 'karte-runde-titel', text: titelText(e) }),
      el('p', { class: 'karte-summe' },
        el('strong', { text: (alle.length === 1 ? '1 Ort' : alle.length + ' Orte') + ' · ' + materialKurz(summe(alle, e.material)) }),
        el('br'),
        el('span', { class: 'leise', text: streckeInfo(e, gesamt).replace(/^e/, 'E') + ' · Start: ' + startName(e) + (endeName(e) ? ' · Ende: ' + endeName(e) : '') }),
        e.rundeId ? el('br') : null,
        zahl(alle)
      ),
      standardLaeuft ? el('p', { class: 'leise', role: 'status', text: 'Die Route wird neu berechnet …' }) : null,
      el('div', { class: 'knopf-reihe' },
        el('button', {
          class: 'knopf', type: 'button', text: 'Kopieren', title: 'Als Nachricht kopieren',
          onclick: function () { auswahlKopieren(e, teile); }
        }),
        !e.rundeId && opt.holeRunden() ? sperre(el('button', {
          class: 'knopf knopf-hell', type: 'button', text: 'Speichern', title: 'Als Runde für die ganze Gruppe speichern',
          onclick: function (ev) { rundeSpeichern(e, ev.currentTarget); }
        })) : null,
        e.rundeId ? el('button', {
          class: 'knopf knopf-gefahr', type: 'button', text: 'Löschen', title: 'Runde löschen',
          onclick: function () { rundeLoeschen(e.rundeId); }
        }) : null,
        el('button', { class: 'knopf knopf-hell', type: 'button', text: 'Andere Route', onclick: schliessen })
      )
    ));
    // Eine Zeile über der Liste: alle Orte auf einmal an- oder abwählen, daneben „Ohne Schulen“
    if (!e.rundeId) {
      anzeige.alleBox = el('input', { type: 'checkbox', class: 'auswahl-box', name: 'alleOrte' });
      anzeige.alleBox.addEventListener('change', function () {
        const an = anzeige.alleBox.checked;
        anzeige.eintraege.forEach(function (x) { setzeDabei(x.id, an); });
        standZeigen();
      });
      const wahlZeile = el('div', { class: 'karte-wahl' }, el('label', null, anzeige.alleBox, el('span', { text: 'Alle Orte' })));
      if (aktiveOrte().some(istSchule)) {
        const schulBox = el('input', { type: 'checkbox', class: 'auswahl-box', name: 'ohneSchulen' });
        schulBox.checked = Boolean(merk.ohneSchulen);
        schulBox.addEventListener('change', function () { schulenUmschalten(schulBox.checked); });
        wahlZeile.append(el('label', { title: 'Orte der Art „Uni / Schule“ auslassen' }, schulBox, el('span', { text: 'Ohne Schulen' })));
      }
      inhalt.push(wahlZeile);
    }
    teile.forEach(function (t, ti) {
      const mit = t.orte.concat(ti === 0 ? extra.map(function (x) { return x.r; }) : []);
      const kopf = el('div', { class: 'karte-teil-kopf' },
        el('h3', { text: 'Teil ' + BUCHSTABEN[ti] }),
        el('button', {
          class: 'knopf knopf-hell knopf-klein', type: 'button', text: '📋 Teil ' + BUCHSTABEN[ti] + ' kopieren',
          onclick: function () { auswahlKopieren(e, teile, ti); }
        })
      );
      const liste = el('ol', { class: 'karte-liste karte-runde-liste' });
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Start'; }).forEach(function (x) { liste.append(eintrag(x.r, '★', 'karte-punkt-treffpunkt', e, true)); });
      t.orte.forEach(function (r, i) {
        liste.append(eintrag(r, (mehrere ? BUCHSTABEN[ti] : '') + (i + 1), 'karte-punkt-route karte-teil-' + (ti % 4), e));
      });
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Ende'; }).forEach(function (x) { liste.append(eintrag(x.r, '⚑', 'karte-punkt-ende', e, true)); });
      inhalt.push(el('section', { class: 'karte-teil' },
        mehrere ? kopf : null,
        !mehrere ? null : el('p', { class: 'leise', text: (mit.length === 1 ? '1 Ort' : mit.length + ' Orte') + ' · ' + streckeInfo(e, t.meter) + ' · ' + materialKurz(summe(mit, e.material)) }),
        mehrere ? zahl(mit) : null,
        liste
      ));
    });
    if (weg.length) {
      inhalt.push(el('section', { class: 'karte-teil' },
        el('h3', { class: 'karte-runde-titel', text: 'Diesmal ausgelassen (' + weg.length + ')' }),
        el('ul', { class: 'karte-liste karte-runde-liste' }, ...weg.map(function (r) { return eintrag(r, '•', 'karte-punkt-leer', e); }))
      ));
    }
    if (e.weg) {
      inhalt.push(el('p', { class: 'leise karte-klein' }, 'Reine Wegzeit ohne Halt. Wege: FOSSGIS mit Daten von OpenStreetMap. ',
        el('a', { href: 'https://www.openstreetmap.org/fixthemap', target: '_blank', rel: 'noopener', text: 'Fehler in der Karte melden' })));
    }
    if (e.rundeId) {
      anzeige.leisteText = el('span', { role: 'status' });
      anzeige.leisteKnopf = el('button', { class: 'knopf', type: 'button', onclick: function () { hakenSpeichern(e.rundeId); } });
      inhalt.push(el('div', { class: 'auswahl-leiste' }, anzeige.leisteText, anzeige.leisteKnopf));
    } else {
      anzeige.leisteText = el('span', { role: 'status' });
      anzeige.leisteKnopf = el('button', {
        class: 'knopf', type: 'button', text: 'Neu berechnen', onclick: function (ev) {
          const k = ev.currentTarget;
          k.disabled = true;
          neuBerechnen().finally(function () { k.disabled = false; });
        }
      });
      anzeige.leiste = el('div', { class: 'auswahl-leiste' }, anzeige.leisteText, anzeige.leisteKnopf);
      inhalt.push(anzeige.leiste);
    }
    ergebnisBox.replaceChildren(...inhalt);
    standZeigen();
  }

  return { element: element, zeichne: zeichne, haken: haken, auswahl: auswahl, hatStandard: hatStandard, standard: standard };
}
