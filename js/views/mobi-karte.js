// js/views/mobi-karte.js
// Unterreiter „Karte“ im Reiter Mobi (seit 1.3.1, Etappe 16): Orte der Gruppe für Plakate, Flyer und Kreide.
// Karte (js/ui/karte.js) und darunter (am PC daneben) die Liste der Orte. Jede Gruppe sieht nur ihre eigenen Orte.
// Ort anlegen: lange auf die Karte drücken (am PC rechte Maustaste) oder „+ Neu“ (Adresse suchen, eigener Standort,
// auf der Karte tippen). Antippen eines Punkts zeigt den Ort mit „Bearbeiten“ und „Navigation“.
// Daten: Tab Karte_Orte (name, ort_art, adresse, lat, lng, material, notiz, aktiv). Material siehe js/karte-arten.js.
// Adresssuche: Nominatim von OpenStreetMap, nur beim Knopfdruck (in der Content-Security-Policy freigegeben).
// Umschalter „Orte“ und „Route“ (seit 1.5.6): „Route“ zeigt statt der Liste den Teil Route (js/views/karte-runde.js).
// Seit 1.3.4: gespeicherte Runden zum gemeinsamen Abhaken (Tab Karte_Runden, js/views/karte-haken.js).
// Seit 1.3.6: Hat die Gruppe einen Treffpunkt, öffnet die Karte gleich mit der Route durch alle Orte.

import { el, leeren, txt } from '../ui/dom.js';
import { api } from '../api.js';
import { ladeMitCache, cacheGet, cacheSet } from '../cache.js';
import { zeigeFenster } from '../ui/fenster.js';
import { baueFormular } from '../ui/form.js';
import { toast } from '../ui/toast.js';
import { baueKarte } from '../ui/karte.js';
import { SCHEMA, istFalsch } from '../schema.js';
import { standText } from './todos-rechnen.js';
import { baueRunde } from './karte-runde.js';
import {
  MATERIALIEN, MATERIAL_GRUPPEN, LANDAU, ortArtName, leseMaterial, schreibeMaterial, materialText, gruppenVon, lageVon
} from '../karte-arten.js';

const SUCHE_URL = 'https://nominatim.openstreetmap.org/search';
// Suchgebiet rund um Landau (bevorzugt, nicht ausschließlich): links, oben, rechts, unten
const SUCHE_GEBIET = '7.95,49.28,8.30,49.10';

// Bleibt beim Wechsel der Reiter erhalten. Neue Anmeldung = zurückgesetzt.
// modus: 'orte' (Liste aller Orte) oder 'route'. runde, ergebnis: Auswahl und letzte Route (karte-runde.js).
// haken: abgehakt, aber noch nicht gespeichert { rundeId: { ortId: true|false } }, null = noch nicht aus dem Gerät gelesen.
// standard: beim ersten Laden einmal die Route durch alle Orte zeigen.
let merk = { token: '', ansicht: null, filter: '', modus: 'orte', haken: null, standard: true };

// Eigener Standort über den Browser (fragt beim ersten Mal nach der Erlaubnis)
function holeStandort() {
  return new Promise(function (ok, nein) {
    if (!navigator.geolocation) { nein(new Error('Dieses Gerät kann den Standort nicht bestimmen.')); return; }
    navigator.geolocation.getCurrentPosition(
      function (pos) { ok({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      function (e) {
        nein(new Error(e && e.code === 1
          ? 'Der Standort ist nicht erlaubt. Du kannst ihn in den Einstellungen des Browsers für diese Seite freigeben.'
          : 'Der Standort konnte nicht bestimmt werden.'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  });
}

// Adresse suchen (höchstens 5 Treffer). Gibt [{ name, lat, lng }] zurück.
async function sucheAdresse(text) {
  const url = SUCHE_URL + '?format=jsonv2&limit=5&countrycodes=de&accept-language=de&viewbox=' + SUCHE_GEBIET +
    '&q=' + encodeURIComponent(text);
  let r;
  try {
    r = await fetch(url);
  } catch (e) {
    throw new Error('Die Adresssuche ist gerade nicht erreichbar. Bist du online?');
  }
  if (!r.ok) throw new Error('Die Adresssuche hat nicht geklappt (Fehler ' + r.status + '). Bitte gleich noch einmal.');
  const liste = await r.json();
  return (Array.isArray(liste) ? liste : []).map(function (x) {
    return { name: txt(x.display_name), lat: Number(x.lat), lng: Number(x.lon) };
  }).filter(function (x) { return isFinite(x.lat) && isFinite(x.lng); });
}

function lageText(l) {
  return l ? l.lat.toFixed(5) + ', ' + l.lng.toFixed(5) : '';
}

export async function zeigeMobiKarte(container, ctx, unterreiter) {
  const s = ctx.session;
  if (merk.token !== s.token) merk = { token: s.token, ansicht: null, filter: '', modus: 'orte', haken: null, standard: true };
  leeren(container);
  const hakenSchluessel = s.gruppe_id + ':karte-haken';
  const hakenLesen = !merk.haken;
  if (hakenLesen) merk.haken = {};

  let orte = [];
  let projekte = [];
  let runden = null;          // null: noch nicht geladen, oder der Tab Karte_Runden fehlt noch
  let meta = null;
  let offline = false;
  let standort = null;
  let erstesMal = !merk.ansicht;
  let tippWartet = null;      // function(lage): wartet auf ein Tippen auf die Karte (Ort setzen)

  // Kleine Symbole auf der Karte, unter + und −
  const standortKnopf = el('button', {
    class: 'karte-zoom', type: 'button', text: '📍', title: 'Mein Standort', 'aria-label': 'Mein Standort',
    onclick: async function () {
      standortKnopf.disabled = true;
      try {
        standort = await holeStandort();
        karte.setzeStandort(standort);
        karte.zeige(standort, Math.max(karte.ansicht().zoom, 16));
      } catch (e) {
        toast(e.message);
      }
      standortKnopf.disabled = false;
    }
  });
  const alleKnopf = el('button', {
    class: 'karte-zoom', type: 'button', text: '⤢', title: 'Alle Orte zeigen', 'aria-label': 'Alle Orte zeigen',
    onclick: function () { karte.passeAn(sichtbare().map(lageVon)); }
  });

  const karte = baueKarte({
    knoepfe: [standortKnopf, alleKnopf],
    ansicht: merk.ansicht || { lat: LANDAU.lat, lng: LANDAU.lng, zoom: 14 },
    beiAnsicht: function (a) { merk.ansicht = a; },
    beiLangDruck: function (lage) {
      if (tippWartet) { const f = tippWartet; tippWartet = null; setzBanner(''); f(lage); return; }
      formular(null, { lage: lage });
    },
    beiTipp: function (lage) {
      if (!tippWartet) return;
      const f = tippWartet;
      tippWartet = null;
      setzBanner('');
      f(lage);
    },
    beiPunkt: function (id) {
      const r = orte.find(function (x) { return String(x.id) === String(id); });
      if (r) zeigeOrt(r);
    }
  });

  const status = el('p', { class: 'leise', role: 'status', text: 'Lade Orte …' });
  const banner = el('div', { class: 'karte-banner', role: 'status' });
  banner.hidden = true;
  const liste = el('ul', { class: 'karte-liste' });
  const listeTitel = el('h2', { class: 'liste-titel', text: 'Orte' });

  const filterWahl = el('select', { class: 'feld', 'aria-label': 'Welche Orte zeigen' },
    el('option', { value: '', text: 'Alle Orte' }),
    ...MATERIAL_GRUPPEN.map(function (g) { return el('option', { value: g.id, text: 'Nur ' + g.name }); }),
    el('option', { value: 'aus', text: 'Pausierte Orte' })
  );
  filterWahl.value = merk.filter;
  filterWahl.addEventListener('change', function () { merk.filter = filterWahl.value; zeichne(); });

  // Umschalter „Orte“ und „Route“
  function modusSetzen(m) {
    merk.standard = false;
    if (merk.modus === m) return;
    merk.modus = m;
    if (m === 'orte') karte.setzeStandort(standort);
    zeichne();
    if (m === 'route' && merk.ergebnis) runde.zeichne(true);
  }
  const orteKnopf = el('button', { class: 'knopf', type: 'button', text: 'Orte', onclick: function () { modusSetzen('orte'); } });
  const routeKnopf = el('button', { class: 'knopf', type: 'button', text: 'Route', onclick: function () { modusSetzen('route'); } });
  const neuKnopf = el('button', {
    class: 'knopf', type: 'button', text: '+ Neu', title: 'Neuer Ort', onclick: function () { formular(null, {}); }
  });
  const orteBox = el('div', null,
    el('div', { class: 'karte-orte-kopf' }, listeTitel, filterWahl),
    status,
    liste,
    el('p', { class: 'leise karte-klein', text: 'Tipp: Lange auf die Karte drücken (am PC rechte Maustaste) legt dort einen neuen Ort an.' })
  );
  const runde = baueRunde({
    karte: karte,
    kurzname: s.kurzname,
    merk: merk,
    holeOrte: function () { return orte; },
    holeProjekte: function () { return projekte; },
    holeStandort: holeStandort,
    zeigeOrt: function (r) { zeigeOrt(r); },
    holeRunden: function () { return runden; },
    setzeRunde: function (z) {
      runden = (runden || []).filter(function (r) { return String(r.id) !== String(z.id); }).concat([z]);
    },
    istFrisch: function () { return Boolean(meta && meta.aktuell); },
    schreibe: function (aktion, daten) { return api(aktion, daten, s.token); },
    behandleFehler: ctx.behandleFehler,
    neuLaden: function () { return laden(false); },
    merkeHaken: function () { return cacheSet(hakenSchluessel, merk.haken); },
    holeStandard: function () { return cacheGet(s.gruppe_id + ':karte-standard'); },
    merkeStandard: function (e) { return cacheSet(s.gruppe_id + ':karte-standard', e); },
    merkeOhneSchulen: function () { return cacheSet(s.gruppe_id + ':karte-ohne-schulen', merk.ohneSchulen); }
  });

  container.append(el('div', { class: 'seite' },
    el('div', { class: 'kopfzeile' },
      el('h1', { text: 'Mobi' }),
      el('div', { class: 'kopf-knoepfe' }, neuKnopf)
    ),
    unterreiter,
    el('div', { class: 'mobi-ansicht' }, orteKnopf, routeKnopf),
    banner,
    el('div', { class: 'karte-bereich' },
      el('div', { class: 'karte-spalte' }, karte.element),
      el('div', { class: 'karte-liste-spalte' }, orteBox, runde.element)
    )
  ));

  function setzBanner(text, abbrechen) {
    leeren(banner);
    banner.hidden = !text;
    if (!text) return;
    banner.append(el('span', { text: text }));
    if (abbrechen) {
      banner.append(el('button', {
        class: 'knopf knopf-hell knopf-klein', type: 'button', text: 'Abbrechen',
        onclick: function () { tippWartet = null; setzBanner(''); abbrechen(); }
      }));
    }
  }

  // ---- Anzeigen ----

  function aktiv(r) {
    return !istFalsch(r.aktiv);
  }

  function sichtbare() {
    return orte.filter(function (r) {
      if (!lageVon(r)) return false;
      if (merk.filter === 'aus') return !aktiv(r);
      if (merk.filter) return gruppenVon(leseMaterial(r.material)).indexOf(merk.filter) >= 0;
      return true;
    });
  }

  function punktFuer(r) {
    const l = lageVon(r);
    const gr = gruppenVon(leseMaterial(r.material));
    const treff = txt(r.ort_art) === 'treffpunkt';
    const zeichen = treff ? '★' : gr.map(function (g) {
      return MATERIAL_GRUPPEN.find(function (x) { return x.id === g; }).zeichen;
    }).join('') || '•';
    const klasse = treff ? 'karte-punkt-treffpunkt' : (gr.length ? 'karte-punkt-' + gr[0] : 'karte-punkt-leer');
    const info = [ortArtName(r.ort_art), materialText(leseMaterial(r.material))].filter(Boolean).join(', ');
    return {
      id: String(r.id), lat: l.lat, lng: l.lng, zeichen: zeichen,
      klasse: klasse + (aktiv(r) ? '' : ' karte-punkt-aus'),
      titel: txt(r.name) + (info ? ': ' + info : '') + (aktiv(r) ? '' : ' (pausiert)')
    };
  }

  function zeichne() {
    const route = merk.modus === 'route';
    orteKnopf.setAttribute('aria-pressed', String(!route));
    routeKnopf.setAttribute('aria-pressed', String(route));
    orteBox.hidden = route;
    runde.element.hidden = !route;
    if (route) {
      runde.zeichne();
      statusZeigen();
      return;
    }
    karte.setzeLinien([]);
    const sicht = sichtbare();
    // Pausierte zuerst (liegen unten), dann nach Breite: südlichere Punkte liegen oben
    const fuerKarte = sicht.slice().sort(function (a, b) {
      if (aktiv(a) !== aktiv(b)) return aktiv(a) ? 1 : -1;
      return lageVon(b).lat - lageVon(a).lat;
    });
    karte.setzePunkte(fuerKarte.map(punktFuer));

    leeren(liste);
    const sortiert = sicht.slice().sort(function (a, b) { return txt(a.name).localeCompare(txt(b.name), 'de'); });
    listeTitel.textContent = 'Orte (' + sortiert.length + ')';
    sortiert.forEach(function (r) {
      const mat = materialText(leseMaterial(r.material));
      const zusatz = [ortArtName(r.ort_art), txt(r.adresse)].filter(Boolean).join(' · ');
      const p = punktFuer(r);
      liste.append(el('li', null,
        el('button', {
          class: 'karte-eintrag' + (aktiv(r) ? '' : ' aus'), type: 'button',
          onclick: function () { karte.zeige(lageVon(r), Math.max(karte.ansicht().zoom, 16)); zeigeOrt(r); }
        },
          el('span', { class: 'karte-punkt-mini ' + p.klasse, 'aria-hidden': 'true', text: p.zeichen }),
          el('span', { class: 'karte-eintrag-text' },
            el('strong', { text: txt(r.name) + (aktiv(r) ? '' : ' (pausiert)') }),
            mat ? el('span', { text: mat }) : el('span', { class: 'leise', text: 'Nimmt noch nichts' }),
            zusatz ? el('span', { class: 'leise', text: zusatz }) : null
          )
        )
      ));
    });
    if (!sortiert.length && meta) {
      liste.append(el('li', { class: 'leise', text: orte.length
        ? 'Keine Orte für diese Auswahl.'
        : 'Noch keine Orte. Lege mit „+ Neu“ den ersten an, zum Beispiel euren Treffpunkt.' }));
    }
    statusZeigen();
  }

  function statusZeigen() {
    if (!meta) return;
    const stand = 'Stand ' + standText(meta.stand);
    status.className = offline ? 'karte-warn' : 'leise';
    status.textContent = offline ? 'Offline: ' + stand + '. Ändern geht erst wieder mit Verbindung.' : stand;
  }

  function zeigen(neu, m) {
    // Zwischenspeicher bis 1.3.2 enthielt nur die Liste der Orte
    const d = Array.isArray(neu) ? { orte: neu, projekte: [] } : (neu || {});
    runden = d.runden ? d.runden.filter(function (r) { return !(r.geloescht === true || String(r.geloescht).toUpperCase() === 'TRUE'); }) : null;
    projekte = (d.projekte || []).filter(function (p) { return !(p.geloescht === true || String(p.geloescht).toUpperCase() === 'TRUE'); });
    orte = (d.orte || []).filter(function (r) { return !(r.geloescht === true || String(r.geloescht).toUpperCase() === 'TRUE'); });
    meta = m;
    offline = false;
    const standard = merk.standard && merk.modus === 'orte' && runde.hatStandard();
    if (standard) {
      merk.standard = false;
      merk.modus = 'route';
    }
    zeichne();
    if (standard || (merk.ergebnis && merk.ergebnis.standard)) runde.standard();
    if (erstesMal && orte.length) {
      erstesMal = false;
      karte.passeAn(orte.map(lageVon));
    }
  }

  async function laden(zuerstCache) {
    try {
      const ok = await ladeMitCache(
        s.gruppe_id + ':karte',
        async function () {
          const tabs = ['Karte_Orte', 'Projekte'];
          let r;
          try {
            r = await api('listMehrere', { tabellen: tabs.concat(['Karte_Runden']) }, s.token);
          } catch (e) {
            // Tab Karte_Runden noch nicht angelegt oder Skript noch alt: Karte ohne gespeicherte Runden
            if (e.code !== 'ungueltig' && e.code !== 'intern') throw e;
            r = await api('listMehrere', { tabellen: tabs }, s.token);
          }
          const t = (r && r.tabellen) || {};
          return { orte: t.Karte_Orte || [], projekte: t.Projekte || [], runden: t.Karte_Runden || null };
        },
        zeigen,
        zuerstCache
      );
      if (!ok) { offline = true; statusZeigen(); }
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      status.className = 'fehler';
      status.textContent = 'Fehler: ' + e.message;
    }
  }

  // ---- Ort ansehen ----

  function zeigeOrt(r) {
    const l = lageVon(r);
    const mat = leseMaterial(r.material);
    const zeilen = el('dl', { class: 'karte-ort-info' });
    function zeile(k, w) { if (w) zeilen.append(el('dt', { text: k }), el('dd', { text: w })); }
    zeile('Art', ortArtName(r.ort_art));
    zeile('Adresse', txt(r.adresse));
    zeile('Nimmt', materialText(mat) || 'noch nichts');
    zeile('Notiz', txt(r.notiz));
    if (!aktiv(r)) zeile('Stand', 'pausiert: kommt in keine Route');
    let fenster = null;
    const h = merk.modus === 'route' ? runde.haken(r) : null;
    const wahl = merk.modus === 'route' ? runde.auswahl(r) : null;     // neue Route: diesmal hin oder nicht
    const nav = l ? el('a', {
      class: 'knopf knopf-hell', target: '_blank', rel: 'noopener', text: 'Navigation',
      href: 'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' + l.lat.toFixed(6) + ',' + l.lng.toFixed(6)
    }) : null;
    fenster = zeigeFenster(txt(r.name) || 'Ort', el('div', null,
      zeilen,
      el('div', { class: 'form-knoepfe' },
        h ? el('button', {
          class: 'knopf', type: 'button', text: h.an ? 'Haken wegnehmen' : '✓ Abhaken',
          onclick: function () { fenster.schliessen(); h.schalte(); }
        }) : null,
        wahl ? el('button', {
          class: 'knopf', type: 'button', text: wahl.an ? 'Diesmal auslassen' : 'Wieder dazu',
          onclick: function () { fenster.schliessen(); wahl.schalte(); }
        }) : null,
        el('button', {
          class: h || wahl ? 'knopf knopf-hell' : 'knopf', type: 'button', text: 'Bearbeiten',
          onclick: function () { fenster.schliessen(); formular(r, {}); }
        }),
        nav
      )
    ), null, { aussenKlick: true });
  }

  // ---- Ort anlegen und ändern ----

  // r = null heißt neu. vorgabe: { lage, werte, material } (zum Beispiel nach „Auf der Karte tippen“)
  function formular(r, vorgabe) {
    const v = vorgabe || {};
    let lage = v.lage || (r ? lageVon(r) : null);
    const material = v.material || (r ? leseMaterial(r.material) : {});
    const start = v.werte || (r ? r : { aktiv: true });
    let fenster = null;

    const form = baueFormular(SCHEMA.Karte_Orte.felder, start, {
      speichernText: r ? 'Speichern' : 'Anlegen',
      onSpeichern: function (d) { return speichern(d); },
      onAbbrechen: function () { fenster.schliessen(); }
    });

    // Lage: Adresse suchen, eigener Standort, auf der Karte tippen
    const lageZeile = el('p', { class: 'leise' });
    function lageZeigen() {
      lageZeile.className = lage ? 'leise' : 'karte-warn';
      lageZeile.textContent = lage ? 'Lage: ' + lageText(lage) + ' ✓' : 'Noch keine Lage. Bitte Adresse suchen, Standort nehmen oder auf der Karte tippen.';
    }
    lageZeigen();
    const treffer = el('div', { class: 'karte-treffer' });
    const sucheKnopf = el('button', {
      class: 'knopf knopf-hell knopf-klein', type: 'button', text: '🔎 Adresse suchen',
      onclick: async function () {
        const text = txt(form.elements.adresse.value) || txt(form.elements.name.value);
        leeren(treffer);
        if (!text) { treffer.append(el('p', { class: 'karte-warn', text: 'Bitte zuerst eine Adresse oder einen Namen eintragen.' })); return; }
        sucheKnopf.disabled = true;
        treffer.append(el('p', { class: 'leise', text: 'Suche …' }));
        try {
          const l = await sucheAdresse(text);
          leeren(treffer);
          if (!l.length) treffer.append(el('p', { class: 'karte-warn', text: 'Nichts gefunden. Versuch es mit Straße, Hausnummer und „Landau“.' }));
          l.forEach(function (x) {
            treffer.append(el('button', {
              class: 'karte-treffer-knopf', type: 'button', text: x.name,
              onclick: function () {
                lage = { lat: x.lat, lng: x.lng };
                lageZeigen();
                leeren(treffer);
                karte.zeige(lage, Math.max(karte.ansicht().zoom, 17));
              }
            }));
          });
        } catch (e) {
          leeren(treffer);
          treffer.append(el('p', { class: 'fehler', text: e.message }));
        }
        sucheKnopf.disabled = false;
      }
    });
    const hierKnopf = el('button', {
      class: 'knopf knopf-hell knopf-klein', type: 'button', text: '📍 Mein Standort',
      onclick: async function () {
        hierKnopf.disabled = true;
        try {
          lage = await holeStandort();
          lageZeigen();
          karte.setzeStandort(lage);
          karte.zeige(lage, Math.max(karte.ansicht().zoom, 17));
        } catch (e) {
          toast(e.message);
        }
        hierKnopf.disabled = false;
      }
    });
    const tippKnopf = el('button', {
      class: 'knopf knopf-hell knopf-klein', type: 'button', text: '👆 Auf der Karte tippen',
      onclick: function () {
        const entwurf = { werte: werteLesen(), material: materialLesen() };
        fenster.schliessen();
        setzBanner('Tippe auf die Karte, wo „' + (txt(entwurf.werte.name) || 'der Ort') + '“ liegt.', function () {
          formular(r, Object.assign({ lage: lage }, entwurf));
        });
        tippWartet = function (l) { formular(r, Object.assign({ lage: l }, entwurf)); };
        karte.element.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    });
    const lageTeil = el('fieldset', { class: 'karte-form-teil' },
      el('legend', { text: 'Lage *' }),
      lageZeile,
      el('div', { class: 'teil-aktionen' }, sucheKnopf, hierKnopf, tippKnopf),
      treffer
    );

    // Was der Ort nimmt: je Material ein Haken und eine Anzahl
    const matFelder = {};
    const matTeil = el('fieldset', { class: 'karte-form-teil' }, el('legend', { text: 'Was der Ort nimmt' }));
    MATERIALIEN.forEach(function (m) {
      const cb = el('input', { type: 'checkbox' });
      cb.checked = material[m.id] > 0;
      const zahl = m.ohneZahl ? null : el('input', {
        class: 'feld karte-anzahl', type: 'number', min: '1', max: '9999', step: '1', inputmode: 'numeric',
        'aria-label': 'Anzahl ' + m.name
      });
      if (zahl) {
        zahl.value = material[m.id] > 0 ? String(material[m.id]) : '';
        zahl.disabled = !cb.checked;
        cb.addEventListener('change', function () {
          zahl.disabled = !cb.checked;
          if (cb.checked && !zahl.value) zahl.value = '1';
          if (cb.checked) zahl.focus();
        });
      }
      matFelder[m.id] = { cb: cb, zahl: zahl };
      matTeil.append(el('div', { class: 'karte-material' },
        el('label', { class: 'formfeld-bool' }, cb, el('span', { text: m.name })),
        zahl
      ));
    });

    function materialLesen() {
      const o = {};
      MATERIALIEN.forEach(function (m) {
        const f = matFelder[m.id];
        if (!f.cb.checked) return;
        o[m.id] = m.ohneZahl ? 1 : Math.max(0, Math.round(Number(f.zahl.value)));
      });
      return o;
    }

    function werteLesen() {
      const o = {};
      SCHEMA.Karte_Orte.felder.forEach(function (f) {
        const e = form.elements[f.name];
        if (e) o[f.name] = f.typ === 'bool' ? e.checked : e.value;
      });
      return o;
    }

    // vor den Fehlertext und die Knöpfe des Formulars
    const fehlerZeile = form.querySelector('p.fehler');
    form.insertBefore(lageTeil, fehlerZeile);
    form.insertBefore(matTeil, fehlerZeile);

    async function speichern(d) {
      if (!lage) throw new Error('Bitte zuerst die Lage setzen (Adresse suchen, Standort oder auf der Karte tippen).');
      const mat = materialLesen();
      const falsch = MATERIALIEN.find(function (m) { return matFelder[m.id].cb.checked && !(mat[m.id] >= 1 && mat[m.id] <= 9999); });
      if (falsch) throw new Error('Bitte bei „' + falsch.name + '“ eine Anzahl von 1 bis 9999 eintragen.');
      const daten = Object.assign({}, d, {
        lat: lage.lat.toFixed(6), lng: lage.lng.toFixed(6), material: schreibeMaterial(mat)
      });
      try {
        if (!r) {
          await api('create', { tabelle: 'Karte_Orte', daten: daten }, s.token);
          toast('Ort angelegt.');
        } else {
          const res = await api('update', { tabelle: 'Karte_Orte', id: r.id, daten: daten, bekannt: r.geaendert_am }, s.token);
          toast(res && res.geaendert === false ? 'Nichts geändert.' : 'Änderung gespeichert.');
        }
      } catch (e) {
        if (ctx.behandleFehler(e)) return;
        if (e.code === 'konflikt') {
          laden(false);
          throw new Error('Jemand anderes hat diesen Ort gerade geändert. Klicke auf „Abbrechen“ und öffne ihn noch einmal.');
        }
        if (e.code === 'nicht_gefunden') {
          laden(false);
          throw new Error('Diesen Ort gibt es nicht mehr. Klicke auf „Abbrechen“.');
        }
        throw e;
      }
      fenster.schliessen();
      await laden(false);
    }

    const inhalt = el('div', null, form);
    if (r) {
      inhalt.append(el('div', { class: 'fenster-loeschen' },
        el('button', {
          class: 'knopf knopf-gefahr', type: 'button', text: 'Löschen',
          onclick: function () { loeschen(r, fenster); }
        })
      ));
    }
    fenster = zeigeFenster(r ? 'Ort bearbeiten' : 'Neuer Ort', inhalt);
  }

  async function loeschen(r, fenster) {
    if (!window.confirm('Diesen Ort wirklich löschen?\n\n„' + txt(r.name) + '“')) return;
    try {
      await api('delete', { tabelle: 'Karte_Orte', id: r.id, bekannt: r.geaendert_am }, s.token);
      fenster.schliessen();
      toast('Gelöscht.');
      await laden(false);
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      toast(e.code === 'konflikt' ? 'Jemand anderes hat dies gerade geändert. Bitte neu öffnen.' : e.message);
      if (e.code === 'konflikt') laden(false);
    }
  }

  ctx.setzeRefresh(function () { return laden(false); });
  if (hakenLesen) {
    const m = merk, haken = merk.haken;
    const alt = await cacheGet(hakenSchluessel);
    if (m.ohneSchulen === undefined) m.ohneSchulen = (await cacheGet(s.gruppe_id + ':karte-ohne-schulen')) === true;
    if (alt) Object.assign(haken, Object.assign({}, alt, haken));
  }
  await laden(true);
}
