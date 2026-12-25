// js/views/material-bollerwagen.js
// Bereich „Bollerwagen“ im Reiter Material (Etappe 15, seit 1.6.1).
// Eine eigene Zeile unter „Ausleihen, Zurückgeben, Vormerken“ und über der Suche. Sie erscheint,
// sobald ein Teil aus der Inhaltsliste draußen ist (egal welche Gruppe, egal welches Projekt).
// Der Knopf öffnet rechts (am Handy als eigene Seite) die Liste für einen Aufbau (Groß, Klein, Ganz klein):
// je Teil, wie viele es braucht, wie viele im Lager sind und bei wem die übrigen gerade sind.
// „Fehlendes ausleihen“ wählt die Teile vor, die deiner Gruppe für den Aufbau noch fehlen.
// Die Inhaltsliste steht in texte/bollerwagen/inhalt.txt (Aufbau der Datei steht oben in der Datei).

import { el } from '../ui/dom.js';
import { zeigeDetail } from '../ui/detail.js';
import { beiWem, auswaehlbar } from './material-rechnen.js';

export const INHALT_PFAD = 'texte/bollerwagen/inhalt.txt';

// ---- Rechnen (ohne Seite, für Tests) ----

function schluessel(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

// Anzahl „2“ oder „1-2“ (auch „1–2“) -> { min, max }; Unsinn -> null
export function anzahlLesen(t) {
  const m = String(t || '').trim().match(/^(\d+)\s*(?:[-–]\s*(\d+))?$/);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] === undefined ? a : Number(m[2]);
  return b < a ? { min: b, max: a } : { min: a, max: b };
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
      akt = { kennung: schluessel(titel).replace(/[^a-z0-9äöüß]+/g, '-'), titel: titel, hinweis: '', teile: [] };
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

// Material zu einem Namen: aktives vor nicht aktivem, eigenes vor geteiltem
export function materialZu(name, material) {
  const k = schluessel(name);
  const treffer = (material || []).filter(function (m) { return schluessel(m.name) === k; });
  treffer.sort(function (a, b) {
    const ia = String(a.aktiv).toUpperCase() === 'FALSE' || a.aktiv === false ? 1 : 0;
    const ib = String(b.aktiv).toUpperCase() === 'FALSE' || b.aktiv === false ? 1 : 0;
    return ia - ib || Number(!!b._fremd === false) - Number(!!a._fremd === false);
  });
  return treffer[0] || null;
}

// Welche Teile aus der Liste sind draußen? -> [{ m, bei: [{ gruppe_id, person, anzahl, _fremd }] }]
export function draussenTeile(aufbauten, material, ausleihen) {
  const erg = [];
  alleNamen(aufbauten).forEach(function (k) {
    const m = materialZu(k, material);
    if (!m) return;
    const bei = beiWem(ausleihen, m.id);
    if (bei.length) erg.push({ m: m, bei: bei });
  });
  return erg;
}

// Zeilen für einen Aufbau. mitStand(m) kommt aus material.js (mitVerfuegbar mit allen und eigenen Ausleihen).
// Ergebnis je Teil: { teil, z (oder null), bei, eigen, fehlt, frei }
//   eigen = so viel hat deine Gruppe gerade draußen, fehlt = so viel fehlt deiner Gruppe bis zur Mindestzahl
export function aufbauZeilen(aufbau, material, ausleihen, mitStand) {
  return aufbau.teile.map(function (t) {
    const m = materialZu(t.name, material);
    if (!m) return { teil: t, z: null, bei: [], eigen: 0, fehlt: t.min, frei: 0 };
    const z = mitStand(m);
    const eigen = Number(z._eigenDraussen) || 0;
    const frei = z._verfuegbar === '' ? null : Math.max(0, Number(z._verfuegbar) || 0);
    return { teil: t, z: z, bei: beiWem(ausleihen, m.id), eigen: eigen, fehlt: Math.max(0, t.min - eigen), frei: frei };
  });
}

// Was „Fehlendes ausleihen“ vorwählt: Teile, die deiner Gruppe fehlen und die man ausleihen kann
export function fehlendeIds(zeilen) {
  return zeilen.filter(function (r) {
    return r.z && r.fehlt > 0 && auswaehlbar(r.z, 'mitgenommen');
  }).map(function (r) { return String(r.z.id); });
}

// ---- Laden der Datei ----

let inhaltSpeicher = null;

async function ladeInhalt() {
  if (inhaltSpeicher) return inhaltSpeicher;
  const antwort = await fetch(INHALT_PFAD, { cache: 'no-cache' });
  if (!antwort.ok) throw new Error('fehlt');
  inhaltSpeicher = inhaltLesen(await antwort.text());
  return inhaltSpeicher;
}

// ---- Seite ----

let gewaehlterAufbau = '';   // bleibt beim Reiterwechsel erhalten

function anzahlText(t) {
  if (t.min === t.max) return String(t.min);
  return t.min + ' bis ' + t.max;
}

// opt: { ctx, daten() -> { material, ausleihe }, mitStand(m), gruppeVon(gid),
//        beimOeffnen(), ausleihen(ids) }
// Rückgabe: { zeile, aktualisieren(), zu(), offen() }
export function baueBollerwagen(opt) {
  let aufbauten = [];
  let istOffen = false;
  const text = el('span', { class: 'boller-text' });
  const knopf = el('button', {
    class: 'knopf knopf-hell', type: 'button', text: 'Bollerwagen ansehen',
    onclick: function () { oeffnen(true); }
  });
  const zeile = el('div', { class: 'boller-zeile', hidden: true },
    el('span', { class: 'boller-symbol', 'aria-hidden': 'true', text: '🛒' }), text, knopf);

  ladeInhalt().then(function (a) { aufbauten = a; aktualisieren(); }).catch(function () { aufbauten = []; });

  function beiText(bei) {
    return bei.map(function (b) {
      return opt.gruppeVon(b.gruppe_id) + (b.person ? ' (' + b.person + ')' : '') + (b.anzahl > 1 ? ': ' + b.anzahl : '');
    }).join(', ');
  }

  function aktualisieren() {
    const d = opt.daten();
    const raus = draussenTeile(aufbauten, d.material, d.ausleihe);
    zeile.hidden = !raus.length;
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
      if (r.fehlt > 0 && r.frei === 0) {
        zeilen.push(el('p', { class: 'fehler', text: 'Fehlt noch ' + r.fehlt + ', ist aber nicht im Lager.' }));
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
    const zeilen = aufbauZeilen(a, d.material, d.ausleihe, opt.mitStand);
    const ids = fehlendeIds(zeilen);
    const offenPflicht = zeilen.filter(function (r) { return r.fehlt > 0; }).length;

    inhalt.append(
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
      ids.length
        ? el('div', { class: 'detail-knoepfe' },
          el('button', {
            class: 'knopf', type: 'button', text: 'Fehlendes ausleihen',
            onclick: function () { istOffen = false; opt.ausleihen(ids); }
          }))
        : null,
      el('ul', { class: 'boller-liste' }, ...zeilen.map(teilZeile))
    );
    zeigeDetail(opt.ctx.detail, 'Bollerwagen – ' + a.titel, inhalt, function () { istOffen = false; }, neu);
  }

  return {
    zeile: zeile,
    aktualisieren: aktualisieren,
    zu: function () { istOffen = false; },
    offen: function () { return istOffen; }
  };
}
