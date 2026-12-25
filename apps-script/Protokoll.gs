// Protokoll.gs – Protokolle speichern und an das Google-Dokument der Gruppe anhängen (Etappe 8, Schritt 8.1).
// Die Dokument-ID steht nur in den Skripteigenschaften: PROTOKOLL_DOK_<gruppe_id>, z. B. PROTOKOLL_DOK_g1.
// Freiwillig: PROTOKOLL_LINK_<gruppe_id> = Adresse eines externen Protokolls (z. B. Etherpad), nur https://.
// Das Skript teilt nie etwas und ändert keine Freigabe. Es fügt nur ein, liest das Dokument nicht in die App.
//
// Aktionen (alle mit Token, wie die anderen):
//   protokollSpeichern   { daten, entwurf, id, bekannt } -> { eintrag, im_dokument, hinweis }
//                        (ohne id = neu; mit id = gemeinsamen Entwurf weiterschreiben; entwurf true = nicht ins Dokument)
//   protokollInsDokument { id }     -> { eintrag, im_dokument, hinweis }
//   protokollInfo        {}         -> { modus: 'dokument' | 'extern' | 'keins', link, entwurf: true }
//
// Hilfsfunktionen in dieser Datei beginnen mit "protokoll" oder "pk" (in Util.gs gibt es schon aus() und protokoll()).

var PK_MARKE = '[[NEUE PROTOKOLLE HIER]]';
var PK_ARTEN = ['plenum', 'ag', 'aktion', 'sonstiges'];

// "2026-10-22" -> "22.10.2026", sonst unverändert
function pkDatum(d) {
  var s = textVon(d);
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? m[3] + '.' + m[2] + '.' + m[1] : s;
}

// ---- Bezug prüfen (wird von aktionCreate, aktionBatchCreate und aktionUpdate in Daten.gs aufgerufen) ----

// Protokolle und Reden: veranstaltung_id ist freiwillig. Ist sie gesetzt, muss sie zur Gruppe gehören.
// (projekt_id prüft schon bezugPruefen in Daten.gs.) cache = {} wird beim ersten Gebrauch gefüllt.
function protokollBezugPruefen(ctx, tab, veranstaltungId, cache) {
  if (tab !== 'Protokolle' && tab !== 'Reden') return;
  var vid = textVon(veranstaltungId);
  if (!vid) return;
  if (!cache.veranstaltungen) {
    cache.veranstaltungen = lies('Veranstaltungen');
    pruefeKopf('Veranstaltungen', cache.veranstaltungen.kopf);
  }
  var vz = cache.veranstaltungen.zeilen;
  for (var i = 0; i < vz.length; i++) {
    if (String(vz[i].id) === vid && String(vz[i].gruppe_id) === String(ctx.gruppe_id) && !truthy(vz[i].geloescht)) return;
  }
  fehler('nicht_gefunden', 'Veranstaltung nicht gefunden (vielleicht wurde sie gelöscht).');
}

// ---- Skripteigenschaften ----

// Nimmt die ID oder (aus Versehen eingefügt) die ganze Adresse des Dokuments: dann zählt der Teil nach /d/
function protokollDokId(gid) {
  var wert = textVon(PropertiesService.getScriptProperties().getProperty('PROTOKOLL_DOK_' + gid));
  var m = /\/d\/([A-Za-z0-9_-]+)/.exec(wert);
  return m ? m[1] : wert;
}

// Nur https://-Adressen ohne Leerzeichen, sonst ''
function protokollLinkExtern(gid) {
  var link = textVon(PropertiesService.getScriptProperties().getProperty('PROTOKOLL_LINK_' + gid));
  return /^https:\/\/[^\s]+$/i.test(link) ? link : '';
}

// entwurf: true sagt der App, dass dieses Skript gemeinsame Entwürfe kennt (seit 0.30.6). Fehlt es, ist noch
// ein älteres Skript bereitgestellt: Dann bietet die App kein Zwischenspeichern an (sonst landete es im Dokument).
function aktionProtokollInfo(ctx, p) {
  var dok = protokollDokId(ctx.gruppe_id);
  if (dok) return { modus: 'dokument', link: 'https://docs.google.com/document/d/' + encodeURIComponent(dok) + '/edit', entwurf: true };
  var extern = protokollLinkExtern(ctx.gruppe_id);
  if (extern) return { modus: 'extern', link: extern, entwurf: true };
  return { modus: 'keins', link: '', entwurf: true };
}

// ---- Einfügen im Dokument ----

// Sucht den ersten Absatz (oder Listenpunkt) mit der Markierung. Gibt den Index im Dokument oder -1.
function protokollMarkeIndex(body) {
  var n = body.getNumChildren();
  for (var i = 0; i < n; i++) {
    var c = body.getChild(i);
    var typ = c.getType();
    if (typ !== DocumentApp.ElementType.PARAGRAPH && typ !== DocumentApp.ElementType.LIST_ITEM) continue;
    if (c.asText().getText().indexOf(PK_MARKE) >= 0) return i;
  }
  return -1;
}

// Aussehen im Dokument (Wunsch der Person, 22.10.2026):
// Titel = Überschrift 2, Arial 23, schwarz. TOPs („1. Titel“, „Sonstiges“) = Überschrift 3, Arial 17, Gruppenfarbe.
// Alles andere = normaler Text, Arial 11, schwarz. Stichpunkte „- “ (Tabs davor = tiefer eingerückt).
var PK_STIL = {
  titel: { heading: 'HEADING2', groesse: 23, fett: true },
  top: { heading: 'HEADING3', groesse: 17, fett: false },
  normal: { heading: 'NORMAL', groesse: 11, fett: false }
};

// Farbe der Gruppe aus dem Tab Gruppen (#rrggbb), sonst schwarz
function protokollFarbe(gid) {
  var g = lies('Gruppen').zeilen.filter(function (z) { return String(z.gruppe_id) === String(gid); })[0];
  var f = g ? textVon(g.farbe) : '';
  return /^#[0-9a-fA-F]{6}$/.test(f) ? f : '#000000';
}

// Schrift setzen (nicht bei leeren Absätzen, dort gibt es keinen Text)
function pkSchrift(element, stil, farbe) {
  var t = element.editAsText();
  if (!t.getText().length) return;
  t.setFontFamily('Arial');
  t.setFontSize(stil.groesse);
  t.setBold(stil.fett);
  t.setItalic(false);
  t.setForegroundColor(farbe);
}

// Neuer Absatz mit festem Aussehen (nicht grau und klein wie die Markierung). art: titel | top | normal
function pkAbsatz(body, idx, text, art, farbe) {
  var stil = PK_STIL[art] || PK_STIL.normal;
  var a = body.insertParagraph(idx, text);
  a.setHeading(DocumentApp.ParagraphHeading[stil.heading]);
  pkSchrift(a, stil, art === 'top' ? farbe : '#000000');
  return a;
}

// Fügt das Protokoll o (Felder wie im Tab) direkt unter der Markierung ein. Nur Klartext.
// farbe = Gruppenfarbe für die TOP-Überschriften. Gibt { ok, hinweis } zurück. Fehlt die Markierung, wird nichts geschrieben.
function protokollEinfuegen(doc, o, farbe) {
  var body = doc.getBody();
  var marke = protokollMarkeIndex(body);
  if (marke < 0) return { ok: false, hinweis: 'Markierung fehlt im Dokument (' + PK_MARKE + ').' };
  var topFarbe = /^#[0-9a-fA-F]{6}$/.test(textVon(farbe)) ? textVon(farbe) : '#000000';

  var idx = marke + 1;
  pkAbsatz(body, idx++, textVon(o.titel) || 'Protokoll', 'titel');
  if (textVon(o.datum)) pkAbsatz(body, idx++, 'Datum: ' + pkDatum(o.datum), 'normal');
  textVon(o.rollen).split(/\r?\n/).forEach(function (z) {
    if (textVon(z)) pkAbsatz(body, idx++, textVon(z), 'normal');
  });
  if (textVon(o.teilnehmende)) pkAbsatz(body, idx++, 'Anwesend: ' + textVon(o.teilnehmende), 'normal');
  pkAbsatz(body, idx++, '', 'normal');

  // Protokolltext: TOP-Zeilen werden Überschriften, Zeilen mit "- " Stichpunkte (Tabs davor = Ebene)
  var liste = null;
  String(o.text === undefined || o.text === null ? '' : o.text).split(/\r?\n/).forEach(function (z) {
    var zeile = z.replace(/\s+$/, '');
    var m = /^(\t*)- ?(.*)$/.exec(zeile);
    if (m && zeile.indexOf('-') === m[1].length) {
      var punkt = body.insertListItem(idx++, m[2]);
      if (liste) punkt.setListId(liste); else liste = punkt;
      punkt.setNestingLevel(Math.min(m[1].length, 8));
      punkt.setGlyphType(DocumentApp.GlyphType.BULLET);
      pkSchrift(punkt, PK_STIL.normal, '#000000');
      return;
    }
    liste = null;
    var istTop = /^\d+\.[ \t]*\S/.test(zeile) || /^Sonstiges[ \t]*:?[ \t]*$/i.test(zeile);
    pkAbsatz(body, idx++, zeile, istTop ? 'top' : 'normal', topFarbe);
  });

  // Trennlinie nach jedem Protokoll, danach eine Leerzeile (Abstand zum nächsten Protokoll)
  var linie = body.insertParagraph(idx++, '');
  linie.setHeading(DocumentApp.ParagraphHeading.NORMAL);
  linie.appendHorizontalRule();
  pkAbsatz(body, idx++, '', 'normal');
  return { ok: true, hinweis: '' };
}

// Öffnet das Dokument der Gruppe und fügt ein. Wirft keine Fehler, gibt { ok, hinweis } zurück.
function protokollAnsDokument(gid, o) {
  var dokId = protokollDokId(gid);
  if (!dokId) return { ok: false, hinweis: 'Für diese Gruppe ist kein Dokument eingerichtet.' };
  var doc;
  try {
    doc = DocumentApp.openById(dokId);
  } catch (e) {
    Logger.log(String(e));
    return { ok: false, hinweis: 'Das Dokument ist nicht erreichbar. Bitte die Freigabe für das Skript prüfen.' };
  }
  try {
    var r = protokollEinfuegen(doc, o, protokollFarbe(gid));
    doc.saveAndClose();
    return r;
  } catch (e2) {
    Logger.log(e2 && e2.stack ? e2.stack : String(e2));
    return { ok: false, hinweis: 'Das Dokument konnte nicht ergänzt werden. Das Protokoll ist trotzdem gespeichert.' };
  }
}

// Setzt im_dokument = TRUE in der Zeile (zeile = Zeilennummer im Sheet)
function protokollMarkieren(sh, kopf, zeile, zeit, anzeige) {
  var neu = { im_dokument: true, geaendert_am: zeit, geaendert_von: anzeige };
  Object.keys(neu).forEach(function (sp) {
    sh.getRange(zeile, kopf.indexOf(sp) + 1).setValue(schuetzen(neu[sp]));
  });
  return neu;
}

// update: Steht ein Protokoll im Dokument, ändert die App nur noch, was sie selbst dazu merkt (seit 1.4.2).
// „Im Dokument“ setzt nur das Skript.
function protokollAenderungPruefen(z, neu) {
  if (neu.hasOwnProperty('im_dokument')) fehler('ungueltig', '„Im Dokument“ setzt nur das Skript.');
  if (!truthy(z.im_dokument)) return;
  if (Object.keys(neu).some(function (sp) { return sp !== 'vorschlaege_erledigt' && sp !== 'angelegt'; })) {
    fehler('ungueltig', 'Dieses Protokoll steht schon im Dokument. Ändern geht nur dort.');
  }
}

// ---- Aktionen ----

// Neu anlegen (ohne id) oder einen gemeinsamen Entwurf weiterschreiben (mit id und bekannt).
// entwurf = true: nur ins Sheet (für die Gruppe sichtbar), nicht ins Dokument.
// entwurf = false: fertig, wird ans Dokument angehängt (klappt das nicht, bleibt im_dokument = FALSE).
function aktionProtokollSpeichern(ctx, p) {
  var tab = 'Protokolle';
  var anzeige = anzeigename(p);
  var daten = p.daten;
  pruefeFelder(tab, daten);
  if (!textVon(daten.titel)) fehler('ungueltig', 'Bitte einen Titel angeben.');
  var art = textVon(daten.art).toLowerCase();
  if (art && PK_ARTEN.indexOf(art) < 0) fehler('ungueltig', 'Unbekannte Art des Protokolls.');
  var alsEntwurf = p.entwurf === true;

  // im_dokument und vorschlaege_erledigt setzt nur das Skript, entwurf kommt aus p.entwurf
  var d = {};
  Object.keys(daten).forEach(function (k) {
    if (k !== 'im_dokument' && k !== 'vorschlaege_erledigt' && k !== 'entwurf') d[k] = daten[k];
  });
  d.art = art;
  d.entwurf = alsEntwurf;

  return mitSperre(function () {
    var o;
    var zeile;
    var sh;
    var kopf;
    var cache = {};
    if (p.id) {
      // Entwurf weiterschreiben: nur solange er nicht im Dokument steht, mit Konfliktprüfung
      var t = lies(tab);
      pruefeKopf(tab, t.kopf);
      var z = eintragFinden(t, ctx, p.id);
      if (truthy(z.im_dokument)) fehler('ungueltig', 'Dieses Protokoll steht schon im Dokument. Ändern geht nur dort.');
      konfliktPruefen(z, p.bekannt);
      var aenderung = {};
      Object.keys(d).forEach(function (sp) {
        var wert = typisieren(d[sp], sp, tab);
        if (String(wert) !== String(z[sp])) aenderung[sp] = wert;
      });
      if (aenderung.hasOwnProperty('projekt_id')) bezugPruefen(ctx, tab, aenderung.projekt_id, '', cache);
      if (aenderung.hasOwnProperty('veranstaltung_id')) protokollBezugPruefen(ctx, tab, aenderung.veranstaltung_id, cache);
      aenderung.geaendert_am = jetzt();
      aenderung.geaendert_von = anzeige;
      Object.keys(aenderung).forEach(function (sp) {
        t.sh.getRange(z._zeile, t.kopf.indexOf(sp) + 1).setValue(schuetzen(aenderung[sp]));
        z[sp] = aenderung[sp];
      });
      protokoll(ctx, 'update', tab, [z.id], anzeige);
      o = sauber(z);
      sh = t.sh;
      kopf = t.kopf;
      zeile = z._zeile;
    } else {
      sh = blatt(tab);
      kopf = kopfLesen(sh);
      pruefeKopf(tab, kopf);
      bezugPruefen(ctx, tab, d.projekt_id, '', cache);
      protokollBezugPruefen(ctx, tab, d.veranstaltung_id, cache);
      d.im_dokument = false;
      d.vorschlaege_erledigt = false;
      o = neuerEintrag(tab, ctx, d, anzeige, jetzt());
      zeile = sh.getLastRow() + 1;
      anhaengen(sh, [zeilenArray(kopf, o)]);
      protokoll(ctx, 'create', tab, [o.id], anzeige);
    }

    if (alsEntwurf) return { eintrag: o, im_dokument: false, hinweis: '' };

    // Die Zeile ist gespeichert. Klappt das Dokument nicht, bleibt im_dokument = FALSE.
    var r = protokollAnsDokument(ctx.gruppe_id, o);
    if (r.ok) {
      var neu = protokollMarkieren(sh, kopf, zeile, jetzt(), anzeige);
      Object.keys(neu).forEach(function (sp) { o[sp] = neu[sp]; });
    }
    return { eintrag: o, im_dokument: r.ok, hinweis: r.hinweis };
  });
}

function aktionProtokollInsDokument(ctx, p) {
  var tab = 'Protokolle';
  var anzeige = anzeigename(p);
  return mitSperre(function () {
    var t = lies(tab);
    pruefeKopf(tab, t.kopf);
    var z = eintragFinden(t, ctx, p.id);
    if (truthy(z.entwurf)) fehler('ungueltig', 'Ein Entwurf kommt erst mit „Speichern“ im Formular ins Dokument.');
    // Steht es schon im Dokument, wird nichts doppelt angehängt
    if (truthy(z.im_dokument)) {
      return { eintrag: sauber(z), im_dokument: true, hinweis: 'Das Protokoll steht schon im Dokument.' };
    }
    var r = protokollAnsDokument(ctx.gruppe_id, z);
    if (r.ok) {
      var neu = protokollMarkieren(t.sh, t.kopf, z._zeile, jetzt(), anzeige);
      Object.keys(neu).forEach(function (sp) { z[sp] = neu[sp]; });
      protokoll(ctx, 'update', tab, [z.id], anzeige);
    }
    return { eintrag: sauber(z), im_dokument: r.ok, hinweis: r.hinweis };
  });
}

// ---- Tests für den Editor ----

// Sucht den Grund, warum ein Dokument nicht aufgeht (nur für den Editor-Test).
function pkGrund(dokId) {
  if (!/^[A-Za-z0-9_-]{20,}$/.test(dokId)) {
    return 'die ID sieht falsch aus (' + dokId.length + ' Zeichen; erlaubt sind nur Buchstaben, Ziffern, - und _; ' +
      'nur den Teil zwischen /d/ und /edit eintragen)';
  }
  var datei;
  try {
    datei = DriveApp.getFileById(dokId);
  } catch (e) {
    return 'die Datei gibt es nicht, oder das Google-Konto des Skripts darf sie nicht öffnen ' +
      '(im Dokument „Teilen“ → das Konto des Skripts als „Bearbeiter“ eintragen)';
  }
  var art = String(datei.getMimeType());
  if (art !== 'application/vnd.google-apps.document') {
    return '„' + datei.getName() + '“ ist kein Google-Dokument, sondern ' + art +
      ' (zum Beispiel eine Word-Datei). In Drive öffnen → Datei → „Als Google Docs speichern“, dann die neue ID eintragen';
  }
  return 'Google meldet keinen Grund (Berechtigung für Dokumente zugelassen?)';
}

// Je aktive Gruppe: Modus, Dokument erreichbar (Name), Markierung gefunden. Schreibt nichts.
function testenProtokollDok() {
  // Nur die Namen der Eigenschaften (keine Werte), damit Tippfehler auffallen
  var namen = Object.keys(PropertiesService.getScriptProperties().getProperties()).filter(function (k) {
    return k.indexOf('PROTOKOLL') >= 0;
  });
  Logger.log('Skripteigenschaften mit PROTOKOLL: ' + (namen.length ? namen.join(', ') : 'keine'));
  lies('Gruppen').zeilen.forEach(function (g) {
    if (!truthy(g.aktiv)) return;
    var gid = String(g.gruppe_id);
    var dokId = protokollDokId(gid);
    if (!dokId) {
      var extern = protokollLinkExtern(gid);
      Logger.log(g.kurzname + ' (' + gid + '): ' + (extern ? 'Modus extern (Link vorhanden)' :
        'Modus keins (keine Eigenschaft PROTOKOLL_DOK_' + gid + ')'));
      return;
    }
    var doc;
    try {
      doc = DocumentApp.openById(dokId);
    } catch (e) {
      Logger.log(g.kurzname + ' (' + gid + '): FEHLER, Dokument nicht erreichbar: ' + pkGrund(dokId));
      return;
    }
    var marke = protokollMarkeIndex(doc.getBody());
    Logger.log(g.kurzname + ' (' + gid + '): Modus dokument, "' + doc.getName() + '", ' +
      (marke >= 0 ? 'Markierung gefunden' : 'FEHLER, Markierung ' + PK_MARKE + ' fehlt'));
  });
}

// Legt ein Test-Dokument an, hängt zwei Protokolle an, prüft die Reihenfolge und wirft das Dokument
// in den Papierkorb. Schreibt nie in ein echtes Dokument.
function testenProtokollAnhaengen() {
  var doc = DocumentApp.create('AktionsDeck Test-Protokoll (wird gelöscht)');
  var id = doc.getId();
  try {
    var body = doc.getBody();
    body.appendParagraph('Kopf des Dokuments');
    body.appendParagraph(PK_MARKE);
    body.appendParagraph('Älteres Protokoll');

    var a = protokollEinfuegen(doc, {
      titel: 'Test A', datum: '2026-01-01', rollen: 'Moderation: Test\nProtokoll: Test',
      teilnehmende: 'Test 1, Test 2', text: '1. Punkt\n- Stichpunkt eins\n\t- Stichpunkt eingerückt\n- Stichpunkt zwei\nSonstiges'
    }, '#1b7340');
    var b = protokollEinfuegen(doc, { titel: 'Test B', datum: '2026-01-08', text: '=1+1 bleibt Text' }, '#1b7340');
    doc.saveAndClose();

    var text = DocumentApp.openById(id).getBody().getText();
    var iKopf = text.indexOf('Kopf des Dokuments');
    var iMarke = text.indexOf(PK_MARKE);
    var iA = text.indexOf('Test A');
    var iB = text.indexOf('Test B');
    var iAlt = text.indexOf('Älteres Protokoll');
    Logger.log((a.ok && b.ok ? 'OK' : 'FEHLER') + ': Einfügen meldet ' + a.ok + ' / ' + b.ok);
    Logger.log((iKopf < iMarke && iMarke < iB && iB < iA && iA < iAlt ? 'OK' : 'FEHLER') +
      ': Reihenfolge Kopf, Markierung, Test B (neu), Test A, älteres Protokoll');
    Logger.log((text.indexOf('Stichpunkt eins') > iA ? 'OK' : 'FEHLER') + ': Stichpunkte stehen im Protokoll');

    // Aussehen: Titel Überschrift 2, TOP Überschrift 3, eingerückter Stichpunkt auf Ebene 1
    var b0 = DocumentApp.openById(id).getBody();
    var kinder = [];
    for (var i = 0; i < b0.getNumChildren(); i++) kinder.push(b0.getChild(i));
    var finde = function (t) {
      return kinder.filter(function (c) { return c.asText().getText() === t; })[0];
    };
    var tA = finde('Test A');
    var top1 = finde('1. Punkt');
    var ein = finde('Stichpunkt eingerückt');
    var stilOk = !!tA && tA.getHeading() === DocumentApp.ParagraphHeading.HEADING2 &&
      !!top1 && top1.getHeading() === DocumentApp.ParagraphHeading.HEADING3 &&
      !!ein && ein.getType() === DocumentApp.ElementType.LIST_ITEM && ein.getNestingLevel() === 1;
    Logger.log((stilOk ? 'OK' : 'FEHLER') + ': Überschriften und eingerückter Stichpunkt');
    Logger.log((text.indexOf('=1+1 bleibt Text') > iB ? 'OK' : 'FEHLER') + ': Text mit = bleibt Klartext');

    // Ohne Markierung wird nichts geschrieben
    var doc2 = DocumentApp.openById(id);
    var b2 = doc2.getBody();
    b2.getChild(protokollMarkeIndex(b2)).asText().setText('Markierung entfernt');
    var vorher = b2.getText();
    var c = protokollEinfuegen(doc2, { titel: 'Test C' }, '');
    Logger.log((!c.ok && b2.getText() === vorher ? 'OK' : 'FEHLER') + ': ohne Markierung nichts geschrieben (' + c.hinweis + ')');
    doc2.saveAndClose();
  } catch (e) {
    Logger.log('FEHLER: ' + (e && e.stack ? e.stack : String(e)));
  } finally {
    DriveApp.getFileById(id).setTrashed(true);
    Logger.log('Test-Dokument liegt im Papierkorb.');
  }
}
