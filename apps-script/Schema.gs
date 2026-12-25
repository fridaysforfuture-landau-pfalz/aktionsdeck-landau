// Schema.gs – Beschreibung aller Tabs.
// Neue Tabelle = nur einen Eintrag in TABELLEN ergänzen (und später in js/schema.js).

var BASIS = ['id', 'gruppe_id', 'erstellt_am', 'erstellt_von',
             'geaendert_am', 'geaendert_von', 'geloescht'];

// Daten-Tabs: nur die eigenen Spalten (BASIS kommt automatisch davor)
// Material: typ = fest | verbrauch (leer zählt als fest)
//   geteilt = für alle Gruppen sichtbar und ausleihbar (seit 1.6.0, zum Beispiel der Bollerwagen von FFF; siehe geteiltFremd in Daten.gs)
// Ausleihe: art = mitgenommen | zurueck | defekt
// ToDos: text = Titel, details = weitere Informationen, meilenstein_id = Meilenstein im Projekt
// Protokolle: Protokoll eines Plenums, einer AG oder Aktion (Etappe 8). projekt_id und veranstaltung_id sind freiwillig.
//   art = plenum | ag | aktion | sonstiges. rollen = eine Zeile je Rolle ("Moderation: Name").
//   im_dokument = steht im Google-Dokument der Gruppe. vorschlaege_erledigt = Abhak-Liste wurde angelegt.
//   entwurf = gemeinsamer Entwurf (seit 0.30.4): für die Gruppe sichtbar, noch nicht im Dokument.
//   angelegt = über die Knöpfe angelegte Einträge, je Zeile „Tabelle:id“ (seit 0.30.7, beim Verwerfen mitgelöscht).
//   Protokolle werden nur von Hand gelöscht (siehe NIE_LOESCHEN). Gemeinsame Entwürfe dürfen verworfen werden (seit 0.30.6).
// Reden: Archiv der Reden. status = entwurf | probelesen | fertig | gehalten. Werden nur von Hand gelöscht.
//   text = Redetext in der App (seit 0.30.12), link ist freiwillig (Rede woanders geschrieben).
// TOPs: Sammlung der Tagesordnungspunkte fürs nächste Plenum (seit 0.30.3). protokoll_id = in diesem Protokoll besprochen.
// Personen: eine Zeile je Person im Team (seit 0.31.0). name wie der Anzeigename, in der Gruppe nur einmal.
//   aktiv = dabei (FALSE = Pause; die App schickt beim Anlegen TRUE). rollen = IDs aus Gruppen_Rollen, eine je Zeile.
//   notiz = kurz und freiwillig. Prüfungen, Mitlöschen und Umbenennen in Team.gs.
// Gruppen_Rollen: dauerhafte Rollen der Gruppe (seit 0.31.0, in der App bearbeitbar).
//   gewaehlt = fest gewählte Rolle (höchstens eine Person). sortierung = Reihenfolge in der Liste.
// Kapazitaet: eine Zeile je Angabe (seit 0.31.0). person_id = Zeile in Personen. kapazitaet = ganze Zahl 1 bis 10.
//   gueltig_ab, gueltig_bis = JJJJ-MM-TT (höchstens 183 Tage). Wird nur angelegt oder gelöscht.
// Wiki: eine Zeile je Seite (seit 0.32.0). bereich = skillshare | anleitung (eigene Anleitungsseite der Gruppe).
//   thema = Thema im Skillshare (feste Liste in der App). titel und adresse in der Gruppe nur einmal.
//   adresse = Teil des öffentlichen Links (a-z, 0-9, Bindestrich). oeffentlich = ohne Login lesbar. Prüfungen in Wiki.gs.
// Kommentare: freie Kommentare zu einem Projekt.
//   stelle = Absatz im Redetext, zu dem der Kommentar gehört ("Nummer|Anfang des Absatzes", seit 0.30.12).
var TABELLEN = {
  Personen: ['name', 'aktiv', 'rollen', 'notiz'],
  Material: ['name', 'kategorie', 'unterkategorie', 'anzahl', 'einheit', 'ort', 'foto_id', 'notiz', 'aktiv', 'typ', 'geteilt'],
  Ausleihe: ['material_id', 'projekt_id', 'person', 'art', 'anzahl', 'datum', 'notiz'],
  ToDos: ['projekt_id', 'text', 'verantwortlich', 'faellig_am', 'erledigt', 'erledigt_am', 'erledigt_von', 'prioritaet', 'sortierung', 'details', 'meilenstein_id', 'mobi_id'],
  Projekte: ['titel', 'beschreibung', 'ort', 'status', 'start_datum', 'aktionsdatum', 'deadline', 'budget_geplant', 'aktionsart','zielgruppe', 'werbeart', 'kampagnenziel', 'handlungsaufruf'],
  Meilensteine: ['projekt_id', 'titel', 'datum', 'verantwortlich', 'erledigt'],
  Projekt_Material: ['projekt_id', 'material_id', 'name', 'kategorie', 'menge', 'beschaffung', 'beschafft', 'notiz'],
  Finanzen: ['projekt_id', 'projekt_material_id', 'posten', 'art', 'menge', 'einzelpreis', 'betrag_geplant', 'betrag_tatsaechlich', 'bezahlt', 'bezahlt_von', 'datum', 'beleg_id'],
  Protokolle: ['projekt_id', 'datum', 'titel', 'teilnehmende', 'text',
               'art', 'veranstaltung_id', 'rollen', 'im_dokument', 'vorschlaege_erledigt', 'entwurf', 'angelegt'],
  Reden: ['projekt_id', 'veranstaltung_id', 'titel', 'redner', 'datum', 'aktionsart', 'link', 'status', 'notiz', 'text'],
  TOPs: ['titel', 'notiz', 'protokoll_id'],
  Kommentare: ['projekt_id', 'bezug_art', 'bezug_id', 'text', 'angeheftet', 'farbe', 'stelle'],
  Learnings: ['projekt_id', 'aktionsart', 'text'],
  Umfragen: ['frage', 'optionen', 'ablauf_am', 'mehrfach', 'beendet', 'namentlich'],
  Umfrage_Antworten: ['umfrage_id', 'person', 'auswahl'],
  Mitteilungen: ['titel', 'text', 'angeheftet', 'farbe'],
  Ideen: ['titel', 'beschreibung', 'aktionsart', 'projekt_id'],
  Veranstaltungen: ['titel', 'art', 'datum', 'datum_ende', 'zeit_von', 'zeit_bis', 'ort',
                    'beschreibung', 'veranstalter', 'link', 'oeffentlich', 'farbe'], 
  Termin_Vorlagen: ['name', 'art', 'wochentag', 'zeit_von', 'zeit_bis', 'ort', 'beschreibung'],
  // Mobi_Plan: ein Beitrag je Kanal. Gehört zu einem Projekt oder einer Veranstaltung.
  // status = idee | entwurf | gedreht | geschnitten | review | anpassung | bereit | veroeffentlicht
  // (gedreht und geschnitten nur bei Instagram und TikTok, siehe js/kanaele.js). datum JJJJ-MM-TT, uhrzeit HH:MM (Text).
  Mobi_Plan: ['projekt_id', 'veranstaltung_id', 'kanal', 'format', 'titel', 'text', 'kanal_text', 'hashtags',
              'datum', 'uhrzeit', 'status', 'verantwortlich', 'canva_link', 'ergebnis', 'notiz'],
  Gruppen_Rollen: ['name', 'beschreibung', 'gewaehlt', 'sortierung'],
  Kapazitaet: ['person_id', 'kapazitaet', 'gueltig_ab', 'gueltig_bis', 'notiz'],
  Wiki: ['bereich', 'thema', 'titel', 'adresse', 'text', 'oeffentlich'],
  // Karte_Orte: Orte auf der Karte in Mobi (seit 1.3.1). ort_art und material: feste Listen in js/karte-arten.js.
  //   lat, lng = Lage als Text mit Punkt (z. B. 49.198512). material = "plakat_a3=2;flyer_a5=20;kreide=1".
  //   aktiv = FALSE: Ort ist pausiert und kommt in keine Route.
  Karte_Orte: ['name', 'ort_art', 'adresse', 'lat', 'lng', 'material', 'notiz', 'aktiv'],
  // Karte_Runden: gespeicherte Runden der Karte (seit 1.3.4), Aufbau der Texte siehe js/views/karte-haken.js.
  //   teile = "id,id|id,id" (Orte in Reihenfolge, ein Abschnitt je Teil). abgehakt = "id,id".
  Karte_Runden: ['projekt_id', 'titel', 'material', 'start', 'ende', 'teile', 'meter', 'abgehakt']
};

// System-Tabs (über die API nicht direkt änderbar)
var SYSTEM = {
  Gruppen: ['gruppe_id', 'name', 'kurzname', 'farbe', 'sortierung', 'aktiv', 'webseite', 'instagram', 'weitere_links'],
  Zugang: ['zugang_id', 'gruppe_id', 'pin_salt', 'pin_hash', 'aktiv', 'gueltig_bis'],
  Log: ['zeit', 'gruppe_id', 'aktion', 'tabelle', 'datensatz_id', 'anzeigename'],
  // Anträge neuer Gruppen (seit 1.1.0, Antrag.gs). status = offen | freigeschaltet | abgelehnt
  Antraege: ['antrag_id', 'erstellt_am', 'status', 'name', 'kurzname', 'farbe', 'webseite', 'instagram', 'erledigt_am', 'gruppe_id', 'beschreibung']
};

// Tabs, in die nur angehängt wird (kein Ändern, kein Löschen)
var NUR_ANHAENGEN = ['Ausleihe'];

// Tabs, deren Einträge nur von Hand gelöscht werden (vonHand: true, Ändern bleibt erlaubt)
var NIE_LOESCHEN = ['Protokolle', 'Reden'];

// Höchstlänge für Textfelder: Standard 5000 Zeichen. Ausnahmen je "Tab.spalte".
// Eine Sheet-Zelle fasst höchstens 50 000 Zeichen.
var MAX_TEXT = 5000;
var MAX_TEXT_AUSNAHMEN = {
  'Protokolle.text': 20000, 'Reden.text': 20000,
  'Personen.name': 60, 'Personen.rollen': 400, 'Personen.notiz': 120,
  'Gruppen_Rollen.name': 40, 'Gruppen_Rollen.beschreibung': 300, 'Kapazitaet.notiz': 120,
  'Wiki.bereich': 20, 'Wiki.thema': 40, 'Wiki.titel': 80, 'Wiki.adresse': 60, 'Wiki.text': 20000,
  'Karte_Orte.name': 200, 'Karte_Orte.ort_art': 20, 'Karte_Orte.adresse': 200, 'Karte_Orte.lat': 20, 'Karte_Orte.lng': 20,
  'Karte_Orte.material': 300, 'Karte_Orte.notiz': 500,
  'Karte_Runden.titel': 300, 'Karte_Runden.teile': 20000, 'Karte_Runden.abgehakt': 20000
};

function maxLaenge(tab, sp) {
  var k = String(tab) + '.' + String(sp);
  return MAX_TEXT_AUSNAHMEN.hasOwnProperty(k) ? MAX_TEXT_AUSNAHMEN[k] : MAX_TEXT;
}

// Spaltentypen: alles andere ist Text
var ZAHL_SPALTEN = ['anzahl', 'menge', 'einzelpreis', 'betrag_geplant',
                    'betrag_tatsaechlich', 'budget_geplant', 'sortierung', 'kapazitaet'];
var BOOL_SPALTEN = ['aktiv', 'geloescht', 'erledigt', 'beschafft', 'bezahlt', 'mehrfach', 'angeheftet', 'beendet', 'namentlich', 'oeffentlich',
                    'im_dokument', 'vorschlaege_erledigt', 'entwurf', 'gewaehlt', 'geteilt'];

function spaltenTyp(sp) {
  if (ZAHL_SPALTEN.indexOf(sp) >= 0) return 'zahl';
  if (BOOL_SPALTEN.indexOf(sp) >= 0) return 'bool';
  return 'text';
}

function spaltenListe(tab) {
  if (SYSTEM.hasOwnProperty(tab)) return SYSTEM[tab];
  return BASIS.concat(TABELLEN[tab]);
}

// EINMAL ausführen (und nach neuen Spalten/Tabs wieder): stellt Text-Spalten auf "Nur Text",
// damit Google keine IDs, Zeitstempel oder Datumswerte selbst umwandelt.
// Seit 0.32.12: je Tab nur ein Aufruf für alle Text-Spalten zusammen, und jeder Tab ist einzeln abgesichert.
// Klappt ein Tab nicht, steht im Protokoll, welcher es war, und die übrigen Tabs werden trotzdem formatiert.
function formatieren() {
  formatierenTabs(Object.keys(SYSTEM).concat(Object.keys(TABELLEN)));
}

function formatierenTabs(namen) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var fehlerZahl = 0;
  namen.forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) { Logger.log(name + ': Tab fehlt, übersprungen'); return; }
    try {
      var spalten = sh.getLastColumn();
      if (spalten < 1) { Logger.log(name + ': keine Spaltenköpfe, übersprungen'); return; }
      if (sh.getMaxRows() < 2) sh.insertRowsAfter(1, 998);
      var kopf = sh.getRange(1, 1, 1, spalten).getValues()[0];
      var bereiche = [];
      kopf.forEach(function (sp, i) {
        if (spaltenTyp(String(sp)) === 'text') {
          var b = spalteBuchstabe(i + 1);
          bereiche.push(b + '2:' + b);
        }
      });
      if (bereiche.length) sh.getRangeList(bereiche).setNumberFormat('@');
      SpreadsheetApp.flush();
      Logger.log(name + ': ok (' + bereiche.length + ' Text-Spalten)');
    } catch (e) {
      fehlerZahl++;
      Logger.log(name + ': FEHLER ' + (e && e.message ? e.message : e));
    }
  });
  Logger.log(fehlerZahl
    ? 'Formatierung fertig, aber ' + fehlerZahl + ' Tab(s) mit Fehler (siehe oben).'
    : 'Formatierung fertig.');
}

// Spaltennummer -> Buchstabe (1 -> A, 27 -> AA)
function spalteBuchstabe(n) {
  var s = '';
  while (n > 0) {
    var m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}
