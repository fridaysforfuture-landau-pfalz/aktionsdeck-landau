// js/views/material-bollerwagen.js
// Seite „Demo-Bollerwagen“ im Reiter Material (Etappe 15, eigene Seite seit 1.6.5): #/g/<gruppe>/material/bollerwagen
// Aufgebaut wie die Seite Material: Überschrift mit „Zurück“, eine Reihe Groß, Klein, Ganz klein, eine Reihe
// „Ausleihen“ und „Anleitung“, darunter die Teile des Aufbaus, eingerückt unter dem Wagen. „Verfügbar“ ist grün,
// wenn genug für den Aufbau im Lager ist, sonst rot.
// Hin führt der Knopf „Bollerwagen“ im Material. Daten, Ausbuchen und Details kommen aus material.js.
// „Ausleihen“ öffnet das Fenster „Ausbuchen“ mit allen Teilen und Mengen des Aufbaus.
// Die Inhaltsliste steht in texte/bollerwagen/inhalt.txt (Aufbau der Datei steht oben in der Datei).

import { el, leeren } from '../ui/dom.js';
import { zeigeListe } from '../ui/table.js';
import { holzwagenSymbol } from './bollerwagen-zeichnung.js';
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

// Zeile „Hauptteil: …“ = der Bollerwagen im Material. Nur Teile der Gruppe, der er gehört, zählen
export function hauptteilLesen(text) {
  const m = String(text || '').match(/^[ \t]*Hauptteil:[ \t]*(.+)$/im);
  return m ? m[1].trim() : '';
}

// Text der Datei -> [{ kennung, titel, wagen, wagenHinweis, teile: [{ name, min, max }] }]
export function inhaltLesen(text) {
  const aufbauten = [];
  let akt = null;
  String(text || '').split(/\r?\n/).forEach(function (roh) {
    const z = roh.trim();
    if (!z || z.charAt(0) === '#') return;
    const kopf = z.match(/^\[(.+)\]$/);
    if (kopf) {
      const titel = kopf[1].trim();
      akt = { kennung: kennungVon(titel), titel: titel, wagen: '', wagenHinweis: '', teile: [] };
      aufbauten.push(akt);
      return;
    }
    if (!akt) return;
    const w = z.match(/^Wagen:\s*(.*)$/i);
    if (w) {
      const t = w[1].split('|');
      akt.wagen = t[0].trim();
      akt.wagenHinweis = (t[1] || '').trim();
      return;
    }
    const teile = z.split('|').map(function (x) { return x.trim(); });
    const n = anzahlLesen(teile[1] === undefined ? '1' : teile[1]);
    if (!teile[0] || !n) return;
    akt.teile.push({ name: teile[0], min: n.min, max: n.max });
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

// opt: { basis, status (Element), daten() -> { material, ausleihe }, mitStand(m), gruppeVon(gid),
//        geladen(), ausleihen(items mit _vorgabe), oeffnen(id) }
// Rückgabe: { zeile (Knopf im Material), seite, zeichne(), stand() }
export function baueBollerwagen(opt) {
  let aufbauten = [];
  let hauptteil = '';
  let fehlt = false;
  const zeile = el('div', { class: 'knopf-reihe boller-zeile', hidden: '' },
    el('a', { class: 'knopf knopf-hell', href: opt.basis + '/bollerwagen' }, holzwagenSymbol(), 'Bollerwagen'));

  const wahl = el('div', { class: 'knopf-reihe', role: 'group', 'aria-label': 'Aufbau' });
  const aktionen = el('div', { class: 'knopf-reihe' });
  const box = el('div');
  const seite = el('div', { class: 'seite' },
    el('div', { class: 'kopfzeile boller-kopf' },
      el('h1', { text: 'Demo-Bollerwagen' }),
      el('a', { class: 'knopf', href: opt.basis, text: '← Zurück' })),
    wahl, aktionen, opt.status, box);

  ladeInhalt().then(function (i) {
    aufbauten = i.aufbauten;
    hauptteil = i.hauptteil;
  }).catch(function () { fehlt = true; }).then(opt.geladen);

  // Die Gruppe, der der Bollerwagen gehört
  function besitzer(material) {
    const m = hauptteil ? materialZu(hauptteil, material) : null;
    return m ? String(m.gruppe_id) : '';
  }

  // Stand für den ganzen Wagen, egal welcher Aufbau
  function stand() {
    const d = opt.daten();
    const gruppen = [];
    draussenTeile(aufbauten, d.material, d.ausleihe, besitzer(d.material)).forEach(function (r) {
      r.bei.forEach(function (b) {
        const n = opt.gruppeVon(b.gruppe_id);
        if (gruppen.indexOf(n) < 0) gruppen.push(n);
      });
    });
    return gruppen.length ? 'Teile sind draußen bei ' + gruppen.join(', ') : '✓ Alles im Lager';
  }

  function beiText(r) {
    return r.bei.map(function (b) {
      return (b._fremd ? opt.gruppeVon(b.gruppe_id) : 'euch') + (b.person ? ' (' + b.person + ')' : '') + (b.anzahl > 1 ? ': ' + b.anzahl : '');
    }).join(', ');
  }

  // Was in der Spalte „Verfügbar“ steht
  function freiText(r) {
    if (r.wagen) return r.hinweis;   // „Extra anfragen und ausleihen“
    if (!r.z) return 'Nicht im Material gefunden';
    return r.frei === null ? '' : r.frei + ' von ' + r.z.anzahl;
  }
  // Grün: Im Lager ist genug für den Aufbau (bei freiwilligen Teilen mindestens eins). Sonst rot.
  function freiKlasse(r) {
    if (r.z && r.frei === null) return '';
    const genug = !r.wagen && r.z && r.frei >= Math.max(1, r.teil.min);
    return genug ? 'boller-da' : 'boller-weg';
  }

  function zeichne() {
    const d = opt.daten();
    const gid = besitzer(d.material);
    zeile.hidden = !gid;   // nur weg, wenn es den Bollerwagen im Material nicht gibt
    leeren(wahl);
    leeren(aktionen);
    leeren(box);
    if (!aufbauten.length) {
      if (fehlt) box.append(el('p', { class: 'fehler', text: 'Die Inhaltsliste ließ sich nicht laden. Prüfe die Verbindung und lade die Seite neu.' }));
      return;
    }
    const a = aufbauten.find(function (x) { return x.kennung === gewaehlterAufbau; }) || aufbauten[0];
    aufbauten.forEach(function (x) {
      wahl.append(el('button', {
        class: 'knopf knopf-hell' + (x === a ? ' aktiv' : ''), type: 'button', text: x.titel,
        'aria-pressed': x === a ? 'true' : 'false',
        onclick: function () { gewaehlterAufbau = x.kennung; zeichne(); wahl.querySelector('.aktiv').focus(); }
      }));
    });

    const zeilen = aufbauZeilen(a, d.material, d.ausleihe, opt.mitStand, gid);
    const items = ausleihZeilen(zeilen);
    if (items.length) {
      aktionen.append(el('button', {
        class: 'knopf', type: 'button',
        text: zeilen.some(function (r) { return r.eigen > 0; }) ? 'Rest ausleihen' : 'Ausleihen',
        onclick: function () { opt.ausleihen(items); }
      }));
    }
    aktionen.append(el('a', { class: 'knopf knopf-hell', href: '#/bollerwagen/' + a.kennung, text: 'Anleitung' }));
    if (!d.material.length) return;

    // Oben der Wagen, darunter eingerückt die Teile. Der Wagen aus dem Material steht schon da,
    // den von Foodsharing (nicht im Material) müssen alle extra anfragen.
    const istHaupt = function (r) { return schluessel(r.teil.name) === schluessel(hauptteil); };
    const liste = zeilen.filter(istHaupt).concat(zeilen.filter(function (r) { return !istHaupt(r); }));
    if (!liste.some(istHaupt)) liste.unshift({ wagen: true, hinweis: a.wagenHinweis, teil: { name: a.wagen || 'Bollerwagen', min: 1, max: 1 }, z: null, bei: [] });
    liste.forEach(function (r, i) {
      r.id = r.z ? r.z.id : 'zeile' + i;
      r.name = r.teil.name;
      r._unter = i > 0;
    });
    const braucht = function (r) { return istHaupt(r) ? '' : anzahlText(r.teil) + (r.teil.min === 0 ? ' (freiwillig)' : ''); };
    zeigeListe(box, liste, [
      { name: 'name', label: 'Name' },
      { name: 'braucht', label: 'Ihr braucht', wert: braucht },
      { name: 'frei', label: 'Verfügbar', wert: freiText, klasse: freiKlasse },
      { name: 'bei', label: 'Gerade bei', wert: beiText }
    ], function (r) {
      return {
        titel: r.teil.name,
        zeilen: [
          braucht(r) ? 'Ihr braucht: ' + braucht(r) : '',
          freiText(r) ? { text: (r.z ? 'Verfügbar: ' : '') + freiText(r), klasse: freiKlasse(r) } : '',
          r.bei.length ? 'Gerade bei ' + beiText(r) : ''
        ]
      };
    }, function (r) { if (r.z) opt.oeffnen(r.z.id); });
  }

  return { zeile: zeile, seite: seite, zeichne: zeichne, stand: stand };
}
