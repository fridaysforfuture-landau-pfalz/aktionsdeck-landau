// js/views/karte-route.js
// Rechnet die schnellste Reihenfolge für eine Runde auf der Karte (seit 1.3.2, Etappe 16). Nur Rechnen, keine Anzeige.
// Entfernung zuerst in Luftlinie. Ablauf: immer zum nächsten Ort, dann so lange Teilstücke umdrehen (2-opt) und
// kurze Stücke an eine bessere Stelle setzen (Or-opt), bis nichts mehr kürzer wird. Für 20 bis 100 Orte dauert das
// deutlich unter einer Sekunde. Es gibt keine Grenze für die Zahl der Orte.
//
// Seit 1.3.5 rechnen berechneRoute und teileRoute auch mit fertigen Entfernungen (echte Wege, js/views/karte-wege.js):
// entf[i][j] in Metern, Reihenfolge der Punkte: Start, alle Orte, Ende (wenn fest).
//
// Lage: { lat, lng }. Ende: null (offen: die Route endet, wo es am kürzesten ist) oder eine Lage (fester Endpunkt,
// zum Beispiel der Start für eine Rundreise).

const ERDE_M = 6371000;

// Luftlinie in Metern
export function abstand(a, b) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * ERDE_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function matrix(knoten) {
  return knoten.map(function (a) { return knoten.map(function (b) { return abstand(a, b); }); });
}

// Länge einer Folge von Knoten-Nummern
function laenge(D, folge) {
  let s = 0;
  for (let i = 1; i < folge.length; i++) s += D[folge[i - 1]][folge[i]];
  return s;
}

// Verbessert die Folge (Start fest an Stelle 0, Ende fest an der letzten Stelle, wenn festesEnde)
function verbessern(D, folge, festesEnde) {
  const N = folge.length;
  const letzte = festesEnde ? N - 2 : N - 1;    // letzte verschiebbare Stelle
  let runden = 0;
  let besser = true;
  while (besser && runden < 200) {
    besser = false;
    runden++;
    // 2-opt: Stück i..j umdrehen
    for (let i = 1; i < letzte; i++) {
      for (let j = i + 1; j <= letzte; j++) {
        const a = folge[i - 1], b = folge[i], c = folge[j];
        const d = j + 1 < N ? folge[j + 1] : -1;
        const delta = D[a][c] - D[a][b] + (d >= 0 ? D[b][d] - D[c][d] : 0);
        if (delta < -1e-6) {
          for (let x = i, y = j; x < y; x++, y--) { const t = folge[x]; folge[x] = folge[y]; folge[y] = t; }
          besser = true;
        }
      }
    }
    // Or-opt: Stück aus 1 bis 3 Orten an eine andere Stelle setzen (auch umgedreht)
    for (let s = 1; s <= 3 && !besser; s++) {
      for (let i = 1; i + s - 1 <= letzte && !besser; i++) {
        const erstes = folge[i], letztes = folge[i + s - 1];
        const vor = folge[i - 1];
        const nach = i + s < N ? folge[i + s] : -1;
        const gewinn = D[vor][erstes] + (nach >= 0 ? D[letztes][nach] - D[vor][nach] : 0);
        for (let p = 0; p < N && !besser; p++) {
          if (p >= i - 1 && p <= i + s - 1) continue;           // Kanten am Stück selbst
          if (festesEnde && p >= N - 1) continue;                // nicht hinter das feste Ende
          const u = folge[p];
          const v = p + 1 < N ? folge[p + 1] : -1;
          const normal = D[u][erstes] + (v >= 0 ? D[letztes][v] - D[u][v] : 0);
          const umgedreht = D[u][letztes] + (v >= 0 ? D[erstes][v] - D[u][v] : 0);
          const kosten = Math.min(normal, umgedreht);
          if (kosten - gewinn < -1e-6) {
            let stueck = folge.slice(i, i + s);
            if (umgedreht < normal) stueck = stueck.reverse();
            const rest = folge.slice(0, i).concat(folge.slice(i + s));
            const ziel = p < i ? p + 1 : p + 1 - s;
            const neu = rest.slice(0, ziel).concat(stueck, rest.slice(ziel));
            for (let x = 0; x < N; x++) folge[x] = neu[x];
            besser = true;
          }
        }
      }
    }
  }
  return folge;
}

// Gleichbleibende Zufallszahlen (gleiche Orte = gleiche Route auf jedem Gerät)
function zufall(saat) {
  let x = saat;
  return function () { x = (x * 16807) % 2147483647; return x / 2147483647; };
}

// Reihenfolge für eine Person. orte: [Lage]. versuche: wie oft mit anderer Anfangsfolge gerechnet wird.
// Gibt { reihenfolge: [Index in orte], meter } zurück.
export function berechneRoute(start, orte, ende, versuche, entf) {
  const n = orte.length;
  if (!n) return { reihenfolge: [], meter: ende ? (entf ? entf[0][1] : abstand(start, ende)) : 0 };
  const knoten = [start].concat(orte, ende ? [ende] : []);
  const D = entf || matrix(knoten);
  const z = zufall(12345);
  const anzahl = Math.max(1, versuche || 20);
  let beste = null;
  for (let v = 0; v < anzahl; v++) {
    const folge = [0];
    if (v === 0) {
      // Erster Versuch: immer zum nächsten noch nicht besuchten Ort
      const besucht = new Array(n + 1).fill(false);
      let jetzt = 0;
      for (let k = 0; k < n; k++) {
        let best = -1;
        for (let x = 1; x <= n; x++) {
          if (!besucht[x] && (best < 0 || D[jetzt][x] < D[jetzt][best])) best = x;
        }
        besucht[best] = true;
        folge.push(best);
        jetzt = best;
      }
    } else {
      // Weitere Versuche: gemischte Anfangsfolge
      const rest = [];
      for (let x = 1; x <= n; x++) rest.push(x);
      for (let x = rest.length - 1; x > 0; x--) {
        const y = Math.floor(z() * (x + 1));
        const t = rest[x]; rest[x] = rest[y]; rest[y] = t;
      }
      rest.forEach(function (x) { folge.push(x); });
    }
    if (ende) folge.push(n + 1);
    verbessern(D, folge, !!ende);
    const m = laenge(D, folge);
    if (!beste || m < beste.meter - 1e-6) beste = { folge: folge, meter: m };
  }
  return {
    reihenfolge: beste.folge.filter(function (x) { return x >= 1 && x <= n; }).map(function (x) { return x - 1; }),
    meter: beste.meter
  };
}

// Auf mehrere Personen aufteilen: Orte nach Richtung vom Start aus sortieren (wie Tortenstücke), in gleich große
// Teile schneiden und jeden Teil für sich rechnen. Probiert verschiedene Schnittstellen und nimmt die, bei der
// der längste Teil am kürzesten ist. Gibt [{ orte: [Index in orte], meter }] zurück (ohne leere Teile).
export function teileRoute(start, orte, ende, teile, entf) {
  const n = orte.length;
  const k = Math.max(1, Math.min(teile || 1, n));
  if (k <= 1) {
    const r = berechneRoute(start, orte, ende, 30, entf);
    return [{ orte: r.reihenfolge, meter: r.meter }];
  }
  const winkel = orte.map(function (o, i) {
    return { i: i, w: Math.atan2(o.lat - start.lat, (o.lng - start.lng) * Math.cos(start.lat * Math.PI / 180)) };
  }).sort(function (a, b) { return a.w - b.w; }).map(function (x) { return x.i; });
  const schritt = Math.max(1, Math.ceil(n / 36));
  let bestes = null;
  for (let dreh = 0; dreh < n; dreh += schritt) {
    const reihe = winkel.slice(dreh).concat(winkel.slice(0, dreh));
    const teil = [];
    for (let t = 0; t < k; t++) {
      const von = Math.round(t * n / k), bis = Math.round((t + 1) * n / k);
      const idx = reihe.slice(von, bis);
      let teilEntf = null;
      if (entf) {
        const knoten = [0].concat(idx.map(function (i) { return i + 1; }), ende ? [n + 1] : []);
        teilEntf = knoten.map(function (a) { return knoten.map(function (b) { return entf[a][b]; }); });
      }
      const r = berechneRoute(start, idx.map(function (i) { return orte[i]; }), ende, 6, teilEntf);
      teil.push({ orte: r.reihenfolge.map(function (j) { return idx[j]; }), meter: r.meter });
    }
    const groesste = Math.max.apply(null, teil.map(function (t) { return t.meter; }));
    const summe = teil.reduce(function (s, t) { return s + t.meter; }, 0);
    const wert = groesste + 0.2 * summe;
    if (!bestes || wert < bestes.wert) bestes = { wert: wert, teil: teil };
  }
  return bestes.teil.filter(function (t) { return t.orte.length; });
}

// "1,8 km" oder "450 m"
export function streckeText(meter) {
  if (meter < 1000) return Math.round(meter / 10) * 10 + ' m';
  return (Math.round(meter / 100) / 10).toFixed(1).replace('.', ',') + ' km';
}
