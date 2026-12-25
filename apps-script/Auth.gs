// Auth.gs – Gruppen, Login, Token, Sperre bei Fehlversuchen.

var MAX_FEHLVERSUCHE = 8;
var FENSTER_MS = 15 * 60 * 1000;
var SPERRE_MS = 15 * 60 * 1000;
var TOKEN_TAGE = 14;
var GERAET_TAGE = 180;   // so lange gilt ein Gerät nach der letzten Anmeldung als bekannt (seit 1.4.1)

function gruppeSuchen(kennung, nurId) {
  var k = String(kennung || '').trim().toLowerCase();
  if (!k) return null;
  var zeilen = liesGemerkt('Gruppen').zeilen;   // 12.6
  for (var i = 0; i < zeilen.length; i++) {
    var z = zeilen[i];
    if (!truthy(z.aktiv)) continue;
    if (String(z.gruppe_id).toLowerCase() === k) return z;
    if (!nurId && String(z.kurzname).toLowerCase() === k) return z;
  }
  return null;
}

function gruppeOeffentlich(z) {
  return { gruppe_id: z.gruppe_id, name: z.name, kurzname: z.kurzname, farbe: z.farbe };
}

// API "gruppen" (ohne Login): nur Name, Kurzname, Farbe. Seit 1.1.0 alphabetisch nach Name (Spalte sortierung wird nicht mehr gebraucht).
function aktionGruppen(p) {
  var liste = liesGemerkt('Gruppen').zeilen.filter(function (z) { return truthy(z.aktiv); });   // 12.6
  liste.sort(function (a, b) { return textVon(a.name).localeCompare(textVon(b.name), 'de', { sensitivity: 'base' }); });
  return liste.map(gruppeOeffentlich);
}

function zugangGueltig(z) {
  if (!truthy(z.aktiv)) return false;
  if (textVon(z.gueltig_bis) === '') return true;
  var bis = zugangDatum(z.gueltig_bis);
  return bis !== '' && bis >= tHeute();   // tHeute: Termine.gs, deutsche Zeit
}

// Datum aus gueltig_bis als JJJJ-MM-TT (seit 1.4.1). Erlaubt sind 2026-12-31 und 31.12.2026 und ein echtes Datum im Sheet.
// Nicht lesbar: '' (der Zugang gilt dann nicht).
function zugangDatum(v) {
  var s = textVon(v);
  var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s);
  if (m) s = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  else if (/^\d{4}-\d{2}-\d{2}T.+Z$/.test(s)) s = Utilities.formatDate(new Date(s), 'Europe/Berlin', 'yyyy-MM-dd');   // aus() in Util.gs
  return teamDatumOk(s) ? s : '';   // Team.gs
}

function zugangFinden(gid, pin) {
  var zeilen = liesGemerkt('Zugang').zeilen;   // 12.6
  for (var i = 0; i < zeilen.length; i++) {
    var z = zeilen[i];
    if (String(z.gruppe_id) !== String(gid) || !zugangGueltig(z)) continue;
    if (pinPasst(z, pin)) return z;   // Util.gs
  }
  return null;
}

// ---- Sperre pro Gruppe ----

function pruefeSperre(gid) {
  var bis = Number(PropertiesService.getScriptProperties().getProperty('sperre_' + gid) || 0);
  if (bis > Date.now()) {
    var min = Math.ceil((bis - Date.now()) / 60000);
    fehler('gesperrt', 'Zu viele Fehlversuche. Bitte in ca. ' + min + ' Minuten noch einmal versuchen.');
  }
}

// Gibt true zurück, wenn die Gruppe jetzt gesperrt wurde
function fehlversuchMerken(gid) {
  var props = PropertiesService.getScriptProperties();
  var jetztMs = Date.now();
  var liste = JSON.parse(props.getProperty('fail_' + gid) || '[]')
    .filter(function (t) { return jetztMs - t < FENSTER_MS; });
  liste.push(jetztMs);
  var gesperrt = liste.length >= MAX_FEHLVERSUCHE;
  if (gesperrt) {
    props.setProperty('sperre_' + gid, String(jetztMs + SPERRE_MS));
    liste = [];
  }
  props.setProperty('fail_' + gid, JSON.stringify(liste));
  return gesperrt;
}

// ---- Bekannte Geräte (seit 1.4.1) ----
// Wer sich richtig anmeldet, bekommt ein signiertes Merkzeichen für dieses Gerät. Damit zählt das Gerät seine Fehlversuche
// für sich, und eine Sperre der Gruppe trifft es nicht. Das Merkzeichen ersetzt nie den PIN.
// Es gehört zum PIN-Stand: Nach einem neuen PIN ist kein Gerät mehr bekannt.

function geraetAusstellen(gid, stand, id) {
  var daten = { g: gid, s: stand, i: id || Utilities.getUuid().replace(/-/g, '').slice(0, 16), exp: Date.now() + GERAET_TAGE * 86400000 };
  var teil = Utilities.base64EncodeWebSafe(JSON.stringify(daten));
  return teil + '.' + signiere('geraet|' + teil);
}

// Gibt die Kennung des Geräts zurück, wenn es bei dieser Gruppe bekannt ist, sonst ''
function geraetPruefen(text, gid) {
  if (typeof text !== 'string' || text.length > 1000) return '';
  var teile = text.split('.');
  if (teile.length !== 2 || !gleich(signiere('geraet|' + teile[0]), teile[1])) return '';
  var d;
  try { d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(teile[0])).getDataAsString()); }
  catch (e) { return ''; }
  if (!d || !d.i || !(d.exp > Date.now()) || String(d.g) !== String(gid)) return '';
  var passt = liesGemerkt('Zugang').zeilen.some(function (z) {
    return String(z.gruppe_id) === String(gid) && zugangGueltig(z) && gleich(zugangStand(z), d.s);
  });
  return passt ? String(d.i) : '';
}

function geraetFehler(id) {
  return Number(CacheService.getScriptCache().get('geraet_' + id) || 0);
}

function pruefeGeraet(id) {
  if (geraetFehler(id) >= MAX_FEHLVERSUCHE) {
    fehler('gesperrt', 'Zu viele Fehlversuche auf diesem Gerät. Bitte in 15 Minuten noch einmal versuchen.');
  }
}

// Gibt true zurück, wenn das Gerät jetzt gesperrt ist. Der Zähler verfällt 15 Minuten nach dem letzten Fehlversuch.
function geraetFehlversuch(id) {
  var zahl = geraetFehler(id) + 1;
  CacheService.getScriptCache().put('geraet_' + id, String(zahl), SPERRE_MS / 1000);
  return zahl >= MAX_FEHLVERSUCHE;
}

// ---- E-Mail bei einer Sperre (seit 1.4.1) ----
// Die Adresse steht nur in der Skripteigenschaft ADMIN_EMAIL, nie im Repo. Fehlt sie, kommt keine E-Mail.

// Höchstens eine E-Mail je Gruppe und Tag. Klappt das Senden nicht, geht die Anmeldung trotzdem normal weiter.
function sperreMelden(g) {
  try {
    var props = PropertiesService.getScriptProperties();
    var an = textVon(props.getProperty('ADMIN_EMAIL'));
    var merk = 'meldung_' + g.gruppe_id;
    if (!an || props.getProperty(merk) === tHeute()) return;
    props.setProperty(merk, tHeute());
    MailApp.sendEmail(an, 'AktionsDeck: Anmeldung gesperrt (' + textVon(g.name) + ')',
      'Bei der Gruppe „' + textVon(g.name) + '“ gab es ' + MAX_FEHLVERSUCHE + ' falsche PINs in kurzer Zeit.\n' +
      'Neue Geräte können sich dort 15 Minuten lang nicht anmelden. Bekannte Geräte sind nicht betroffen.\n\n' +
      'Vielleicht hat sich nur jemand vertippt. Passiert es öfter, hilft ein neuer PIN (siehe Wiki, Anleitung für Admins).\n' +
      'Heute kommt zu dieser Gruppe keine weitere E-Mail.');
  } catch (e) {
    Logger.log('E-Mail zur Sperre nicht gesendet: ' + (e && e.message ? e.message : e));
  }
}

// ---- Login ----

function aktionLogin(p) {
  var g = gruppeSuchen(p.gruppe, false);
  if (!g) fehler('login', 'Gruppe nicht gefunden.');
  var pin = String(p.pin === undefined || p.pin === null ? '' : p.pin).slice(0, 200);
  var anzeige = anzeigename(p);
  var ctx = { gruppe_id: g.gruppe_id };
  var geraet = geraetPruefen(p.geraet, g.gruppe_id);
  if (!geraet) pruefeSperre(g.gruppe_id);   // schon gesperrt: gleich abweisen, ohne andere aufzuhalten

  var e = mitSperre(function () {
    if (geraet) pruefeGeraet(geraet);
    else pruefeSperre(g.gruppe_id);
    var z = zugangFinden(g.gruppe_id, pin);
    if (!z) {
      var gesperrt = geraet ? geraetFehlversuch(geraet) : fehlversuchMerken(g.gruppe_id);
      protokoll(ctx, 'login_fehler', '', [''], anzeige);
      return { falsch: true, gesperrt: gesperrt };
    }
    // Seit 1.4.1 bleiben die Fehlversuche der Gruppe stehen und verfallen nach 15 Minuten von selbst
    protokoll(ctx, 'login', '', [''], anzeige);
    var stand = zugangStand(z);
    return {
      token: tokenAusstellen(g.gruppe_id, z.zugang_id, stand),
      geraet: geraetAusstellen(g.gruppe_id, stand, geraet),
      gruppe: gruppeOeffentlich(g),
      zugang_id: z.zugang_id
    };
  }, true);

  if (e.falsch) {
    if (!e.gesperrt) fehler('login', 'PIN falsch.');
    if (geraet) fehler('gesperrt', 'Zu viele Fehlversuche. Dieses Gerät ist 15 Minuten gesperrt.');
    sperreMelden(g);
    fehler('gesperrt', 'Zu viele Fehlversuche. Die Gruppe ist 15 Minuten gesperrt.');
  }
  return e;
}

// ---- Token (HMAC-signiert, 14 Tage) ----

function tokenAusstellen(gid, zid, stand) {
  var daten = { g: gid, z: zid, v: stand, exp: Date.now() + TOKEN_TAGE * 86400000 };
  var teil = Utilities.base64EncodeWebSafe(JSON.stringify(daten));
  return teil + '.' + signiere(teil);
}

// 12.4: Kurzer Fingerabdruck des aktuellen PINs (aus Salt und Hash, verrät beides nicht).
// Steht in jedem Token. Ein neuer PIN ändert ihn, dann gelten alte Anmeldungen nicht mehr.
function zugangStand(z) {
  return signiere('zugang|' + String(z.pin_salt) + '|' + String(z.pin_hash)).slice(0, 16);
}

// Prüft Signatur, Ablauf, Gruppe, Zugang und PIN-Stand. Gibt {gruppe, gruppe_id, zugang_id} zurück.
function tokenPruefen(token) {
  var weg = 'Bitte neu anmelden.';
  if (typeof token !== 'string') fehler('auth', weg);
  var teile = token.split('.');
  if (teile.length !== 2 || !gleich(signiere(teile[0]), teile[1])) fehler('auth', weg);
  var d;
  try {
    d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(teile[0])).getDataAsString());
  } catch (e) { fehler('auth', weg); }
  if (!d || !d.exp || d.exp < Date.now()) fehler('auth', 'Die Anmeldung ist abgelaufen. Bitte neu anmelden.');

  var g = gruppeSuchen(d.g, true);
  if (!g) fehler('auth', weg);
  var zeilen = liesGemerkt('Zugang').zeilen;   // 12.6: spart bei jeder Anfrage etwa 0,5 s
  for (var i = 0; i < zeilen.length; i++) {
    var z = zeilen[i];
    if (String(z.zugang_id) === String(d.z) && String(z.gruppe_id) === String(g.gruppe_id) && zugangGueltig(z) &&
        typeof d.v === 'string' && gleich(zugangStand(z), d.v)) {
      return { gruppe: g, gruppe_id: g.gruppe_id, zugang_id: z.zugang_id };
    }
  }
  fehler('auth', weg);
}

// ---- Editor-Test (12.4): Rechte je Gruppe. Schreibt nichts ins Sheet. ----
// Im Editor oben "testenRechte" wählen und "Ausführen". Im Protokoll darf kein "FEHLER" stehen.
function testenRechte() {
  var fehlerZahl = 0;
  var nr = 0;
  function pruefe(text, gut) {
    nr++;
    if (!gut) fehlerZahl++;
    Logger.log(nr + ') ' + (gut ? 'ok' : 'FEHLER') + ': ' + text);
  }
  // Erwartet, dass fn mit einem Fehler (code) abbricht
  function wirft(fn, code) {
    try { fn(); return false; } catch (e) { return !code || e.code === code; }
  }

  var gruppen = lies('Gruppen').zeilen.filter(function (g) { return truthy(g.aktiv); });
  var zugaenge = lies('Zugang').zeilen;
  var anmeldung = {};
  gruppen.forEach(function (g) {
    var z = zugaenge.filter(function (x) { return String(x.gruppe_id) === String(g.gruppe_id) && zugangGueltig(x); })[0];
    if (z) anmeldung[g.gruppe_id] = tokenAusstellen(g.gruppe_id, z.zugang_id, zugangStand(z));
  });
  var ids = Object.keys(anmeldung);
  if (ids.length < 2) { Logger.log('Für den Test braucht es mindestens zwei aktive Gruppen mit Zugang.'); return; }

  ids.forEach(function (gid) {
    var token = anmeldung[gid];
    var ctx = tokenPruefen(token);
    pruefe(gid + ': Anmeldung gilt', ctx.gruppe_id === gid);

    // Jede Liste enthält nur Zeilen der eigenen Gruppe
    Object.keys(TABELLEN).forEach(function (tab) {
      var zeilen = aktionList(ctx, { tabelle: tab }).zeilen;
      var fremd = zeilen.filter(function (z) { return String(z.gruppe_id) !== String(gid); }).length;
      pruefe(gid + ': ' + tab + ' nur eigene Zeilen (' + zeilen.length + ')', fremd === 0);
    });

    // System-Tabs sind nicht lesbar
    ['Zugang', 'Gruppen', 'Antraege', 'Einstellungen', 'Log', '__proto__'].forEach(function (tab) {
      pruefe(gid + ': Tab ' + tab + ' gesperrt', wirft(function () { aktionList(ctx, { tabelle: tab }); }, 'ungueltig'));
    });

    // Ein Eintrag einer anderen Gruppe wird nicht gefunden (für Ändern und Löschen)
    var andere = ids.filter(function (x) { return x !== gid; })[0];
    var gefunden = false;
    Object.keys(TABELLEN).some(function (tab) {
      var t = lies(tab);
      var fremd = t.zeilen.filter(function (z) { return String(z.gruppe_id) === String(andere) && !truthy(z.geloescht); })[0];
      if (!fremd) return false;
      gefunden = true;
      pruefe(gid + ': Eintrag von ' + andere + ' in ' + tab + ' nicht erreichbar',
        wirft(function () { eintragFinden(t, ctx, fremd.id); }, 'nicht_gefunden'));
      return true;
    });
    if (!gefunden) Logger.log(gid + ': keine Daten von ' + andere + ' zum Gegentest (übersprungen)');

    // Gefälschte Anmeldungen
    var teile = token.split('.');
    var d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(teile[0])).getDataAsString());
    var umgebaut = Utilities.base64EncodeWebSafe(JSON.stringify({ g: andere, z: d.z, v: d.v, exp: d.exp }));
    pruefe(gid + ': andere Gruppe ins Token geschrieben wird abgelehnt', wirft(function () { tokenPruefen(umgebaut + '.' + teile[1]); }, 'auth'));
    pruefe(gid + ': alter PIN-Stand wird abgelehnt', wirft(function () { tokenPruefen(tokenAusstellen(gid, d.z, 'alt')); }, 'auth'));
    pruefe(gid + ': Token ohne PIN-Stand wird abgelehnt', wirft(function () { tokenPruefen(tokenAusstellen(gid, d.z)); }, 'auth'));
  });

  Logger.log(fehlerZahl ? 'Fertig, ' + fehlerZahl + ' FEHLER (siehe oben).' : 'Fertig, alles ok.');
}

// ---- Editor-Tests (seit 1.4.1) ----

// Zeigt je Zeile im Tab "Zugang", ob der Zugang gilt und wie alt der Prüfwert ist. Schreibt nichts, zeigt keine PINs.
// Vor dem Bereitstellen ausführen: Im Protokoll darf kein "ACHTUNG" stehen.
function testenZugang() {
  lies('Zugang').zeilen.forEach(function (z) {
    var roh = textVon(z.gueltig_bis);
    var bis = roh === '' ? 'ohne Ende' : zugangDatum(roh);
    Logger.log(textVon(z.gruppe_id) + ': ' + (zugangGueltig(z) ? 'gilt' : 'gilt NICHT') +
      ', bis: ' + (bis || 'ACHTUNG, Datum nicht lesbar („' + roh + '“)') +
      ', PIN: ' + (String(z.pin_hash).indexOf(PIN_VORSATZ) === 0 ? 'neu gespeichert' : 'alte Form, bekommt mit setupPins einen neuen'));
  });
}

// Schickt eine Test-E-Mail an ADMIN_EMAIL. Beim ersten Mal fragt Google nach der Erlaubnis zum Senden:
// Das muss VOR dem Bereitstellen passieren, sonst antwortet die App nicht mehr.
function testenMeldung() {
  var an = textVon(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL'));
  if (!an) {
    // Der Aufruf holt nur die Erlaubnis, gesendet wird nichts
    Logger.log('ADMIN_EMAIL fehlt in den Skripteigenschaften. Es wurde nichts gesendet (heute noch möglich: ' + MailApp.getRemainingDailyQuota() + ').');
    return;
  }
  MailApp.sendEmail(an, 'AktionsDeck: Test', 'Diese Test-E-Mail zeigt, dass Meldungen bei einer gesperrten Anmeldung ankommen.');
  Logger.log('Test-E-Mail gesendet. Bitte im Postfach nachsehen, auch im Spam.');
}
