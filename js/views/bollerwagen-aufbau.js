// js/views/bollerwagen-aufbau.js
// Öffentliche Seite #/bollerwagen/<aufbau>/<schritt> (ohne Login, Etappe 15, seit 1.6.2):
// Aufbau-Anleitung für den Bollerwagen. Jeder Schritt ist eine Kachel mit Zeichnung, Text und,
// wenn es welche gibt, echten Fotos. „Weiter“ und „Zurück“ oder die Pfeiltasten blättern.
// Der Text steht in texte/bollerwagen/aufbau.txt (Aufbau der Datei steht oben in der Datei).

import { el, leeren } from '../ui/dom.js';
import { balken } from '../ui/kopf.js';
import { zeigeBild } from '../ui/lightbox.js';
import { getSession } from '../store.js';
import { zeichneText } from '../wiki-format.js';
import { zeichnung, WOERTER } from './bollerwagen-zeichnung.js';
import { kennungVon } from './material-bollerwagen.js';

const PFAD = 'texte/bollerwagen/aufbau.txt';
const BILDER = 'texte/bollerwagen/bilder/';

// Text der Datei -> [{ kennung, titel, schritte: [{ titel, text, neu: [], fotos: [{ datei, text }] }] }]
export function aufbauLesen(text) {
  const liste = [];
  let akt = null;
  let schritt = null;
  String(text || '').split(/\r?\n/).forEach(function (roh) {
    const z = roh.trim();
    if (/^#(\s|$)/.test(z)) return;
    const kopf = z.match(/^\[([^\]]+)\]$/);
    if (kopf) {
      akt = { kennung: kennungVon(kopf[1]), titel: kopf[1].trim(), schritte: [] };
      schritt = null;
      liste.push(akt);
      return;
    }
    const titel = z.match(/^##\s+(.+)$/);
    if (titel && akt) {
      schritt = { titel: titel[1], text: '', neu: [], fotos: [] };
      akt.schritte.push(schritt);
      return;
    }
    if (!schritt) return;
    const neu = z.match(/^Neu:\s*(.*)$/i);
    if (neu) {
      neu[1].split(',').forEach(function (w) {
        const k = w.trim().toLowerCase();
        if (WOERTER.indexOf(k) >= 0) schritt.neu.push(k);
      });
      return;
    }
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

// Alles, was nach Schritt i steht (0 = erster Schritt)
export function bisher(schritte, i) {
  const da = [];
  schritte.slice(0, i + 1).forEach(function (x) {
    x.neu.forEach(function (w) { if (da.indexOf(w) < 0) da.push(w); });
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
      ? el('a', { href: '#/g/' + encodeURIComponent(sitzung.kurzname) + '/material', text: '← Zurück zum Material' })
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
  const n = parseInt(ctx.aufbauTeile[1], 10) || 1;
  let i = Math.min(Math.max(n, 1), aufbau.schritte.length) - 1;

  function gehe(neuerAufbau, neu, fokus) {
    aufbau = neuerAufbau;
    i = Math.min(Math.max(neu, 0), aufbau.schritte.length - 1);
    // Adresse mitführen (Neuladen und Teilen), ohne für jeden Schritt einen Eintrag für „Zurück“ anzulegen
    history.replaceState(history.state, '', '#/bollerwagen/' + encodeURIComponent(aufbau.kennung) + '/' + (i + 1));
    zeichne(fokus);
  }

  function zeichne(fokus) {
    leeren(wahl);
    liste.forEach(function (a) {
      wahl.append(el('button', {
        class: 'mobi-bereich' + (a === aufbau ? ' aktiv' : ''), type: 'button', text: a.titel,
        'aria-pressed': a === aufbau ? 'true' : 'false',
        onclick: function () { if (a !== aufbau) { gehe(a, 0); wahl.querySelector('.aktiv').focus(); } }
      }));
    });

    const x = aufbau.schritte[i];
    const letzter = i === aufbau.schritte.length - 1;
    const titel = el('h2', { text: x.titel, tabindex: '-1', class: 'fokus-still' });
    const zurueck = el('button', {
      class: 'knopf knopf-hell', type: 'button', text: '← Zurück',
      onclick: function () { gehe(aufbau, i - 1, true); }
    });
    zurueck.disabled = i === 0;
    const da = bisher(aufbau.schritte, i);
    const mitWagen = x.neu.indexOf('wagen') >= 0;

    leeren(kachel);
    kachel.append(
      el('p', { class: 'leise aufbau-zahl', text: 'Schritt ' + (i + 1) + ' von ' + aufbau.schritte.length }),
      el('div', { class: 'aufbau-punkte', 'aria-hidden': 'true' },
        ...aufbau.schritte.map(function (y, k) { return el('span', { class: k <= i ? 'voll' : '' }); })),
      titel,
      el('div', { class: 'aufbau-inhalt' },
        el('div', null,
          zeichnung(da, x.neu, bisher(aufbau.schritte, aufbau.schritte.length - 1)),
          mitWagen ? null : el('p', { class: 'leise aufbau-legende' },
            el('span', { class: 'bz-punkt strom' }), 'Strom ',
            el('span', { class: 'bz-punkt ton' }), 'Ton ',
            x.neu.length && x.neu[0] !== 'an' ? el('span', { class: 'bz-punkt neu' }) : null,
            x.neu.length && x.neu[0] !== 'an' ? 'neu in diesem Schritt' : null)
        ),
        el('div', null, zeichneText(x.text), ...x.fotos.map(fotoKnopf))
      ),
      el('div', { class: 'aufbau-knoepfe' }, zurueck,
        letzter
          ? el('button', { class: 'knopf knopf-hell', type: 'button', text: 'Von vorn', onclick: function () { gehe(aufbau, 0, true); } })
          : el('button', { class: 'knopf', type: 'button', text: 'Weiter →', onclick: function () { gehe(aufbau, i + 1, true); } }))
    );
    if (fokus) {
      titel.focus({ preventScroll: true });
      if (kachel.getBoundingClientRect().top < 0) kachel.scrollIntoView();
    }
  }

  function fotoKnopf(f) {
    const quelle = BILDER + encodeURIComponent(f.datei);
    const b = el('button', { class: 'aufbau-foto', type: 'button', 'aria-label': 'Foto groß zeigen' + (f.text ? ': ' + f.text : ''), onclick: function () { zeigeBild(quelle, f.text || 'Foto'); } },
      el('img', { src: quelle, alt: '', loading: 'lazy' }),
      f.text ? el('span', { class: 'leise', text: f.text }) : null);
    b.firstChild.addEventListener('error', function () { b.remove(); });
    return b;
  }

  // Pfeiltasten blättern. Der Lauscher verschwindet, sobald die Seite weg ist.
  function taste(ev) {
    if (!seite.isConnected) { document.removeEventListener('keydown', taste); return; }
    if (ev.altKey || ev.ctrlKey || ev.metaKey || document.querySelector('.lightbox')) return;
    if (ev.key === 'ArrowRight' && i < aufbau.schritte.length - 1) gehe(aufbau, i + 1, true);
    if (ev.key === 'ArrowLeft' && i > 0) gehe(aufbau, i - 1, true);
  }
  document.addEventListener('keydown', taste);

  zeichne(false);
}
