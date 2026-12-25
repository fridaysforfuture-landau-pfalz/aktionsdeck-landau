// Upload.gs – Aktion "uploadImage": speichert ein verkleinertes JPEG im Drive-Ordner der Gruppe.
// Ordner-IDs stehen nur in den Skripteigenschaften: FOTO_ORDNER_<gruppe_id>, z. B. FOTO_ORDNER_g1.
// Aufruf: { aktion:'uploadImage', token, bild:'<base64 ohne Präfix>', mime:'image/jpeg', zweck:'wiki' (freiwillig) }
// zweck 'wiki' (seit 0.32.0): Bild für eine Wiki-Seite (Dateiname wiki_…, Log „Wiki“). Ohne zweck: Material.
// Antwort: { foto_id }
// Seit 1.4.4: Das Skript prüft den ganzen Aufbau des Bildes, entfernt Zusatzangaben (Ort, Kamera, Text)
// und nimmt je Gruppe höchstens FOTOS_JE_TAG Bilder am Tag an.

var FOTOS_JE_TAG = 50;
var FOTO_MAX_PIXEL = 4000;   // längste Seite; die App schickt viel kleinere Bilder

function fotoOrdnerFuer(gid) {
  var name = 'FOTO_ORDNER_' + gid;
  var id = PropertiesService.getScriptProperties().getProperty(name);
  if (!id) fehler('intern', 'Für diese Gruppe ist kein Foto-Ordner eingerichtet (' + name + ').');
  return id;
}

function aktionUploadImage(ctx, p) {
  var ordnerId = fotoOrdnerFuer(ctx.gruppe_id);

  var b64 = String(p.bild === undefined || p.bild === null ? '' : p.bild);
  if (!b64) fehler('ungueltig', 'Das Bild fehlt.');
  if (b64.length > 4000000) fehler('ungueltig', 'Das Bild ist zu groß.');
  if (p.mime !== 'image/jpeg') fehler('ungueltig', 'Nur JPEG-Bilder sind erlaubt.');

  var bytes;
  try { bytes = Utilities.base64Decode(b64); }
  catch (e) { fehler('ungueltig', 'Das Bild ist ungültig.'); }
  bytes = jpegSaeubern(bytes);
  fotoZaehlen(ctx.gruppe_id);

  var anzeige = anzeigename(p);
  var zweck = p.zweck === 'wiki' ? 'wiki' : 'material';
  var name = zweck + '_' + jetzt().replace(/[^0-9]/g, '') + '_' + Utilities.getUuid().slice(0, 6) + '.jpg';
  var blob = Utilities.newBlob(bytes, 'image/jpeg', name);
  var datei;
  try {
    datei = DriveApp.getFolderById(ordnerId).createFile(blob);
  } catch (e2) {
    Logger.log(String(e2));
    // Seit 0.32.15 mit Googles Grund, damit man ihn ohne Konsole sieht (nur für angemeldete Gruppen)
    var grund = String(e2 && e2.message ? e2.message : e2).replace(/\s+/g, ' ').slice(0, 200);
    fehler('intern', 'Das Foto konnte nicht gespeichert werden. Google meldet: ' + grund);
  }
  try { datei.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (e3) { /* Der Ordner gibt die Freigabe meist schon weiter */ }

  // Seit 1.4.1 mit Sperre, wie jeder Schreibzugriff
  mitSperre(function () {
    protokoll(ctx, 'upload', zweck === 'wiki' ? 'Wiki' : 'Material', [datei.getId()], anzeige);
  }, true);
  return { foto_id: datei.getId() };
}

// Geht das JPEG Abschnitt für Abschnitt durch. Bricht ab, wenn der Aufbau nicht stimmt.
// Gibt das Bild ohne Zusatzangaben zurück (Exif mit Ort und Kamera, Kommentare) und ohne Daten hinter dem Bildende.
function jpegSaeubern(bytes) {
  function kaputt() { fehler('ungueltig', 'Das ist kein gültiges JPEG-Bild.'); }
  function b(i) { return bytes[i] & 255; }
  var ende = bytes.length;
  if (ende < 4 || b(0) !== 0xFF || b(1) !== 0xD8) kaputt();
  var teile = [bytes.slice(0, 2)];
  var groesse = false;
  var i = 2;
  while (i < ende - 1) {
    if (b(i) !== 0xFF) kaputt();
    var art = b(i + 1);
    if (art === 0xFF) { i++; continue; }   // Füllzeichen
    if (art === 0xD9) {                    // Bildende
      if (!groesse || teile.length < 3) kaputt();
      teile.push(bytes.slice(i, i + 2));
      return Array.prototype.concat.apply([], teile);
    }
    if (art < 0xC0 || (art >= 0xD0 && art <= 0xD8) || i + 3 >= ende) kaputt();
    var naechster = i + 2 + b(i + 2) * 256 + b(i + 3);
    if (naechster < i + 4 || naechster > ende) kaputt();

    // Bildgröße (SOF, nicht DHT, JPG und DAC)
    if (art >= 0xC0 && art <= 0xCF && art !== 0xC4 && art !== 0xC8 && art !== 0xCC) {
      if (naechster < i + 9) kaputt();
      var hoehe = b(i + 5) * 256 + b(i + 6);
      var breite = b(i + 7) * 256 + b(i + 8);
      if (!hoehe || !breite) kaputt();
      if (hoehe > FOTO_MAX_PIXEL || breite > FOTO_MAX_PIXEL) fehler('ungueltig', 'Das Bild ist zu groß.');
      groesse = true;
    }
    if (art === 0xDA) {                    // Bilddaten: bis zum nächsten echten Abschnitt
      if (!groesse) kaputt();
      while (naechster < ende - 1 && !(b(naechster) === 0xFF && b(naechster + 1) !== 0 && b(naechster + 1) !== 0xFF &&
        !(b(naechster + 1) >= 0xD0 && b(naechster + 1) <= 0xD7))) naechster++;
    }
    // APP0 (JFIF), APP2 (Farbprofil) und APP14 (Farbart) bleiben, andere Zusatzangaben und Kommentare nicht
    var zusatz = (art >= 0xE0 && art <= 0xEF && art !== 0xE0 && art !== 0xE2 && art !== 0xEE) || art === 0xFE;
    if (!zusatz) teile.push(bytes.slice(i, naechster));
    i = naechster;
  }
  kaputt();   // Bildende fehlt
}

// Zählt die Fotos der Gruppe an diesem Tag (Skripteigenschaft fotos_<gruppe_id>, Tag nach deutscher Zeit)
function fotoZaehlen(gid) {
  mitSperre(function () {
    var props = PropertiesService.getScriptProperties();
    var name = 'fotos_' + gid;
    var heute = tHeute();   // Termine.gs
    var d = {};
    try { d = JSON.parse(props.getProperty(name) || '{}'); } catch (e) { d = {}; }
    var zahl = d.tag === heute ? Number(d.zahl) || 0 : 0;
    if (zahl >= FOTOS_JE_TAG) fehler('voll', 'Heute hat eure Gruppe schon ' + FOTOS_JE_TAG + ' Fotos hochgeladen. Morgen geht es weiter.');
    props.setProperty(name, JSON.stringify({ tag: heute, zahl: zahl + 1 }));
  }, true);
}

// Im Editor ausführen (seit 0.32.15): legt für jede aktive Gruppe eine kleine Testdatei im Foto-Ordner an
// und wirft sie gleich in den Papierkorb. Zeigt Googles Meldung, wenn das Schreiben nicht geht.
function testenFotoSchreiben() {
  lies('Gruppen').zeilen.forEach(function (g) {
    if (!truthy(g.aktiv)) return;
    var name = 'FOTO_ORDNER_' + g.gruppe_id;
    var id = PropertiesService.getScriptProperties().getProperty(name);
    if (!id) { Logger.log(g.kurzname + ': FEHLT (' + name + ')'); return; }
    try {
      var ordner = DriveApp.getFolderById(id);
      var datei = ordner.createFile(Utilities.newBlob('Test', 'text/plain', 'test_aktionsdeck.txt'));
      datei.setTrashed(true);
      Logger.log(g.kurzname + ': OK, Schreiben geht (Ordner "' + ordner.getName() + '")');
    } catch (e) {
      Logger.log(g.kurzname + ': FEHLER beim Schreiben: ' + String(e && e.message ? e.message : e));
    }
  });
}

// Im Editor ausführen: prüft für jede aktive Gruppe, ob der Foto-Ordner erreichbar ist.
function testenFotoOrdner() {
  lies('Gruppen').zeilen.forEach(function (g) {
    if (!truthy(g.aktiv)) return;
    var name = 'FOTO_ORDNER_' + g.gruppe_id;
    var id = PropertiesService.getScriptProperties().getProperty(name);
    if (!id) { Logger.log(g.kurzname + ': FEHLT (' + name + ')'); return; }
    try {
      Logger.log(g.kurzname + ': OK, Ordner "' + DriveApp.getFolderById(id).getName() + '"');
    } catch (e) {
      Logger.log(g.kurzname + ': Ordner nicht erreichbar (ID prüfen)');
    }
  });
}
