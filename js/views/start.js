// js/views/start.js
// Start-Reiter: Dashboard. Kachel Projekte zeigt die laufenden Projekte (Aktiv zuerst, dann Planung)
// mit Fortschrittsbalken (Klick = ins Projekt) und je Projekt einen Schalter "ToDos (n offen)".
// Kachel ToDos zeigt die offenen, allgemeinen ToDos (ohne Projekt).
// In den Projekt-Blöcken gibt es neben "ToDos" und "Hüte" den Schalter "Mobi" mit den Sammel-ToDos
// aus Mobi (js/views/mobi-todo.js, ohne Kästchen). Sie zählen nicht bei "ToDos".
// Erledigte (nur die der letzten 2 Wochen) per Schalter oben rechts. ToDos haben ein Kästchen zum Abhaken.
// Rechts unter den ToDos steht die Kachel TOPs (js/views/tops.js, seit 0.30.3). ToDos und TOPs sind zusammen
// so hoch wie die Kachel Projekte; ist eine abgeschnitten, gibt es unten in der Kachel „▸ Alle anzeigen“.
// Ganz oben steht seit 11.4 die Kachel „Für dich“ (Regeln in js/views/erinnerungen-rechnen.js), nur wenn es etwas gibt.
// Ihre Zahl steht auch am App-Symbol, wo das Gerät es kann.

import { el, leeren } from '../ui/dom.js';
import { api } from '../api.js';
import { ladeMitCache, cacheSet } from '../cache.js';
import { gruppenLogo } from '../ui/logo.js';
import { fortschrittsBalken } from '../ui/balken.js';
import { toast } from '../ui/toast.js';
import { zeigeFenster } from '../ui/fenster.js';
import { pfeilIcon, aufklappIcon } from '../ui/filter.js';
import { baueKommentare } from '../ui/kommentare.js';
import { zeichneUmfragen, zeichneArchiv, neueUmfrage, oeffneUmfrage } from './start-umfragen.js';
import { umfragenOffen, materialOffen, kapazitaetOffen } from './erinnerungen-rechnen.js';
import {
  zeichneBrett, neueMitteilung, mitteilungAus, zeichneBrettArchiv,
  findeMitteilung
} from './start-brett.js';
import { getName, setLetzterBesuch, teamHinweisAus, setTeamHinweisAus } from '../store.js';
import { ladeTeamKlein } from './team-namen.js';
import { heuteIso as teamHeute, datumText as teamDatum } from './todos-rechnen.js';
import { holeNeu, zeigeNeu } from '../ui/neu-seit.js';
import { istWahr } from '../schema.js';
import { zeitText, fremdMarkieren, nurEigene } from './material-rechnen.js';
import { abhakWerte, abhakenSpeichern } from './todos-abhaken.js';
import { istOffenerHut, huetKnoepfe } from './todos-hut.js';
import {
  kurz, faelligStatus, faelligText, prioText, sortieren, sortiereErledigte,
  istAllgemein, istArchiv, zahlenText
} from './todos-rechnen.js';
import {
  istAbgeschlossen, fortschritt, fortschrittText, sortiereProjekte, terminText
} from './projekt-rechnen.js';
import { sammelTodos, istSammel, sammelInfo, oeffneSammel } from './mobi-todo.js';
import { baueTopSammlung, setzeProtokollWunsch } from './tops.js';

const MAX_OFFEN = 10;
const MAX_ERLEDIGT = 10;
const MAX_PROJEKTE = 6;

// Welche Projekte in der Kachel aufgeklappt sind (bleibt beim Reiterwechsel erhalten)
const projektOffen = {};

// Das Fenster "Was ist neu?" öffnet sich nur einmal pro Seitenaufruf von selbst
let neuAutoGezeigt = false;

// Lauscher für die Fenstergröße (Aufklapper der rechten Kacheln)
let groesseLauscher = null;

const KACHELN = [
  { titel: 'Projekte', projekte: true },
  { titel: 'ToDos', todos: true }
];

// Zahl am App-Symbol (11.4), nur wo das Gerät es kann. Es wird nicht nach Mitteilungen gefragt.
function appSymbolZahl(n) {
  try {
    if (n > 0 && navigator.setAppBadge) navigator.setAppBadge(n).catch(function () { return null; });
    else if (!n && navigator.clearAppBadge) navigator.clearAppBadge().catch(function () { return null; });
  } catch (e) { /* ignorieren */ }
}

// Planung = Vorbereitung (auch wenn der Status leer ist)
function istPlanung(p) {
  return (String(p.status || '').trim() || 'planung') === 'planung';
}

export async function render(container, ctx) {
  const s = ctx.session;
  leeren(container);

  const basis = '#/g/' + encodeURIComponent(s.kurzname) + '/';
  const todosLink = basis + 'todos';
  const projekteLink = basis + 'projekte';
  const cacheKey = s.gruppe_id + ':todos';
  let letzte = null;        // { daten, meta } der ToDos
  let projektDaten = null;  // { projekte }
  let projektFehler = '';
  let mobiDaten = null;     // { mobi } für die Sammel-ToDos
  let extraDaten = null;    // { umfragen, antworten, mitteilungen }
  let extraJson = '';
  let ausleihDaten = null;  // { ausleihe, material } für „Für dich“
  let teamDaten = null;     // Team (klein) für die Kapazität in „Für dich“
  let offline = false;
  const arbeitet = {};

  // 12.6: Beim Öffnen und beim Neuladen kommen die Daten des Starts in einer Anfrage (statt acht einzelner).
  // Die Teile unten nehmen sich ihre Tabs daraus. Klappt das Paket nicht (zum Beispiel fehlt ein Tab), laden sie einzeln wie früher.
  const PAKET_TABS = ['ToDos', 'Projekte', 'Mobi_Plan', 'Umfragen', 'Umfrage_Antworten', 'Mitteilungen',
    'Ausleihe', 'Material', 'TOPs', 'Kommentare'];
  let paket = null;   // laufende Paket-Anfrage, sonst null

  function paketHolen() {
    // mitGeteilt (seit 1.6.0): Namen von geteiltem Material anderer Gruppen für „Für dich“
    const p = api('listMehrere', { tabellen: PAKET_TABS, mitGeteilt: true }, s.token).then(function (r) {
      return (r && r.tabellen) || {};
    });
    paket = p;
    const fertig = function () { if (paket === p) paket = null; };
    p.then(fertig, fertig);
    return p;
  }

  // Gibt die Zeilen der Tabs zurück (Liste von Listen, gleiche Reihenfolge wie tabs)
  async function ausPaket(p, tabs) {
    if (p) {
      try {
        const t = await p;
        return tabs.map(function (n) { return t[n] || []; });
      } catch (e) {
        if (e && (e.code === 'auth' || e.code === 'netz')) throw e;
      }
    }
    if (tabs.length === 1) {
      const r = await api('list', { tabelle: tabs[0] }, s.token);
      return [r.zeilen || []];
    }
    const r = await api('listMehrere', { tabellen: tabs }, s.token);
    const t = (r && r.tabellen) || {};
    return tabs.map(function (n) { return t[n] || []; });
  }
  const erstesPaket = paketHolen();

  const zahlen = el('p', { class: 'dash-zahlen', text: 'Lade ToDos …' });
  const erledigteCb = el('input', { type: 'checkbox' });
  const filter = el('label', { class: 'formfeld-bool' },
    erledigteCb, el('span', { text: 'Erledigte anzeigen' }));
  const liste = el('ul', { class: 'dash-todo-liste' });
  const fuss = el('p', { class: 'leise' });

  const todoKachel = el('section', { class: 'karte dash-kachel dash-todos' },
    el('div', { class: 'dash-kachel-kopf' },
      el('h2', { text: 'ToDos' }),
      filter,
      el('a', { class: 'symbol-knopf dash-pfeil', href: todosLink, title: 'Alle ToDos', 'aria-label': 'Alle ToDos' }, pfeilIcon())
    ),
    zahlen,
    liste
  );

  // Kachel TOPs (8.3a): dieselbe TOP-Sammlung wie im Reiter Dokumentation
  let topDaten = [];
  let topFehler = '';
  const topSammlung = baueTopSammlung({
    ctx: ctx, token: s.token,
    holeTops: function () { return topDaten; },
    neuLaden: function () { return ladeTops(false); },
    fehlerText: function () { return topFehler; }
  });
  const topKachel = el('section', {
    class: 'karte dash-kachel dash-tops',
    title: 'Was soll beim nächsten Plenum besprochen werden? Klick auf einen TOP = bearbeiten.'
  },
    el('div', { class: 'dash-kachel-titel dash-tops-titel' },
      el('h2', { text: 'TOPs' }),
      // „+ Protokoll“: Reiter Dokumentation mit offenem Formular
      el('a', {
        class: 'knopf', href: basis + 'protokoll', text: '+ Protokoll',
        onclick: function () { setzeProtokollWunsch(); }
      }),
      el('a', { class: 'symbol-knopf dash-pfeil', href: basis + 'protokoll', title: 'Zur Dokumentation', 'aria-label': 'Zur Dokumentation' }, pfeilIcon())
    ),
    topSammlung.el
  );
  // Rechte Spalte: ToDos und TOPs zusammen so hoch wie die Kachel Projekte. Passt der Inhalt nicht hinein,
  // steht unten in der Kachel ein Umschalter (wie bei den Projekten), der den Rest ausklappt.
  const rechts = el('div', { class: 'dash-rechts' });
  function aufklapper(kachel) {
    const inhalt = el('div', { class: 'dash-kachel-inhalt' });
    while (kachel.firstChild) inhalt.append(kachel.firstChild);
    const pfeil = el('span', { class: 'teil-pfeil', 'aria-hidden': 'true', text: '▸' });
    const label = el('span', { text: 'Alle anzeigen' });
    const knopf = el('button', {
      class: 'dash-schalter dash-aufklapper', type: 'button', 'aria-expanded': 'false',
      onclick: function () {
        const auf = !kachel.classList.contains('dash-offen');
        kachel.classList.toggle('dash-offen', auf);
        rechts.classList.toggle('dash-rechts-offen', !!rechts.querySelector('.dash-offen'));
        pfeil.classList.toggle('auf', auf);
        label.textContent = auf ? 'Weniger anzeigen' : 'Alle anzeigen';
        knopf.setAttribute('aria-expanded', String(auf));
        hoehePruefen();
      }
    }, pfeil, label);
    knopf.hidden = true;
    kachel.append(inhalt, knopf);
    rechts.append(kachel);
    return { kachel: kachel, inhalt: inhalt, knopf: knopf };
  }
  const teileRechts = [aufklapper(todoKachel), aufklapper(topKachel)];
  // Umschalter nur zeigen, wenn eine Kachel abgeschnitten ist
  function hoehePruefen() {
    requestAnimationFrame(function () {
      teileRechts.forEach(function (t) {
        const offen = t.kachel.classList.contains('dash-offen');
        t.knopf.hidden = !offen && t.inhalt.scrollHeight <= t.inhalt.clientHeight + 2;
      });
    });
  }
  // Nur ein Lauscher, auch wenn der Start öfter aufgebaut wird
  if (groesseLauscher) window.removeEventListener('resize', groesseLauscher);
  groesseLauscher = hoehePruefen;
  window.addEventListener('resize', hoehePruefen);

  const alleKlappen = el('button', { class: 'symbol-knopf', type: 'button' });
  alleKlappen.hidden = true;   // erst sichtbar, wenn Projekte und ToDos da sind
  const projektListe = el('div', { class: 'dash-projekt-liste' },
    el('p', { class: 'leise', text: 'Lade Projekte …' }));
  const projektKachel = el('section', { class: 'karte dash-kachel dash-projekte' },
    el('div', { class: 'dash-kachel-titel' },
      el('h2', { text: 'Projekte' }),
      alleKlappen,
      el('a', { class: 'symbol-knopf dash-pfeil', href: projekteLink, title: 'Alle Projekte', 'aria-label': 'Alle Projekte' }, pfeilIcon())
    ),
    projektListe
  );

  const umfrageBox = el('div');
  const brettBox = el('div');
  const extraRaster = el('div', { class: 'dash-raster start-extra' }, umfrageBox, brettBox);
  extraRaster.hidden = true;   // erst sichtbar, wenn es Umfragen oder Mitteilungen gibt

  const archivUmfragen = el('div');
  const archivMitteilungen = el('div');
  const archivListe = el('div', { class: 'archiv-zwei' },
    el('div', null,
      el('h2', { class: 'liste-titel', text: 'Beendete Umfragen' }),
      archivUmfragen
    ),
    el('div', null,
      el('h2', { class: 'liste-titel', text: 'Nicht angeheftete Mitteilungen' }),
      archivMitteilungen
    )
  );
  const archivBox = el('div', null,
    el('h2', { text: 'Archiv' }),
    archivListe
  );
  archivBox.hidden = true;

  const archivKnopf = el('button', {
    class: 'knopf knopf-hell', type: 'button', text: 'Archiv',
    onclick: function () { archivSchalten(true); }
  });
  const zurueckKnopf = el('button', {
    class: 'knopf knopf-hell', type: 'button', text: '← Zurück',
    onclick: function () { archivSchalten(false); }
  });
  zurueckKnopf.hidden = true;
  let neuStand = null;   // { items, stand }
  const neuZahl = el('sup', { class: 'glocke-zahl' });
  const neuKnopf = el('button', {
    class: 'knopf knopf-hell glocke', type: 'button',
    'aria-label': 'Was ist neu?', title: 'Was ist neu?',
    onclick: function () { neuOeffnen(); }
  }, el('span', { 'aria-hidden': 'true', text: '🔔' }), neuZahl);
  neuKnopf.hidden = true;
  // „+ Neu“: Umfrage oder Mitteilung
  function neuWaehlen() {
    const weiter = function (was) { fenster.schliessen(); was(extraOpt()); };
    const fenster = zeigeFenster('Neu auf dem Start', el('div', { class: 'formular' },
      el('button', {
        class: 'knopf', type: 'button', text: 'Neue Umfrage',
        onclick: function () { weiter(neueUmfrage); }
      }),
      el('button', {
        class: 'knopf', type: 'button', text: 'Neue Mitteilung',
        onclick: function () { weiter(neueMitteilung); }
      })
    ), null, { aussenKlick: true });
  }
  const kopfKnoepfe = el('div', { class: 'kopf-knoepfe' },
    zurueckKnopf,
    archivKnopf,
    el('button', { class: 'knopf', type: 'button', text: '+ Neu', onclick: neuWaehlen }),
    neuKnopf
  );
  const pinnwand = baueKommentare({
    ctx: ctx,
    token: s.token,
    // 12.6: Kommentare aus dem Paket, wenn gerade eins läuft
    holeZeilen: function () {
      return paket ? ausPaket(paket, ['Kommentare']).then(function (x) { return x[0]; }) : null;
    },
    art: 'pinnwand',
    bezugId: '',
    projektId: '',
    titel: 'Pinnwand',
    platzhalter: 'Notiz oder Kommentar für die Gruppe …',
    leerText: 'Noch nichts angepinnt.',
    neuesteZuerst: true,
    kompakt: true,
    alsMitteilung: function (k) {
      const t = String(k.text || '').trim();
      const opt = extraOpt();
      const da = findeMitteilung(opt.mitteilungen, t);
      if (da) {
        const frage = istWahr(da.angeheftet)
          ? 'Dazu gibt es schon eine angeheftete Mitteilung:\n\n„' + String(da.titel || '') + '“\n\n' +
            'Trotzdem eine neue anlegen?'
          : 'Dazu gibt es schon eine Mitteilung, die nicht angeheftet ist:\n\n„' + String(da.titel || '') + '“\n\n' +
            'Du findest sie im Archiv (Suche) und kannst sie dort anheften. Trotzdem eine neue anlegen?';
        if (!window.confirm(frage)) return;
      } else if (istWahr(k.angeheftet)) {
        const frage = 'Aus diesem Kommentar wurde schon einmal eine Mitteilung gemacht ' +
          '(sie wurde inzwischen geändert oder gelöscht).\n\nTrotzdem eine neue anlegen?';
        if (!window.confirm(frage)) return;
      }
      mitteilungAus(opt, t.replace(/\s+/g, ' ').slice(0, 60), t, function () {
        // Kommentar merken: daraus wurde schon eine Mitteilung
        return api('update', {
          tabelle: 'Kommentare', id: k.id, daten: { angeheftet: true }
        }, s.token).then(function () { return pinnwand.laden(); }).catch(function () { return null; });
      }, String(k.farbe || ''));
    },
    max: 30
  });
  
  const dashBox = el('div', null,
    extraRaster,
    el('div', { class: 'dash-raster' },
      ...KACHELN.map(function (k) {
        if (k.projekte) return projektKachel;
        if (k.todos) return rechts;
        return el('section', { class: 'karte dash-kachel' },
          el('h2', { text: k.titel }),
          el('p', { class: 'leise', text: k.hinweis })
        );
      })
    ),
    el('section', { class: 'karte start-pinnwand' }, pinnwand.el)
  );

  // Kachel „Für dich“ (11.4): offene Umfragen, Material zurückbringen, Kapazität (seit 9.7, vorher eigene Zeile).
  // Bei der Kapazität blendet „✕“ den Hinweis auf diesem Gerät für 7 Tage aus.
  const fuerDich = el('div');
  ladeTeamKlein(s).then(function (team) {
    teamDaten = team;
    zeichneFuerDich();
  });

  function fuerDichZeile(icon, text, info, aktion, weg) {
    const inhalt = [el('strong', { text: icon + ' ' + text }), info ? el('span', { class: 'leise', text: info }) : null];
    const haupt = typeof aktion === 'string'
      ? el('a', { class: 'dash-todo pt-todo', href: aktion }, ...inhalt)
      : el('button', { class: 'dash-todo pt-todo', type: 'button', onclick: aktion }, ...inhalt);
    return el('li', { class: 'dash-zeile fuer-dich-zeile' }, haupt, weg || null);
  }

  function zeichneFuerDich() {
    const name = getName();
    const heute = teamHeute();
    const zeilen = [];
    if (extraDaten) {
      umfragenOffen(extraDaten.umfragen, extraDaten.antworten, name).forEach(function (u) {
        zeilen.push(fuerDichZeile('🗳️', String(u.frage), 'Umfrage · Du hast noch nicht abgestimmt',
          function () { oeffneUmfrage(u.id, extraOpt()); }));
      });
    }
    if (ausleihDaten && projektDaten) {
      materialOffen(ausleihDaten.ausleihe, ausleihDaten.material, projektDaten.projekte, name, heute).forEach(function (m) {
        zeilen.push(fuerDichZeile('📦', m.name + (m.anzahl !== 1 ? ' (' + m.anzahl + ')' : '') + ' zurückbringen',
          'Mitgenommen für „' + m.projekt + '“ · Die Aktion ist vorbei', basis + 'material'));
      });
    }
    const kap = teamHinweisAus(s.gruppe_id) ? null : kapazitaetOffen(teamDaten, name, heute);
    if (kap) {
      const text = kap.zustand === 'abgelaufen'
        ? 'Deine Kapazität ist seit ' + teamDatum(kap.angabe.gueltig_bis) + ' abgelaufen. Kurz aktualisieren?'
        : 'Trag kurz ein, wie viel Zeit du gerade hast.';
      zeilen.push(fuerDichZeile('⛰️', text, 'Team', basis + 'team/ich',
        el('button', {
          class: 'start-team-weg', type: 'button', 'aria-label': 'Für 7 Tage ausblenden', title: 'Für 7 Tage ausblenden', text: '✕',
          onclick: function () { setTeamHinweisAus(s.gruppe_id); zeichneFuerDich(); }
        })
      ));
    }
    leeren(fuerDich);
    if (zeilen.length) {
      fuerDich.append(el('section', { class: 'karte dash-kachel fuer-dich' },
        el('div', { class: 'dash-kachel-titel' }, el('h2', { text: 'Für dich (' + zeilen.length + ')' })),
        el('ul', { class: 'dash-todo-liste' }, ...zeilen)
      ));
    }
    appSymbolZahl(zeilen.length);
  }

  container.append(el('div', { class: 'seite' },
    el('div', { class: 'dash-kopf' },
      gruppenLogo(s.kurzname, 'dash-logo'),
      el('h1', { text: 'Hallo ' + (getName() || '') }),
      kopfKnoepfe
    ),
    fuerDich,
    fuss,
    archivBox,
    dashBox
  ));

  // ---- Projekte ----

  function zeichneProjekte() {
    hoehePruefen();
    leeren(projektListe);
    alleKlappen.hidden = true;
    if (projektFehler && !projektDaten) {
      projektListe.append(el('p', {
        class: 'fehler', text: 'Projekte konnten nicht geladen werden: ' + projektFehler
      }));
      return;
    }
    if (!projektDaten) {
      projektListe.append(el('p', { class: 'leise', text: 'Lade Projekte …' }));
      return;
    }
    // Nur laufende Projekte (Aktiv). Projekte in Planung stehen nicht auf dem Start.
    const laufend = sortiereProjekte(
      projektDaten.projekte.filter(function (p) { return !istAbgeschlossen(p) && !istPlanung(p); }),
      false
    );
    if (!laufend.length) {
      projektListe.append(el('p', { class: 'leise', text: 'Noch kein laufendes Projekt.' }));
      return;
    }
    const gezeigt = laufend.slice(0, MAX_PROJEKTE);
    const todos = letzte ? letzte.daten.todos : [];
    const sammel = mobiDaten ? sammelTodos(mobiDaten.mobi, projektDaten.projekte) : [];

    if (letzte) {
      const alleAuf = gezeigt.every(function (p) { return projektOffen[String(p.id)]; });
      const klappText = alleAuf ? 'Alle Projekte zuklappen' : 'Alle Projekte aufklappen';
      alleKlappen.hidden = false;
      alleKlappen.title = klappText;
      alleKlappen.setAttribute('aria-label', klappText);
      alleKlappen.replaceChildren(aufklappIcon(alleAuf));
      alleKlappen.onclick = function () {
        gezeigt.forEach(function (p) {
          projektOffen[String(p.id)] = !alleAuf;
          projektOffen[String(p.id) + ':hut'] = !alleAuf;
          projektOffen[String(p.id) + ':mobi'] = !alleAuf;
        });
        zeichneProjekte();
      };
    }

    gezeigt.forEach(function (p) {
      const id = String(p.id);
      const href = projekteLink + '/' + encodeURIComponent(p.id);
      const f = fortschritt(p.id, todos);
      const termine = terminText(p);
      const blockEl = el('div', { class: 'dash-projekt-block' },
        el('a', { class: 'dash-projekt', href: href },
          el('span', { class: 'dash-projekt-titel' },
            el('strong', { text: String(p.titel) })
          ),
          termine ? el('span', { class: 'leise', text: termine }) : null,
          fortschrittsBalken(letzte ? f.prozent : 0, letzte ? fortschrittText(f) : 'Lade ToDos …')
        )
      );

      if (letzte) {
        const offeneAlle = todos.filter(function (t) {
          return String(t.projekt_id || '').trim() === id && !istWahr(t.erledigt);
        });
        const offeneSammel = sammel.filter(function (t) { return t.projekt_id === id && !t.erledigt; });
        const mitWer = sortieren(offeneAlle.filter(function (t) { return !istOffenerHut(t); }));
        const keyMobi = id + ':mobi';
        const hueteListe = sortieren(offeneAlle.filter(istOffenerHut));
        const keyHut = id + ':hut';

        const schalter = function (key, label, liste) {
          const auf = !!projektOffen[key];
          return el('button', {
            class: 'dash-schalter', type: 'button',
            'aria-expanded': String(auf),
            onclick: function () {
              if (projektOffen[key]) delete projektOffen[key];
              else projektOffen[key] = true;
              zeichneProjekte();
            }
          },
            el('span', { class: 'teil-pfeil' + (auf ? ' auf' : ''), 'aria-hidden': 'true', text: '▸' }),
            el('span', { text: label + ' (' + liste.length + ' offen)' })
          );
        };
        const listeFuer = function (key, liste, leer) {
          const ul = el('ul', { class: 'dash-todo-liste' });
          liste.forEach(function (t) { ul.append(zeile(t, href, true)); });
          if (!liste.length) ul.append(el('li', { class: 'leise', text: leer }));
          return ul;
        };

        // Mobi nur, wenn das Projekt Beiträge hat
        const mitMobi = sammel.some(function (t) { return t.projekt_id === id; });
        blockEl.append(el('div', { class: 'dash-projekt-spalten' + (mitMobi ? ' mit-mobi' : '') },
          schalter(id, 'ToDos', mitWer),
          schalter(keyHut, 'Hüte', hueteListe),
          mitMobi ? schalter(keyMobi, 'Mobi', offeneSammel) : null
        ));
        if (projektOffen[id]) blockEl.append(listeFuer(id, mitWer, 'Keine offenen ToDos.'));
        if (projektOffen[keyHut]) blockEl.append(listeFuer(keyHut, hueteListe, 'Keine offenen Hüte.'));
        if (projektOffen[keyMobi]) {
          blockEl.append(listeFuer(keyMobi, sortieren(offeneSammel), 'Alle Mobi-Beiträge sind veröffentlicht.'));
        }
      }
      projektListe.append(blockEl);
    });

    if (laufend.length > MAX_PROJEKTE) {
      projektListe.append(el('p', {
        class: 'leise', text: '… und ' + (laufend.length - MAX_PROJEKTE) + ' weitere'
      }));
    }
  }

  async function ladeMobi(zuerstCache, p) {
    try {
      await ladeMitCache(
        s.gruppe_id + ':startmobi',
        async function () {
          const x = await ausPaket(p, ['Mobi_Plan']);
          return { mobi: x[0] };
        },
        function (daten) {
          mobiDaten = daten;
          zeichneProjekte();
        },
        zuerstCache
      );
    } catch (e) {
      // Ohne Mobi-Daten fehlen nur die Sammel-ToDos
      ctx.behandleFehler(e);
    }
  }

  async function ladeProjekte(zuerstCache, p) {
    try {
      await ladeMitCache(
        s.gruppe_id + ':projekteliste',
        async function () {
          const x = await ausPaket(p, ['Projekte']);
          return { projekte: x[0] };
        },
        function (daten) {
          projektDaten = daten;
          projektFehler = '';
          zeichneProjekte();
          zeichneFuerDich();
        },
        zuerstCache
      );
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      projektFehler = e.message;
      zeichneProjekte();
    }
  }

  // Material für „Für dich“: Ausleihen und Namen des Materials
  async function ladeFuerDich(zuerstCache, p) {
    try {
      await ladeMitCache(
        s.gruppe_id + ':startfuerdich',
        async function () {
          const x = await ausPaket(p, ['Ausleihe', 'Material']);
          // Nur eigene Ausleihen, aber Namen auch von geteiltem Material anderer Gruppen
          return { ausleihe: nurEigene(fremdMarkieren(x[0], s.gruppe_id)), material: x[1] };
        },
        function (daten) {
          ausleihDaten = daten;
          zeichneFuerDich();
        },
        zuerstCache
      );
    } catch (e) {
      // Ohne diese Daten fehlt in „Für dich“ nur das Material
      ctx.behandleFehler(e);
    }
  }

  // ---- Umfragen und Schwarzes Brett ----

  function extraOpt() {
    return {
      ctx: ctx,
      token: s.token,
      holeDaten: function () {
        return extraDaten || { umfragen: [], antworten: [], mitteilungen: [] };
      },
      mitteilungen: extraDaten ? extraDaten.mitteilungen : [],
      neuLaden: function () { return ladeExtra(false); }
    };
  }

  // Umfrage-Archiv statt Dashboard zeigen (und zurück)
  function archivSchalten(an) {
    dashBox.hidden = an;
    archivBox.hidden = !an;
    archivKnopf.hidden = an;
    zurueckKnopf.hidden = !an;
    if (an) archivZeichnen();
  }

  function archivZeichnen() {
    const opt = extraOpt();
    zeichneArchiv(archivUmfragen, opt);
    zeichneBrettArchiv(archivMitteilungen, opt);
  }

  function zeichneExtra() {
    if (!extraDaten) return;
    const json = JSON.stringify(extraDaten);
    if (json === extraJson) return;   // nichts Neues: angefangene Auswahl nicht wegwischen
    extraJson = json;
    const opt = extraOpt();
    zeichneUmfragen(umfrageBox, opt);
    zeichneBrett(brettBox, opt);
    extraRaster.hidden = umfrageBox.hidden && brettBox.hidden;
    if (!archivBox.hidden) archivZeichnen();
  }

  async function ladeExtra(zuerstCache, p) {
    try {
      await ladeMitCache(
        s.gruppe_id + ':startextra',
        async function () {
          const x = await ausPaket(p, ['Umfragen', 'Umfrage_Antworten', 'Mitteilungen']);
          return { umfragen: x[0], antworten: x[1], mitteilungen: x[2] };
        },
        function (daten) {
          extraDaten = daten;
          zeichneExtra();
          zeichneFuerDich();
        },
        zuerstCache
      );
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      if (!extraDaten) {
        extraRaster.hidden = false;
        umfrageBox.hidden = false;
        leeren(umfrageBox);
        umfrageBox.append(el('p', {
          class: 'fehler', text: 'Umfragen und Schwarzes Brett konnten nicht geladen werden: ' + e.message
        }));
      }
    }
  }
  
  // ---- Abhaken (ohne Konfliktprüfung) ----

  async function abhaken(t, wert) {
    const id = String(t.id);
    if (arbeitet[id]) return;
    arbeitet[id] = true;

    const alt = { erledigt: t.erledigt, erledigt_am: t.erledigt_am, erledigt_von: t.erledigt_von };
    const neu = abhakWerte(wert);
    Object.assign(t, neu);
    zeichne();

    let neuLaden = false;
    try {
      const eintrag = await abhakenSpeichern(s.token, t.id, neu);
      const i = letzte.daten.todos.findIndex(function (x) { return String(x.id) === id; });
      if (i >= 0 && eintrag) letzte.daten.todos[i] = eintrag;
      cacheSet(cacheKey, { daten: letzte.daten, stand: new Date().toISOString() });
      toast(wert ? 'Erledigt.' : 'Wieder geöffnet.');
    } catch (e) {
      Object.assign(t, alt);
      if (!ctx.behandleFehler(e)) {
        toast(e.code === 'nicht_gefunden' ? 'Dieses ToDo gibt es nicht mehr.' : e.message);
        if (e.code === 'nicht_gefunden') neuLaden = true;
      }
    }
    delete arbeitet[id];
    zeichne();
    if (neuLaden) laden(false);
  }

  // href: wohin ein Klick auf den Text führt (Standard: Reiter ToDos)
    function hutOpt(t) {
    return {
      ctx: ctx, token: s.token, t: t,
      fertig: function () {
        cacheSet(cacheKey, { daten: letzte.daten, stand: new Date().toISOString() });
        zeichne();
      }
    };
  }

  // Sammel-ToDo aus Mobi: kein Kästchen, Klick öffnet den Reiter Mobi (Kanban, gefiltert)
  function sammelZeile(t) {
    const klassen = ['dash-todo', 'pt-todo'];
    // Überfällig/heute: Balken bleibt in Kanalfarbe, nur der Titel wird rot oder orange
    const st = faelligStatus(t);
    const punkt = el('span', { class: 'mobi-punkt', 'aria-hidden': 'true' });
    punkt.style.background = t._farbe;
    const li = el('li', { class: 'dash-zeile mobi-sammel' },
      el('span', { class: 'mobi-sammel-platz', 'aria-hidden': 'true' }, punkt),
      el('button', {
        class: klassen.join(' '), type: 'button',
        onclick: function () { oeffneSammel(ctx, t); }
      },
        el('strong', { class: st ? 'mobi-titel-' + st : '', text: t.text }),
        el('span', { class: 'leise', text: [sammelInfo(t), t.faellig_am ? 'Nächster Termin ' + faelligText(t) : '']
          .filter(Boolean).join(' · ') })
      )
    );
    li.style.borderLeft = '6px solid ' + t._farbe;
    return li;
  }

  function zeile(t, href, mitHut) {
    if (istSammel(t)) return sammelZeile(t);
    const fertig = istWahr(t.erledigt);
    const klassen = ['dash-todo'];
    if (fertig) klassen.push('erledigt');
    const st = faelligStatus(t);
    if (st) klassen.push(st);
    const info = [
      t.verantwortlich,
      t.faellig_am ? 'Fällig ' + faelligText(t) : '',
      prioText(t.prioritaet)
    ].filter(Boolean).join(' · ');

    const cb = el('input', {
      type: 'checkbox',
      class: 'auswahl-box',
      'aria-label': kurz(t.text, 60) + ' erledigt'
    });
    cb.checked = fertig;
    cb.addEventListener('change', function () { abhaken(t, cb.checked); });

    const li = el('li', { class: 'dash-zeile' + (mitHut && !fertig ? ' mit-hut' : '') + (fertig ? ' erledigt' : '') },
      cb,
      el('a', { class: klassen.join(' '), href: href || todosLink },
        el('strong', { text: kurz(t.text, 90) }),
        info ? el('span', { class: 'leise', text: info }) : null
      )
    );
    if (mitHut && !fertig) li.append(huetKnoepfe(hutOpt(t)));
    return li;
  }

  function zeichne() {
    leeren(liste);
    zeichneProjekte();
    if (!letzte) return;
    const alle = letzte.daten.todos.filter(istAllgemein);
    const offen = sortieren(alle.filter(function (t) { return !istWahr(t.erledigt); }));
    // Erledigte: nur die der letzten 2 Wochen (ältere stehen im Archiv im Reiter ToDos)
    const fertig = sortiereErledigte(alle.filter(function (t) {
      return istWahr(t.erledigt) && !istArchiv(t);
    }));

    zahlen.className = 'dash-zahlen';
    zahlen.textContent = zahlenText(alle, getName());

    offen.slice(0, MAX_OFFEN).forEach(function (t) { liste.append(zeile(t)); });
    if (offen.length > MAX_OFFEN) {
      liste.append(el('li', { class: 'leise', text: '… und ' + (offen.length - MAX_OFFEN) + ' weitere offene' }));
    }
    if (!offen.length) {
      liste.append(el('li', {
        class: 'leise',
        text: alle.length ? 'Keine offenen ToDos.' : 'Noch keine allgemeinen ToDos eingetragen.'
      }));
    }

    if (erledigteCb.checked) {
      fertig.slice(0, MAX_ERLEDIGT).forEach(function (t) { liste.append(zeile(t)); });
      if (fertig.length > MAX_ERLEDIGT) {
        liste.append(el('li', { class: 'leise', text: '… und ' + (fertig.length - MAX_ERLEDIGT) + ' weitere erledigte' }));
      }
    }

    if (offline) {
      fuss.className = 'fehler';
      fuss.textContent = 'Keine Verbindung. Du siehst den letzten Stand.';
    } else {
      fuss.className = 'leise';
      fuss.textContent = letzte.meta.aktuell
        ? 'Stand ' + zeitText(letzte.meta.stand)
        : 'Zwischengespeichert von ' + zeitText(letzte.meta.stand) + '. Aktualisiere …';
    }
  }

  function zeigen(daten, meta) {
    letzte = { daten: daten, meta: meta };
    offline = false;
    zeichne();
  }

  async function laden(zuerstCache, p) {
    try {
      const ok = await ladeMitCache(
        cacheKey,
        async function () {
          const x = await ausPaket(p, ['ToDos']);
          return { todos: x[0] };
        },
        zeigen,
        zuerstCache
      );
      if (!ok) {
        offline = true;
        zeichne();
      }
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      zahlen.className = 'fehler';
      zahlen.textContent = 'ToDos konnten nicht geladen werden: ' + e.message;
    }
  }

  // ---- Was ist neu? ----

  function neuAnzeige() {
    const n = neuStand ? neuStand.items.length : 0;
    neuKnopf.hidden = !neuStand;
    neuZahl.textContent = n ? String(n) : '';
    neuKnopf.setAttribute('aria-label', n ? 'Was ist neu? ' + n + ' neue Einträge' : 'Was ist neu?');
  }

  function neuOeffnen() {
    if (!neuStand) return;
    const st = neuStand;
    zeigeNeu(st.items, function () {
      setLetzterBesuch(s.gruppe_id, st.stand);
      if (neuStand === st) neuStand = { items: [], stand: st.stand };
      neuAnzeige();
    });
  }

  async function ladeNeuSeit(automatisch) {
    try {
      // 12.6: Projekttitel aus dem Paket, wenn gerade eins läuft (sonst holt holeNeu sie selbst)
      const p = paket;
      const r = await holeNeu(s.token, s.gruppe_id, s.kurzname, p ? function () {
        return ausPaket(p, ['Projekte']).then(function (x) { return x[0]; });
      } : null);
      neuStand = r;
      neuAnzeige();
      if (automatisch && !neuAutoGezeigt && r.items.length) {
        neuAutoGezeigt = true;
        neuOeffnen();
      }
    } catch (e) {
      ctx.behandleFehler(e);
    }
  }
  
  erledigteCb.addEventListener('change', zeichne);
  // Während ein Häkchen noch gespeichert wird, wird nicht aktualisiert
  // TOPs getrennt laden: Fehlt der Tab noch, bleibt der Start nutzbar
  async function ladeTops(zuerstCache, p) {
    try {
      await ladeMitCache(
        s.gruppe_id + ':tops',
        async function () {
          const x = await ausPaket(p, ['TOPs']);
          return { tops: x[0] };
        },
        function (d) {
          topDaten = d.tops || [];
          topFehler = '';
          topSammlung.zeichne();
          hoehePruefen();
        },
        zuerstCache
      );
    } catch (e) {
      if (ctx.behandleFehler(e)) return;
      topFehler = 'Die TOP-Sammlung ist noch nicht eingerichtet oder gerade nicht erreichbar.';
      topSammlung.zeichne();
    }
  }

  ctx.setzeRefresh(function () {
    if (Object.keys(arbeitet).length) return Promise.resolve();
    const p = paketHolen();
    return Promise.all([laden(false, p), ladeProjekte(false, p), ladeMobi(false, p), ladeExtra(false, p), ladeFuerDich(false, p),
      pinnwand.laden(), ladeNeuSeit(false), ladeTops(false, p)]);
  });
  await Promise.all([laden(true, erstesPaket), ladeProjekte(true, erstesPaket), ladeMobi(true, erstesPaket),
    ladeExtra(true, erstesPaket), ladeFuerDich(true, erstesPaket), ladeNeuSeit(true), ladeTops(true, erstesPaket)]);
  hoehePruefen();
}
