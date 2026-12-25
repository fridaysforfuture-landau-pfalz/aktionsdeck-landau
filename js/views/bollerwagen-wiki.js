// js/views/bollerwagen-wiki.js
// Marken für die festen Texte im Wiki (Etappe 15, seit 1.6.3), wie „[Signal]“ in js/ui/signal.js:
//   [Bollerwagen-Inhalt]  Tabelle: welches Teil bei welchem Aufbau wie oft (aus texte/bollerwagen/inhalt.txt)
//   [Bollerwagen-Aufbau]  Knopf zur Aufbau-Anleitung #/bollerwagen
// Die Marke steht allein in einem Absatz. Nur für feste Texte benutzen, nie für Wiki-Seiten aus dem Sheet.

import { el, leeren } from '../ui/dom.js';
import { ladeInhalt } from './material-bollerwagen.js';

// Aufbauten -> [{ name, mengen: ['2', '1–2', 'bis 2', '–', …] }] in der Reihenfolge der Datei
export function inhaltTabelle(aufbauten) {
  const zeilen = [];
  aufbauten.forEach(function (a, i) {
    a.teile.forEach(function (t) {
      let z = zeilen.find(function (x) { return x.name.toLowerCase() === t.name.toLowerCase(); });
      if (!z) {
        z = { name: t.name, mengen: aufbauten.map(function () { return '–'; }) };
        zeilen.push(z);
      }
      z.mengen[i] = t.min === t.max ? String(t.min) : (t.min === 0 ? 'bis ' + t.max : t.min + '–' + t.max);
    });
  });
  return zeilen;
}

function inhalt() {
  const box = el('div', { class: 'boller-inhalt' }, el('p', { class: 'leise', text: 'Lädt …' }));
  ladeInhalt().then(function (i) {
    leeren(box);
    box.append(
      el('table', null,
        el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Teil' }),
          ...i.aufbauten.map(function (a) { return el('th', { scope: 'col', text: a.titel }); }))),
        el('tbody', null, ...inhaltTabelle(i.aufbauten).map(function (z) {
          return el('tr', null, el('th', { scope: 'row', text: z.name }),
            ...z.mengen.map(function (m) { return el('td', { text: m }); }));
        }))),
      el('p', { class: 'leise', text: '„bis 2“ heißt: freiwillig, höchstens 2.' })
    );
  }).catch(function () {
    leeren(box);
    box.append(el('p', { class: 'fehler', text: 'Die Inhaltsliste ließ sich nicht laden.' }));
  });
  return box;
}

function aufbau() {
  return el('p', null, el('a', { class: 'knopf boller-aufbau', href: '#/bollerwagen', text: 'Aufbau-Anleitung öffnen' }));
}

export function bollerwagenMarken(knoten) {
  knoten.querySelectorAll('p').forEach(function (p) {
    const t = p.textContent.trim();
    if (t === '[Bollerwagen-Inhalt]') p.replaceWith(inhalt());
    else if (t === '[Bollerwagen-Aufbau]') p.replaceWith(aufbau());
  });
  return knoten;
}
