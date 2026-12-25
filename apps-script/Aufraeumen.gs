// Aufraeumen.gs – Alte gelöschte Zeilen und altes Log endgültig entfernen.
// Im Editor: erst "aufraeumenTesten" (zählt nur), dann "aufraeumen" (löscht).
// Seit 1.4.3 auch von selbst einmal im Monat: dafür "aufraeumenAusloeserEinrichten" einmal ausführen.
//
// Das Aufräumen (Protokolle, die nicht gelöscht wurden, ändert es nie):
// 1. Reste: Kommentare und Stimmen, deren Eintrag gelöscht ist, werden zuerst ausgeblendet (90 Tage später entfernt).
// 2. Namen in der Ausleihe: 90 Tage nach der vollständigen Rückgabe steht dort NAME_ENTFERNT. Die Buchung bleibt.
// 3. Personen, die seit 90 Tagen ausgetragen sind: An ihren Kommentaren steht NAME_INAKTIV. Der Kommentar bleibt.
// 4. Gelöschte Zeilen (90 Tage), alte Kapazität (6 Monate) und altes Log (180 Tage) werden entfernt.
// 5. Fotos, die in keinem Eintrag mehr vorkommen und älter als 90 Tage sind, kommen in den Papierkorb von Google Drive.

var TAGE_GELOESCHT = 90;  // gelöschte Zeilen, die älter sind, werden entfernt
var TAGE_LOG = 180;       // Log-Einträge, die älter sind, werden entfernt
var TAGE_KAPAZITAET = 183; // Kapazitäts-Angaben, deren „gilt bis“ länger vorbei ist, werden entfernt (seit 0.31.0)

var NAME_ENTFERNT = 'Name entfernt';     // in der Ausleihe nach der Rückgabe (auch in js/views/material-rechnen.js)
var NAME_INAKTIV = 'Inaktive Person';    // an Kommentaren von Ausgetretenen und bei „Person entfernen“
var FOTOS_JE_LAUF = 200;                 // mehr Fotos folgen beim nächsten Lauf (Google begrenzt die Laufzeit)

function grenzeIso(tage) {
  return Utilities.formatDate(new Date(Date.now() - tage * 86400000), 'UTC', "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
}

// nummern: Zeilennummern, aufsteigend. Löscht von unten nach oben, zusammenhängende Zeilen auf einmal.
function loescheZeilen(sh, nummern) {
  var i = nummern.length - 1;
  while (i >= 0) {
    var ende = nummern[i];
    var start = ende;
    while (i > 0 && nummern[i - 1] === start - 1) {
      i--;
      start = nummern[i];
    }
    sh.deleteRows(start, ende - start + 1);
    i--;
  }
}

function aufraeumenLauf(echt) {
  var gGrenze = grenzeIso(TAGE_GELOESCHT);
  var lGrenze = grenzeIso(TAGE_LOG);
  var gesamt = 0;

  resteAusblenden(echt);
  ausleiheNamenEntfernen(gGrenze, echt);
  ausgetreteneAnonymisieren(gGrenze, echt);

  Object.keys(TABELLEN).forEach(function (tab) {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab);
    if (!sh) return;
    var t = lies(tab);
    if (t.kopf.indexOf('geloescht') < 0 || t.kopf.indexOf('geaendert_am') < 0) return;
    var nummern = t.zeilen.filter(function (z) {
      var am = String(z.geaendert_am || '');
      return truthy(z.geloescht) && am !== '' && am < gGrenze;
    }).map(function (z) { return z._zeile; });
    if (!nummern.length) return;
    Logger.log(tab + ': ' + nummern.length + ' gelöschte Zeilen älter als ' + TAGE_GELOESCHT + ' Tage');
    gesamt += nummern.length;
    if (echt) loescheZeilen(sh, nummern);
  });

  // Kapazität (Etappe 9): Angaben, deren gueltig_bis mehr als 6 Monate vorbei ist (gelöschte zählt schon oben)
  if (SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Kapazitaet')) {
    var kGrenze = grenzeIso(TAGE_KAPAZITAET).slice(0, 10);
    var kt = lies('Kapazitaet');
    var kalt = kt.zeilen.filter(function (z) {
      var bis = String(z.gueltig_bis || '').slice(0, 10);
      return !truthy(z.geloescht) && bis !== '' && bis < kGrenze;
    }).map(function (z) { return z._zeile; });
    if (kalt.length) {
      Logger.log('Kapazitaet: ' + kalt.length + ' Angaben, deren „gilt bis“ mehr als ' + TAGE_KAPAZITAET + ' Tage vorbei ist');
      gesamt += kalt.length;
      if (echt) loescheZeilen(kt.sh, kalt);
    }
  }

  var log = lies('Log');
  var alt = log.zeilen.filter(function (z) {
    var zeit = String(z.zeit || '');
    return zeit !== '' && zeit < lGrenze;
  }).map(function (z) { return z._zeile; });
  if (alt.length) {
    Logger.log('Log: ' + alt.length + ' Einträge älter als ' + TAGE_LOG + ' Tage');
    gesamt += alt.length;
    if (echt) loescheZeilen(log.sh, alt);
  }

  Logger.log((echt ? 'ENTFERNT: ' : 'Würde entfernen: ') + gesamt + ' Zeilen.');
}

// Zählt nur, löscht nichts.
function aufraeumenTesten() {
  aufraeumenLauf(false);
  fotosAufraeumen(false);
}

// Löscht wirklich (in einer Sperre). Die Fotos kommen danach, damit die App nicht so lange wartet.
function aufraeumen() {
  mitSperre(function () { aufraeumenLauf(true); });
  fotosAufraeumen(true);
}

// Einmal im Editor ausführen: Auslöser am 1. jedes Monats zwischen 4 und 5 Uhr (kein doppelter)
function aufraeumenAusloeserEinrichten() {
  var schon = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'aufraeumen'; });
  if (schon) { Logger.log('Auslöser für aufraeumen gibt es schon (unverändert).'); return; }
  ScriptApp.newTrigger('aufraeumen').timeBased().onMonthDay(1).atHour(4).create();
  Logger.log('Auslöser angelegt: aufraeumen am 1. jedes Monats zwischen 4 und 5 Uhr.');
}

// Zu welchem Tab ein Kommentar gehört (bezug_art). „pinnwand“ fehlt: Das sind eigene Einträge.
var KOMMENTAR_TABS = { todo: 'ToDos', rede: 'Reden', mobi: 'Mobi_Plan', wiki: 'Wiki' };

// Kommentare und Stimmen, deren Eintrag gelöscht oder nicht mehr da ist
function resteAusblenden(echt) {
  var da = {};
  function gibtEs(tab, gid, id) {
    if (!da[tab]) {
      da[tab] = {};
      lies(tab).zeilen.forEach(function (z) { if (!truthy(z.geloescht)) da[tab][z.gruppe_id + '|' + z.id] = true; });
    }
    return da[tab][gid + '|' + id] === true;
  }
  function ausblenden(tab, passt) {
    var t = lies(tab);
    pruefeKopf(tab, t.kopf);
    var rest = t.zeilen.filter(function (z) { return !truthy(z.geloescht) && passt(z); });
    if (!rest.length) return;
    Logger.log(tab + ': ' + rest.length + ' Reste von gelöschten Einträgen (werden zuerst ausgeblendet, ' + TAGE_GELOESCHT + ' Tage später entfernt)');
    if (echt) schreibeSpalten(t, rest, { geloescht: true, geaendert_am: jetzt() });
  }
  ausblenden('Kommentare', function (z) {
    var tab = KOMMENTAR_TABS[textVon(z.bezug_art)];
    return !!tab && !gibtEs(tab, z.gruppe_id, z.bezug_id);
  });
  ausblenden('Umfrage_Antworten', function (z) { return !gibtEs('Umfragen', z.gruppe_id, z.umfrage_id); });
}

// Buchungen, deren Namen weg können. Festes Material: Alles seit der letzten vollständigen Rückgabe gehört zusammen
// (je Gruppe, Material und Projekt). Ist es seit der Grenze zurück, können alle Namen dieser Ausleihe weg.
// Verbrauchsmaterial und Material, das es nicht mehr gibt: ab der Buchung selbst.
function ausleiheFertig(zeilen, material, grenze) {
  var typ = {};
  material.forEach(function (m) {
    typ[m.gruppe_id + '|' + m.id] = bTyp(m);
    // Seit 1.6.0: geteiltes Material (Bollerwagen) leihen auch andere Gruppen aus, ihre Buchungen tragen ihre eigene gruppe_id
    if (truthy(m.geteilt)) typ['*|' + m.id] = bTyp(m);
  });
  var offen = {};
  var fertig = [];
  zeilen.forEach(function (z) {
    var am = String(z.erstellt_am || '');
    var alt = am !== '' && am < grenze;
    var mat = z.gruppe_id + '|' + z.material_id;
    if ((typ[mat] || typ['*|' + z.material_id]) !== 'fest' || truthy(z.geloescht)) {
      if (alt) fertig.push(z);
      return;
    }
    var key = mat + '|' + textVon(z.projekt_id);
    var o = offen[key] || (offen[key] = { menge: 0, zeilen: [] });
    var n = Number(z.anzahl) || 0;
    if (z.art === 'mitgenommen') o.menge = bRunde(o.menge + n);
    else if (z.art === 'zurueck' || z.art === 'defekt') o.menge = bRunde(o.menge - n);
    o.zeilen.push(z);
    if (o.menge <= 0) {
      if (alt) fertig = fertig.concat(o.zeilen);
      o.zeilen = [];
    }
  });
  return fertig;
}

function ausleiheNamenEntfernen(grenze, echt) {
  var t = lies('Ausleihe');
  pruefeKopf('Ausleihe', t.kopf);
  var liste = ausleiheFertig(t.zeilen, lies('Material').zeilen, grenze).filter(function (z) {
    return [z.person, z.erstellt_von, z.geaendert_von].some(function (n) { return n !== NAME_ENTFERNT; });
  });
  if (!liste.length) return;
  Logger.log('Ausleihe: bei ' + liste.length + ' Buchungen wird der Name entfernt (seit ' + TAGE_GELOESCHT + ' Tagen zurück oder verbraucht)');
  if (echt) schreibeSpalten(t, liste, { person: NAME_ENTFERNT, erstellt_von: NAME_ENTFERNT, geaendert_von: NAME_ENTFERNT });
}

// Personen, deren Karte gleich endgültig entfernt wird: Name an ihren Kommentaren ersetzen.
// Nur Kommentare aus der Zeit vor dem Austragen, und nur wenn niemand mit diesem Namen im Team ist.
function ausgetreteneAnonymisieren(grenze, echt) {
  var personen = lies('Personen').zeilen;
  var weg = personen.filter(function (p) {
    var am = String(p.geaendert_am || '');
    return truthy(p.geloescht) && am !== '' && am < grenze && textKlein(p.name) !== '' &&
      !teamNameVergeben(personen, p.gruppe_id, p.name, '');
  });
  if (!weg.length) return;
  var t = lies('Kommentare');
  pruefeKopf('Kommentare', t.kopf);
  [['erstellt_von', 'erstellt_am'], ['geaendert_von', 'geaendert_am']].forEach(function (sp) {
    var liste = t.zeilen.filter(function (z) {
      return weg.some(function (p) {
        return String(p.gruppe_id) === String(z.gruppe_id) && textKlein(p.name) === textKlein(z[sp[0]]) &&
          String(z[sp[1]]) <= String(p.geaendert_am);
      });
    });
    if (!liste.length) return;
    if (sp[0] === 'erstellt_von') Logger.log('Kommentare: bei ' + liste.length + ' steht statt des Namens „' + NAME_INAKTIV + '“ (Person ausgetragen)');
    var felder = {};
    felder[sp[0]] = NAME_INAKTIV;
    if (echt) schreibeSpalten(t, liste, felder);
  });
}

// Fotos der App (Dateiname von Upload.gs), die in keiner Zeile eines Tabs mehr vorkommen und älter als 90 Tage sind.
// Auch gelöschte Zeilen zählen, solange sie noch im Sheet stehen. Im Papierkorb bleibt ein Foto noch 30 Tage.
function fotosAufraeumen(echt) {
  var texte = [];
  Object.keys(TABELLEN).concat(['Gruppen']).forEach(function (tab) {
    lies(tab).zeilen.forEach(function (z) {
      Object.keys(z).forEach(function (sp) { if (typeof z[sp] === 'string' && z[sp]) texte.push(z[sp]); });
    });
  });
  var alles = texte.join('\n');
  var grenze = Date.now() - TAGE_GELOESCHT * 86400000;
  var props = PropertiesService.getScriptProperties();
  var zahl = 0;
  lies('Gruppen').zeilen.forEach(function (g) {
    var ordnerId = props.getProperty('FOTO_ORDNER_' + g.gruppe_id);
    if (!ordnerId) return;
    try {
      var dateien = DriveApp.getFolderById(ordnerId).getFiles();
      while (dateien.hasNext() && zahl < FOTOS_JE_LAUF) {
        var d = dateien.next();
        if (!/^(material|wiki)_\d+_[0-9a-f]+\.jpg$/.test(d.getName())) continue;
        if (d.getDateCreated().getTime() >= grenze || alles.indexOf(d.getId()) >= 0) continue;
        if (echt) d.setTrashed(true);
        zahl++;
      }
    } catch (e) {
      Logger.log('Fotos ' + g.kurzname + ': nicht möglich (' + String(e && e.message ? e.message : e) + ')');
    }
  });
  Logger.log('Fotos ohne Eintrag: ' + zahl + (echt ? ' in den Papierkorb gelegt.' : ' würden in den Papierkorb kommen.'));
}

// Im Editor ausführen: zeigt Einträge mit Zeilennummer, damit du Testdaten im Sheet von Hand löschen kannst.
// Löscht nichts. Seit 0.34.6 auch Ausleihen der Person „Test“ und Projekte mit „test“ im Titel (vorher testzeilenAnzeigen).
function testdatenListe() {
  var a = lies('Ausleihe').zeilen.filter(function (z) {
    return String(z.person).trim().toLowerCase() === 'test';
  });
  Logger.log('== Ausleihe, Person "Test": ' + a.length + ' Zeilen: ' +
    a.map(function (z) { return z._zeile; }).join(', '));
  var p = lies('Projekte').zeilen.filter(function (z) {
    return !truthy(z.geloescht) && String(z.titel).toLowerCase().indexOf('test') >= 0;
  });
  Logger.log('== Projekte mit "test" im Titel: ' +
    p.map(function (z) { return 'Zeile ' + z._zeile + ' (' + z.titel + ')'; }).join(', '));

  var felder = {
    Umfragen: 'frage', Umfrage_Antworten: 'person', Mitteilungen: 'titel', Kommentare: 'text',
    Ideen: 'titel', Veranstaltungen: 'titel', Termin_Vorlagen: 'name', Mobi_Plan: 'titel'
  };
  Object.keys(felder).forEach(function (tab) {
    var t = lies(tab);
    var zeilen = t.zeilen.filter(function (z) { return !truthy(z.geloescht); });
    Logger.log('== ' + tab + ': ' + zeilen.length + ' Einträge');
    zeilen.forEach(function (z) {
      Logger.log('  Zeile ' + z._zeile + ' | ' + String(z[felder[tab]]).slice(0, 50) +
        ' | von ' + z.erstellt_von);
    });
  });
}
