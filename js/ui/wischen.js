// js/ui/wischen.js
// Wischen am Handy (seit 1.5.10): nach links zum nächsten Reiter, nach rechts zum vorigen.
// Reihenfolge: untere Leiste, dann die Reiter aus „Mehr“, ganz am Ende die Seite „Mehr“ (js/ui/nav.js).
// Kein Wechsel, wenn die Bewegung etwas anderem gehört: Flächen, die man seitwärts schiebt (Kanban, Zeitstrahl, Tabellen),
// Karte, Fenster, Details, Popup, Eingabefelder, laufende Auswahl (Leiste unten) und der Bildschirmrand (dort heißt Wischen „Zurück“).

const RAND = 24;          // so nah am Rand gehört das Wischen dem Gerät
const WEG = 60;           // mindestens so weit seitwärts
const DAUER = 700;        // höchstens so lange (ms), sonst ist es ein Ziehen
const FREMD = 'input, textarea, select, [contenteditable], .stadtkarte, .mobi-zeitstrahl, .modal, .lightbox, .detail, .nav-popup, .untenleiste, .neue-version';
const OFFEN = '.modal, .lightbox, .detail.offen, .nav-popup, .auswahl-leiste';

const handy = window.matchMedia('(max-width: 959px)');
let stand = null;   // { basis, reiter: [Kennung], aktiv }
let start = null;   // { x, y, zeit }
let offen = false;  // Fenster, Popup oder Auswahl offen, als der Finger aufkam

// Beim Aufbau jeder Seite: welche Reiter es gibt und welcher offen ist
export function setzeWischen(basis, reiter, aktiv) {
  stand = { basis: basis, reiter: reiter, aktiv: aktiv };
}

function sichtbar(e) {
  return e.getClientRects().length > 0;
}

// Liegt der Finger auf etwas, das selbst seitwärts geschoben wird?
function schiebbar(e) {
  for (let x = e; x && x !== document.body; x = x.parentElement) {
    const stil = getComputedStyle(x);
    if (stil.touchAction === 'none') return true;
    if (x.scrollWidth > x.clientWidth + 1 && (stil.overflowX === 'auto' || stil.overflowX === 'scroll')) return true;
  }
  return false;
}

function erlaubt(ziel) {
  if (!stand || !handy.matches || !document.querySelector('.huelle')) return false;   // nur in der App, nicht auf öffentlichen Seiten
  if (!ziel || !ziel.closest || ziel.closest(FREMD)) return false;
  const feld = document.activeElement;
  if (feld && feld.matches('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable]')) return false;
  return !schiebbar(ziel);
}

// pointerdown kommt vor touchstart. Hier ist ein Popup noch offen, das sich gleich mit diesem Tipp schließt.
document.addEventListener('pointerdown', function () {
  offen = Array.from(document.querySelectorAll(OFFEN)).some(sichtbar);
}, true);

document.addEventListener('touchstart', function (ev) {
  start = null;
  if (ev.touches.length !== 1) return;   // zwei Finger: Zoomen
  const t = ev.touches[0];
  if (t.clientX < RAND || t.clientX > window.innerWidth - RAND) return;
  if (window.visualViewport && window.visualViewport.scale > 1.05) return;   // vergrößert: Wischen verschiebt die Seite
  if (!offen && erlaubt(ev.target)) start = { x: t.clientX, y: t.clientY, zeit: Date.now() };
}, { passive: true });

document.addEventListener('touchcancel', function () { start = null; }, { passive: true });

document.addEventListener('touchend', function (ev) {
  const s = start;
  start = null;
  if (!s || ev.touches.length) return;
  const t = ev.changedTouches[0];
  const dx = t.clientX - s.x;
  const dy = t.clientY - s.y;
  if (Math.abs(dx) < WEG || Math.abs(dx) < 2 * Math.abs(dy) || Date.now() - s.zeit > DAUER) return;
  if (String(window.getSelection() || '')) return;   // Text markiert
  const ziel = stand.reiter[stand.reiter.indexOf(stand.aktiv) + (dx < 0 ? 1 : -1)];
  if (ziel) location.hash = stand.basis + ziel;
}, { passive: true });
