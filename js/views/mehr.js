// js/views/mehr.js
// Seite „Mehr“ am Handy (über „Einstellungen“ im Popup, js/ui/nav.js): weitere Reiter, Name ändern, Abmelden, Darstellung (hell/dunkel, seit 11.8), öffentliche Seiten.

import { el, leeren } from '../ui/dom.js';
import { sichtbareTabs, oeffentlicheLinks, UNTEN } from '../ui/nav.js';
import { getName } from '../store.js';
import { darstellungSchalter } from '../ui/darstellung.js';
import { stiftIcon } from '../ui/filter.js';

export function render(container, ctx) {
  leeren(container);
  const basis = '#/g/' + encodeURIComponent(ctx.session.kurzname) + '/';
  const box = el('div', { class: 'seite' }, el('h1', { text: 'Mehr' }));

  sichtbareTabs()
    .filter(function (t) { return UNTEN.indexOf(t.id) < 0; })
    .forEach(function (t) {
      box.append(el('a', { class: 'karte listenlink', href: basis + t.id, text: t.icon + '  ' + t.label }));
    });

  box.append(
    el('div', { class: 'mehr-name' },
      el('span', { class: 'leise', text: 'Angemeldet als ' + (getName() || 'unbekannt') }),
      el('button', {
        class: 'symbol-knopf', type: 'button', title: 'Name ändern', 'aria-label': 'Name ändern', onclick: ctx.nameAendern
      }, stiftIcon())
    ),
    el('div', { class: 'mehr-reihe' },
      darstellungSchalter(ctx.neuLaden),
      el('button', { class: 'knopf knopf-hell', type: 'button', text: 'Abmelden', onclick: ctx.abmelden })
    ),
    oeffentlicheLinks()
  );
  container.append(box);
}
