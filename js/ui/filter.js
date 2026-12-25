// js/ui/filter.js
// Bausteine für wenige, klare Filter (seit 1.5.0, Etappe 18):
// - baueFilter: Suche mit Trichter-Knopf. Die übrigen Filter stehen in einem Kasten, den der Trichter aufklappt.
// - baueSchnellfilter: kleine Knöpfe mit Zahl, zum Beispiel „Überfällig 2“. Noch einmal tippen nimmt den Filter weg.

import { el } from './dom.js';

function symbol(pfad) {
  const NS = 'http://www.w3.org/2000/svg';
  const sv = document.createElementNS(NS, 'svg');
  sv.setAttribute('viewBox', '0 0 24 24');
  sv.setAttribute('width', '22');
  sv.setAttribute('height', '22');
  sv.setAttribute('fill', 'none');
  sv.setAttribute('stroke', 'currentColor');
  sv.setAttribute('stroke-width', '2');
  sv.setAttribute('stroke-linecap', 'round');
  sv.setAttribute('stroke-linejoin', 'round');
  sv.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', pfad);
  sv.append(p);
  return sv;
}

// Trichter für den Filter-Knopf
export function filterIcon() {
  return symbol('M3 4h18l-7 8v7l-4 2v-9z');
}

// Stift, zum Beispiel für „Mehrere bearbeiten“
export function stiftIcon() {
  return symbol('M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5zM14.5 6l3 3');
}

// Symbole auf dem Start (seit 1.5.7): Pfeil zum Reiter, alles auf- und zuklappen, Pinnnadel, Papierkorb
export function pfeilIcon() {
  return symbol('M5 12h14M13 6l6 6-6 6');
}
export function aufklappIcon(zu) {
  return symbol(zu ? 'M6 11l6-6 6 6M6 19l6-6 6 6' : 'M6 5l6 6 6-6M6 13l6 6 6-6');
}
export function nadelIcon() {
  return symbol('M9 3h6l-1 6 4 4H6l4-4zM12 13v8');
}
export function korbIcon() {
  return symbol('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5');
}

// suche: Suchfeld. felder: Auswahlfelder (select), leerer Wert = Filter ist aus.
// Ein Feld mit hidden zählt nicht mit (es gilt in dieser Ansicht nicht).
// beiAenderung: wird nach „Filter zurücksetzen“ aufgerufen.
// haken (freiwillig): Kästchen im Kasten, [{ box: input, label: Text, vorgabe }]. Filter gilt, wenn der Haken
// von der Vorgabe abweicht (ohne Angabe: Vorgabe ist aus).
// Gibt { zeile, kasten, aktualisieren } zurück. aktualisieren() nach jeder Änderung an den Feldern aufrufen.
export function baueFilter(suche, felder, beiAenderung, haken) {
  const kaestchen = haken || [];
  let auf = false;
  const zahl = el('span', { class: 'filter-zahl', 'aria-hidden': 'true' });
  const knopf = el('button', {
    type: 'button', title: 'Filter',
    onclick: function () { auf = !auf; aktualisieren(); }
  }, filterIcon(), zahl);
  const leeren = el('button', {
    class: 'knopf knopf-hell', type: 'button', text: 'Filter zurücksetzen',
    onclick: function () {
      felder.forEach(function (f) { f.value = ''; });
      kaestchen.forEach(function (h) { h.box.checked = !!h.vorgabe; });
      knopf.focus();
      beiAenderung();
      aktualisieren();
    }
  });
  const kasten = el('div', { class: 'filter-kasten' }, ...felder,
    ...kaestchen.map(function (h) { return el('label', { class: 'formfeld-bool' }, h.box, el('span', { text: h.label })); }),
    leeren);

  function aktualisieren() {
    const n = felder.filter(function (f) { return f.value !== '' && !f.hidden; }).length +
      kaestchen.filter(function (h) { return h.box.checked !== !!h.vorgabe; }).length;
    kasten.hidden = !auf;
    leeren.hidden = !n;
    zahl.hidden = !n;
    zahl.textContent = String(n);
    knopf.className = 'knopf filter-knopf' + (n ? '' : ' knopf-hell') + (auf ? ' auf' : '');
    knopf.setAttribute('aria-expanded', String(auf));
    knopf.setAttribute('aria-label', n ? 'Filter, ' + n + ' aktiv' : 'Filter');
  }
  aktualisieren();
  return { zeile: el('div', { class: 'filter-suche' }, suche, knopf), kasten: kasten, aktualisieren: aktualisieren };
}

// Gibt { el, zeigen } zurück. zeigen([{ id, label, zahl, aktiv, art }]) baut die Knöpfe neu auf,
// art ist freiwillig und färbt den Knopf ('ueberfaellig' oder 'heute'). beiWahl(id) kommt beim Antippen.
export function baueSchnellfilter(beiWahl) {
  const box = el('div', { class: 'schnellfilter', role: 'group', 'aria-label': 'Schnellfilter' });
  function zeigen(liste) {
    const fokus = box.contains(document.activeElement) ? document.activeElement.getAttribute('data-id') : '';
    box.textContent = '';
    box.hidden = !liste.length;
    liste.forEach(function (s) {
      const k = el('button', {
        class: 'schnell-knopf' + (s.art ? ' ' + s.art : ''), type: 'button', 'data-id': s.id,
        'aria-pressed': String(!!s.aktiv),
        onclick: function () { beiWahl(s.id); }
      }, el('span', { text: s.label }), el('strong', { text: String(s.zahl) }));
      box.append(k);
      if (s.id === fokus) k.focus();
    });
  }
  return { el: box, zeigen: zeigen };
}
