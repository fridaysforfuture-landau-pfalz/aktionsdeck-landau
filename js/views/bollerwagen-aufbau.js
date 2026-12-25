// js/views/bollerwagen-aufbau.js
// Öffentliche Seite #/bollerwagen/<aufbau>/<schritt> und …/<aufbau>/abbau/<schritt> (ohne Login, Etappe 15, seit 1.6.2):
// Aufbau-Anleitung für den Bollerwagen. Jeder Schritt ist eine Kachel mit Zeichnung, Text und,
// wenn es welche gibt, echten Fotos. Rechts oben in der Kachel springt ein Link zum Abbau und zurück (seit 1.6.4).
// „Weiter“ und „Zurück“ oder die Pfeiltasten blättern.
// Der Text steht in texte/bollerwagen/aufbau.txt (Aufbau der Datei steht oben in der Datei).

import { el, leeren, txt } from '../ui/dom.js';
import { balken } from '../ui/kopf.js';
import { zeigeBild } from '../ui/lightbox.js';
import { getSession } from '../store.js';
import { zeichneText } from '../wiki-format.js';
import { zeichnung, eigenesBild, WOERTER, GRUPPEN } from './bollerwagen-zeichnung.js';
import { kennungVon } from './material-bollerwagen.js';

const PFAD = 'texte/bollerwagen/aufbau.txt';
const BILDER = 'texte/bollerwagen/bilder/';

// Text der Datei -> [{ kennung, titel, schritte: [Schritt], abbau: [Schritt] }]
// Schritt: { titel, text, neu: [], weg: [], bild, fotos: [{ datei, text }] }
export function aufbauLesen(text) {
  const liste = [];
  let akt = null;
  let schritt = null;
  let ziel = 'schritte';
  String(text || '').split(/\r?\n/).forEach(function (roh) {
    const z = roh.trim();
    if (/^#(\s|$)/.test(z)) return;
    const kopf = z.match(/^\[([^\]]+)\]$/);
    if (kopf) {
      akt = { kennung: kennungVon(kopf[1]), titel: kopf[1].trim(), schritte: [], abbau: [] };
      schritt = null;
      ziel = 'schritte';
      liste.push(akt);
      return;
    }
    if (/^Abbau:$/i.test(z)) { ziel = 'abbau'; schritt = null; return; }
    const titel = z.match(/^##\s+(.+)$/);
    if (titel && akt) {
      schritt = { titel: titel[1], text: '', neu: [], weg: [], bild: '', fotos: [] };
      akt[ziel].push(schritt);
      return;
    }
    if (!schritt) return;
    const plan = z.match(/^(Neu|Weg):\s*(.*)$/i);
    if (plan) {
      const liste2 = schritt[plan[1].toLowerCase()];
      plan[2].split(',').forEach(function (w) {
        const k = w.trim().toLowerCase();
        (GRUPPEN[k] || [k]).forEach(function (x) { if (WOERTER.indexOf(x) >= 0) liste2.push(x); });
      });
      return;
    }
    const bild = z.match(/^Bild:\s*(.*)$/i);
    if (bild) { schritt.bild = bild[1]; return; }
    const foto = z.match(/^Foto:\s*([^|]*)(?:\|(.*))?$/i);
    if (foto) {
      const datei = foto[1].trim();
      if (/^[\wäöüÄÖÜß-]+(\.[\wäöüÄÖÜß-]+)*\.(jpe?g|png|webp)$/i.test(datei)) {
        schritt.fotos.push({ datei: datei, text: (foto[2] || '').trim() });
      }
      return;
    }
    schritt.text += roh + '\n';
  });
  return liste.filter(function (a) { return a.schritte.length; });
}

// Was der Steckplan in Schritt i zeigt. Abgezogenes ist in seinem Schritt noch zu sehen, danach weg.
// anfang = was vor dem ersten Schritt schon steckt (beim Abbau: der ganze Aufbau)
export function bisher(schritte, i, anfang) {
  let da = (anfang || []).slice();
  schritte.slice(0, i + 1).forEach(function (x, k) {
    x.neu.forEach(function (w) { if (da.indexOf(w) < 0) da.push(w); });
    if (k < i) da = da.filter(function (w) { return x.weg.indexOf(w) < 0; });
  });
  return da;
}

let speicher = null;

async function lade() {
  if (speicher) return speicher;
  const antwort = await fetch(PFAD, { cache: 'no-cache' });
  if (!antwort.ok) throw new Error('fehlt');
  speicher = aufbauLesen(await antwort.text());
  return speicher;
}

export async function render(container, ctx) {
  const sitzung = getSession();
  const kachel = el('section', { class: 'aufbau-kachel karte', 'aria-live': 'polite' });
  const wahl = el('div', { class: 'mobi-bereiche', role: 'group', 'aria-label': 'Aufbau' });
  leeren(container);
  const seite = el('main', { class: 'start-seite aufbau-seite' },
    el('h1', { text: 'Bollerwagen aufbauen' }),
    wahl,
    kachel,
    el('p', null, sitzung
      ? el('a', { href: '#/g/' + encodeURIComponent(sitzung.kurzname) + '/material/bollerwagen', text: '← Zurück zum Demo-Bollerwagen' })
      : el('a', { href: '#/wiki', text: '← Zum Wiki' }))
  );
  container.append(balken(), seite);

  let liste;
  try {
    liste = await lade();
    if (!liste.length) throw new Error('leer');
  } catch (e) {
    kachel.append(el('p', { class: 'fehler', text: 'Die Anleitung ließ sich nicht laden. Prüfe die Verbindung und lade die Seite neu.' }));
    return;
  }

  let aufbau = liste.find(function (a) { return a.kennung === (ctx.aufbauTeile[0] || ''); }) || liste[0];
  let abbau = ctx.aufbauTeile[1] === 'abbau' && aufbau.abbau.length > 0;
  const n = parseInt(ctx.aufbauTeile[abbau ? 2 : 1], 10) || 1;
  let i = Math.min(Math.max(n, 1), schritte().length) - 1;

  function schritte() { return abbau ? aufbau.abbau : aufbau.schritte; }

  function gehe(neuerAufbau, zumAbbau, neu, fokus) {
    aufbau = neuerAufbau;
    abbau = zumAbbau && aufbau.abbau.length > 0;
    i = Math.min(Math.max(neu, 0), schritte().length - 1);
    // Adresse mitführen (Neuladen und Teilen), ohne für jeden Schritt einen Eintrag für „Zurück“ anzulegen
    history.replaceState(history.state, '', '#/bollerwagen/' + encodeURIComponent(aufbau.kennung) + (abbau ? '/abbau/' : '/') + (i + 1));
    zeichne(fokus);
  }

  // Ein Schritt vor oder zurück. Nach dem letzten Aufbau-Schritt kommt der Abbau.
  function blaettern(richtung) {
    const z = i + richtung;
    if (z >= 0 && z < schritte().length) gehe(aufbau, abbau, z, true);
    else if (z < 0 && abbau) gehe(aufbau, false, aufbau.schritte.length - 1, true);
    else if (z > 0 && !abbau && aufbau.abbau.length) gehe(aufbau, true, 0, true);
  }

  function zeichne(fokus) {
    leeren(wahl);
    liste.forEach(function (a) {
      wahl.append(el('button', {
        class: 'mobi-bereich' + (a === aufbau ? ' aktiv' : ''), type: 'button', text: a.titel,
        'aria-pressed': a === aufbau ? 'true' : 'false',
        onclick: function () { if (a !== aufbau) { gehe(a, abbau, 0); wahl.querySelector('.aktiv').focus(); } }
      }));
    });

    const alleSchritte = schritte();
    const x = alleSchritte[i];
    const fertig = bisher(aufbau.schritte, aufbau.schritte.length - 1);
    const da = bisher(alleSchritte, i, abbau ? fertig : []);
    const eigenes = x.bild ? eigenesBild(x.bild, fertig) : null;
    const titel = el('h2', { text: x.titel, tabindex: '-1', class: 'fokus-still' });
    const zurueck = el('button', {
      class: 'knopf knopf-hell', type: 'button', text: '← Zurück', onclick: function () { blaettern(-1); }
    });
    zurueck.disabled = i === 0 && !abbau;
    const amEnde = i === alleSchritte.length - 1;
    const weiter = el('button', {
      class: 'knopf', type: 'button', text: amEnde && !abbau ? 'Zum Abbau →' : 'Weiter →',
      onclick: function () { blaettern(1); }
    });
    weiter.disabled = amEnde && (abbau || !aufbau.abbau.length);

    leeren(kachel);
    kachel.append(
      el('div', { class: 'aufbau-kopf' },
        el('p', { class: 'leise aufbau-zahl', text: (abbau ? 'Abbau ' : 'Aufbau ') + (i + 1) + ' von ' + alleSchritte.length }),
        aufbau.abbau.length ? el('button', {
          class: 'aufbau-sprung', type: 'button', text: abbau ? 'Zum Aufbau' : 'Zum Abbau',
          onclick: function () { gehe(aufbau, !abbau, 0, true); }
        }) : null),
      el('div', { class: 'aufbau-punkte', 'aria-hidden': 'true' },
        ...alleSchritte.map(function (y, k) { return el('span', { class: k <= i ? 'voll' : '' }); })),
      titel,
      el('div', { class: 'aufbau-inhalt' },
        el('div', null,
          eigenes || zeichnung(da, x.neu, x.weg, fertig),
          el('div', { class: 'aufbau-unten' }, eigenes ? null : el('p', { class: 'leise aufbau-legende' },
            el('span', { class: 'bz-punkt strom' }), 'Strom ', el('span', { class: 'bz-punkt ton' }), 'Ton'),
          txt(x.text) ? el('div', { class: 'aufbau-text' }, zeichneText(x.text)) : null)),
        x.fotos.length ? el('div', { hidden: '' }, ...x.fotos.map(fotoKnopf)) : null
      ),
      el('div', { class: 'aufbau-knoepfe' }, zurueck, weiter)
    );
    if (fokus) {
      titel.focus({ preventScroll: true });
      if (kachel.getBoundingClientRect().top < 0) kachel.scrollIntoView();
    }
  }

  function fotoKnopf(f) {
    const quelle = BILDER + encodeURIComponent(f.datei);
    const b = el('button', { class: 'aufbau-foto', type: 'button', 'aria-label': 'Foto groß zeigen' + (f.text ? ': ' + f.text : ''), onclick: function () { zeigeBild(quelle, f.text || 'Foto'); } },
      el('img', { src: quelle, alt: '' }),
      f.text ? el('span', { class: 'leise', text: f.text }) : null);
    // Der Platz für Fotos erscheint erst, wenn eins da ist. Fehlt die Datei noch, bleibt nur die Zeichnung.
    b.firstChild.addEventListener('load', function () {
      b.parentNode.hidden = false;
      b.parentNode.parentNode.classList.add('mit-foto');
    });
    b.firstChild.addEventListener('error', function () { b.remove(); });
    return b;
  }

  // Pfeiltasten blättern. Der Lauscher verschwindet, sobald die Seite weg ist.
  function taste(ev) {
    if (!seite.isConnected) { document.removeEventListener('keydown', taste); return; }
    if (ev.altKey || ev.ctrlKey || ev.metaKey || document.querySelector('.lightbox')) return;
    if (ev.key === 'ArrowRight') blaettern(1);
    if (ev.key === 'ArrowLeft') blaettern(-1);
  }
  document.addEventListener('keydown', taste);

  zeichne(false);
}
