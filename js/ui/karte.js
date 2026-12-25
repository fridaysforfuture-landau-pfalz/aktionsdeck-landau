// js/ui/karte.js
// Kleiner Kartenbaustein ohne Bibliothek (seit 1.3.1, Etappe 16).
// Kartenbilder (Kacheln, 256 x 256) von OpenStreetMap über den Server von FOSSGIS (tile.openstreetmap.de).
// Verschieben mit Finger oder Maus, zoomen mit zwei Fingern, Mausrad oder + / −, Pfeiltasten und + / − auf der Tastatur.
// Punkte sind Knöpfe (mit Beschriftung für Bildschirmleser). Lange drücken (am PC rechte Maustaste) meldet die Stelle.
//
// baueKarte(opt) -> { element, setzePunkte(liste), setzeLinien(liste), setzeStandort(lage|null), zeige(lage, zoom),
//                     passeAn(lagen), ansicht(), neuZeichnen() }
// opt: { ansicht: { lat, lng, zoom }, beiAnsicht(ansicht), beiLangDruck(lage), beiTipp(lage), beiPunkt(id), knoepfe: [Element] }
//      knoepfe (seit 1.5.6): weitere kleine Knöpfe unter + und −
// Punkt: { id, lat, lng, zeichen, klasse, titel }
// Linie (seit 1.3.2, Route): { lagen: [Lage], klasse } – gerade Striche von Lage zu Lage
// Lage: { lat, lng }

import { el } from './dom.js';

const KACHEL = 256;
const KACHEL_URL = 'https://tile.openstreetmap.de/';
const ZOOM_MIN = 3;
const ZOOM_MAX = 19;
const KACHEL_ZOOM_MAX = 18;   // feiner gibt es keine Kacheln; darüber wird vergrößert
const LANG_MS = 600;
const BEWEGT_PX = 6;

// Welt-Koordinaten bei Zoom 0 (0 bis 256), Web-Mercator wie bei OpenStreetMap
function nachWelt(lat, lng) {
  const s = Math.sin(Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180);
  return {
    x: (lng + 180) / 360 * KACHEL,
    y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * KACHEL
  };
}

function ausWelt(x, y) {
  const n = Math.PI - 2 * Math.PI * y / KACHEL;
  return {
    lat: 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))),
    lng: x / KACHEL * 360 - 180
  };
}

function begrenzt(z) {
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
}

export function baueKarte(opt) {
  const o = opt || {};
  const start = o.ansicht || { lat: 49.1985, lng: 8.118, zoom: 14 };
  const w0 = nachWelt(start.lat, start.lng);
  let mx = w0.x;               // Mitte der Ansicht in Welt-Koordinaten (Zoom 0)
  let my = w0.y;
  let zoom = begrenzt(start.zoom || 14);

  const kachelEbene = el('div', { class: 'karte-kacheln', 'aria-hidden': 'true' });
  const punktEbene = el('div', { class: 'karte-punkte' });
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const linienEbene = document.createElementNS(SVG_NS, 'svg');
  linienEbene.setAttribute('class', 'karte-linien');
  linienEbene.setAttribute('aria-hidden', 'true');
  const zoomRein = el('button', { class: 'karte-zoom', type: 'button', text: '+', 'aria-label': 'Hineinzoomen' });
  const zoomRaus = el('button', { class: 'karte-zoom', type: 'button', text: '−', 'aria-label': 'Herauszoomen' });
  const hinweis = el('a', {
    class: 'karte-hinweis', href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener',
    text: '© OpenStreetMap-Mitwirkende'
  });
  const flaeche = el('div', {
    class: 'karte-flaeche', tabindex: '0', role: 'region',
    'aria-label': 'Karte. Verschieben mit den Pfeiltasten, zoomen mit Plus und Minus.'
  }, kachelEbene, linienEbene, punktEbene);
  const element = el('div', { class: 'stadtkarte' },
    flaeche,
    el('div', { class: 'karte-zoomknoepfe' }, zoomRein, zoomRaus, ...(o.knoepfe || [])),
    hinweis
  );

  let punkte = [];
  let linien = [];              // [{ lagen, element }]
  let standort = null;
  const kacheln = new Map();       // "z/x/y" -> img
  const punktKnoepfe = new Map();  // id -> button
  let standortPunkt = null;
  let geplant = false;

  function groesse() {
    return { b: flaeche.clientWidth || 1, h: flaeche.clientHeight || 1 };
  }

  // Bildschirm-Punkt (in der Fläche) -> Lage
  function lageAn(sx, sy) {
    const g = groesse();
    const f = Math.pow(2, zoom);
    return ausWelt(mx + (sx - g.b / 2) / f, my + (sy - g.h / 2) / f);
  }

  // Lage -> Bildschirm-Punkt
  function punktVon(lat, lng) {
    const g = groesse();
    const f = Math.pow(2, zoom);
    const w = nachWelt(lat, lng);
    return { x: (w.x - mx) * f + g.b / 2, y: (w.y - my) * f + g.h / 2 };
  }

  function zeichnenBald() {
    if (geplant) return;
    geplant = true;
    requestAnimationFrame(function () { geplant = false; zeichnen(); });
  }

  function zeichnen() {
    const g = groesse();
    const kz = Math.max(0, Math.min(KACHEL_ZOOM_MAX, Math.round(zoom)));
    const n = Math.pow(2, kz);
    const gr = KACHEL * Math.pow(2, zoom - kz);      // angezeigte Kachelgröße
    const f = Math.pow(2, zoom);
    const links = mx * f - g.b / 2;                  // Welt-Pixel (bei zoom) am linken Rand
    const oben = my * f - g.h / 2;
    const x0 = Math.floor(links / gr), x1 = Math.floor((links + g.b) / gr);
    const y0 = Math.max(0, Math.floor(oben / gr)), y1 = Math.min(n - 1, Math.floor((oben + g.h) / gr));
    const gebraucht = new Set();
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const kx = ((x % n) + n) % n;
        const key = kz + '/' + kx + '/' + y;
        gebraucht.add(key);
        let img = kacheln.get(key);
        if (!img) {
          img = el('img', { class: 'karte-kachel', alt: '', draggable: 'false' });
          img.addEventListener('error', function () { img.classList.add('fehlt'); });
          img.src = KACHEL_URL + key + '.png';
          kacheln.set(key, img);
          kachelEbene.append(img);
        }
        img.style.width = (gr + 0.5) + 'px';
        img.style.height = (gr + 0.5) + 'px';
        img.style.transform = 'translate(' + (x * gr - links) + 'px,' + (y * gr - oben) + 'px)';
      }
    }
    kacheln.forEach(function (img, key) {
      if (!gebraucht.has(key)) { img.remove(); kacheln.delete(key); }
    });
    punktKnoepfe.forEach(function (k, id) {
      const p = punkte.find(function (x) { return x.id === id; });
      if (!p) return;
      const q = punktVon(p.lat, p.lng);
      k.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
    });
    linien.forEach(function (l) {
      l.element.setAttribute('points', l.lagen.map(function (x) {
        const q = punktVon(x.lat, x.lng);
        return q.x.toFixed(1) + ',' + q.y.toFixed(1);
      }).join(' '));
    });
    if (standortPunkt && standort) {
      const q = punktVon(standort.lat, standort.lng);
      standortPunkt.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
    }
    zoomRein.disabled = zoom >= ZOOM_MAX;
    zoomRaus.disabled = zoom <= ZOOM_MIN;
  }

  function gemeldet() {
    if (o.beiAnsicht) o.beiAnsicht(ansicht());
  }

  // Zoom ändern, sodass die Welt-Stelle (wx, wy) am Bildschirm-Punkt (sx, sy) liegt
  function setzeAnker(wx, wy, sx, sy, z) {
    const g = groesse();
    zoom = begrenzt(z);
    const f = Math.pow(2, zoom);
    mx = wx - (sx - g.b / 2) / f;
    my = wy - (sy - g.h / 2) / f;
    zeichnenBald();
  }

  function zoomUm(sx, sy, z) {
    const g = groesse();
    const f = Math.pow(2, zoom);
    setzeAnker(mx + (sx - g.b / 2) / f, my + (sy - g.h / 2) / f, sx, sy, z);
  }

  zoomRein.addEventListener('click', function () {
    const g = groesse(); zoomUm(g.b / 2, g.h / 2, Math.round(zoom) + 1); gemeldet();
  });
  zoomRaus.addEventListener('click', function () {
    const g = groesse(); zoomUm(g.b / 2, g.h / 2, Math.round(zoom) - 1); gemeldet();
  });

  flaeche.addEventListener('wheel', function (ev) {
    ev.preventDefault();
    const r = flaeche.getBoundingClientRect();
    const schritt = ev.deltaMode === 1 ? ev.deltaY * 0.05 : ev.deltaY * 0.0025;
    zoomUm(ev.clientX - r.left, ev.clientY - r.top, zoom - schritt);
    gemeldet();
  }, { passive: false });

  flaeche.addEventListener('keydown', function (ev) {
    const g = groesse();
    const f = Math.pow(2, zoom);
    const schritt = 80 / f;
    if (ev.key === 'ArrowLeft') mx -= schritt;
    else if (ev.key === 'ArrowRight') mx += schritt;
    else if (ev.key === 'ArrowUp') my -= schritt;
    else if (ev.key === 'ArrowDown') my += schritt;
    else if (ev.key === '+' || ev.key === '=') { zoomUm(g.b / 2, g.h / 2, Math.round(zoom) + 1); gemeldet(); ev.preventDefault(); return; }
    else if (ev.key === '-') { zoomUm(g.b / 2, g.h / 2, Math.round(zoom) - 1); gemeldet(); ev.preventDefault(); return; }
    else return;
    ev.preventDefault();
    zeichnenBald();
    gemeldet();
  });

  // ---- Finger und Maus ----
  const zeiger = new Map();     // pointerId -> { x, y } (in der Fläche)
  let anker = null;             // { wx, wy, abstand, zoom } beim Start einer Geste
  let startPunkt = null;        // erster Zeiger: Start für "bewegt" und langes Drücken
  let bewegt = false;
  let langTimer = 0;
  let langGemeldet = false;

  function lokal(ev) {
    const r = flaeche.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function mitteUndAbstand() {
    const l = Array.from(zeiger.values());
    if (l.length === 1) return { x: l[0].x, y: l[0].y, abstand: 0 };
    const a = l[0], b = l[1];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, abstand: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  }

  function ankerSetzen() {
    const m = mitteUndAbstand();
    const g = groesse();
    const f = Math.pow(2, zoom);
    anker = { wx: mx + (m.x - g.b / 2) / f, wy: my + (m.y - g.h / 2) / f, abstand: m.abstand, zoom: zoom };
  }

  function langStoppen() {
    if (langTimer) { clearTimeout(langTimer); langTimer = 0; }
  }

  flaeche.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    const p = lokal(ev);
    zeiger.set(ev.pointerId, p);
    if (zeiger.size === 1) {
      startPunkt = p;
      bewegt = false;
      langGemeldet = false;
      langStoppen();
      if (o.beiLangDruck) {
        langTimer = setTimeout(function () {
          langTimer = 0;
          if (!bewegt && zeiger.size === 1) {
            langGemeldet = true;
            o.beiLangDruck(lageAn(startPunkt.x, startPunkt.y));
          }
        }, LANG_MS);
      }
    } else {
      langStoppen();
      bewegt = true;
    }
    ankerSetzen();
    window.addEventListener('pointermove', bewegen);
    window.addEventListener('pointerup', loslassen);
    window.addEventListener('pointercancel', loslassen);
  });

  function bewegen(ev) {
    if (!zeiger.has(ev.pointerId)) return;
    const p = lokal(ev);
    zeiger.set(ev.pointerId, p);
    if (!bewegt && startPunkt && Math.hypot(p.x - startPunkt.x, p.y - startPunkt.y) > BEWEGT_PX) {
      bewegt = true;
      langStoppen();
      flaeche.classList.add('zieht');
    }
    if (!bewegt) return;
    const m = mitteUndAbstand();
    const z = zeiger.size > 1 && anker.abstand ? anker.zoom + Math.log2(m.abstand / anker.abstand) : zoom;
    setzeAnker(anker.wx, anker.wy, m.x, m.y, z);
  }

  function loslassen(ev) {
    if (!zeiger.has(ev.pointerId)) return;
    const p = startPunkt;
    zeiger.delete(ev.pointerId);
    langStoppen();
    if (zeiger.size) { ankerSetzen(); return; }
    window.removeEventListener('pointermove', bewegen);
    window.removeEventListener('pointerup', loslassen);
    window.removeEventListener('pointercancel', loslassen);
    flaeche.classList.remove('zieht');
    if (bewegt) { gemeldet(); return; }
    // Kurzes Tippen auf die Karte (nicht auf einen Punkt)
    if (!langGemeldet && p && o.beiTipp && ev.type === 'pointerup' && !(ev.target && ev.target.closest && ev.target.closest('.karte-punkt'))) {
      o.beiTipp(lageAn(p.x, p.y));
    }
  }

  // Nach dem Verschieben kein Klick auf einen Punkt auslösen
  // (ev.detail 0 = mit der Tastatur ausgelöst: immer durchlassen)
  flaeche.addEventListener('click', function (ev) {
    if (ev.detail && (bewegt || langGemeldet)) { ev.stopPropagation(); ev.preventDefault(); }
    bewegt = false;
    langGemeldet = false;
  }, true);

  // Rechte Maustaste am PC = langes Drücken; am Handy das Menü des Browsers unterdrücken
  flaeche.addEventListener('contextmenu', function (ev) {
    ev.preventDefault();
    if (!o.beiLangDruck || langGemeldet) return;
    const p = lokal(ev);
    o.beiLangDruck(lageAn(p.x, p.y));
  });

  // ---- Punkte ----
  function setzePunkte(liste) {
    punkte = (liste || []).filter(function (p) { return isFinite(p.lat) && isFinite(p.lng); });
    const ids = new Set(punkte.map(function (p) { return p.id; }));
    punktKnoepfe.forEach(function (k, id) { if (!ids.has(id)) { k.remove(); punktKnoepfe.delete(id); } });
    punkte.forEach(function (p) {
      let k = punktKnoepfe.get(p.id);
      if (!k) {
        k = el('button', { type: 'button' });
        k.addEventListener('click', function () { if (o.beiPunkt) o.beiPunkt(p.id); });
        punktKnoepfe.set(p.id, k);
      }
      k.className = 'karte-punkt ' + (p.klasse || '');
      k.textContent = p.zeichen || '•';
      k.setAttribute('aria-label', p.titel || 'Ort');
      k.title = p.titel || '';
      punktEbene.append(k);   // in Reihenfolge der Liste (spätere liegen oben)
    });
    zeichnenBald();
  }

  function setzeLinien(liste) {
    while (linienEbene.firstChild) linienEbene.removeChild(linienEbene.firstChild);
    linien = (liste || []).filter(function (l) { return l.lagen && l.lagen.length > 1; }).map(function (l) {
      const e = document.createElementNS(SVG_NS, 'polyline');
      e.setAttribute('class', 'karte-linie ' + (l.klasse || ''));
      linienEbene.append(e);
      return { lagen: l.lagen, element: e };
    });
    zeichnenBald();
  }

  function setzeStandort(lage) {
    standort = lage || null;
    if (!standort) {
      if (standortPunkt) { standortPunkt.remove(); standortPunkt = null; }
      return;
    }
    if (!standortPunkt) {
      standortPunkt = el('span', { class: 'karte-standort', role: 'img', 'aria-label': 'Mein Standort' });
      punktEbene.append(standortPunkt);
    }
    zeichnenBald();
  }

  function zeige(lage, z) {
    const w = nachWelt(lage.lat, lage.lng);
    mx = w.x;
    my = w.y;
    if (z) zoom = begrenzt(z);
    zeichnenBald();
    gemeldet();
  }

  // Ansicht so wählen, dass alle Lagen zu sehen sind
  function passeAn(lagen) {
    const l = (lagen || []).filter(Boolean);
    if (!l.length) return;
    if (l.length === 1) { zeige(l[0], Math.max(zoom, 16)); return; }
    const w = l.map(function (x) { return nachWelt(x.lat, x.lng); });
    const xs = w.map(function (p) { return p.x; }), ys = w.map(function (p) { return p.y; });
    const minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    const minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    const g = groesse();
    const rand = 48;
    const zx = Math.log2(Math.max(1, g.b - 2 * rand) / Math.max(1e-9, maxX - minX));
    const zy = Math.log2(Math.max(1, g.h - 2 * rand) / Math.max(1e-9, maxY - minY));
    mx = (minX + maxX) / 2;
    my = (minY + maxY) / 2;
    zoom = begrenzt(Math.min(zx, zy, 17));
    zeichnenBald();
    gemeldet();
  }

  function ansicht() {
    const m = ausWelt(mx, my);
    return { lat: m.lat, lng: m.lng, zoom: zoom };
  }

  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(function () { zeichnenBald(); }).observe(flaeche);
  }
  zeichnenBald();

  return {
    element: element,
    setzePunkte: setzePunkte,
    setzeLinien: setzeLinien,
    setzeStandort: setzeStandort,
    zeige: zeige,
    passeAn: passeAn,
    ansicht: ansicht,
    neuZeichnen: zeichnenBald
  };
}
