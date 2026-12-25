// js/views/material-bollerwagen.js
// Bereich „Bollerwagen“ im Reiter Material (Etappe 15, seit 1.6.1).
// Eine eigene Zeile unter „Ausleihen, Zurückgeben, Vormerken“ und über der Suche. Sie ist immer da und sagt,
// ob ein Teil aus der Inhaltsliste draußen ist (egal welche Gruppe, egal welches Projekt).
// Der Knopf öffnet rechts (am Handy als eigene Seite) die Liste für einen Aufbau (Groß, Klein, Ganz klein):
// je Teil, wie viele es braucht, wie viele im Lager sind und bei wem die übrigen gerade sind.
// „Bollerwagen ausleihen“ öffnet das Fenster „Ausbuchen“ mit allen Teilen und Mengen des Aufbaus.
// In der Material-Liste stehen die Teile eingerückt unter dem Bollerwagen (mitZubehoer).
// Die Inhaltsliste steht in texte/bollerwagen/inhalt.txt (Aufbau der Datei steht oben in der Datei).

import { el } from '../ui/dom.js';
import { zeigeDetail } from '../ui/detail.js';
import { beiWem, auswaehlbar, runden } from './material-rechnen.js';

export const INHALT_PFAD = 'texte/bollerwagen/inhalt.txt';

// ---- Rechnen (ohne Seite, für Tests) ----

function schluessel(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

// Aufbau-Name -> Kennung für die Adresse: „Ganz klein“ -> „ganz-klein“, „Groß“ -> „gross“
export function kennungVon(titel) {
  return schluessel(titel).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-');
}

// Anzahl „2“ oder „1-2“ (auch „1–2“) -> { min, max }; Unsinn -> null
export function anzahlLesen(t) {
  const m = String(t || '').trim().match(/^(\d+)\s*(?:[-–]\s*(\d+))?$/);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] === undefined ? a : Number(m[2]);
  return b < a ? { min: b, max: a } : { min: a, max: b };
}

// Zeile „Hauptteil: …“ = das Material, unter dem die anderen Teile in der Liste stehen
export function hauptteilLesen(text) {
  const m = String(text || '').match(/^[ \t]*Hauptteil:[ \t]*(.+)$/im);
  return m ? m[1].trim() : '';
}

// Text der Datei -> [{ kennung, titel, hinweis, teile: [{ name, min, max, hinweis }] }]
export function inhaltLesen(text) {
  const aufbauten = [];
  let akt = null;
  String(text || '').split(/\r?\n/).forEach(function (roh) {
    const z = roh.trim();
    if (!z || z.charAt(0) === '#') return;
    const kopf = z.match(/^\[(.+)\]$/);
    if (kopf) {
      const titel = kopf[1].trim();
      akt = { kennung: kennungVon(titel), titel: titel, hinweis: '', teile: [] };
      aufbauten.push(akt);
      return;
    }
    if (!akt) return;
    const h = z.match(/^Hinweis:\s*(.*)$/i);
    if (h) { akt.hinweis = (akt.hinweis ? akt.hinweis + ' ' : '') + h[1].trim(); return; }
    const teile = z.split('|').map(function (x) { return x.trim(); });
    const n = anzahlLesen(teile[1] === undefined ? '1' : teile[1]);
    if (!teile[0] || !n) return;
    akt.teile.push({ name: teile[0], min: n.min, max: n.max, hinweis: teile.slice(2).join(' | ') });
  });
  return aufbauten.filter(function (a) { return a.teile.length; });
}

// Alle Namen aus allen Aufbauten (ohne doppelte)
export function alleNamen(aufbauten) {
  const liste = [];
  (aufbauten || []).forEach(function (a) {
    a.teile.forEach(function (t) {
      if (liste.indexOf(schluessel(t.name)) < 0) liste.push(schluessel(t.name));
    });
  });
  return liste;
}

// Material zu einem Namen. gid = Gruppe, der der Bollerwagen gehört: nur ihr Material zählt,
// sonst würde ein gleichnamiges eigenes Teil (zum Beispiel „Mischpult“) verwechselt.
export function materialZu(name, material, gid) {
  const k = schluessel(name);
  const treffer = (material || []).filter(function (m) { return schluessel(m.name) === k && (!gid || String(m.gruppe_id) === String(gid));
  });
  treffer.sort(function (a, b) {
    const ia = String(a.aktiv).toUpperCase() === 'FALSE' || a.aktiv === false ? 1 : 0;
    const ib = String(b.aktiv).toUpperCase() === 'FALSE' || b.aktiv === false ? 1 : 0;
    return ia - ib;
  });
  return treffer[0] || null;
}

// Welche Teile aus der Liste sind draußen? -> [{ m, bei: [{ gruppe_id, person, anzahl, _fremd }] }]
export function draussenTeile(aufbauten, material, ausleihen, gid) {
  const erg = [];
  alleNamen(aufbauten).forEach(function (k) {
    const m = materialZu(k, material, gid);
    if (!m) return;
    const bei = beiWem(ausleihen, m.id);
    if (bei.length) erg.push({ m: m, bei: bei });
  });
  return erg;
}

// Zeilen für einen Aufbau. mitStand(m) kommt aus material.js (mitVerfuegbar mit allen und eigenen Ausleihen).
// Ergebnis je Teil: { teil, z (oder null), bei, eigen, fehlt, frei }
//   eigen = so viel hat deine Gruppe gerade draußen, fehlt = so viel fehlt deiner Gruppe bis zur Mindestzahl
export function aufbauZeilen(aufbau, material, ausleihen, mitStand, gid) {
  return aufbau.teile.map(function (t) {
    const m = materialZu(t.name, material, gid);
    if (!m) return { teil: t, z: null, bei: [], eigen: 0, fehlt: t.min, frei: 0 };
    const z = mitStand(m);
    const eigen = Number(z._eigenDraussen) || 0;
    const frei = z._verfuegbar === '' ? null : Math.max(0, Number(z._verfuegbar) || 0);
    return { teil: t, z: z, bei: beiWem(ausleihen, m.id), eigen: eigen, fehlt: runden(Math.max(0, t.min - eigen)), frei: frei };
  });
}

// Zeilen für das Fenster „Ausbuchen“, mit Menge (_vorgabe): was deiner Gruppe noch fehlt, höchstens was im
// Lager ist. Freiwillige Teile, die du noch nicht hast, stehen mit 0 dabei (0 wird nicht gebucht).
export function ausleihZeilen(zeilen) {
  return zeilen.filter(function (r) {
    return r.z && auswaehlbar(r.z, 'mitgenommen') && (r.fehlt > 0 || (r.teil.min === 0 && !r.eigen));
  }).map(function (r) {
    return Object.assign({}, r.z, { _vorgabe: r.frei === null ? r.fehlt : Math.min(r.fehlt, r.frei) });
  });
}

// Sortierte Material-Zeilen: Teile des Bollerwagens direkt unter das Hauptteil stellen (_unter = eingerückt).
// Nur Teile derselben Gruppe und Kategorie. Steht das Hauptteil nicht in der Liste (Suche, Filter), bleibt alles gleich.
export function mitZubehoer(zeilen, aufbauten, hauptteil) {
  const haupt = zeilen.find(function (z) { return hauptteil && schluessel(z.name) === schluessel(hauptteil); });
  if (!haupt) return zeilen;
  const namen = alleNamen(aufbauten);
  const kat = function (z) { return String(z.kategorie || '').trim(); };
  const gehoert = function (z) {
    return z !== haupt && String(z.gruppe_id) === String(haupt.gruppe_id) && kat(z) === kat(haupt) &&
      namen.indexOf(schluessel(z.name)) >= 0;
  };
  const teile = zeilen.filter(gehoert).map(function (z) { return Object.assign({}, z, { _unter: true }); });
  const erg = [];
  zeilen.forEach(function (z) {
    if (gehoert(z)) return;
    erg.push(z);
    if (z === haupt) erg.push(...teile);
  });
  return erg;
}

// ---- Laden der Datei ----

let inhaltSpeicher = null;

export async function ladeInhalt() {
  if (inhaltSpeicher) return inhaltSpeicher;
  const antwort = await fetch(INHALT_PFAD, { cache: 'no-cache' });
  if (!antwort.ok) throw new Error('fehlt');
  const text = await antwort.text();
  inhaltSpeicher = { aufbauten: inhaltLesen(text), hauptteil: hauptteilLesen(text) };
  return inhaltSpeicher;
}

// ---- Seite ----

let gewaehlterAufbau = '';   // bleibt beim Reiterwechsel erhalten

function anzahlText(t) {
  if (t.min === t.max) return String(t.min);
  return t.min + ' bis ' + t.max;
}

// opt: { ctx, daten() -> { material, ausleihe }, mitStand(m), gruppeVon(gid),
//        beimOeffnen(), geladen(), ausleihen(items mit _vorgabe) }
// Rückgabe: { zeile, aktualisieren(), sortieren(zeilen), zu() }
export function baueBollerwagen(opt) {
  let aufbauten = [];
  let hauptteil = '';
  let istOffen = false;
  const text = el('span', { class: 'boller-text' });
  const knopf = el('button', {
    class: 'knopf knopf-hell', type: 'button', text: 'Teile ausleihen',
    onclick: function () { oeffnen(true); }
  });
  const zeile = el('div', { class: 'boller-zeile', hidden: true },
    el('span', { class: 'boller-symbol', 'aria-hidden': 'true', text: '🛒' }), text,
    el('div', { class: 'boller-knoepfe' }, knopf,
      el('a', { class: 'knopf knopf-hell', href: '#/bollerwagen', text: 'Aufbau-Anleitung' })));

  ladeInhalt().then(function (i) {
    aufbauten = i.aufbauten;
    hauptteil = i.hauptteil;
    opt.geladen();
  }).catch(function () { aufbauten = []; });

  // Die Gruppe, der der Bollerwagen gehört
  function besitzer(material) {
    const m = hauptteil ? materialZu(hauptteil, material) : null;
    return m ? String(m.gruppe_id) : '';
  }

  function beiText(bei) {
    return bei.map(function (b) {
      return opt.gruppeVon(b.gruppe_id) + (b.person ? ' (' + b.person + ')' : '') + (b.anzahl > 1 ? ': ' + b.anzahl : '');
    }).join(', ');
  }

  function aktualisieren() {
    const d = opt.daten();
    const gid = besitzer(d.material);
    const raus = draussenTeile(aufbauten, d.material, d.ausleihe, gid);
    zeile.hidden = !gid;   // nur weg, wenn es den Bollerwagen im Material nicht gibt
    text.textContent = 'Bollerwagen: alles im Lager';
    if (raus.length) {
      const gruppen = [];
      raus.forEach(function (r) {
        r.bei.forEach(function (b) {
          const n = opt.gruppeVon(b.gruppe_id);
          if (gruppen.indexOf(n) < 0) gruppen.push(n);
        });
      });
      text.textContent = 'Bollerwagen ist draußen, bei ' + gruppen.join(', ');
    }
    if (istOffen) oeffnen(false);
  }

  function aktuellerAufbau() {
    return aufbauten.find(function (a) { return a.kennung === gewaehlterAufbau; }) || aufbauten[0];
  }

  function teilZeile(r) {
    const t = r.teil;
    const einheit = r.z && r.z.einheit ? ' ' + r.z.einheit : '';
    const kopf = el('div', { class: 'boller-teil-kopf' },
      el('strong', { text: t.name }),
      el('span', { text: anzahlText(t) + einheit + (t.min === 0 ? ' (freiwillig)' : '') })
    );
    const zeilen = [];
    if (!r.z) {
      zeilen.push(el('p', { class: 'fehler', text: 'Nicht im Material gefunden. Der Name in der Liste muss genau so heißen wie im Material.' }));
    } else {
      if (r.eigen > 0) {
        zeilen.push(el('p', { class: r.fehlt ? '' : 'boller-ok', text: (r.fehlt ? '' : '✓ ') + 'Bei euch: ' + r.eigen + einheit }));
      }
      if (r.frei !== null) {
        zeilen.push(el('p', { class: 'leise', text: 'Im Lager: ' + r.frei + ' von ' + r.z.anzahl + einheit }));
      }
      const andere = r.bei.filter(function (b) { return b._fremd; });
      if (andere.length) zeilen.push(el('p', { class: 'leise', text: 'Gerade bei ' + beiText(andere) }));
      if (r.frei !== null && r.fehlt > r.frei) {
        zeilen.push(el('p', { class: 'fehler', text: 'Ihr braucht noch ' + r.fehlt + ', im Lager: ' + r.frei + '.' }));
      }
    }
    if (t.hinweis) zeilen.push(el('p', { class: 'leise', text: t.hinweis }));
    return el('li', { class: 'boller-teil' + (r.z && !r.fehlt && r.eigen > 0 ? ' fertig' : '') }, kopf, ...zeilen);
  }

  function oeffnen(neu) {
    if (neu && opt.beimOeffnen) opt.beimOeffnen();
    istOffen = true;
    const inhalt = el('div');
    if (!aufbauten.length) {
      inhalt.append(el('p', { class: 'fehler', text: 'Die Inhaltsliste ließ sich nicht laden. Prüfe die Verbindung und versuche es noch einmal.' }));
      zeigeDetail(opt.ctx.detail, 'Bollerwagen', inhalt, function () { istOffen = false; }, neu);
      return;
    }
    const a = aktuellerAufbau();
    const d = opt.daten();
    const zeilen = aufbauZeilen(a, d.material, d.ausleihe, opt.mitStand, besitzer(d.material));
    const items = ausleihZeilen(zeilen);
    const hatSchon = zeilen.some(function (r) { return r.eigen > 0; });
    const offenPflicht = zeilen.filter(function (r) { return r.fehlt > 0; }).length;

    inhalt.append(...[
      el('div', { class: 'mobi-bereiche', role: 'group', 'aria-label': 'Aufbau' },
        ...aufbauten.map(function (x) {
          const b = el('button', {
            class: 'mobi-bereich' + (x === a ? ' aktiv' : ''), type: 'button', text: x.titel,
            onclick: function () { gewaehlterAufbau = x.kennung; oeffnen(false); }
          });
          b.setAttribute('aria-pressed', x === a ? 'true' : 'false');
          return b;
        })
      ),
      a.hinweis ? el('p', { text: a.hinweis }) : null,
      el('p', {
        class: offenPflicht ? 'leise' : 'boller-ok',
        text: offenPflicht
          ? 'Deiner Gruppe fehlen noch ' + offenPflicht + ' von ' + zeilen.filter(function (r) { return r.teil.min > 0; }).length + ' nötigen Teilen.'
          : '✓ Deine Gruppe hat alle nötigen Teile für diesen Aufbau.'
      }),
      el('div', { class: 'detail-knoepfe' },
        items.length
          ? el('button', {
            class: 'knopf', type: 'button', text: hatSchon ? 'Rest ausleihen' : 'Bollerwagen ausleihen',
            onclick: function () { opt.ausleihen(items); }
          })
          : null,
        el('a', { class: 'knopf knopf-hell', href: '#/bollerwagen/' + a.kennung, text: 'Aufbau-Anleitung' })
      ),
      el('ul', { class: 'boller-liste' }, ...zeilen.map(teilZeile))
    ].filter(Boolean));
    zeigeDetail(opt.ctx.detail, 'Bollerwagen – ' + a.titel, inhalt, function () { istOffen = false; }, neu);
  }

  return {
    zeile: zeile,
    aktualisieren: aktualisieren,
    sortieren: function (zeilen) { return mitZubehoer(zeilen, aufbauten, hauptteil); },
    zu: function () { istOffen = false; }
  };
}
