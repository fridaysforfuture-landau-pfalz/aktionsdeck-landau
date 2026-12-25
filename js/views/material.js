// js/views/material.js
// Reiter Material: Liste mit Suche und Trichter (Kategorie, Ort, Status), Details, Anlegen, Ändern,
// Löschen, Sammel-Ausleihe (Ausleihen / Zurückgeben) und Vormerken für Projekte.
// Die Auswahl bleibt beim Reiterwechsel erhalten (Merker außerhalb von render).
// Seit 1.6.0: Geteiltes Material anderer Gruppen (zum Beispiel der Bollerwagen von FFF) steht mit „von …“ in der Liste.
// Seit 1.6.1: Knopf „Bollerwagen“ unter den drei Knöpfen, seit 1.6.5 mit eigener Seite (js/views/material-bollerwagen.js).

import { el, leeren } from '../ui/dom.js';
import { api } from '../api.js';
import { ladeMitCache, cacheSet } from '../cache.js';
import { features } from '../config.js';
import { zeigeListe } from '../ui/table.js';
import { zeigeDetail, schliesseDetail } from '../ui/detail.js';
import { baueFormular } from '../ui/form.js';
import { verkleinern } from '../ui/bild.js';
import { baueFilter } from '../ui/filter.js';
import { toast } from '../ui/toast.js';
import { baueDetail, fotoId } from './material-detail.js';
import { zeigeBuchenDialog } from './material-buchen.js';
import { zeigeVormerkDialog } from './material-vormerken.js';
import {
  ausgeliehen, mitVerfuegbar, auswaehlbar, personenAus, zeitText,
  ausgeliehenProjekt, herkunftText, nachHerkunft, fremdMarkieren, nurEigene, gruppenName, beiWem
} from './material-rechnen.js';
import { standText } from './todos-rechnen.js';
import { baueBollerwagen } from './material-bollerwagen.js';
import { istFalsch, istWahr, SCHEMA } from '../schema.js';

// Bleibt beim Reiterwechsel erhalten. Neue Anmeldung (anderes Token) = leer.
let merk = { token: '', modus: null, gewaehlt: {} };

const OHNE_KAT = 'Ohne Kategorie';
function katVon(z) { return String(z.kategorie || '').trim() || OHNE_KAT; }

const OK_TEXT = { mitgenommen: 'Ausbuchen', zurueck: 'Zurückbuchen', vormerken: 'Vormerken' };
const HINWEIS = {
  mitgenommen: 'Wähle das Material aus, das du mitnimmst. Suche und Filter funktionieren weiter.',
  zurueck: 'Wähle aus, was zurückkommt. Hier steht festes Material, das draußen ist, und Verbrauchsmaterial.',
  vormerken: 'Wähle das Material, das du für ein Projekt vormerken willst. Du kannst auch in andere Reiter wechseln, die Auswahl bleibt.'
};

export async function render(container, ctx) {
  const s = ctx.session;
  leeren(container);

  if (merk.token !== s.token) merk = { token: s.token, modus: null, gewaehlt: {} };

  let daten = { material: [], ausleihe: [], projekte: [] };
  let offenId = null;
  let formOffen = false;
  let modus = merk.modus;        // null | 'mitgenommen' | 'zurueck' | 'vormerken'
  let gewaehlt = merk.gewaehlt;  // { materialId: true }

  const status = el('p', { class: 'leise', text: 'Lade Daten …' });
  const suche = el('input', {
    class: 'feld suche-feld', type: 'search', placeholder: 'Suchen …', 'aria-label': 'Suchen'
  });
  const kat = el('select', { class: 'feld', 'aria-label': 'Kategorie' });
  const ortWahl = el('select', { class: 'feld', 'aria-label': 'Ort' });
  const stat = el('select', { class: 'feld', 'aria-label': 'Status' },
    el('option', { value: '', text: 'Nur aktives Material' }),
    el('option', { value: 'inaktiv', text: 'Nur nicht aktives' }),
    el('option', { value: 'alle', text: 'Aktiv und nicht aktiv' })
  );
  const filter = baueFilter(suche, [kat, ortWahl, stat], function () { zeichne(); });
  const box = el('div');

  const neuKnopf = el('button', {
    class: 'knopf', type: 'button', text: '+ Neu',
    onclick: function () { offenId = null; formZeigen(null); }
  });
  const normal = el('div', { class: 'knopf-reihe' },
    el('button', {
      class: 'knopf knopf-hell', type: 'button', text: 'Ausleihen',
      onclick: function () { modusSetzen('mitgenommen'); }
    }),
    el('button', {
      class: 'knopf knopf-hell', type: 'button', text: 'Zurückgeben',
      onclick: function () { modusSetzen('zurueck'); }
    }),
    el('button', {
      class: 'knopf knopf-hell', type: 'button', text: 'Vormerken',
      onclick: function () { modusSetzen('vormerken'); }
    })
  );
  const hinweis = el('p', { class: 'leise' });
  const zaehler = el('strong');
  const okKnopf = el('button', { class: 'knopf', type: 'button', onclick: buchenOeffnen });
  const leiste = el('div', { class: 'auswahl-leiste' },
    zaehler,
    el('div', { class: 'form-knoepfe' },
      el('button', {
        class: 'knopf knopf-hell', type: 'button', text: 'Abbrechen',
        onclick: function () { modusBeenden(); }
      }),
      okKnopf
    )
  );

  // Eigene Seite „Demo-Bollerwagen“ (#/g/<gruppe>/material/bollerwagen, seit 1.6.5), sonst nur der Knopf dorthin
  const aufBoller = ctx.unter === 'bollerwagen';
  if (aufBoller) { modus = null; gewaehlt = {}; }
  const boller = baueBollerwagen({
    basis: '#/g/' + encodeURIComponent(s.kurzname) + '/material',
    status: aufBoller ? status : null,
    daten: function () { return daten; },
    mitStand: function (m) { return mitStand(m); },
    gruppeVon: function (gid) { return gruppeVon(gid); },
    geladen: function () { if (daten.material.length) zeigen(daten, letztesMeta); else boller.zeichne(); },
    ausleihen: function (items) { buchenFenster('mitgenommen', items); },
    oeffnen: function (id) { formOffen = false; offenId = id; detailZeigen(id, true); }
  });

  container.append(aufBoller ? boller.seite : el('div', { class: 'seite' },
    el('div', { class: 'kopfzeile' }, el('h1', { text: 'Material' }), neuKnopf),
    normal,
    boller.zeile,   // Knopf „Bollerwagen“ (Etappe 15): unter den drei Knöpfen, über der Suche
    hinweis,
    filter.zeile,
    filter.kasten,
    status,
    box,
    leiste
  ));

  // ---- Auswahl-Modus ----

  function leisteAktualisieren() {
    merk.modus = modus;
    merk.gewaehlt = gewaehlt;
    const n = Object.keys(gewaehlt).length;
    zaehler.textContent = n + ' ausgewählt';
    okKnopf.textContent = OK_TEXT[modus] || 'OK';
    okKnopf.disabled = n === 0;
  }

  function modusAnzeige() {
    normal.hidden = !!modus;
    boller.zeile.classList.toggle('versteckt', !!modus);
    hinweis.hidden = !modus;
    leiste.hidden = !modus;
    neuKnopf.disabled = !!modus;
    hinweis.textContent = HINWEIS[modus] || '';
    leisteAktualisieren();
  }

  function modusSetzen(art) {
    modus = art;
    gewaehlt = {};
    offenId = null;
    formOffen = false;
    schliesseDetail(ctx.detail);
    modusAnzeige();
    zeichne();
  }

  function modusBeenden() {
    modus = null;
    gewaehlt = {};
    modusAnzeige();
    zeichne();
  }

  // Vom Detail aus: dieses Material gleich auswählen
  function startMitMaterial(art, m) {
    if (aufBoller && auswaehlbar(mitStand(m), art)) {
      // Auf der Bollerwagen-Seite gibt es keine Auswahl: gleich das Fenster für dieses eine Teil
      if (art === 'vormerken') zeigeVormerkDialog({ ctx: ctx, token: s.token, items: [mitStand(m)], onFertig: fertig });
      else buchenFenster(art, art === 'zurueck' ? nachHerkunft([mitStand(m)], ausgeliehenProjekt(daten.ausleihe), titelMap()) : [mitStand(m)]);
      return;
    }
    if (!aufBoller) modusSetzen(art);
    const z = mitStand(m);
    if (auswaehlbar(z, art)) {
      gewaehlt[m.id] = true;
    } else if (art === 'mitgenommen') {
      toast('Davon ist nichts verfügbar.');
    } else if (art === 'zurueck') {
      toast('Davon ist nichts ausgeliehen.');
    } else {
      toast('Nicht aktives Material kann nicht vorgemerkt werden.');
    }
    leisteAktualisieren();
    zeichne();
  }

  function fertig() {
    cacheSet(s.gruppe_id + ':projekte', null); // Projekte sollen nicht den alten Stand zeigen
    modus = null;
    gewaehlt = {};
    modusAnzeige();
    return laden(false);
  }
  
  // Verfügbar und draußen zählen alle Gruppen (geteiltes Material), zurückgeben nur die eigene.
  function staende() {
    return { alle: ausgeliehen(daten.ausleihe), eigen: ausgeliehen(nurEigene(daten.ausleihe)) };
  }
  function mitStand(m, st) {
    const x = st || staende();
    return mitVerfuegbar(m, x.alle, x.eigen);
  }
  function gruppeVon(gid) {
    return gruppenName(ctx.gruppenSofort ? ctx.gruppenSofort() : [], gid);
  }
  function nameText(z) {
    return String(z.name) + (z._fremd ? ' · von ' + gruppeVon(z.gruppe_id) : '') + (istFalsch(z.aktiv) ? ' (nicht aktiv)' : '');
  }

  function titelMap() {
    const t = {};
    daten.projekte.forEach(function (p) { t[String(p.id)] = String(p.titel); });
    return t;
  }

  // Projekte, für die noch ausgeliehen werden darf
  function offeneProjekte() {
    return daten.projekte.filter(function (p) {
      return p.status !== 'erledigt' && p.status !== 'archiviert';
    }).sort(function (a, b) { return String(a.titel).localeCompare(String(b.titel), 'de'); });
  }
  
  function buchenOeffnen() {
    const st = staende();
    let items = daten.material
      .filter(function (m) { return gewaehlt[m.id]; })
      .map(function (m) { return mitStand(m, st); })
      .sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'de'); });
    if (!items.length) return;

    if (modus === 'vormerken') {
      zeigeVormerkDialog({ ctx: ctx, token: s.token, items: items, onFertig: fertig });
      return;
    }
    // Rückgabe: festes Material pro Herkunft (Projekt oder ohne Projekt) in eigener Zeile
    if (modus === 'zurueck') {
      items = nachHerkunft(items, ausgeliehenProjekt(daten.ausleihe), titelMap());
      if (!items.length) return;
    }
    buchenFenster(modus, items);
  }

  function buchenFenster(art, items) {
    zeigeBuchenDialog({
      ctx: ctx,
      token: s.token,
      art: art,
      items: items,
      personen: personenAus(daten.ausleihe),
      projekte: offeneProjekte(),
      proProjekt: function () { return ausgeliehenProjekt(daten.ausleihe); },
      neuLaden: function () { return laden(false); },
      frisch: function () {
        const st = staende();
        return daten.material.map(function (m) { return mitStand(m, st); });
      },
      onFertig: fertig
    });
  }

  // ---- Hilfen ----

  // Alle verschiedenen Werte einer Spalte, sortiert
  function werteVon(feld) {
    const liste = [];
    daten.material.forEach(function (m) {
      const k = String(m[feld] || '').trim();
      if (k && liste.indexOf(k) < 0) liste.push(k);
    });
    liste.sort(function (a, b) { return a.localeCompare(b, 'de'); });
    return liste;
  }

  function kategorienAufbauen() {
    const gewaehltK = kat.value;
    const liste = werteVon('kategorie');
    leeren(kat);
    kat.append(el('option', { value: '', text: 'Alle Kategorien' }));
    liste.forEach(function (k) { kat.append(el('option', { value: k, text: k })); });
    kat.value = liste.indexOf(gewaehltK) >= 0 ? gewaehltK : '';
  }

  // Filter „Ort“: alle Orte, die im Material vorkommen
  function orteAufbauen() {
    const gewaehltO = ortWahl.value;
    const liste = werteVon('ort');
    leeren(ortWahl);
    ortWahl.append(el('option', { value: '', text: 'Alle Orte' }));
    liste.forEach(function (o) { ortWahl.append(el('option', { value: o, text: o })); });
    ortWahl.value = liste.indexOf(gewaehltO) >= 0 ? gewaehltO : '';
  }

  // ---- Detail ----

  function detailZeigen(id, neu) {
    const m = daten.material.find(function (x) { return String(x.id) === String(id); });
    if (!m) {
      offenId = null;
      schliesseDetail(ctx.detail);
      return;
    }
    const z = mitStand(m);
    // Ausleihen anderer Gruppen (geteiltes Material) mit dem Namen der Gruppe
    const verlauf = daten.ausleihe.filter(function (a) {
      return String(a.material_id) === String(m.id);
    }).map(function (a) {
      return a._fremd ? Object.assign({}, a, { person: (a.person ? a.person + ' ' : '') + '(' + gruppeVon(a.gruppe_id) + ')' }) : a;
    });
    const bei = beiWem(daten.ausleihe, m.id).map(function (b) {
      return gruppeVon(b.gruppe_id) + (b.person ? ' (' + b.person + ')' : '') + ': ' + b.anzahl;
    }).join(', ');
    const inhalt = el('div', null,
      el('div', { class: 'detail-knoepfe' },
        el('button', {
          class: 'knopf', type: 'button', text: 'Ausleihen',
          onclick: function () { startMitMaterial('mitgenommen', m); }
        }),
        el('button', {
          class: 'knopf', type: 'button', text: 'Zurückgeben',
          onclick: function () { startMitMaterial('zurueck', m); }
        }),
        el('button', {
          class: 'knopf', type: 'button', text: 'Vormerken',
          onclick: function () { startMitMaterial('vormerken', m); }
        })
      ),
      m._fremd
        ? el('p', { class: 'leise', text: 'Gehört ' + gruppeVon(m.gruppe_id) + ' und ist für alle Gruppen freigegeben. Ändern kann nur ' + gruppeVon(m.gruppe_id) + '.' })
        : el('div', { class: 'detail-knoepfe' },
          el('button', {
            class: 'knopf knopf-hell', type: 'button', text: 'Bearbeiten',
            onclick: function () { formZeigen(m); }
          }),
          el('button', {
            class: 'knopf knopf-gefahr', type: 'button', text: 'Löschen',
            onclick: function () { loeschen(m); }
          })
        ),
      !m._fremd && istWahr(m.geteilt) ? el('p', { class: 'leise', text: 'Für alle Gruppen freigegeben: Andere Gruppen sehen es und können es ausleihen.' }) : null,
      istFalsch(m.aktiv)
        ? el('p', { class: 'fehler', text: 'Dieses Material ist nicht aktiv. Zum Zurückholen: Bearbeiten und „Aktiv“ anhaken.' })
        : null,
      baueDetail(z, verlauf, herkunftText(ausgeliehenProjekt(daten.ausleihe)[String(m.id)], titelMap()), bei)
    );
    zeigeDetail(ctx.detail, String(m.name), inhalt, function () { offenId = null; }, neu);
  }

  // ---- Formular: m = null heißt neu anlegen ----

  async function fotoHochladen(datei) {
    const bild = await verkleinern(datei);
    try {
      const r = await api('uploadImage', { bild: bild, mime: 'image/jpeg' }, s.token);
      return r.foto_id;
    } catch (e) {
      if (ctx.behandleFehler(e)) throw new Error('Bitte neu anmelden.');
      throw e;
    }
  }

  function formZeigen(m) {
    formOffen = true;
    const neuAnlegen = !m;
    const form = baueFormular(SCHEMA.Material.felder, m || {}, {
      speichernText: neuAnlegen ? 'Anlegen' : 'Speichern',
      vorschlaege: {
        kategorie: werteVon('kategorie'),
        unterkategorie: werteVon('unterkategorie')
      },
      fotoUpload: features.fotoUpload ? fotoHochladen : null,
      onSpeichern: function (d) { return speichern(m, d); },
      onAbbrechen: function () { formSchliessen(m); }
    });
    zeigeDetail(
      ctx.detail,
      neuAnlegen ? 'Neues Material' : 'Bearbeiten: ' + String(m.name),
      form,
      function () { formOffen = false; offenId = null; },
      true
    );
  }

  function formSchliessen(m) {
    formOffen = false;
    if (m) {
      offenId = m.id;
      detailZeigen(m.id, true);
    } else {
      offenId = null;
      schliesseDetail(ctx.detail);
    }
  }

  async function speichern(m, d) {
    const fid = fotoId(d.foto_id);
    if (d.foto_id && !fid) {
      throw new Error('Das Foto sieht nicht wie ein Google-Drive-Link oder eine Datei-ID aus.');
    }
    d.foto_id = fid;
    try {
      if (!m) {
        const o = await api('create', { tabelle: 'Material', daten: d }, s.token);
        formOffen = false;
        offenId = o.id;
        toast('Material angelegt.');
        await laden(false);
        detailZeigen(o.id, true);
        return;
      }
      const r = await api('update', {
        tabelle: 'Material', id: m.id, daten: d, bekannt: m.geaendert_am
      }, s.token);
      formOffen = false;
      offenId = m.id;
      toast(r.geaendert ? 'Änderung gespeichert.' : 'Nichts geändert.');
      await laden(false);
      detailZeigen(m.id, true);
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      if (e.code === 'konflikt') {
        laden(false);
        throw new Error('Jemand anderes hat dieses Material gerade geändert. ' +
          'Klicke auf „Abbrechen“ und öffne es noch einmal.');
      }
      throw e;
    }
  }

  async function loeschen(m) {
    const frage = '„' + String(m.name) + '“ wirklich löschen? ' +
      'Das Material verschwindet aus der Liste. Die Ausleihe-Einträge bleiben erhalten. ' +
      (String(m.foto_id || '').trim() ? 'Das Foto bleibt noch einige Monate in Google Drive, bis zum Aufräumen. ' : '') +
      'Tipp: Zum Ausblenden reicht es, „Aktiv“ abzuhaken.';
    if (!window.confirm(frage)) return;
    try {
      await api('delete', { tabelle: 'Material', id: m.id, bekannt: m.geaendert_am }, s.token);
      offenId = null;
      schliesseDetail(ctx.detail);
      toast('Gelöscht.');
      await laden(false);
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      if (e.code === 'konflikt') {
        toast('Jemand anderes hat dies gerade geändert. Bitte neu öffnen.');
        laden(false);
      } else {
        toast(e.message);
      }
    }
  }

  // ---- Liste ----

  function zeichne() {
    stat.hidden = modus === 'zurueck';   // gilt beim Zurückgeben nicht
    filter.aktualisieren();
    const stand = staende();
    boller.zeichne();
    if (aufBoller) return;
    const q = suche.value.trim().toLowerCase();
    const k = kat.value;
    const o = ortWahl.value;
    const st = stat.value;

    const zeilen = daten.material.map(function (m) {
      return mitStand(m, stand);
    }).filter(function (z) {
      if (modus === 'zurueck') {
        // Nur was draußen ist (fest) und Verbrauchsmaterial. Status-Filter gilt hier nicht.
        if (!auswaehlbar(z, 'zurueck')) return false;
      } else {
        const inaktiv = istFalsch(z.aktiv);
        if (!st && inaktiv) return false;
        if (st === 'inaktiv' && !inaktiv) return false;
      }
      if (k && String(z.kategorie || '').trim() !== k) return false;
      if (o && String(z.ort || '').trim() !== o) return false;
      if (!q) return true;
      return [z.name, z.kategorie, z.unterkategorie, z.ort, z.notiz]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    });

    // Nach Kategorie (mit Überschrift, „Ohne Kategorie“ zuletzt), darin nach Name
    zeilen.sort(function (a, b) {
      const ka = katVon(a), kb = katVon(b);
      if (ka !== kb) {
        if (ka === OHNE_KAT) return 1;
        if (kb === OHNE_KAT) return -1;
        return ka.localeCompare(kb, 'de');
      }
      return String(a.name).localeCompare(String(b.name), 'de');
    });

    const auswahl = modus ? {
      gewaehlt: function (z) { return !!gewaehlt[z.id]; },
      erlaubt: function (z) { return auswaehlbar(z, modus); },
      umschalten: function (z, wert) {
        if (wert) gewaehlt[z.id] = true;
        else delete gewaehlt[z.id];
        leisteAktualisieren();
      }
    } : null;

    let leerText = daten.material.length ? 'Nichts gefunden.' : 'Noch kein Material eingetragen.';
    if (modus === 'zurueck' && daten.material.length) leerText = 'Es ist nichts ausgeliehen.';

    zeigeListe(box, zeilen,
      [
        {
          name: 'name',
          label: 'Name',
          wert: nameText
        },
        { name: 'unterkategorie', label: 'Unterkategorie' },
        { name: 'ort', label: 'Ort' },
        { name: '_art', label: 'Art', wert: function (z) { return z._verbrauch ? 'Verbrauch' : 'Fest'; } },
        { name: 'anzahl', label: 'Anzahl', zahl: true },
        { name: '_verfuegbar', label: 'Verfügbar', zahl: true },
        {
          name: '_draussen',
          label: 'Ausgeliehen',
          zahl: true,
          wert: function (z) { return z._verbrauch || !z._draussen ? '' : z._draussen; }
        }
      ],
      function (z) {
        const einheit = z.einheit ? ' ' + z.einheit : '';
        let mengen = '';
        if (z._verfuegbar !== '') {
          mengen = z._verbrauch
            ? 'Vorrat: ' + z._verfuegbar + einheit
            : 'Verfügbar: ' + z._verfuegbar + ' von ' + z.anzahl + einheit;
        }
        return {
          titel: nameText(z),
          zeilen: [
            [z.unterkategorie, z.ort, z._verbrauch ? 'Verbrauch' : ''].filter(Boolean).join(' · '),
            mengen,
            !z._verbrauch && z._draussen > 0 ? 'Draußen: ' + z._draussen + einheit : ''
          ]
        };
      },
      function (z) {
        formOffen = false;
        offenId = z.id;
        detailZeigen(z.id, true);
      },
      leerText,
      auswahl,
      null,
      katVon
    );
  }

  let letztesMeta = {};
  function zeigen(neu, meta) {
    letztesMeta = meta;
    if (!neu.projekte) neu.projekte = [];
    daten = neu;
    kategorienAufbauen();
    orteAufbauen();
    if (modus) {
      // Auswahl aufräumen: nur was noch da und wählbar ist
      const st = staende();
      Object.keys(gewaehlt).forEach(function (id) {
        const m = daten.material.find(function (x) { return String(x.id) === id; });
        if (!m || !auswaehlbar(mitStand(m, st), modus)) delete gewaehlt[id];
      });
      leisteAktualisieren();
    }
    zeichne();
    // Ein offenes Formular wird bei der Aktualisierung nicht überschrieben.
    if (offenId && !formOffen) detailZeigen(offenId, false);
    status.className = 'leise';
    status.textContent = meta.aktuell
      ? (aufBoller ? boller.stand() : daten.material.length + ' Einträge') + ' · Stand ' + standText(meta.stand)
      : 'Zwischengespeichert von ' + zeitText(meta.stand) + '. Aktualisiere …';
  }

  async function laden(zuerstCache) {
    try {
      const ok = await ladeMitCache(
        s.gruppe_id + ':material',
        async function () {
          const r = await api('listMehrere', {
            tabellen: ['Material', 'Ausleihe', 'Projekte'], mitGeteilt: true
          }, s.token);
          const t = (r && r.tabellen) || {};
          return {
            material: fremdMarkieren(t.Material, s.gruppe_id),
            ausleihe: fremdMarkieren(t.Ausleihe, s.gruppe_id),
            projekte: t.Projekte || []
          };
        },
        zeigen,
        zuerstCache
      );
      if (!ok) {
        status.className = 'fehler';
        status.textContent = 'Keine Verbindung. Du siehst den letzten Stand.';
      }
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      status.className = 'fehler';
      status.textContent = 'Fehler: ' + e.message;
    }
  }

  suche.addEventListener('input', zeichne);
  kat.addEventListener('change', zeichne);
  ortWahl.addEventListener('change', zeichne);
  stat.addEventListener('change', zeichne);
  modusAnzeige();
  ctx.setzeRefresh(function () { return laden(false); });
  await laden(true);
}
