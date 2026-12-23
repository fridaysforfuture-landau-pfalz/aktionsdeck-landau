// js/views/karte-runde.js
// Teil „Route planen“ im Unterreiter Karte von Mobi (seit 1.3.2, Etappe 16).
// Auswahl: was verteilt wird (Material), Projekt (für die Überschrift), Start, Ende, auf wie viele Personen.
// Ergebnis: schnellste Reihenfolge (js/views/karte-route.js, Luftlinie), Nummern und Linien auf der Karte,
// Liste je Teil mit Summen und „Als Nachricht kopieren“.
//
// baueRunde(opt) -> { element, zeichne() }
// opt: { karte, kurzname, holeOrte() -> [Zeile], holeProjekte() -> [Zeile], holeStandort() -> Promise<Lage>,
//        zeigeOrt(zeile), merk (Objekt, bleibt beim Reiterwechsel erhalten) }

import { el, leeren, txt } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { istFalsch } from '../schema.js';
import { normDatum, datumText, heuteIso } from './todos-rechnen.js';
import { istAbgeschlossen } from './projekt-rechnen.js';
import { MATERIALIEN, leseMaterial, lageVon } from '../karte-arten.js';
import { teileRoute, streckeText } from './karte-route.js';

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
  if (!merk.runde) merk.runde = { material: [], projekt: '', start: '', ende: 'offen', teile: 1 };
  const w = merk.runde;

  const matBox = el('div', { class: 'karte-runde-material' });
  const projektWahl = el('select', { class: 'feld', name: 'projekt' });
  const startWahl = el('select', { class: 'feld', name: 'start' });
  const endeWahl = el('select', { class: 'feld', name: 'ende' });
  const teileWahl = el('select', { class: 'feld', name: 'teile' });
  for (let k = 1; k <= MAX_TEILE; k++) {
    teileWahl.append(el('option', { value: String(k), text: k === 1 ? '1 Person (eine Route)' : k + ' Personen oder Gruppen' }));
  }
  teileWahl.value = String(w.teile || 1);
  const fehler = el('p', { class: 'fehler', role: 'alert' });
  const rechneKnopf = el('button', { class: 'knopf', type: 'button', text: '🧭 Route berechnen', onclick: function () { rechnen(); } });
  const ergebnisBox = el('div', { class: 'karte-runde-ergebnis', 'aria-live': 'polite' });

  const element = el('div', { class: 'karte-runde' },
    el('h2', { class: 'liste-titel', text: 'Route planen' }),
    el('fieldset', { class: 'karte-form-teil' },
      el('legend', { text: 'Was verteilt ihr?' }),
      matBox,
      el('p', { class: 'leise karte-klein', text: 'Kreide plant ihr am besten als eigene Runde: nur „Kreide“ anhaken.' })
    ),
    el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Projekt (für die Überschrift)' }), projektWahl),
    el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Start' }), startWahl),
    el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Ende' }), endeWahl),
    el('label', { class: 'formfeld' }, el('span', { class: 'formlabel', text: 'Aufteilen auf' }), teileWahl),
    fehler,
    el('div', { class: 'form-knoepfe' }, rechneKnopf),
    ergebnisBox
  );

  function aktiveOrte() {
    return opt.holeOrte().filter(function (r) { return !istFalsch(r.aktiv) && lageVon(r); });
  }

  function findeOrt(id) {
    return opt.holeOrte().find(function (r) { return String(r.id) === String(id); }) || null;
  }

  // ---- Auswahl aufbauen (bei jedem neuen Laden, die Wahl bleibt) ----

  function auswahlAufbauen() {
    const orte = aktiveOrte();
    leeren(matBox);
    MATERIALIEN.forEach(function (m) {
      const zahl = orte.filter(function (r) { return leseMaterial(r.material)[m.id] > 0; }).length;
      const cb = el('input', { type: 'checkbox', value: m.id });
      cb.checked = w.material.indexOf(m.id) >= 0;
      cb.addEventListener('change', function () {
        w.material = MATERIALIEN.map(function (x) { return x.id; }).filter(function (id) {
          const e = matBox.querySelector('input[value="' + id + '"]');
          return e && e.checked;
        });
      });
      matBox.append(el('label', { class: 'formfeld-bool' + (zahl ? '' : ' leise') }, cb,
        el('span', { text: m.name + ' (' + (zahl === 1 ? '1 Ort' : zahl + ' Orte') + ')' })));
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

    const halte = aktiveOrte().filter(function (r) {
      return String(r.id) !== startId && String(r.id) !== endeId &&
        Object.keys(gewaehltVon(r, w.material)).length > 0;
    });
    if (!halte.length) { fehler.textContent = 'Kein aktiver Ort nimmt das gewählte Material.'; return; }
    const teile = teileRoute(startLage, halte.map(lageVon), endeLage, w.teile);
    merk.ergebnis = {
      material: w.material.slice(),
      projekt: w.projekt,
      start: startLage, startId: startId,
      ende: w.ende === 'start' ? 'start' : (endeId ? endeId : ''), endeLage: endeLage,
      teile: teile.map(function (t) {
        return { ids: t.orte.map(function (i) { return String(halte[i].id); }), meter: t.meter };
      }),
      am: heuteIso()
    };
    zeichne(true);
    if (window.matchMedia && window.matchMedia('(max-width: 959px)').matches) {
      ergebnisBox.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  // ---- Anzeigen ----

  function titelText(e) {
    const p = e.projekt ? opt.holeProjekte().find(function (x) { return String(x.id) === e.projekt; }) : null;
    const was = MATERIALIEN.filter(function (m) { return e.material.indexOf(m.id) >= 0; }).map(function (m) { return m.name; }).join(', ');
    const d = p ? normDatum(p.aktionsdatum) : '';
    return (p ? txt(p.titel) + (d ? ' (Aktion ' + datumText(d) + ')' : '') + ': ' : '') + was;
  }

  function startName(e) {
    const r = e.startId ? findeOrt(e.startId) : null;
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

  function summe(zeilen, wahl) {
    const s = {};
    zeilen.forEach(function (r) {
      const g = gewaehltVon(r, wahl);
      Object.keys(g).forEach(function (id) { s[id] = (s[id] || 0) + g[id]; });
    });
    return s;
  }

  function nachrichtText(e, teile, nur) {
    const extra = extraOrte(e);
    const alle = teile.reduce(function (a, t) { return a.concat(t.orte); }, []).concat(extra.map(function (x) { return x.r; }));
    const zeilen = [];
    zeilen.push('🧭 ' + titelText(e));
    zeilen.push('Stand ' + datumText(e.am) + ' · Start: ' + startName(e) + (endeName(e) ? ' · Ende: ' + endeName(e) : ''));
    if (nur === undefined) {
      const gesamt = teile.reduce(function (a, t) { return a + t.meter; }, 0);
      zeilen.push('Insgesamt: ' + (alle.length === 1 ? '1 Ort' : alle.length + ' Orte') + ' · ' + materialKurz(summe(alle, e.material)) +
        ' · etwa ' + streckeText(gesamt) + ' (Luftlinie)');
    }
    teile.forEach(function (t, ti) {
      if (nur !== undefined && nur !== ti) return;
      zeilen.push('');
      if (teile.length > 1) {
        const mit = t.orte.concat(ti === 0 ? extra.map(function (x) { return x.r; }) : []);
        zeilen.push('Teil ' + BUCHSTABEN[ti] + ' (' + (mit.length === 1 ? '1 Ort' : mit.length + ' Orte') + ', etwa ' + streckeText(t.meter) + '): ' +
          materialKurz(summe(mit, e.material)));
      }
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Start'; }).forEach(function (x) { zeilen.push('Start: ' + ortZeile(x.r, e)); });
      t.orte.forEach(function (r, i) { zeilen.push((i + 1) + '. ' + ortZeile(r, e)); });
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Ende'; }).forEach(function (x) { zeilen.push('Ende: ' + ortZeile(x.r, e)); });
    });
    zeilen.push('');
    zeilen.push('Karte: ' + location.origin + location.pathname + '#/g/' + encodeURIComponent(opt.kurzname) + '/mobi/karte');
    return zeilen.join('\n');
  }

  function ortZeile(r, e) {
    const teile = [txt(r.name)];
    if (txt(r.adresse)) teile.push(txt(r.adresse));
    return teile.join(', ') + ': ' + materialKurz(gewaehltVon(r, e.material)) + (txt(r.notiz) ? ' (' + txt(r.notiz).replace(/\s+/g, ' ') + ')' : '');
  }

  function eintrag(r, zeichen, klasse, e) {
    const zusatz = [txt(r.adresse), txt(r.notiz)].filter(Boolean).join(' · ');
    return el('li', null,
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
  }

  // neu: frisch berechnet (Karte auf die Route einstellen)
  function zeichne(neu) {
    auswahlAufbauen();
    leeren(ergebnisBox);
    const e = merk.ergebnis;
    if (!e) {
      opt.karte.setzeLinien([]);
      opt.karte.setzePunkte(aktiveOrte().map(function (r) {
        const l = lageVon(r);
        return { id: String(r.id), lat: l.lat, lng: l.lng, zeichen: '•', klasse: 'karte-punkt-leer', titel: txt(r.name) };
      }));
      ergebnisBox.append(el('p', { class: 'leise', text: 'Wähle oben aus und tippe auf „Route berechnen“. Die App rechnet die kürzeste Reihenfolge selbst, ohne Grenze für die Zahl der Orte.' }));
      return;
    }
    // Teile mit den Orten, die es noch gibt
    const teile = e.teile.map(function (t) {
      return { orte: t.ids.map(findeOrt).filter(Boolean), meter: t.meter };
    }).filter(function (t) { return t.orte.length; });
    const extra = extraOrte(e);
    const mehrere = teile.length > 1;

    // Karte: Start, Ende, Orte mit Nummern, Linien je Teil
    const punkte = [];
    const linien = [];
    const startOrt = e.startId ? findeOrt(e.startId) : null;
    if (startOrt) punkte.push({ id: 'start', lat: e.start.lat, lng: e.start.lng, zeichen: '★', klasse: 'karte-punkt-treffpunkt', titel: 'Start: ' + txt(startOrt.name) });
    else opt.karte.setzeStandort(e.start);
    const endeOrt = e.ende && e.ende !== 'start' ? findeOrt(e.ende) : null;
    if (endeOrt) punkte.push({ id: 'ende', lat: e.endeLage.lat, lng: e.endeLage.lng, zeichen: '⚑', klasse: 'karte-punkt-ende', titel: 'Ende: ' + txt(endeOrt.name) });
    teile.forEach(function (t, ti) {
      const lagen = [e.start];
      t.orte.forEach(function (r, i) {
        const l = lageVon(r);
        lagen.push(l);
        punkte.push({
          id: String(r.id), lat: l.lat, lng: l.lng,
          zeichen: (mehrere ? BUCHSTABEN[ti] : '') + (i + 1),
          klasse: 'karte-punkt-route karte-teil-' + (ti % 4),
          titel: (mehrere ? 'Teil ' + BUCHSTABEN[ti] + ', ' : '') + 'Nummer ' + (i + 1) + ': ' + txt(r.name)
        });
      });
      if (e.endeLage) lagen.push(e.endeLage);
      linien.push({ lagen: lagen, klasse: 'karte-teil-' + (ti % 4) });
    });
    opt.karte.setzeLinien(linien);
    opt.karte.setzePunkte(punkte);
    if (neu) opt.karte.passeAn(punkte.map(function (p) { return { lat: p.lat, lng: p.lng }; }).concat([e.start]));

    // Liste
    const alle = teile.reduce(function (a, t) { return a.concat(t.orte); }, []).concat(extra.map(function (x) { return x.r; }));
    const gesamt = teile.reduce(function (a, t) { return a + t.meter; }, 0);
    ergebnisBox.append(
      el('h3', { class: 'karte-runde-titel', text: titelText(e) }),
      el('p', { class: 'karte-summe' },
        el('strong', { text: (alle.length === 1 ? '1 Ort' : alle.length + ' Orte') + ' · ' + materialKurz(summe(alle, e.material)) }),
        el('br'),
        el('span', { class: 'leise', text: 'Etwa ' + streckeText(gesamt) + ' in Luftlinie · Start: ' + startName(e) + (endeName(e) ? ' · Ende: ' + endeName(e) : '') })
      ),
      el('div', { class: 'form-knoepfe' },
        el('button', {
          class: 'knopf', type: 'button', text: '📋 Als Nachricht kopieren',
          onclick: function () { kopieren(nachrichtText(e, teile), 'Route kopiert. Du kannst sie jetzt in Signal einfügen.'); }
        }),
        el('button', {
          class: 'knopf knopf-hell', type: 'button', text: 'Route löschen',
          onclick: function () { merk.ergebnis = null; opt.karte.setzeStandort(null); zeichne(); }
        })
      )
    );
    teile.forEach(function (t, ti) {
      const mit = t.orte.concat(ti === 0 ? extra.map(function (x) { return x.r; }) : []);
      const kopf = el('div', { class: 'karte-teil-kopf' },
        el('h3', { text: mehrere ? 'Teil ' + BUCHSTABEN[ti] : 'Reihenfolge' }),
        mehrere ? el('button', {
          class: 'knopf knopf-hell knopf-klein', type: 'button', text: '📋 Teil ' + BUCHSTABEN[ti] + ' kopieren',
          onclick: function () { kopieren(nachrichtText(e, teile, ti), 'Teil ' + BUCHSTABEN[ti] + ' kopiert.'); }
        }) : null
      );
      const liste = el('ol', { class: 'karte-liste karte-runde-liste' });
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Start'; }).forEach(function (x) { liste.append(eintrag(x.r, '★', 'karte-punkt-treffpunkt', e)); });
      t.orte.forEach(function (r, i) {
        liste.append(eintrag(r, (mehrere ? BUCHSTABEN[ti] : '') + (i + 1), 'karte-punkt-route karte-teil-' + (ti % 4), e));
      });
      if (ti === 0) extra.filter(function (x) { return x.rolle === 'Ende'; }).forEach(function (x) { liste.append(eintrag(x.r, '⚑', 'karte-punkt-ende', e)); });
      ergebnisBox.append(el('section', { class: 'karte-teil' },
        kopf,
        el('p', { class: 'leise', text: (mit.length === 1 ? '1 Ort' : mit.length + ' Orte') + ' · etwa ' + streckeText(t.meter) + ' · ' + materialKurz(summe(mit, e.material)) }),
        liste
      ));
    });
  }

  return { element: element, zeichne: zeichne };
}
