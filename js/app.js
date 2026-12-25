// js/app.js
// Startpunkt: Routing mit #/g/<kurzname>/<reiter>[/<unterpunkt>], Gerüst, Name, Aktualisierung.

import { VERSION, REFRESH_SEKUNDEN } from './config.js';
import { api } from './api.js';
import {
  getSession, clearSession, getName, setName, getGruppenCache, setGruppenCache, gibtEntwurf, loescheAlleEntwuerfe
} from './store.js';
import { cacheLeeren } from './cache.js';
import { gruppenInfoAusCache, gruppenInfoLaden, gruppenInfoVergessen, cloudLinkSofort } from './gruppeninfo.js';
import { baueGeruest, sichtbareTabs, tabLabel, OEFFENTLICH } from './ui/nav.js';
import { frageName } from './ui/modal.js';
import { toast } from './ui/toast.js';
import { el } from './ui/dom.js';
import { darstellungAnwenden, darstellungBeobachten } from './ui/darstellung.js';
import { fokusImFensterHalten } from './ui/fokus.js';
import * as gruppenView from './views/gruppen.js';
import * as loginView from './views/login.js';
import * as infoView from './views/info.js';
import * as nichtGefundenView from './views/nicht-gefunden.js';

let gruppenListe = null;   // frisch vom Server (einmal pro Seitenaufruf)
let gruppenLaeuft = null;  // laufende Anfrage
let refreshFn = null;
let laufNummer = 0;
let nameFrageOffen = false;
const geladeneViews = {};

// Sofort verfügbar: frische Liste oder die im Gerät gemerkte
function gruppenSofort() {
  return gruppenListe || getGruppenCache();
}

function ladeGruppen() {
  if (gruppenListe) return Promise.resolve(gruppenListe);
  if (!gruppenLaeuft) {
    gruppenLaeuft = api('gruppen').then(function (liste) {
      gruppenLaeuft = null;
      if (!Array.isArray(liste)) return null;
      gruppenListe = liste;
      setGruppenCache(liste);
      return liste;
    }).catch(function (e) {
      console.warn('Gruppen laden fehlgeschlagen:', e);
      gruppenLaeuft = null;
      return null;
    });
  }
  return gruppenLaeuft;
}

// Wählt Weiß oder Dunkelgrau, je nachdem, was auf der Farbe besser lesbar ist.
function schriftfarbeFuer(hex) {
  const kanal = function (i) {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const l = 0.2126 * kanal(0) + 0.7152 * kanal(1) + 0.0722 * kanal(2);
  const kontrastWeiss = 1.05 / (l + 0.05);
  const kontrastDunkel = (l + 0.05) / (0.0125 + 0.05);
  return kontrastWeiss >= kontrastDunkel ? '#ffffff' : '#1a1e20';
}

function setzeFarbe(farbe) {
  const root = document.documentElement;
  const f = String(farbe || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(f)) {
    root.style.setProperty('--gruppe', f);
    root.style.setProperty('--gruppe-text', schriftfarbeFuer(f));
  } else {
    root.style.removeProperty('--gruppe');
    root.style.removeProperty('--gruppe-text');
  }
}

// Lädt views/<reiter>.js. Gibt es die Datei noch nicht, kommt der Platzhalter.
async function ladeView(tab) {
  if (geladeneViews[tab]) return geladeneViews[tab];
  let modul;
  try {
    modul = await import('./views/' + tab + '.js');
  } catch (e) {
    modul = await import('./views/platzhalter.js');
  }
  geladeneViews[tab] = modul;
  return modul;
}

async function abmelden() {
  clearSession();
  gruppenInfoVergessen();
  // Zahl am App-Symbol (11.4) weg
  try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () { return null; }); } catch (e) { /* ignorieren */ }
  await cacheLeeren();
  location.hash = '#/';
  route();
}

// Knopf „Abmelden“: Entwürfe von Protokollen und Reden werden mitgelöscht (geteilte Geräte), vorher Warnung.
// Läuft nur die Anmeldung ab (abmelden ohne Knopf), bleiben die Entwürfe.
async function abmeldenVonHand() {
  if (gibtEntwurf()) {
    if (!window.confirm('Auf diesem Gerät gibt es einen Entwurf (Protokoll, Rede oder Wiki-Seite), der noch nicht gespeichert ist.\n\n' +
      'Beim Abmelden wird er gelöscht. Trotzdem abmelden?')) return;
    loescheAlleEntwuerfe();
  }
  await abmelden();
}

async function nameAendern() {
  const n = await frageName(getName(), true);
  if (n) {
    setName(n);
    toast('Name gespeichert.');
    route();
  }
}

// true = Fehler wurde behandelt (z. B. Anmeldung abgelaufen)
function behandleFehler(e) {
  if (e && e.code === 'auth') {
    toast(e.message);
    abmelden();
    return true;
  }
  return false;
}

async function nameSicherstellen() {
  if (getName() || nameFrageOffen) return;
  nameFrageOffen = true;
  const n = await frageName('', false);
  setName(n);
  nameFrageOffen = false;
}

// Seit 0.34.8 (Barrierefreiheit): Titel im Browser-Tab je Seite. Nach einem Wechsel der Seite springt der Fokus
// auf die Hauptüberschrift, damit Bildschirmleser ansagen, wo man ist (nicht beim ersten Aufruf und nicht beim Neuaufbau derselben Seite).
let letzteSeite = null;
function seiteFertig(nummer, schluessel, titel, bereich) {
  if (nummer !== laufNummer) return;
  document.title = titel ? titel + ' – AktionsDeck Landau' : 'AktionsDeck Landau';
  const wechsel = letzteSeite !== null && letzteSeite !== schluessel;
  letzteSeite = schluessel;
  if (!wechsel) return;
  const h1 = bereich && bereich.querySelector('h1');
  if (!h1) return;
  h1.setAttribute('tabindex', '-1');
  h1.classList.add('fokus-still');
  h1.focus({ preventScroll: true });
}

// Teil einer Adresse lesen. Ein kaputtes Prozentzeichen (z. B. #/g/%E0) bleibt stehen, statt die App anzuhalten (seit 1.4.0).
function adressTeil(t) {
  try { return decodeURIComponent(t); } catch (e) { return t; }
}

async function route() {
  const nummer = ++laufNummer;
  refreshFn = null;
  const container = document.getElementById('app');
  const teile = location.hash.replace(/^#\/?/, '').split('/').map(adressTeil);

  const ctx = {
    ladeGruppen: ladeGruppen,
    gruppenSofort: gruppenSofort,
    neuLaden: route,
    version: VERSION,
    abmelden: abmeldenVonHand,
    nameAendern: nameAendern,
    behandleFehler: behandleFehler,
    setzeRefresh: function (fn) { refreshFn = fn; }
  };

  // 12.13: Unbekannte Adressen zeigen „Seite nicht gefunden“ (früher still zum Start).
  const bekannt = ['', 'info', 'wiki', 'termine', 'neue-gruppe', 'bollerwagen', 'g'].indexOf(teile[0]) >= 0 &&
    !(teile[0] === 'info' && teile[1] && !OEFFENTLICH.some(function (x) { return x.id === teile[1]; }));
  if (!bekannt) {
    setzeFarbe('');
    nichtGefundenView.render(container, ctx);
    seiteFertig(nummer, 'nicht-gefunden', 'Seite nicht gefunden', container);
    return;
  }

  // Impressum, Info, Datenschutz: ohne Login
  if (teile[0] === 'info') {
    setzeFarbe('');
    ctx.seite = teile[1] || 'info';
    infoView.render(container, ctx);
    const o = OEFFENTLICH.find(function (x) { return x.id === ctx.seite; });
    seiteFertig(nummer, 'info/' + ctx.seite, o ? o.label : 'Info', container);
    return;
  }

  // Öffentliches Wiki: ohne Login (seit 0.32.6, wird erst bei Bedarf geladen)
  if (teile[0] === 'wiki') {
    setzeFarbe('');
    ctx.wikiTeile = teile.slice(1);
    try {
      const wk = await import('./views/wiki-oeffentlich.js');
      if (nummer !== laufNummer) return;
      await wk.render(container, ctx);
    } catch (e) {
      container.textContent = 'Das Wiki konnte nicht geladen werden.';
    }
    seiteFertig(nummer, 'wiki/' + ctx.wikiTeile.join('/'), 'Wiki', container);
    return;
  }

  // Öffentliche Termine: ohne Login (wird erst bei Bedarf geladen)
  if (teile[0] === 'termine') {
    setzeFarbe('');
    try {
      const tm = await import('./views/termine.js');
      if (nummer !== laufNummer) return;
      await tm.render(container, ctx);
    } catch (e) {
      container.textContent = 'Die Termine konnten nicht geladen werden.';
    }
    seiteFertig(nummer, 'termine', 'Termine', container);
    return;
  }

  // Aufbau-Anleitung für den Bollerwagen: ohne Login (seit 1.6.2, wird erst bei Bedarf geladen)
  if (teile[0] === 'bollerwagen') {
    setzeFarbe('');
    ctx.aufbauTeile = teile.slice(1);
    try {
      const ba = await import('./views/bollerwagen-aufbau.js');
      if (nummer !== laufNummer) return;
      await ba.render(container, ctx);
    } catch (e) {
      container.textContent = 'Die Anleitung konnte nicht geladen werden.';
    }
    seiteFertig(nummer, 'bollerwagen', 'Bollerwagen aufbauen', container);
    return;
  }

  // Antrag einer neuen Gruppe: ohne Login (seit 1.1.1, Schritt 13.2, wird erst bei Bedarf geladen)
  if (teile[0] === 'neue-gruppe') {
    setzeFarbe('');
    try {
      const ng = await import('./views/neue-gruppe.js');
      if (nummer !== laufNummer) return;
      ng.render(container, ctx);
    } catch (e) {
      container.textContent = 'Die Seite konnte nicht geladen werden.';
    }
    seiteFertig(nummer, 'neue-gruppe', 'Eigene Gruppe eröffnen', container);
    return;
  }

  if (teile[0] === 'g' && teile[1]) {
    const finde = function (liste) {
      return liste && liste.find(function (x) { return x.kurzname === teile[1]; });
    };

    // Erst die gemerkte Liste nehmen (schnell), im Hintergrund auffrischen.
    let g = finde(gruppenSofort());
    if (g) {
      const alt = g;
      ladeGruppen().then(function (frisch) {
        const neu = finde(frisch);
        if (neu && nummer === laufNummer && neu.farbe !== alt.farbe) setzeFarbe(neu.farbe);
      });
    } else {
      const liste = await ladeGruppen();
      if (nummer !== laufNummer) return;
      g = finde(liste);
      // 12.13: Liste geladen, Gruppe fehlt: „Seite nicht gefunden“. Ohne Liste (z. B. offline) wie bisher zum Start.
      if (!g && liste) {
        setzeFarbe('');
        ctx.hinweis = 'Eine Gruppe mit dem Kürzel „' + teile[1] + '“ gibt es nicht. Vielleicht ist der Link alt oder falsch abgeschrieben.';
        nichtGefundenView.render(container, ctx);
        seiteFertig(nummer, 'nicht-gefunden', 'Seite nicht gefunden', container);
        return;
      }
    }

    if (!g) {
      setzeFarbe('');
      location.hash = '#/';
      return;
    }
    setzeFarbe(g.farbe);
    const s = getSession();
    if (!s || s.gruppe_id !== g.gruppe_id) {
      ctx.gruppe = g;
      loginView.render(container, ctx);
      seiteFertig(nummer, 'login/' + g.kurzname, 'Anmelden – ' + g.name, container);
      return;
    }

    ctx.session = s;
    // Kontostand und Cloud-Link (11.3): erst der gemerkte Stand, dann im Hintergrund frisch.
    // Kommt oder geht der Cloud-Link, wird die Seite neu aufgebaut (Reiter Cloud).
    await gruppenInfoAusCache(s.gruppe_id);
    if (nummer !== laufNummer) return;
    const cloudVorher = !!cloudLinkSofort(s.gruppe_id);
    gruppenInfoLaden(s).then(function () {
      if (nummer === laufNummer && !!cloudLinkSofort(s.gruppe_id) !== cloudVorher) route();
    }).catch(function () { /* abgelaufene Anmeldung meldet die Ansicht selbst */ });
    const erlaubt = sichtbareTabs().map(function (t) { return t.id; }).concat('mehr');
    // Seit 0.32.2 ersetzt das Wiki den Reiter Hilfe: alte Adressen …/hilfe öffnen das Wiki
    if (teile[2] === 'hilfe') teile[2] = 'wiki';
    ctx.tab = erlaubt.indexOf(teile[2]) >= 0 ? teile[2] : 'start';
    ctx.tabLabel = tabLabel(ctx.tab);
    // Unterpunkt, z. B. #/g/fff/projekte/<projekt-id>, #/g/fff/protokoll/rede:<id>, #/g/fff/team/<person-id> bzw. team/ich
    // oder #/g/fff/wiki/<seiten-id> bzw. wiki/anleitung:<datei>, seit 1.3.0 auch #/g/fff/mobi/kalender (Unterreiter von Mobi)
    ctx.unter = ['projekte', 'protokoll', 'team', 'wiki', 'mobi', 'kalender', 'material'].indexOf(ctx.tab) >= 0 ? (teile[3] || '') : '';

    const geruest = baueGeruest(container, ctx);
    ctx.detail = geruest.detail;

    await nameSicherstellen();
    if (nummer !== laufNummer) return;

    const modul = await ladeView(ctx.tab);
    if (nummer !== laufNummer) return;
    try {
      await modul.render(geruest.inhalt, ctx);
    } catch (e) {
      if (!behandleFehler(e)) geruest.inhalt.textContent = 'Fehler: ' + e.message;
    }
    const boller = ctx.tab === 'material' && ctx.unter === 'bollerwagen';   // eigene Seite (seit 1.6.5)
    seiteFertig(nummer, 'g/' + s.kurzname + '/' + ctx.tab + (boller ? '/bollerwagen' : ''), (boller ? 'Demo-Bollerwagen' : ctx.tabLabel) + ' – ' + String(s.kurzname).toUpperCase(), geruest.inhalt);
    return;
  }

  setzeFarbe('');
  await gruppenView.render(container, ctx);
  seiteFertig(nummer, 'gruppen', '', container);
}

// 0.34.4: Die App öffnet aus dem Zwischenspeicher. Eine neue Version lädt der Service Worker im Hintergrund;
// dann erscheint unten „Neue Version da“. Erst der Knopf schaltet um und lädt neu.
let umschalten = false;   // true, sobald jemand „Jetzt neu laden“ getippt hat

function neueVersionZeigen(wartend) {
  if (!wartend || document.querySelector('.neue-version')) return;
  const knopf = el('button', { type: 'button', class: 'knopf', text: 'Jetzt neu laden' });
  knopf.addEventListener('click', function () {
    knopf.disabled = true;
    umschalten = true;
    wartend.postMessage('weiter');
  });
  document.body.append(el('div', { class: 'neue-version', role: 'status' },
    el('span', { text: 'Neue Version da.' }), knopf));
}

function serviceWorkerAnmelden() {
  if (!('serviceWorker' in navigator)) return;
  // Nur nach dem Knopf neu laden (beim allerersten Besuch übernimmt der Service Worker ohne Neuladen)
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (!umschalten) return;
    umschalten = false;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').then(function (reg) {
    if (reg.waiting && navigator.serviceWorker.controller) neueVersionZeigen(reg.waiting);
    reg.addEventListener('updatefound', function () {
      const neu = reg.installing;
      if (!neu) return;
      neu.addEventListener('statechange', function () {
        if (neu.state === 'installed' && navigator.serviceWorker.controller) neueVersionZeigen(neu);
      });
    });
    // Bleibt die App lange offen: beim Zurückkommen höchstens alle 30 Minuten nach einer neuen Version fragen
    let zuletzt = Date.now();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible' || Date.now() - zuletzt < 30 * 60 * 1000) return;
      zuletzt = Date.now();
      reg.update().catch(function () { return null; });
    });
  }).catch(function (e) {
    console.warn('Service Worker nicht angemeldet:', e);
  });
}

// Offene Seiten laden regelmäßig neu (nur wenn sichtbar und online)
setInterval(function () {
  if (refreshFn && document.visibilityState === 'visible' && navigator.onLine) refreshFn();
}, REFRESH_SEKUNDEN * 1000);

darstellungAnwenden();
fokusImFensterHalten();
darstellungBeobachten(function () { route(); });
window.addEventListener('hashchange', route);
route();
// 12.6: Erst nach dem Laden der Seite anmelden, damit das Vorladen der App die erste Seite nicht bremst
if (document.readyState === 'complete') serviceWorkerAnmelden();
else window.addEventListener('load', serviceWorkerAnmelden);
