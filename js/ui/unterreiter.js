// js/ui/unterreiter.js
// Unterreiter: gleich breite Knöpfe nebeneinander über die ganze Breite (Mobi, Projekte).
// Sie sind Links, der aktive trägt aria-current.
//
// basis: Adresse vor der Kennung, z. B. '#/g/fff/mobi/'. liste: [[Kennung, Text], …]. aktiv: Kennung.
// name: Beschreibung für Bildschirmleser

import { el } from './dom.js';

export function baueUnterreiter(basis, liste, aktiv, name) {
  return el('nav', { class: 'mobi-bereiche', 'aria-label': name },
    ...liste.map(function (u) {
      const a = el('a', {
        class: 'mobi-bereich' + (u[0] === aktiv ? ' aktiv' : ''), href: basis + u[0], text: u[1]
      });
      if (u[0] === aktiv) a.setAttribute('aria-current', 'page');
      return a;
    })
  );
}
