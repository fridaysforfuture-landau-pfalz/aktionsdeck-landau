# STAND – AktionsDeck Landau

**Diese Datei ist die einzige Doku-Datei für den Agenten:** Arbeitsregeln, Aufbau, aktueller Stand, Festlegungen und Pläne.
Lies sie zuerst, bei jeder Aufgabe. `CLAUDE.md` im Hauptordner zeigt nur hierher.
Für eine neue Etappe kommt ein eigener Plan dazu (`docs/PLAN-ETAPPE-<n>.md`); am Ende der Etappe wird er hier eingearbeitet und gelöscht.

- Version der App: **1.6.10** (gleich in `js/config.js` und `sw.js`: beide Dateien prüfen)
- Repo: https://github.com/fridaysforfuture-landau-pfalz/aktionsdeck-landau
- Seite (App): https://fridaysforfuture-landau.de/aktionsdeck-landau/
- Laufende Etappe: keine. **Etappe 15 „Bollerwagen“** ist fertig (1.6.0 bis 1.6.3, Nachbesserungen 1.6.4 bis 1.6.7), Festlegungen beim Material (Abschnitt 4).
- Offen vom Bollerwagen: Die Person reicht Fotos für die Aufbau-Anleitung nach (`texte/bollerwagen/bilder/`, zwei Namen sind schon eingetragen: `klemme-rot.jpg`, `klemme-blau.jpg`) und nennt den Bestand der Kabel (Notiz „Bestand noch offen“ im Sheet). Kommt ein neuer Bollerwagen, in den zwei Boxen passen, fällt „Ganz klein“ weg: Abschnitt in `inhalt.txt` und `aufbau.txt` löschen, Hinweise auf Foodsharing anpassen (auch in `texte/anleitung/bollerwagen.txt` und `material.txt`).
- Vorher: **Etappe 18 „Optimierung des Layouts“** ist fertig (1.5.0 bis 1.5.11), Festlegungen in 4.12.
  **Etappe 17 „Sicherheit und Datenschutz“** ist fertig (1.4.0 bis 1.4.4), Etappe 16 (Mobi mit Unterreitern und Karte) auch (1.3.0 bis 1.3.7).
- 17.6 wird vorerst nicht gebaut (Entscheidung der Person, 24.12.2026).

Inhalt: 1 Arbeitsregeln · 2 Aufbau · 3 Aktueller Stand und Offen · 4 Festlegungen je Bereich · 5 Technik-Merkzettel ·
6 Dateiübersicht · 7 Pläne · 8 Geschichte · Anhang A Standard-ToDos · Anhang B Mobi-Standard-Beiträge

---

## 1. Arbeitsregeln

### 1.1 Worum es geht und mit wem du arbeitest

AktionsDeck Landau ist eine Web-App (PWA) für Klima-Gruppen. Gruppen am Anfang: Fridays for Future (fff),
Greenpeace (gp), Klimabündnis (kb). Weitere Gruppen kommen später dazu.
Die Person, die mit dir arbeitet, ist keine Programmiererin und kein Programmierer. Sie arbeitet nur im Browser
(GitHub-Webseite, Google Sheet, Apps-Script-Editor). Die Browser-Konsole ist bei ihr gesperrt.
Sie prüft jede Änderung auf Handy und PC und übernimmt Änderungen am Google-Skript von Hand.

### 1.2 Sprache und Ton

- Schreibe alles auf Deutsch in einfachen Worten: Antworten, Commit-Nachrichten, Pull-Request-Texte, Kommentare im Code.
- Kurze Sätze. Keine Fachwörter ohne Erklärung.
- Nenne immer Dateipfade und die Schrittnummer (zum Beispiel „7.4a“).
- Stelle alle Rückfragen gesammelt am Ende deiner Antwort, nicht zwischendurch.
- Anmerkungen zur Anzeige (Aussehen, Texte) sammelt die Person selbst und meldet sie gesammelt. Frage dazu nicht nach.

### 1.3 So arbeitest du an einer Aufgabe

1. Lies diese Datei, dann (solange es ihn gibt) den Plan der laufenden Etappe, dann genau die Dateien, die du für den Schritt brauchst.
2. Rate nie. Fehlt eine Datei, widersprechen sich Stand und Code, oder wirkt der Stand veraltet: Schreibe es klar in den
   Pull-Request-Text und arbeite nur an dem weiter, was sicher ist.
3. Prüfe zuerst `js/config.js` (VERSION) gegen den Kopf dieser Datei. Weichen sie ab, melde es.
4. Arbeite auf einem eigenen Zweig. **Ein Schritt = ein Zweig = ein Pull Request.** Nie direkt auf `main`.
5. Ändere nur, was der Schritt verlangt. Keine Aufräumaktionen nebenbei, keine Umbenennungen, kein Umformatieren.
6. Bestehende Dateien bearbeitest du gezielt (Edit), du schreibst sie nicht komplett neu.
   Ganze Dateien nur, wenn sie neu sind oder mehr als etwa die Hälfte neu ist.
7. Aktualisiere am Ende diese Datei: Version im Kopf, nächster Schritt, Abschnitt 3 (Stand und Offen), bei Bedarf Festlegungen (4),
   Merkzettel (5), Dateiübersicht (6) und eine kurze Zeile in der Geschichte (8). **Keine langen Berichte je Schritt mehr:**
   Einzelheiten stehen im Pull Request.
   Ändert der Schritt, wie ein Reiter funktioniert, passe im selben Pull Request die Seite in `texte/anleitung/` an
   (Liste in `texte/anleitung/liste.txt`, Format wie im Wiki). Nach Version 1.0 bekommt `texte/entwicklung.txt` zusätzlich
   je Version eine kurze Zeile im Abschnitt „Neue Versionen“ (neueste oben). Dateien in `texte/` sind öffentlich abrufbar: nichts Internes hineinschreiben.
8. Prüfe deine Arbeit (1.6), dann öffne den Pull Request mit dem Text aus 1.7.

### 1.4 Harte Regeln

- **Version:** Bei jeder Änderung `VERSION` in `js/config.js` UND in `sw.js` gemeinsam hochzählen.
  Beide müssen am Ende exakt gleich sein. Seit 1.0.0: Schritte und Nachbesserungen zählen den letzten Teil hoch (1.0.0 → 1.0.1),
  eine neue Etappe den mittleren (1.0.4 → 1.1.0). Die erste Zahl ändert sich nur, wenn die Person es sagt. Im Zweifel: letzten Teil hochzählen.
  Jede Nachbesserung zählt die Version hoch, auch in einem noch offenen Pull Request.
- **`js/config.js`:** Dort steht die echte `API_URL`. Die Datei nie ersetzen und nie neu schreiben.
  Ändere nur die Zeile mit `VERSION` und, falls im Plan verlangt, den Block `features`.
- **Neue Dateien** (JS, CSS, Bilder), die zur App-Hülle gehören, trägst du in `sw.js` in die Liste `HUELLE` ein.
  Gelöschte Dateien trägst du dort wieder aus. Prüfe am Ende, dass jede Datei in `HUELLE` existiert.
- **Keine Geheimnisse im Repo:** keine PINs, keine Hashes, kein Token-Geheimnis, keine Sheet-Zugangsdaten.
- **Texte aus Daten nur mit `textContent`** (oder dem `el()`-Helfer mit `text:`) anzeigen. Nie `innerHTML` mit Daten.
- **Links aus Daten** (zum Beispiel Canva-Link) nur öffnen, wenn sie mit `https://` oder `http://` beginnen (`sichereUrl`).
- **CSS:** Alle Regeln stehen in `css/components.css` (dazu `css/base.css` für Variablen und `css/layout.css` für das Gerüst).
  **Seit 0.34.12:** `components.css` hat 14 Abschnitte in der Reihenfolge der Reiter: 1 Grundbausteine, 2 Kommentare,
  3 Öffentliche Seiten, 4 Gerüst-Zusätze, 5 Start, 6 Projekte, 7 ToDos und Hüte, 8 Material, 9 Mobi, 10 Kalender, 11 Dokumentation,
  12 Team, 13 Wiki, 14 Druck. Neue Regeln kommen in den Abschnitt ihres Reiters (zu den Grundbausteinen, wenn mehrere Reiter sie brauchen).
  Regeln für eine Breite stehen im Block am Ende des Abschnitts (höchstens ein Block je Bedingung). Überschriften und Kommentare sagen,
  *was* eine Regel tut, nicht seit welcher Version (das steht in der Geschichte). Gibt es für denselben Selektor unter derselben Bedingung
  schon eine Regel, änderst du die vorhandene, statt eine zweite anzulegen; vor jedem Pull Request auf doppelte Selektoren prüfen.
  Bevor du Regeln zusammenlegst oder verschiebst: Bildschirmfotos und berechnete Stile vorher und nachher vergleichen, denn bei gleich
  starken Selektoren entscheidet die Reihenfolge, welche Angabe gilt (Beispiel: die Link-Farbe `a, .wiki-text a, …` steht im Abschnitt Wiki,
  weil sie nach `.oeff-links a` und vor `.neu-titel a` kommen muss). Den Abschnitt musst du der Person nicht eigens nennen; sie fragt, wenn sie es wissen will.
- **Farben:** nur über die Variablen in `css/base.css`; jede neue Farbe braucht auch einen dunklen Wert (Dunkelmodus, Block `:root.dunkel` in `css/base.css`).
- **Kein Build, keine Pakete, kein Framework.** Reines HTML, CSS und JavaScript mit ES-Modulen. Relative Pfade.
  Keine externen Skripte oder Schriften laden.
- **Hash-Routing:** `#/g/<kurzname>/<reiter>`. Unbekannte Adressen (`#/irgendwas`, `#/info/xyz`, `#/g/<unbekannt>`) zeigen „Seite nicht gefunden“
  (`js/views/nicht-gefunden.js`). Ein unbekannter Reiter einer bekannten Gruppe öffnet weiter Start (Reiter kann ausgeblendet sein).
  Ohne Gruppenliste (offline) führt eine unbekannte Gruppe wie bisher zur Gruppenwahl.
- **Keine Offline-Schreibzugriffe.** Schreiben geht nur mit Verbindung.
- Tippflächen am Handy mindestens 44 px hoch. Am Handy gibt es Karten statt Tabellen.
- Der Dateiname einer Ansicht ist `js/views/<name>.js` mit `render(container, ctx)`.
  Reiter und Schalter stehen in `js/config.js` (`features`) und `js/ui/nav.js`.

### 1.5 Google-Skript (`apps-script/*.gs`)

Du kannst das Skript nicht ausführen und das Sheet nicht ändern. Das macht die Person von Hand. Darum gilt:

- Ändere `.gs`-Dateien im Repo nur, wenn der Schritt es verlangt.
- Das Skript prüft Spaltenköpfe streng. Neue Spalten im Sheet müssen **vor** dem Skript da sein.
- Beim Schreiben ins Sheet werden Werte, die mit `=`, `+`, `-` oder `@` beginnen, mit führendem Hochkomma geschützt.
  Jeder Schreibzugriff läuft mit `LockService`. Es werden nur geänderte Felder geschrieben.
- **Wenn sich eine `.gs`-Datei oder das Sheet ändert, schreibst du in den Pull-Request-Text einen Abschnitt
  „Von Hand zu erledigen“** mit genau diesen Punkten, in dieser Reihenfolge:
  1. Welche Spalten oder Tabs im Sheet neu angelegt werden (Namen zum Abtippen, Zeile 1, in welcher Reihenfolge).
  2. Welche `.gs`-Dateien sich geändert haben. Die Person kopiert dann die **ganze Datei** aus dem Repo in den
     Apps-Script-Editor (Datei im Repo öffnen → „Raw“ → alles kopieren → im Editor ersetzen).
  3. Welche Funktion im Editor einmal ausgeführt wird (zum Beispiel `formatieren`) und was im Protokoll stehen soll.
  4. Danach: Bereitstellen → Bereitstellungen verwalten → Stift → „Neue Version“ → Bereitstellen.
- Gibt es keine Änderung an Sheet oder Skript, schreibe ausdrücklich: „Sheet und Skript bleiben unverändert.“
- Neue Sheet-Spalte oder neuer Tab: erst im Sheet ergänzen (Kopfzeile von Hand tippen, ohne unsichtbare Zeichen; einen neuen Tab legt seit 1.3.2 `fehlendeTabsAnlegen` an, nachdem `Schema.gs` und `Werkzeuge.gs` im Editor ersetzt sind),
  dann `Schema.gs` (Editor und GitHub), dann `formatieren()` (nur bei neuen Text-Spalten nötig), dann neu bereitstellen.
- Erfahrung: Kennt die App eine neue Aktion nicht („Bitte neu anmelden“, „Unbekannte Aktion“), ist meist eine alte Fassung von
  `Code.gs` bereitgestellt. Dann `Code.gs` ersetzen und eine neue Version bereitstellen.

### 1.6 Prüfen vor dem Pull Request

Du hast keinen Browser auf dem Gerät der Person. Prüfe darum, was du kannst, und sage, was du nicht prüfen konntest.

1. Syntax: Für jede geänderte oder neue `.js`-Datei eine temporäre Kopie mit Endung `.mjs` anlegen und
   `node --check <datei>.mjs` ausführen. Die Kopien nicht einchecken.
2. Importe: Jeder `import`-Pfad in geänderten Dateien zeigt auf eine vorhandene Datei, und jeder importierte Name wird
   in dieser Datei auch exportiert.
3. `sw.js`: Jede Datei in `HUELLE` existiert. Jede neue JS- oder CSS-Datei steht in `HUELLE`.
4. Version: `js/config.js` und `sw.js` haben dieselbe VERSION.
5. Keine Reste: Suche nach `innerHTML`, `console.log`, `debugger`, `TODO` in deinen Änderungen.
6. Diese Datei ist aktualisiert.
7. Bei sichtbaren Änderungen: im Testbrowser alle betroffenen Reiter bei Handy- (390 px) und PC-Breite (1280 px), hell und dunkel.

### 1.7 Pull-Request-Text (immer so aufbauen)

```
## Schritt <Nummer>: <Titel>
Version: <alt> → <neu>

### Was ist neu
- (einfache Sätze)

### Geänderte Dateien
- Pfad: kurz, was sich ändert

### Sheet und Skript
Sheet und Skript bleiben unverändert.   (oder: Abschnitt „Von Hand zu erledigen“, siehe 1.5)

### Prüfen (Liste für die Person, am Handy und am PC)
1. ...

### Nicht geprüft / unsicher
- (ehrlich auflisten)

### Rückfragen
1. ...
```

Hinweis für die Person in jeder Prüfliste: Nach dem Merge die Action grün abwarten, die Seite neu laden, bei „Neue Version da“ auf „Jetzt neu laden“ tippen
(ab 0.34.4; vorher zweimal neu laden), unter „Info“ die Version prüfen.

### 1.8 Was du nicht tust

- Nicht auf `main` pushen, keinen Pull Request selbst mergen.
- Keine Dateien löschen, die der Plan nicht ausdrücklich nennt.
- Keine Daten, PINs oder Geheimnisse erfinden, abfragen oder einchecken.
- Keine neuen Bibliotheken, keinen Build, keine Tracker, keine Cookies.
- Keine Funktionen bauen, die nicht im Plan stehen. Ideen schreibst du unter „Rückfragen“.
- Keine echten Personennamen oder Fotos mit Personen in Beispieldaten.

### 1.9 Prüfungen (aus Etappe 12)

- **Erst Bericht, dann bauen.** Eine Prüfung (Sicherheit, Geschwindigkeit, Ungenutztes, Barrierefreiheit, CSS) ändert die App nicht.
  Der Bericht kommt als Datei in die Projektdateien im Chat (`pruefung/<thema>-bericht.md`), nie ins Repo. Je Fund: Ort, wie schlimm,
  wer betroffen ist, Vorschlag, Aufwand. Die Person gibt frei, was gebaut wird. Sicherheitsfunde stehen nur im Bericht, bis sie behoben sind.
- **Maßstäbe:** Barrierefreiheit nach WCAG 2.2, Stufe AA. Aussehen bleibt gleich, außer die Person will es anders; bei CSS entscheidet
  ein Vergleich von Bildschirmfotos und berechneten Stilen vorher und nachher. Die Content-Security-Policy darf keine Funktion blockieren.
- **Tests gegen das echte Skript** nur nach Absprache: wenige Anfragen (Tageskontingente von Google), nie nach PINs fragen, nichts löschen
  oder überschreiben, was nicht vom Test stammt. Testeinträge löscht die Person danach.
- **Prüfwerkzeuge** (Testbrowser, Messungen, Prüfung der Barrierefreiheit) laufen nur in der Testumgebung des Agenten, nicht im Repo.
- **Nicht vom Agenten prüfbar:** echte Ladezeiten am Handy, Freigaben in Google und GitHub, Bildschirmleser auf echten Geräten,
  Icon und Ladebildschirm auf dem echten Startbildschirm. Das prüft die Person.

---

## 2. Aufbau

### 2.1 Oberfläche

- Statische PWA auf GitHub Pages. Repo-Bereiche: `index.html`, `manifest.webmanifest`, `sw.js`, `docs/`, `icons/`,
  `css/` (base, layout, components), `apps-script/` (Kopie des Google-Skripts),
  `js/` (app, config, api, store, cache, schema, vorlagen, kanaele, wiki-format, gruppeninfo, darstellung-start, ui/, views/),
  `texte/` (feste Texte im Wiki-Format, öffentlich abrufbar).
- **PC (ab 960 px):** Seitenleiste links, Inhalt in der Mitte, Details rechts. Seitenleiste unten: der eigene Name (Popup mit „Name ändern“, „Abmelden“,
  Schalter Hell/Dunkel, seit 1.5.9), Links Impressum, Info, Datenschutz, Wiki. Seit 0.34.7 ohne Grenze der Breite: Die App füllt den Bildschirm.
  Ist die Seitenleiste zu niedrig, rutschen die unteren Reiter in „Mehr ▾“ zum Aufklappen (`js/ui/nav.js`, `mehrAmPc`, neu verteilt bei jeder Größenänderung).
  Kacheln werden auf breiten Bildschirmen breiter, nicht mehr Spalten (Team-Karten höchstens 4, Mobi-Kanban-Spalten wachsen mit).
  Lesetexte und Formulare bleiben schmal und mittig: Wiki-Seite 800 px, Formulare Protokoll und Wiki 1100 px, Berg im Team 1100 px.
  **Handy (bis 959 px):** untere Leiste (Start, Projekte, ToDos, Mobi, Mehr), Details als Vollbild.
  „Mehr“ öffnet seit 1.5.9 ein Popup mit den übrigen Reitern (`popupAn` in `js/ui/nav.js`). „Einstellungen“ darin führt zur Seite `…/mehr` (Name, Darstellung, Abmelden).
  Wischen (seit 1.5.10, `js/ui/wischen.js`) wechselt den Reiter: untere Leiste, übrige Reiter, zuletzt „Mehr“. Flächen, die seitwärts scrollen oder `touch-action: none` haben, sind von selbst ausgenommen.
- **Reiter:** Start, Projekte, ToDos, Mobi, Material, Kalender, Dokumentation (Kennung `protokoll`), Team, Wiki, Cloud
  (am Handy alle ab Material unter „Mehr“). Cloud erscheint nur, wenn die Gruppe einen Cloud-Link hat (`js/gruppeninfo.js`).
- **Öffentlich ohne Login:** `#/info/<seite>` (Impressum, Info, Datenschutz; Texte in `texte/<seite>.txt`), `#/termine`, `#/wiki`,
  `#/neue-gruppe` (seit 1.1.1: Antrag einer neuen Gruppe, `js/views/neue-gruppe.js`, Kachel „+ Eigene Gruppe eröffnen“ auf der Startseite).
- Meldungen (toast) mittig. Fenster über `js/ui/fenster.js` (`zeigeFenster(titel, inhalt, beiZu, { aussenKlick })`, mit ✕ oben rechts).
  ToDos und Material nutzen den Detailbereich rechts (mit „← Zurück“).
- Grün als Grundfarbe, Gruppenfarbe aus dem Sheet (CSS-Variable). Ein gemeinsames App-Icon. Dunkelmodus je Gerät.

### 2.2 Schnittstelle und Zugang

- Google Apps Script als Web-App (Ausführen als Besitzer, Zugriff: Jeder), an das Google Sheet gebunden. Aufruf per POST mit JSON als
  `text/plain`. Das Feld für die Aktion heißt `aktion`. Antwort: `{ok, data, error, code}`.
- Aktionen mit Login: `login`, `list` (mit `seit`), `listMehrere`, `create`, `update`, `delete` (weich), `batchCreate`,
  `uploadImage`, `buchen`, `projektLoeschen`, `protokollSpeichern`, `protokollInsDokument`, `protokollInfo`, `gruppeInfo`, `kontoAktualisieren`.
  Ohne Login: `gruppen` (seit 1.1.0 alphabetisch nach Name), `termine` (auch als GET, mit `format=ics`), `wiki` (nur öffentliche Daten, keine Namen), `signal`
  (Rechenaufgabe, danach der Signal-Link aus der Skripteigenschaft `SIGNAL_LINK`), `gruppeBeantragen` (seit 1.1.0, `Antrag.gs`: Rechenaufgabe, dann Antrag in `Antraege`).
- **Zugang:** Ein PIN pro Gruppe (neue seit 1.4.1 mindestens 12 Zeichen, „neu“ im Fenster = das Skript erzeugt einen), kein Admin-PIN, keine Einzelkonten. Das Skript prüft den PIN
  (Prüfwert im Tab `Zugang`: seit 1.4.1 HMAC mit Salt und `PIN_GEHEIMNIS`, Vorsatz `h2:`; ältere ohne Vorsatz gelten weiter) und gibt ein signiertes Token (HMAC, 14 Tage) mit `gruppe_id`, `zugang_id` und `v` (Stand des PINs, aus Salt und Hash).
  Ein neuer PIN macht damit alle alten Anmeldungen der Gruppe ungültig.
  Geheimnis nur in den Skripteigenschaften (`TOKEN_GEHEIMNIS`). Jeder Aufruf prüft Token, Gruppe und ob der Zugang aktiv ist.
  Ein Token sieht nur Daten seiner Gruppe. Sperre pro Gruppe: 8 Fehlversuche in 15 Minuten → 15 Minuten gesperrt.
  Seit 1.4.1: Geräte mit gültigem Merkzeichen (`geraet` aus der Anmeldung, gebunden an den PIN-Stand, 180 Tage) zählen für sich und werden nicht mitgesperrt.
  Bei einer Sperre geht höchstens eine E-Mail je Gruppe und Tag an `ADMIN_EMAIL`. `gueltig_bis`: JJJJ-MM-TT oder TT.MM.JJJJ, Unlesbares gilt als abgelaufen.
- **Anzeigename:** „Wer bist du?“ wird nur im Gerät gespeichert und landet im Log. Die App schickt ihn nur beim Anmelden und bei Aufrufen mit Anmeldung mit (seit 1.4.0). Das Skript entfernt Steuerzeichen und vorne `= + - @` (höchstens 60 Zeichen).
- **Schutz vor Formeln:** Jeder Text, der ins Sheet geht, läuft durch `schuetzen` (Util.gs), auch beim Zurückschreiben ganzer Blöcke
  (`schreibeSpalten`, `teamZellenSchreiben`). Neue Schreibstellen immer mit `schuetzen`.
- **Content-Security-Policy** als `<meta>` in `index.html`: Skripte und Stile nur von der eigenen Seite, Bilder von allen `https:`-Adressen (Google leitet Drive-Vorschaubilder auf wechselnde Adressen um; nur Drive und
  `googleusercontent.com` blockierte die Fotos in 0.34.1),
  Verbindungen nur zum Skript (seit 1.3.1 auch zur Adresssuche `nominatim.openstreetmap.org`, seit 1.3.5 zum Routendienst `routing.openstreetmap.de`). Neue Adressen nach außen hier eintragen, sonst blockiert der Browser sie. Kein Inline-Skript, kein `style="…"` im HTML.
  **Link-Vorschau (seit 1.1.4):** `index.html` hat `description`, Open-Graph-Tags (`og:…`) und `twitter:card`; Bild `icons/vorschau.png` (1200 x 630).
  Bild und `og:url` brauchen die volle Adresse mit `https://`. Zieht die App um, beide Adressen anpassen. Das Bild steht nicht in `HUELLE` (die App braucht es nicht).
  `404.html` (seit 0.34.10) hat eine eigene, engere Policy und `<base href="/aktionsdeck-landau/">`: Zieht die App in einen anderen Ordner, dort anpassen.
- **Gleichzeitiges Arbeiten:** Beim Ändern schickt die App den bekannten Wert `geaendert_am` als `bekannt` mit.
  Weicht er ab, zeigt sie einen Hinweis statt zu überschreiben. Löschen ist weich (`geloescht = TRUE`). Mit `seit` kommen gelöschte Zeilen nur als `id, gruppe_id, geaendert_am, geloescht` (seit 1.4.1).
  Offene Seiten laden alle 30 bis 60 Sekunden neu. Zwischenspeicher: IndexedDB (`js/cache.js`, `ladeMitCache`).
- Fotos: Drive-Ordner je Gruppe mit Link-Freigabe, im Sheet steht nur die `foto_id`. Keine Personen auf Fotos. Seit 1.4.4 prüft `jpegSaeubern` (`Upload.gs`) den Aufbau, entfernt Exif und Kommentare; höchstens 50 Fotos je Gruppe und Tag (`fotos_<gruppe_id>`).

### 2.3 Google Sheet (Tabs)

Alle Daten-Tabs haben zusätzlich: `id, gruppe_id, erstellt_am, erstellt_von, geaendert_am, geaendert_von, geloescht`.
Die erste Zeile enthält die Spaltenköpfe (klein, ohne Umlaute). Die Schreibweise `gruppe_id` ist genau so richtig.
Alle Tabs und Spalten stehen in `apps-script/Schema.gs`. `js/schema.js` enthält nur die Formularfelder der Tabs, deren Formular
die App mit `baueFormular` baut (seit 0.34.6). Neue Spalte: Eintrag in `Schema.gs`, und in `js/schema.js`, wenn sie ins Formular gehört.

- System-Tabs: `Gruppen` (gruppe_id, name, kurzname, farbe, sortierung, aktiv, webseite, instagram, weitere_links),
  `Zugang` (zugang_id, gruppe_id, pin_salt, pin_hash, aktiv, gueltig_bis),
  `Log` (zeit, gruppe_id, aktion, tabelle, datensatz_id, anzeigename),
  `Antraege` (antrag_id, erstellt_am, status, name, kurzname, farbe, webseite, instagram, erledigt_am, gruppe_id, beschreibung; seit 1.1.0, über `list` nicht lesbar).
  Die Spalte `Gruppen.sortierung` wird seit 1.1.0 nicht mehr gebraucht (Startseite alphabetisch).
- Daten-Tabs (Spalten siehe `Schema.gs`): Personen, Material, Ausleihe, ToDos, Projekte, Meilensteine, Projekt_Material, Finanzen,
  Protokolle, Reden, TOPs, Kommentare, Learnings, Umfragen, Umfrage_Antworten, Mitteilungen, Ideen,
  Veranstaltungen, Termin_Vorlagen, Mobi_Plan, Gruppen_Rollen, Kapazitaet, Wiki, Karte_Orte (seit 1.3.1), Karte_Runden (seit 1.3.4).
- Seit 0.34.6 nicht mehr im Skript (waren ungenutzt): Tabs `Posts`, `Projekt_Team`, `Vorlagen_ToDo`, `Einstellungen`, Spalten
  `ToDos.post_id` und `Projekte.kanaele`. Die Person löscht sie im Sheet (siehe 3.2). Das Skript braucht sie nicht, auch solange sie noch da sind.
- Höchstlänge für Textfelder 5000 Zeichen, Ausnahmen 20 000 (`MAX_TEXT`, `MAX_TEXT_AUSNAHMEN` in `Schema.gs`).
  `NIE_LOESCHEN`: fertige Protokolle und Reden nur mit `vonHand: true`.

---

## 3. Aktueller Stand und Offen

### 3.1 Stand

- Etappen 0 bis 11 sind fertig und von der Person geprüft (bis 0.33.15, 28.10.2026). Kurzfassung in Abschnitt 8,
  ausführlich für alle Leser in `texte/entwicklung.txt` (Wiki → Entwicklung App).
- Etappe 12 „Prüfung und Qualität“ ist fertig (0.33.16 bis 1.0.0, 28. und 29.10.2026). **Version 1.0.0** ist die erste fertige Version.
- Etappe 13 „Gruppen eröffnen sich selbst“ ist fertig (1.1.0 bis 1.1.2, 01.11.2026): Antrag auf der Startseite, Freischalten im Sheet-Menü, Hinweis für Admins. Die Person prüft noch 13.3 im echten Sheet.
- Etappe 14 „Zeitplan pro Projekt“ ist fertig (1.2.0 bis 1.2.2, 06. und 07.11.2026): Teil „Zeitplan“ im Projekt, Bearbeiten und Abhaken daraus, Drucken quer. Sheet unverändert. Die Person prüft noch 14.3.
- Etappe 15 „Bollerwagen“ ist fertig (1.6.0 bis 1.6.3): 15.0 (1.6.0) geteiltes Material für alle Gruppen, neue Spalte `Material.geteilt`.
  Berichte zu Sicherheit, Geschwindigkeit, Ungenutztem, Barrierefreiheit und CSS liegen nur in den Projektdateien im Chat (`pruefung/`), nicht im Repo.
- Etappe 16 „Mobi mit Unterreitern und Karte für Plakate und Flyer“ ist fertig (1.3.0 bis 1.3.7, 20. bis 24.12.2026). `Schema.gs` und `Werkzeuge.gs` mit
  `Karte_Orte` und `Karte_Runden` hat die Person eingespielt. Für FFF stehen 42 Orte im Sheet (2 davon pausiert). Auf einem echten Handy prüft die Person.
- Etappe 17 „Sicherheit und Datenschutz“ ist fertig (1.4.0 bis 1.4.4, 24.12.2026). Alle Handgriffe an Skript und Sheet hat die Person erledigt (gemeldet 25.12.2026). 17.1 (1.4.0): genauere Texte zu Umfragen und Datenschutz, Speichern nach dem Abmelden verhindert,
  Anzeigename nur noch bei Aufrufen mit Anmeldung. Sheet und Skript unverändert.
  17.2 (1.4.1): Anmeldung und Speichern im Skript. Die Person spielt das Skript ein und setzt danach neue PINs für alle Gruppen.
  17.3 (1.4.2): anonyme Umfragen (`Umfragen.gs`), Regeln für Umfragen und fertige Protokolle auch im Skript.
  17.4 (1.4.3): monatliches Aufräumen, Namen in Ausleihe und an Kommentaren, Fotos ohne Eintrag, „Person entfernen“.
  17.5 (1.4.4): Prüfung der Fotos im Skript, Rechenaufgaben gelten nur einmal.
- Etappe 18 „Optimierung des Layouts“ ist fertig (1.5.0 bis 1.5.11, 25.12.2026). Sheet und Skript unverändert. Rückmeldung der Person nach 18.9: „läuft erstmal alles“ (25.12.2026). 18.1 (1.5.1): ToDos mit Schnellfiltern und Trichter. 18.2 (1.5.2): Mobi mit „+ Neu“, Trichter und Stift. 18.3 (1.5.3): Projekte mit drei Unterreitern. 18.4 (1.5.4): Material mit Trichter. 18.5 (1.5.5): Kalender mit zwei Unterreitern und Trichter. 18.5b (1.5.6): Karte in Mobi mit Umschalter „Orte | Route“. 18.6 (1.5.7): Start mit Symbolen statt Knöpfen. 18.7 (1.5.8): Dokumentation, Team und Wiki mit „+ Neu“ und Trichter. 18.8 (1.5.9): Popup über „Mehr“, kürzerer Fuß der Seitenleiste. 18.9 (1.5.10): Wischen zwischen den Reitern.
- Skript: Stand aus 12.8 ist bereitgestellt (`testenRechte` ok). `Werkzeuge.gs` (12.5, 12.14) braucht keine Bereitstellung.
  Skripteigenschaften `CLOUD_LINK_g1` und `SIGNAL_LINK` sind gesetzt, Zeitauslöser `kontoAbrufen` (Montag früh) läuft.
- GitHub: Die Action „Deploy Jekyll …“ läuft grün (zuletzt geprüft 29.10.2026 nach #88).
- Kalender-Abo in Google Kalender klappt. Apple Kalender kann die Person nicht testen; sie meldet sich, falls Probleme auftreten.

### 3.2 Offen

- **Für die Person:** Datenschutztext von jemandem prüfen lassen, der sich auskennt. Testdaten im Sheet löschen, falls noch welche da sind
  (`testdatenListe` in `apps-script/Aufraeumen.gs` zeigt sie mit Zeilennummern, auch Testeinträge aus der Sicherheitsprüfung 12.3).
- **Möglich nach 1.0 (aus 12.10, B19):** Schriftgrößen in `rem` statt `px`, damit auch die Einstellung „Schriftgröße“ im PC-Browser wirkt
  (Zoom geht schon). Viel Arbeit, nur mit Bildschirmfoto-Vergleich.
- **Bewusst nicht geändert (12.10, Wunsch der Person):** Farben mit zu wenig Kontrast (B9 bis B13 im Bericht: Orange „heute“, Uhrzeit in
  farbigen Wochen-Terminen, TOP-Überschriften im dunklen Protokoll, Zeitstrahl-Beschriftung, Tage anderer Monate). Nur ändern, wenn die Person es will.
- **Möglich nach 1.0 (aus 12.7, D4):** Ähnlicher, aber nicht gleicher Code: `ideen.js` und `projekt-learnings.js` und das Muster „Liste mit
  Formular, Speichern, Löschen, Meldung bei Konflikt“ (auch `start-brett.js`, `start-umfragen.js`, `mobi-eintrag.js`) könnten einen
  gemeinsamen Baustein bekommen. Dazu kleine ähnliche Helfer (`zahl`, `euro`, `kopieren` u. a.). Nur mit Bildschirmfoto-Vergleich.
- **Bewusst offen aus 12.3:** Der Service Worker gilt nur für den App-Ordner; die Hauptseite auf derselben Adresse lädt nur OpenCollective-Daten (nach 1.0 ansehen).
- Der alte Signal-Link steht noch in der Geschichte des Repos (0.33.11). Der aktuelle Link steht nur in der Skripteigenschaft.
- Wenn `formatieren` wieder mit „Ein unbekannter Fehler ist aufgetreten“ abbricht: Pull Request #52 (nicht übernommen) enthält einen fertigen Notweg.

---

## 4. Festlegungen je Bereich

Diese Regeln gelten. Wer etwas daran ändert, ändert es hier mit.

### 4.1 Start (Etappe 5, 11)

- Kopf: „Hallo Name“ mit „Archiv“, „+ Neu“ (Umfrage oder Mitteilung, seit 1.5.7) und Glocke „Was ist neu?“ (`js/ui/neu-seit.js`, letzter Besuch je Gerät und Gruppe).
  Quellen: Umfragen, Mitteilungen, Veranstaltungen, Kommentare (auch zu Mobi, Reden, Wiki), Projekte mit Meilensteinen und ToDos, ToDos ohne Projekt,
  Mobi-Beiträge, Protokolle und Reden, neue Team-Mitglieder. Eigene Änderungen stehen nicht drin.
- **„Für dich (n)“** ganz oben (`js/views/erinnerungen-rechnen.js`), gelb mit orangem Rand, nur wenn es etwas gibt: laufende Umfrage ohne eigene Stimme,
  selbst mitgenommenes Material eines Projekts, dessen Aktion vorbei ist, fehlende oder abgelaufene Kapazität (✕ blendet 7 Tage aus). Zahl am App-Symbol
  (`navigator.setAppBadge`), nur auf dem Start neu berechnet, beim Abmelden gelöscht.
- Umfragen (`js/views/start-umfragen.js`): Kachel zeigt nur laufende. Beendet wird **nur von Hand** (Spalte `beendet`). Frist sperrt nur in der App.
  Standard ist anonym (seit 1.4.2, `Umfragen.gs`): je Person eine Zeile ohne Auswahl, je Umfrage eine Zeile `summe:3|0|5` (person leer). Eine anonyme Stimme lässt sich nicht ändern.
  Die App sagt nur „Anonym“, wenn das Skript die Zeile mit `summe` schickt (sonst ist es noch das alte Skript). Nach der ersten Stimme sind Antworten und „namentlich“ fest. Eine Stimme je Anzeigename.
- Schwarzes Brett (`js/views/start-brett.js`): Kachel zeigt nur angeheftete Mitteilungen, neue sind angeheftet, übrige im Archiv. Stift öffnet das Fenster, dort auch lösen („Angeheftet“).
- „Archiv“: beendete Umfragen und gelöste Mitteilungen. Am Handy stehen die Knöpfe des Kopfs in einer Zeile unter dem Namen.
- Symbole in Kacheln (`.symbol-knopf`, Bilder in `js/ui/filter.js`): Pfeil = zum Reiter, Doppelwinkel = alle Projekte auf- oder zuklappen.
- Pinnwand (Kommentare mit `bezug_art pinnwand`), unter den Kacheln Projekte und ToDos (rechte Spalte ToDos und TOPs).
  „Als Mitteilung anheften“ (Nadel). Aussehen über `kompakt` in `baueKommentare`. Kommentare mit Farbe sind angeheftete Veranstaltungen.
- Kacheln: Projekte (ohne Status Planung), ToDos (nur allgemeine, ohne `projekt_id` und `post_id`), TOPs mit „+ Protokoll“.
- Kommentare überall über `baueKommentare` (`js/ui/kommentare.js`), Marke „💬 n“.
- Aktionsideen (`js/views/ideen.js`): Unterreiter im Reiter Projekte (`#/g/<kurz>/projekte/ideen`), „Als Projekt starten“ öffnet „Neues Projekt“ vorausgefüllt; die Idee bleibt.
- Vorschlagslisten (datalist in `form.js`): höchstens 30 Einträge, je höchstens 40 Zeichen.

### 4.2 Projekte (Etappe 4, 11)

- **Unterreiter (seit 1.5.3, `js/ui/unterreiter.js`, auch in Mobi):** Projekte, Aktionsideen (`projekte/ideen`), Learnings (`projekte/learnings`). „+ Neu“ legt je nach Unterreiter an.
  Archiv und Suche nur bei Projekte. Im Projekt: „Abschließen“ und Stift (Bearbeiten, darin „Löschen“).
- Status `planung|aktiv|erledigt|archiviert`. Erledigt = Archiv (Filter Archiv). „In Planung“ als Aufklapper unten, nie im Kalender.
- **Zeitplan** (seit 1.2.0, `js/views/projekt-zeitplan.js`): erster Teil im Block, Gantt-Diagramm nur zur Anzeige. Zeilen Projekt (Start bis Aktion, sonst erstes bis
  letztes Datum), je Meilenstein Balken und Raute, ToDos je Meilenstein zum Aufklappen, „Ohne Meilenstein“, Sammelzeile Mobi (ohne „Idee“).
  Anfang eines Meilensteins berechnet (`zeitplanDaten`): erstes fälliges ToDo, sonst Meilenstein davor, sonst Projektstart (keine Spalte `start_datum`, Entscheidung 07.11.2026).
  Antippen zeigt ein Info-Fenster; seit 1.2.1 mit „Bearbeiten“ und „✓ Erledigt“ (Meilenstein nur ohne ToDos). Formulare und Speichern liefert `projekt-todos.js` über `opt.aktionen`.
  Kein gemeinsamer Zeitplan aller Projekte (Entscheidung 07.11.2026).
- Teile im Block: Zeitplan, ToDos (mit Meilensteinen und „Freie Hüte“), Material, Finanzen, Learnings, Reden, Team, Mobi. Sprung per `#/g/<kurz>/projekte/<id>`.
- Abschließen gesperrt, wenn festes Material draußen ist. Warnung bei offenen ToDos und nicht beschafftem Material.
- `projektLoeschen` (Skript) prüft zuerst Material draußen (Code `draussen`), löscht weich alle abhängigen Tabs; Learnings und Protokolle bleiben.
- **Standard-ToDos** beim Anlegen (Anhang A, `js/vorlagen.js` `STANDARD_TODOS`), Fälligkeit vom Aktionsdatum.
  Meilenstein-Vorlagen fest in `js/vorlagen.js` (Genehmigung und Anmeldung, Material und Aufbau, Nachbereitung).
- Finanzen: Geld läuft über OpenCollective, kein Beleg-Upload. **Kontostand** oben im Teil Finanzen nur für Gruppen mit Konto (FFF),
  „Jetzt abrufen“ höchstens einmal pro Stunde ein echter Abruf.
- **Jahresübersicht** (`js/views/uebersicht.js`, `uebersicht-rechnen.js`) im Archiv, Adresse `#/g/<kurz>/projekte/uebersicht`.
- **Drucken** (`js/ui/druck.js`): Packliste im Teil Material, ToDos je Meilenstein, Zeitplan (seit 1.2.2: `inhalt` = fertiges Element, `quer` = Querformat über `@page quer`,
  alle Meilensteine aufgeklappt, Farben mit `print-color-adjust`). CSS im Abschnitt 14 mit `@media print`.
- Hüte: offenes ToDo ohne Verantwortliche (`js/views/todos-hut.js`).

### 4.3 ToDos (Etappe 3)

- `text` = Titel, `details` = weitere Informationen. Offene oben, „Erledigt, letzte 2 Wochen“, Archiv (erledigt_am, sonst geaendert_am, 14 Tage).
- **Filter (seit 1.5.0):** Schnellfilter mit Zahl „Überfällig“, „Heute“ (höchstens einer davon) und „Für mich“; Knöpfe ohne Treffer fallen weg, „Für mich“ bleibt.
  Suche mit Trichter für Verantwortlich, Termine (diese Woche, ohne Datum) und Priorität, am Handy und am PC. „Archiv“ steht neben „+ Neu“ (Wunsch der Person). Keine Spalte „Status“.
  Der rote Kasten „Freie Hüte (n)“ zeigt ToDos ohne Verantwortliche, Filter gelten dort nicht.
- Überfällig rot, heute orange. Abhaken ohne Konfliktprüfung, Bearbeiten mit.
- Sammel-ToDos „📣 Kanalgruppe“ aus Mobi-Beiträgen (berechnet, nicht gespeichert, `js/views/mobi-todo.js`).

### 4.4 Material und Ausleihe (Etappe 2)

- Festes Material: `anzahl` = Bestand, ausgeliehen = mitgenommen − zurueck − defekt. Verbrauchsmaterial: `anzahl` = Vorrat.
  Verfügbar = anzahl − Summe mitgenommen + Summe zurueck.
- `buchen`: `{ art, person, datum, projekt_id, notiz, positionen:[{material_id, anzahl, defekt, projekt_id}] }`, höchstens 100.
  Fehlercodes: ungueltig, zuwenig, nicht_gefunden, beschaeftigt. Ausleihe wird nur angehängt, nur über `buchen`.
- Filter: Suche, dahinter der Trichter (seit 1.5.4) mit Kategorie, Ort und Status (ohne Wahl: nur aktives Material; beim Zurückgeben gilt der Status nicht). Darüber eine Reihe
  Ausleihen, Zurückgeben, Vormerken. **Bollerwagen (seit 1.6.1, Etappe 15, eigene Seite seit 1.6.5):** ein Knopf „Bollerwagen“ mit Holzwagen-Bild über die ganze Breite unter diesen drei Knöpfen und über der Suche, ohne Statustext. Er führt zur Seite **„Demo-Bollerwagen“** (`#/g/<gruppe>/material/bollerwagen`, `js/views/material-bollerwagen.js`), aufgebaut wie die Seite Material (Wunsch der Person, 25.12.2026): „← Zurück“ statt „+ Neu“, erste Reihe Groß, Klein, Ganz klein, zweite Reihe „Ausleihen“ (öffnet das Ausbuchen mit allen Mengen des Aufbaus, freiwillige Teile mit 0) und „Anleitung“, dann die Teile aus `texte/bollerwagen/inhalt.txt`, eingerückt unter dem Wagen. „Verfügbar“ ist grün, wenn genug für den Aufbau im Lager ist, sonst rot. Im normalen Material sind die Teile **nicht** eingerückt. Teile werden über den Namen im Material der Gruppe gefunden, der das `Hauptteil` gehört. Für zwei Boxen braucht es den Bollerwagen von Foodsharing (nicht im Material, Zeile `Wagen:` in `inhalt.txt`), den alle extra anfragen und ausleihen müssen: Das steht in Rot daneben. „Bollerwagen FFF“ ist da und steht ohne „Ihr braucht“. **Aufbau-Anleitung** (seit 1.6.2): öffentliche Seite `#/bollerwagen/<gross|klein|ganz-klein>/<schritt>` und `…/abbau/<schritt>` ohne Login (`js/views/bollerwagen-aufbau.js`), Text in `texte/bollerwagen/aufbau.txt`. Eine Kachel je Schritt: **möglichst wenig Text, lieber mehr Schritte mit eigenem Bild** (Wunsch der Person, 25.12.2026), Steckplan oder Kontrollbild (`js/views/bollerwagen-zeichnung.js`), echte Fotos darunter. Reihenfolge nach der Schrittliste der Person (25.12.2026): leerer Wagen, beladen (Box, Akku, Box), Klemmen am Konverter, Konverter auf den Akku, erst Plus (rot), dann Minus (blau) am Akku, Strom, Ton, einschalten, einstellen, testen. Der Link oben rechts springt zum Abbau und zurück. **Öffentliche Wiki-Seite** (seit 1.6.3): `texte/anleitung/bollerwagen.txt` mit den Marken `[Bollerwagen-Inhalt]` (Tabelle aus `inhalt.txt`) und `[Bollerwagen-Aufbau]` (Knopf), `js/views/bollerwagen-wiki.js`, nur für feste Texte. Anfragen über den Signal-Knopf. Der Lagerort steht nur im Sheet (Spalte `ort`), nicht auf der öffentlichen Seite. **Liste nach Kategorie** (seit 1.6.1, Wunsch der Person 25.12.2026): Zwischenüberschrift je Kategorie mit Anzahl (`zeigeListe(…, gruppe)` in `js/ui/table.js`), „Ohne Kategorie“ zuletzt; die Spalte Kategorie ist dafür der Unterkategorie gewichen. Kategorie und Ort bieten alle Werte an, die im Material der Gruppe stehen.
- **Geteiltes Material** (seit 1.6.0, Etappe 15): `Material.geteilt = TRUE` (Haken „Für alle Gruppen“ im Formular, ohne Wert aus) zeigt das Material in allen Gruppen
  mit „von <Gruppe>“. Lesen nur mit `listMehrere` und `mitGeteilt: true` (`geteiltFremd` in `Daten.gs`): andere Gruppen bekommen nur geteiltes Material und dessen Ausleihen.
  `buchen` nimmt eigenes oder geteiltes Material (`bMaterialFinden`); der Bestand zählt die Ausleihen **aller** Gruppen, zurückgeben nur, was die eigene Gruppe hat.
  Ändern und Löschen nur die Besitzer-Gruppe. In der App: Zeilen anderer Gruppen haben `_fremd` (`fremdMarkieren`), `ausgeliehenProjekt` zählt nur eigene,
  `mitVerfuegbar(m, alle, eigen)` setzt `_eigenDraussen`; Details zeigen „Gerade bei“ (`beiWem`). Start (Für dich) und Jahresübersicht zählen nur eigene Ausleihen.
- Vormerken: Zeile in Projekt_Material, senkt die Verfügbarkeit nie. „Auch vorgemerkt für …“ nennt nur aktive Projekte.
- Foto-Upload: Browser verkleinert auf 1000 px, Skript prüft JPEG, speichert in `FOTO_ORDNER_<gruppe_id>`.

### 4.5 Kalender und Veranstaltungen (Etappe 6)

- Termine werden berechnet (`js/views/kalender-rechnen.js`): Veranstaltungen, öffentliche Termine anderer Gruppen, Projekt-Aktion, Deadline,
  Projektbalken, Meilensteine, ToDo-Fristen, Mobi-Beiträge. Nichts davon wird gespeichert.
- Unterreiter (seit 1.5.5): „Unser Kalender“ mit Umschalter Liste, Monat (Start), Woche, und „Aktionskalender“ (`…/kalender/aktionen`). Oben „Archiv“ und „+ Neu“
  (neue Veranstaltung oder aus Vorlage). Häkchen hinter dem Trichter, die Zahl zählt Abweichungen von der Vorgabe. Ansicht, Monat, Filter bleiben beim Reiterwechsel.
- Veranstaltung: intern/extern, mehrere Tage, freie Farbe. „Veröffentlichen“ nur bei extern.
- Anheften: eigene externe Veranstaltung = Mitteilung; interne oder fremde = Pinnwand-Kasten in Farbe.
- Termin-Vorlagen: Plenum FFF (Donnerstag 18:30), Plenum GP (Dienstag 19:00), beide KHG, Moltkestraße 9, Landau.
- Öffentlich (`Termine.gs`): nur extern und veröffentlicht, nur kommende, nur aktive Gruppen; keine IDs, Bearbeiter, Zeitstempel.
  Zwischenspeicher `termine_alle` (2 Minuten). Kalender-Abo (webcal, Google, Apple) mit Gruppenfilter.
  Aktionskalender und `#/termine` mit Auswahl und Sortierung **nach Veranstalter** (ohne Eintrag: die Gruppe), Gruppenwahl nur fürs Abo.
- Gruppenwahl: Seitenleiste „Öffentliche Termine“ (die nächsten 8, nach Datum).

### 4.6 Mobi (Etappe 7)

- Tab `Mobi_Plan`, Bezug Projekt oder Veranstaltung (`Mobi.gs`, `mobiKaskade`). Kanäle fest in `js/kanaele.js` (Farben, Zeichengrenzen, Gruppen
  social, digital, print, extern, sonstiges). Status-Reihenfolgen `SCHRITTE_STANDARD` und `SCHRITTE_VIDEO` (Instagram, TikTok).
- Reiter Mobi hat seit 1.3.0 drei Unterreiter (`baueUnterreiter` in `js/views/mobi.js`, Adressen `…/mobi/social`, `…/mobi/kalender`, `…/mobi/karte`;
  `…/mobi` öffnet den zuletzt gewählten, ein Sammel-ToDo immer Social Media):
  **Social Media** mit Liste (Kacheln), Kanban (eine Reihe, Seitenknöpfe), Zeitstrahl (ohne Status „Idee“);
  **Kalender** = `js/views/kalender.js` eingebettet (`ctx.mobiUnterreiter`), immer im Mobi-Modus, Überschrift „Mobi“;
  **Karte** (`js/views/mobi-karte.js`, seit 1.3.1): Orte der Gruppe im Tab `Karte_Orte` (`name, ort_art, adresse, lat, lng, material, notiz, aktiv`).
  Feste Listen (Arten, Material Plakat A1 bis A4, Flyer A5 und A6, Kreide) in `js/karte-arten.js`; `material` als Text `plakat_a3=2;flyer_a5=20`.
  Aufbau (seit 1.5.6): „+ Neu“ in der Zeile der Überschrift, Umschalter „Orte | Route“, „Mein Standort“ und „Alle Orte zeigen“ als Symbole auf der Karte (`knoepfe`).
  Unter der Karte bei „Route“: gespeicherte Runden zum Aufklappen, dann ein Kasten mit Titel, Summen und einer Reihe Knöpfe (`.knopf-reihe`, auch in Material).
  Kartenbaustein `js/ui/karte.js` ohne Bibliothek, Kacheln von `tile.openstreetmap.de` (FOSSGIS), Hinweis „© OpenStreetMap-Mitwirkende“ ist Pflicht.
  Adresssuche über `nominatim.openstreetmap.org` nur beim Knopfdruck (in `connect-src` der Content-Security-Policy). Standort bleibt im Gerät.
  **Route** (seit 1.3.3, `js/views/karte-runde.js`, Rechnen in `js/views/karte-route.js`): Material wählen (Kreide als eigene Runde), Projekt nur für die
  Überschrift, Start (Ort oder eigener Standort), Ende (offen, zurück zum Start, ein Ort), Aufteilen auf 1 bis 8 (Tortenstücke vom Start aus).
  **Echte Wege** (seit 1.3.5, `js/views/karte-wege.js`): Wahl „Unterwegs“ (zu Fuß, Rad, Luftlinie). Entfernungen (Tabelle) und Linien kommen vom OSRM-Dienst des
  FOSSGIS auf `routing.openstreetmap.de`. Regeln dort: höchstens eine Anfrage pro Sekunde, keine starke Nutzung, Hinweis auf OpenStreetMap und Link „fixthemap“.
  Alle Anfragen laufen darum nacheinander mit Pause (1,1 s). Bis 200 Punkte. Fehler im Dienst: Luftlinie. Zeit geschätzt (75 bzw. 195 m je Minute, wie der Dienst).
  In `Karte_Runden.meter` steht der Weg davor (`fuss;1830|2100`), ohne = Luftlinie. Linien werden nicht gespeichert, sondern beim Öffnen neu geholt.
  **Standard-Route** (seit 1.3.6): Beim Öffnen der Karte erscheint die Route zu Fuß durch alle aktiven Orte mit Material ab dem ersten Ort der Art „Treffpunkt“
  (`standard` in `karte-runde.js`, gemerkt in IndexedDB `<gruppe>:karte-standard`, neu gerechnet nur bei geänderten Orten). Ohne Treffpunkt: Liste aller Orte.
  Haken „Ohne Schulen“ (neben „Alle Orte“ über der Liste, rechnet gleich neu; beim Planen „Schulen auslassen“): Orte mit `ort_art` = `uni` fallen weg, auch beim eigenen Planen (`merk.ohneSchulen`, je Gerät gemerkt). Start und Ende bleiben.
  **Orte an- und abwählen** (seit 1.6.8): In einer nicht gespeicherten Route hat jeder Ort einen Haken, dazu „Alle Orte“ über der Liste („Kopieren“ nimmt die gerade angehakten Orte, auch vor „Neu berechnen“, dann ohne Strecke) und „Diesmal auslassen“ im Fenster des Orts.
  Gilt ab „Neu berechnen“, nur im Gerät (`merk.aus`, `merk.wahl`) bis zum Speichern als Runde oder Neuladen. Start und Ende haben keinen Haken. In gespeicherten Runden heißt der Haken weiter „erledigt“.
  Die Reihenfolge rechnet das Gerät (nächster Ort, dann 2-opt und Or-opt, 30 Versuche mit festen Zufallszahlen: gleiche Orte = gleiche Route).
  Nur aktive Orte, die gewähltes Material nehmen. Start- oder End-Ort mit Material zählt einmal (im Teil A). Ungespeichert liegt die Route nur im Gerät (`merk.ergebnis`).
  **Runden** (seit 1.3.4, `js/views/karte-haken.js`): „Runde speichern“ legt eine Zeile im Tab `Karte_Runden` an
  (`projekt_id, titel, material, start, ende, teile, meter, abgehakt`; `teile` = „id,id|id,id“, `abgehakt` = „id,id“). Alle in der Gruppe sehen sie und haken ab.
  Offene Haken liegen im Gerät (`merk.haken`, IndexedDB `<gruppe>:karte-haken`) bis „Speichern“. Bei einem Konflikt kommen sie zum neuen Stand dazu.
  Der eigene Standort als Start wird nie gespeichert (nur das Wort `standort`). Fehlt der Tab noch, lädt die Karte ohne Runden.
  **Entschieden (Etappe 16):** Jede Gruppe sieht nur ihre eigene Karte. Keine Gebiete für Flyer in Briefkästen, nur einzelne Orte. Kreide ist eine eigene Runde.
  Meist zu Fuß, Start meist „Uni (Drucker / Poolraum)“, Ende offen. „Flyer“ heißt DIN A5.
  Im Projekt: Balken statt Zeitstrahl.
- **Kopf von Social Media (seit 1.5.2):** nur „Archiv“ und „+ Neu“ (Fenster: Projekt oder Veranstaltung, dann „Mehrere Beiträge planen“ oder „Einzelner Beitrag“). Trichter mit Kanal, Projekt,
  Verantwortliche, Status und „Nur meine“, rechts daneben der Stift für „Mehrere bearbeiten“. Liste, Kanban, Zeitstrahl als Umschalter, am PC so breit wie ein Unterreiter. Keine Schnellfilter mit Zahl (Wunsch der Person).
- „Mehrere Beiträge planen“ (im Projekt „+ Beiträge planen“): Standard-Beiträge je Kanal (Anhang B, `STANDARD_BEITRAEGE`), Bezugsdatum = Aktionsdatum, nichts doppelt.
- Warnungen: „Projekt ohne Mobi“ (Aktion in 21 Tagen), „Beiträge ohne Datum“. Kein Drag-and-Drop.

### 4.7 Dokumentation: Protokolle, Reden, Learnings (Etappe 8)

- Reiter „Dokumentation“, Kennung `protokoll`. Oben „+ Neu“ und zwei Knöpfe (Protokolle, Reden, Aussehen `.mobi-bereich`), Reden mit Trichter (seit 1.5.8). Protokoll-Formular im Inhalt, Entwurf im Gerät und gemeinsamer Entwurf im Sheet (`entwurf`).
- Modus je Gruppe aus `protokollInfo`: Dokument (`PROTOKOLL_DOK_<gruppe_id>`), extern (`PROTOKOLL_LINK_<gruppe_id>`, nur https) oder keins.
  Einfügen im Google-Dokument unter `[[NEUE PROTOKOLLE HIER]]`. Die App liest und ändert das Dokument sonst nie.
- Markierungen im Text (☐ ToDo, 💡 Learning, 📅 Termin, 📌 Mitteilung, 📊 Umfrage, 👉 Beschluss, auch als Wort mit Doppelpunkt) legen Einträge an
  oder kommen als Vorschläge nach dem Speichern. Angelegte Einträge stehen in `Protokolle.angelegt`.
- TOP-Sammlung (Tab `TOPs`), Plenum-Gliederung, „Nächstes Plenum“ aus der Termin-Vorlage.
- Reden: Archiv mit Status (Entwurf, Probelesen, Fertig, Gehalten), Redetext in der App mit Kommentaren je Absatz (`stelle`).
- Protokolle und Reden werden nur von Hand gelöscht (`vonHand: true`). Gemeinsame Entwürfe lassen sich verwerfen.

### 4.8 Team (Etappe 9)

- Hüte = Aufgaben mit Verantwortlichen oder offen („Hut frei“). Dauerhafte Zuständigkeiten = „Gruppen-Rollen“.
- Personen (`rollen`, `notiz`, `aktiv` = dabei/Pause), Gruppen_Rollen (`gewaehlt` = höchstens eine Person), Kapazitaet 1 bis 10, höchstens 183 Tage gültig.
- `Team.gs`: `teamPruefen`, `teamKaskade`, `teamUmbenennen` (neuer Name auch in ToDos, Meilensteinen, Mobi_Plan, Umfrage_Antworten, seit 1.4.3 auch Ausleihe).
- **Löschen und Namen (seit 1.4.3):** Kommentare und Stimmen gehen mit ihrem Eintrag (`kommentareLoeschen`, `mitloeschen` in `Daten.gs`). Name in der Ausleihe wird 90 Tage nach der vollständigen Rückgabe zu „Name entfernt“,
  an Kommentaren von Ausgetragenen nach 90 Tagen zu „Inaktive Person“ (`Aufraeumen.gs`). Kommentare selbst bleiben, Protokolle werden nie geändert (Entscheidung der Person, 24.12.2026).
  „Person entfernen“ im Sheet-Menü (`Personen.gs`) ersetzt einen Namen überall außer in Protokollen und freien Texten.
- Diagramm „Berg“ (Kraft der Gruppe) mit „Fällige Hüte je Woche“. Angaben sind für die ganze Gruppe sichtbar, Zuordnung über den Anzeigenamen.
- „+ Neu“ (seit 1.5.8) trägt jemanden ein, zum Beispiel eine Person ohne Handy. Rollen-Filter hinter dem Trichter.
- Team ist freiwillig. Jede Person pflegt Kapazität, Name und Notiz ihrer eigenen Karte; Rollen dürfen alle zuweisen.

### 4.9 Wiki und öffentliche Seiten (Etappe 10)

- Reiter Wiki mit „+ Neu“ oben (nicht bei Entwicklung App) und drei Knöpfen: Skillshare (Seiten aus dem Tab `Wiki`, feste Themen in `js/views/wiki-rechnen.js`), Anleitung (feste Seiten aus
  `texte/anleitung/`, Liste in `liste.txt`, dazu „Von unserer Gruppe“), Entwicklung App (`texte/entwicklung.txt` und „Zuständig für die App“).
- Textformat (`js/wiki-format.js`): `##`, `###`, Listen, `**fett**`, Links, `[[Titel]]`, `> Hinweis`, `![Beschreibung](bild:<id>)`, Backticks.
  Bilder ab 600 px höchstens halb so breit, anklickbar.
- Öffentliches Wiki `#/wiki` ohne Namen und Kommentare. Entwicklung App und „Erste Schritte“ sind immer öffentlich.
  Zwischenspeicher im Skript 2 Minuten.
- `[Signal]` in einem festen Text wird zum Knopf „💬 Auf Signal schreiben“ mit Rechenaufgabe (`js/ui/signal.js`, Aktion `signal`).
  Nur in festen Texten, nie in Wiki-Seiten aus dem Sheet.
- Info zeigt die Gruppen mit Webseite und Instagram (Symbole) aus dem Tab Gruppen und die Version.

### 4.10 Komfort (Etappe 11)

- Reiter **Cloud** (`js/views/cloud.js`): Knopf „Cloud öffnen →“ (neuer Tab), nur mit `CLOUD_LINK_<gruppe_id>`.
- **Kontostand:** `Konto.gs`, Abruf bei `https://api.opencollective.com/graphql/v2` (nur Kontostand und Währung), Zeitauslöser montags.
  Werte in Skripteigenschaften, nicht im Sheet.
- **Dunkelmodus** je Gerät (Schlüssel `aktionsdeck_darstellung` = hell | dunkel, ohne Eintrag „wie das Gerät“). Klasse `dunkel` am `<html>`,
  gesetzt von `js/darstellung-start.js` (normales Skript im `<head>`, kein Modul). Dunkle Werte in `css/base.css` (`:root.dunkel`).
  Gedruckt wird hell. Gruppen- und Terminfarben bleiben.
- Gestrichen in Etappe 11: Mein Bereich, Push, E-Mail, Sicherungskopien, Downloads.

### 4.11 Neue Gruppen (Etappe 13)

- **Antrag** auf der Startseite: Kachel „+ Eigene Gruppe eröffnen“ → `#/neue-gruppe` (`js/views/neue-gruppe.js`). Felder: Name (2 bis 60), Abkürzung
  (`a–z0–9`, 2 bis 12, nicht wie `g4`), Farbe, freiwillig Webseite (`https://`) und Instagram, „Wer seid ihr?“ (`beschreibung`, 10 bis 500 Zeichen,
  nur für die Prüfung im Sheet, beim Freischalten geleert). Rechenaufgabe und unsichtbares Feld `falle`.
  Keine Kontaktdaten: Für den PIN meldet sich die Gruppe über den Signal-Knopf (Danke-Seite erklärt das). Die App prüft wie das Skript (`antragPruefen`).
- **Skript** (`apps-script/Antrag.gs`): Aktion `gruppeBeantragen` ohne Login, höchstens 20 offene Anträge und 10 neue pro Tag (seit 1.4.4), jede Rechenaufgabe gilt nur einmal (`antraege_tag`).
  Name und Abkürzung dürfen bei keiner Gruppe (auch inaktiv) und keinem offenen Antrag vorkommen. Tab `Antraege` ist ein System-Tab (über `list` nicht lesbar).
- **Freischalten** nur im Sheet: Menü „AktionsDeck“ → „Gruppe freischalten“ (`onOpen`, `gruppeFreischalten`). Ja = freischalten (PIN zweimal),
  Nein = ablehnen (Zeile wird gelöscht), Abbrechen = später. Reihenfolge beim Freischalten: Zugang, dann Gruppe, dann Antrag auf `freigeschaltet`,
  dann Foto-Ordner in `GRUPPEN_ORDNER` und `FOTO_ORDNER_<gruppe_id>`. Nächste `gruppe_id` zählt auch Zeilen im Tab `Zugang` mit.
  Der PIN-Teil ist mit `setupPins` gemeinsam (`zugangSpalten_`, `zugangSchreiben_` in `Setup.gs`). Kein Admin-PIN, keine Admin-Ansicht in der App.
- **Hinweis für Admins:** `listMehrere` mit `mitAntraegen: true` (nur „Was ist neu?“) gibt `antraege` (Name, Abkürzung, Datum) mit, wenn Gruppe und
  Anzeigename zu `ADMIN_GRUPPE` und `ADMIN_NAME` passen. Offene Anträge stehen oben im Fenster, bis sie erledigt sind, und zählen in der Glocke mit.
- **Logo** weiter über GitHub (`icons/gruppen/`). Startseite und Gruppenliste alphabetisch nach Name (`sortierung` wird nicht mehr gebraucht).

### 4.12 Layout aller Reiter (Etappe 18)

Ziel der Person (25.12.2026): Alle Funktionen bleiben, aber es sind weniger Knöpfe und Filter auf einmal zu sehen. Einzelheiten je Reiter stehen in 4.1 bis 4.9, zu Seitenleiste und unterer Leiste in Abschnitt 2.

- **Kopf:** Überschrift, daneben „Archiv“ (wo es eins gibt) und „+ Neu“. „+ Neu“ legt an, was gerade offen ist, oder fragt nach der Art.
- **Bereiche einer Seite** sind gleich breite Knöpfe nebeneinander (`.mobi-bereich`, `js/ui/unterreiter.js`). Ansichten (Liste, Monat, Kanban …) sind ein Umschalter, am PC so breit wie ein Unterreiter.
- **Filter:** Suche mit Trichter (`baueFilter`), am Handy und am PC. Eine Zahl zeigt, wie viele Filter gelten. Schnellfilter mit Zahl gibt es nur bei den ToDos.
- **Bearbeiten** ist ein Stift. „Löschen“ steht im Fenster dahinter. „Stand“ zeigt heute nur die Uhrzeit.
- **Wischen am Handy**, Reihenfolge von der Person: Start, Projekte, ToDos, Mobi, Material, Kalender, Dokumentation, Team, Wiki, Cloud, Seite „Mehr“. An den Enden passiert nichts.
  Kein Wechsel auf der Karte, im Kanban, im Zeitstrahl, in breiten Tabellen, bei offenen Fenstern und Details, beim Tippen, bei laufender Auswahl und am Bildschirmrand. Unterreiter wechselt man mit den Knöpfen.
- **Nicht gewünscht** (Entscheidungen der Person, 25.12.2026): auf dem Start „Beenden“ nur im Fenster, kürzere Schalter in den Projekten und „Erledigte anzeigen“ unter der Liste;
  „Mehr“ als Kacheln; breiterer Hinweis „Neue Version da“ am PC.
- **Ablauf bei Änderungen am Layout:** Vorschlag je Seite besprechen, die Person bestätigt, dann direkt der Pull Request.

---

## 5. Technik-Merkzettel

- **Hilfsmodule, die du vor dem Neubauen suchst und wiederverwendest:** `js/ui/filter.js` (`baueFilter`: Suche mit Trichter, `baueSchnellfilter`: Knöpfe mit Zahl, `filterIcon`, `stiftIcon`; seit 1.5.0), `standText` in `js/views/todos-rechnen.js` („Stand 15:20“), `js/ui/dom.js` (`el`, `leeren`, `txt`; seit 0.34.6 `txt` nur noch dort), `js/ui/fenster.js` (`zeigeFenster`),
  `js/ui/form.js` (`baueFormular`; Feldtypen text, zahl, datum, zeit, farbe, langtext, auswahl, bool, foto; Vorschlag darf `{ wert, label }` sein),
  `js/ui/table.js` (`zeigeListe`), `js/ui/toast.js`, `js/ui/kommentare.js` (`baueKommentare`), `js/views/todos-rechnen.js`,
  `js/views/kalender-rechnen.js`, `js/views/mobi-rechnen.js`, `js/views/mobi-zeitstrahl.js` (`beschriftungen`, `kurzDatum`: Zeitachse, auch im Zeitplan), `js/ui/karte.js` (`baueKarte`: Karte mit Punkten), `js/wiki-format.js` (`zeichneText`), `js/views/wiki-rechnen.js`,
  `js/gruppeninfo.js` (Kontostand und Cloud-Link), `js/views/erinnerungen-rechnen.js`, `js/views/uebersicht-rechnen.js`,
  `js/ui/druck.js` (`drucke`), `js/ui/darstellung.js` (`istDunkel`), `js/views/team-namen.js` (Namen mit Rollen für andere Reiter).
  Lies die Datei, bevor du sie benutzt. Rate keine Signaturen.
- **Barrierefreiheit (seit 0.34.8), beim Bauen beachten:**
  - Jede Seite hat genau eine `h1`. `app.js` (`seiteFertig`) setzt den Titel im Browser-Tab und nach einem Seitenwechsel den Fokus auf die `h1`.
  - Fenster immer mit `role="dialog"` und `aria-modal="true"`: Dann hält `js/ui/fokus.js` den Fokus darin.
  - Details nur über `zeigeDetail` (`js/ui/detail.js`): Es setzt den Fokus auf die Überschrift, Esc schließt, danach geht der Fokus zurück.
  - Keine Knöpfe in `summary`. Jedes Feld braucht eine Beschriftung (`label` oder `aria-labelledby`). Überschriften ohne Sprung (h1 → h2 → h3).
  - Fokus nur zum Vorlesen (Überschrift, `main`): Klasse `fokus-still`, dann ohne Rahmen.
  - Bei 100 % am Handy soll nichts umbrechen, was vorher nicht umbrach. Umbruch nur bei Platzmangel (`flex-wrap`) oder unter 360 px.
- **Ein Syntaxfehler** in einer Datei lässt den Reiter auf „Dieser Reiter ist noch in Arbeit“ zurückfallen (`app.js` lädt jeden Reiter als Modul).
  Dann zuerst die zuletzt geänderten Dateien auf fehlende oder doppelte Klammern prüfen, vor allem `});` und `}, s.token);`.
- **Skript:** In `Util.gs` gibt es `aus()`: in neuen Skriptdateien keine Variable so nennen. Vorsilben: `Termine.gs` t/ics, `Team.gs` team,
  `Wiki.gs` wiki (benutzt `tLink`, `tInstagram`, `tLinks`, `tFarbe` aus `Termine.gs`). Keine `appsscript.json` im Repo.
  Text aus einem Wert: `textVon(v)`, zum Vergleichen `textKlein(v)` (beide `Util.gs`, seit 0.34.6); nicht in jeder Datei neu schreiben.
- **Skripteigenschaften** (nur im Editor): `TOKEN_GEHEIMNIS`, `FOTO_ORDNER_g1/g2/g3`, `PROTOKOLL_DOK_g1`, `PROTOKOLL_DOK_g2`,
  freiwillig `PROTOKOLL_LINK_<gruppe_id>`, `OC_KONTO_<gruppe_id>`, `KONTO_STAND_<gruppe_id>` (nur vom Skript), `CLOUD_LINK_<gruppe_id>`, `SIGNAL_LINK`;
  seit Etappe 13 `GRUPPEN_ORDNER`, `ADMIN_GRUPPE`, `ADMIN_NAME` und `antraege_tag` (nur vom Skript: Zähler der Anträge heute);
  seit 1.4.1 `PIN_GEHEIMNIS` (legt das Skript an, nie löschen), `ADMIN_EMAIL` (Adresse nie ins Repo) und `meldung_<gruppe_id>` (nur vom Skript); seit 1.4.4 `fotos_<gruppe_id>` (nur vom Skript).
- **Editor-Funktionen:** `formatieren` (Schema.gs); `aufraeumenTesten`, `aufraeumen` (löscht `geloescht=TRUE` älter als 90 Tage,
  Log älter als 180 Tage, alte Kapazitäten, seit 1.4.3 auch Namen, Reste und Fotos), `aufraeumenAusloeserEinrichten` (monatlich, am 1.), `personEntfernen` (Personen.gs, im Sheet-Menü), `testdatenListe` (Aufraeumen.gs); `setupGeheimnis`, `setupPins` (Setup.gs);
  Tests `testenTermine`, `testenTermineSicher`, `testenProtokollDok`, `testenProtokollAnhaengen`, `testenTeam`, `testenWiki`, `testenWikiSicher`,
  `testenFotoOrdner`, `testenFotoSchreiben`, `testenRechte` (Auth.gs, Rechte je Gruppe und Token), `umfragenAnonymisieren` (Umfragen.gs, einmal nach 1.4.2), `testenZugang` (Auth.gs, Ablaufdatum und Form der PINs), `testenMeldung` (Auth.gs, Test-E-Mail, holt die Erlaubnis zum Senden), `testenAntrag` (Antrag.gs, Regeln für Anträge, schreibt nichts), `gruppeFreischalten` (Antrag.gs, auch im Sheet-Menü „AktionsDeck“), `messenSkript` (Werkzeuge.gs, misst Laufzeiten, schreibt nichts),
  `fehlendeTabsAnlegen` (Werkzeuge.gs, seit 1.3.2: legt fehlende Tabs mit Spaltenköpfen an, meldet fehlende Spalten in vorhandenen Tabs), `tabsSortieren` und `tabsSortierenAZ` (Werkzeuge.gs, ordnen die Tabs nach Wichtigkeit oder Alphabet und färben sie je Bereich; ein neuer Tab gehört in `TAB_BEREICHE`), `kontoTesten`, `kontoAbrufen`, `kontoAusloeserEinrichten`.
- **Zwischenspeicher (IndexedDB)** `ladeMitCache(key, ladeFn, anzeigen, zuerstCache)`, Schlüssel `<gruppe_id>:<name>`: todos, projekteliste, startextra,
  startmobi, startfuerdich, projekte, kalender, protokoll, reden, team, wiki, gruppeinfo, uebersicht. Öffentlich: `oeffentlich:termine`,
  `oeffentlich:wiki`, `oeffentlich:wiki:<gruppe>:<adresse>`. `cacheSet` speichert Gruppendaten nur, solange das Gerät bei dieser Gruppe angemeldet ist (seit 1.4.0). Ältere Zwischenspeicher können neue Felder noch nicht enthalten: in `zeigen()` Fehlendes ergänzen.
- **Im Gerät (localStorage, `js/store.js`):** `aktionsdeck_session`, `aktionsdeck_name`, `aktionsdeck_gruppen`, `aktionsdeck_besuch_…` (Was ist neu?), `aktionsdeck_name_vorher`, `aktionsdeck_teamhinweis_<gruppe_id>`,
  `aktionsdeck_darstellung`, `aktionsdeck_geraet_<gruppe_id>` (seit 1.4.1, bleibt nach dem Abmelden), Entwürfe `aktionsdeck_entwurf_protokoll_<gruppe_id>`, `…_rede_<gruppe_id>`, `…_wiki_<gruppe_id>`.
  Abmelden löscht Sitzung und Zwischenspeicher, eine Anmeldung bei einer anderen Gruppe löscht den Zwischenspeicher auch; der Knopf „Abmelden“ löscht außerdem die Entwürfe (vorher Warnung). Die Darstellung bleibt.
- **Service Worker** (`sw.js`): App-Dateien zuerst aus dem Netz, sonst Zwischenspeicher (`aktionsdeck-<VERSION>`). Daten nicht im Service Worker.
  Nur Dateien im App-Ordner, gespeichert ohne `?…`; offline gibt es `index.html` nur für Seitenaufrufe.
  **Seit 0.34.4 zuerst Zwischenspeicher:** Eine neue Version (neue `VERSION`) lädt beim Installieren alles frisch (`cache: 'reload'`)
  und wartet. Die App zeigt „Neue Version da“ (`neueVersionZeigen` in `js/app.js`); der Knopf schickt `weiter`, dann `skipWaiting` und Neuladen.
  Darum: **Jede geänderte Datei braucht eine neue VERSION**, sonst bekommen Geräte sie nicht. Neue Dateien gehören in `HUELLE`.
  Der Service Worker wird erst nach dem Laden der Seite angemeldet.
- **Reiter Start:** holt seine Daten in einer Anfrage (`paketHolen` in `js/views/start.js`, 10 Tabs; `listMehrere` erlaubt höchstens 12).
  Fehlt ein Tab, laden die Teile einzeln (`ausPaket`). Team (`ladeTeamKlein`) und „Was ist neu?“ bleiben eigene Anfragen.
- **Gruppenlogos:** bekannte Logos stehen in `LOGOS` in `js/ui/logo.js`. Neues Logo in `icons/gruppen/` → dort eintragen.
- **Zwischenspeicher im Skript (0.34.5):** Ein Tab lesen kostet bei Google 0,2 bis 0,35 s (gemessen mit `messenSkript`).
  `liesGemerkt(name)` (Util.gs) merkt Tabs 2 Minuten in `CacheService` (nur bis 45 000 Zeichen je Tab), Schlüssel mit „Stand“.
  `merkenVergessen()` setzt einen neuen Stand: in `mitSperre`, in `verteile` nach jeder Aktion außer `NUR_LESEN` (Code.gs) und nach `setupPins`.
  Benutzt in `tokenPruefen`, `zugangFinden`, `gruppeSuchen`, `aktionGruppen`, `listeFuerGruppe`.
  **Regel:** Wer schreibt, liest mit `lies()` (Zeilennummern), nie mit `liesGemerkt`. Neue Aktion, die nur liest? In `NUR_LESEN` eintragen.
  Änderungen direkt im Sheet zeigt die App nach höchstens 2 Minuten.
- Version 0.32.13 wurde übersprungen (war kurz auf `main`).

### 5.1 Gruppen und Farben

- g1/fff, g2/gp, g3/kb. Logos `icons/gruppen/<kurzname>.svg` (Ersatz .png, dann `icons/logo.svg`). Im Dunkeln auf heller runder Fläche.
- AktionsDeck Dunkelgrau `#1a1e20`, Dunkelgrün `#368469`. FFF `#1b7340`; GP `#70bd1c`; KB `#165834` (außerdem `#2fa142`, `#0894ad`).
  Hintergrund hell `#dfe8e4`, dunkel `#343a38`. Variablen `--gruppe`, `--gruppe-text`, `--gruen`, `--gruen-hell`, `--hintergrund`, `--link`.
- `theme-color` hell `#368469`, dunkel `#0b0f0e`.

---

## 6. Dateiübersicht

- Hauptordner: `index.html`, `404.html` (Fehlerseite von GitHub Pages, seit 0.34.10), `manifest.webmanifest`, `sw.js`, `README.md`, `LICENSE`, `CLAUDE.md` (zeigt nur hierher).
- `docs/`: `STAND.md` (diese Datei); während einer Etappe ihr Plan (`PLAN-ETAPPE-<n>.md`).
- `icons/`: `icon.svg` (Favicon, Ladebildschirm), `icon-192.png`, `icon-512.png`, `icon-maskable.svg`, `icon-maskable-192.png`, `icon-maskable-512.png` (vollflächig für Android, seit 0.34.9), `apple-touch-icon.png` (iPhone, vollflächig), `logo.svg`, `vorschau.png` (Bild der Link-Vorschau, 1200 x 630, seit 1.1.4), `gruppen/`.
- `css/`: `base.css` (alle Farb-Variablen, hell und dunkel), `layout.css` (Gerüst), `components.css` (alle übrigen Regeln, nach Themen).
- `apps-script/`: Code.gs, Auth.gs, Daten.gs, Schema.gs, Util.gs, Ausleihe.gs, Upload.gs, Aufraeumen.gs, Termine.gs, Mobi.gs, Protokoll.gs,
  Team.gs, Wiki.gs, Konto.gs, Signal.gs, Antrag.gs (Anträge neuer Gruppen, seit 1.1.0), Umfragen.gs (Abstimmen, seit 1.4.2), Personen.gs (Person entfernen, seit 1.4.3), Setup.gs, Werkzeuge.gs (nur Editor-Werkzeuge, keine Bereitstellung nötig).
- `js/`: app, config, api, store, cache, schema, vorlagen, kanaele, karte-arten, wiki-format, gruppeninfo, darstellung-start (normales Skript).
- `js/ui/`: dom, toast, modal, nav, table, detail, form, logo, kopf, bild, lightbox, fenster, filter, balken, kommentare, neu-seit, druck, darstellung, signal, karte, unterreiter, wischen, fokus.
- `js/views/`: gruppen, neue-gruppe, login, nicht-gefunden, start, start-umfragen, start-brett, mehr, info, platzhalter, ideen,
  material, material-detail, material-rechnen, material-buchen, material-vormerken,
  todos, todos-rechnen, todos-abhaken, todos-hut,
  projekte, projekt-rechnen, projekt-zeitplan, projekt-todos, projekt-material, projekt-finanzen, projekt-learnings, projekt-reden, projekt-team, uebersicht, uebersicht-rechnen,
  kalender, kalender-rechnen, kalender-vorlagen, termine, termine-liste,
  mobi, mobi-plan, mobi-eintrag, mobi-rechnen, mobi-kachel, mobi-sammlung, mobi-todo, mobi-zeitstrahl, mobi-karte, karte-runde, karte-route, karte-haken, karte-wege,
  protokoll, protokoll-rechnen, protokoll-eintrag, protokoll-marken, protokoll-vorschlaege, tops, reden, rede-eintrag, rede-text,
  team, team-rechnen, team-rollen, team-eintrag, team-berg, team-namen,
  wiki, wiki-rechnen, wiki-eintrag, wiki-oeffentlich, cloud, erinnerungen-rechnen.
- `texte/`: impressum, info, datenschutz, entwicklung; `anleitung/` mit liste, erste-schritte (öffentlich), start, projekte, todos, material, mobi,
  kalender, dokumentation, team, wiki, cloud, fragen, zustaendig, admin, neue-gruppe (öffentlich). Format wie im Wiki, auf GitHub direkt änderbar.
- `.github/workflows/jekyll-gh-pages.yml`: checkout v7, configure-pages v6, jekyll-build-pages v1, upload-pages-artifact v5, deploy-pages v5.

---

## 7. Pläne

- **Jetzt:** keine laufende Etappe. Zuletzt fertig: Etappe 15 „Bollerwagen“ (Pull Requests #99, #124, #125 und der für 15.3).
  Ideen sammelt die Person. Jede neue Etappe beginnt mit einem Plan mit Rückfragen
  (`docs/PLAN-ETAPPE-<n>.md`), dann Schritt für Schritt je ein Pull Request; nach jedem Schritt prüft die Person am Handy und am PC.
- **Mögliche Aufgaben nach 1.0** (aus Etappe 12, Einzelheiten in 3.2): Schriftgrößen in `rem`, gemeinsamer Baustein für ähnliche Listen,
  Hauptseite neben dem App-Ordner ansehen (Service Worker), Farben mit zu wenig Kontrast nur auf Wunsch.

---

## 8. Geschichte (kurz)

Ausführlich für alle: `texte/entwicklung.txt`. Einzelheiten je Schritt: Pull Requests auf GitHub und die Geschichte dieser Datei.

- **Etappe 0 bis 3** (bis 0.17.x): Fundament, Material und Ausleihe, Zwischenplan Z1 bis Z8, ToDos.
- **Etappe 4** (0.18.0 bis 0.25.x): Projekte mit ToDos, Meilensteinen, Hüten, Material, Finanzen, Learnings, Abschluss.
- **Etappe 5** (0.26.0 bis 0.26.3): Start als Zentrale: Umfragen, Schwarzes Brett, Pinnwand, Kommentare, Aktionsideen.
- **Etappe 6** (0.27.0 bis 0.28.13): Veranstaltungen und Kalender, öffentliche Termine, Aktionskalender.
- **Etappe 7** (0.29.0 bis 0.29.12): Mobi mit Kanälen, Kanban, Zeitstrahl, Standard-Beiträgen und Standard-ToDos. Pull Requests ab 7.5.
- **Etappe 8** (0.29.12 bis 0.30.14): Dokumentation mit Protokollen (Google-Dokument, Markierungen, Vorschläge), Reden, Learnings.
- **Etappe 9** (0.30.15 bis 0.31.9): Team mit Gruppen-Rollen, Hüten, Kapazität und Berg. Pull Requests #26 bis #36.
- **Etappe 10** (0.31.10 bis 0.32.16): Wiki, Anleitung, öffentliches Wiki, Impressum, Info, Datenschutz, Kalender-Abo. Pull Requests #37 bis #59.
- **Etappe 11** (0.32.10 bis 0.33.15): Komfort: Kontostand, Cloud, „Für dich“, Jahresübersicht, Drucken, Dunkelmodus, Signal-Knopf,
  Termine nach Veranstalter, GitHub Actions. Pull Requests #48 und #60 bis #74.
- **Etappe 12** (0.33.16 bis 1.0.0, Pull Requests #75 bis #89): Prüfung und Qualität, je Thema erst ein Bericht (nur im Chat), dann der Bau.
  - Doku: eine Datei `docs/STAND.md`, alte Pläne und Anhänge eingearbeitet (12.2).
  - Sicherheit (12.3, 12.4): Schutz vor Formeln beim Block-Schreiben, neuer PIN meldet alte Geräte ab, Content-Security-Policy, Editor-Test `testenRechte`.
  - Geschwindigkeit (12.5, 12.6): Service Worker zuerst Zwischenspeicher mit „Neue Version da“, Start mit weniger Anfragen, Zwischenspeicher im Skript, Werkzeug `messenSkript`.
  - Ungenutztes (12.7, 12.8): tote Funktionen, CSS-Klassen, Tabs und Spalten gelöscht, gleiche Helfer zusammengelegt.
  - Layout am PC (12.9): ohne Grenze der Breite, „Mehr ▾“ in der Seitenleiste. Barrierefreiheit (12.10, 12.11): Seitentitel, Fokus, Sprung-Link, Fenster.
  - App-Icon vollflächig und Ladebildschirm (12.12), Fehlerseite (12.13), Editor-Werkzeug zum Sortieren der Tabs (12.14), CSS in 14 Abschnitten (12.15, 12.16).
  - 12.17 (1.0.0): Abschluss, Plan eingearbeitet und gelöscht, Anleitung und Entwicklung App ergänzt.
- **Etappe 13** (1.1.0 bis 1.1.3, Pull Requests #90 bis #93): Gruppen eröffnen sich selbst.
  - 13.1 (1.1.0): Aktion `gruppeBeantragen` und Tab `Antraege`, Editor-Test `testenAntrag`, Startseite alphabetisch.
  - 13.2 (1.1.1): Seite `#/neue-gruppe` mit Formular, Kachel auf der Startseite, Anleitung und Datenschutz angepasst.
  - 13.3 (1.1.2): Sheet-Menü „Gruppe freischalten“, Foto-Ordner automatisch, Hinweis unter „Was ist neu?“, Plan eingearbeitet und gelöscht.
  - Nachbesserung (1.1.3): Feld „Wer seid ihr?“ im Antrag und in der Prüfung, Satz zum PIN auf der Danke-Seite.
- **Einzelschritt** (1.1.4 und 1.1.5, 04.11.2026): Link-Vorschau mit Open-Graph-Tags und Bild `icons/vorschau.png`.
- **Einzelschritt** (1.1.6, 06.11.2026): Filter „Ort“ im Reiter Material (alle Gruppen). Dazu Greenpeace-Materialliste als Zeilen fürs Sheet (nur in den Projektdateien, `material/`).
- **Etappe 14** (1.2.0 bis 1.2.2, 06. und 07.11.2026, Pull Requests #96 bis #98): Zeitplan (Gantt-Diagramm) pro Projekt.
  - 14.1 (1.2.0): Teil „Zeitplan“ im Projekt, Anleitung ergänzt.
  - 14.2 (1.2.1): Bearbeiten und Abhaken von ToDos und Meilensteinen aus dem Zeitplan.
  - 14.3 (1.2.2): Zeitplan drucken (quer, mit Farben), Plan eingearbeitet und gelöscht.
- **Etappe 16** (1.3.0 bis 1.3.7, 20. bis 24.12.2026, Pull Requests ab #100): Mobi mit Unterreitern und Karte für Plakate und Flyer.
  - 16.1 (1.3.0): Unterreiter Social Media, Kalender (eingebettet), Karte (Platzhalter).
  - 16.2 (1.3.1): Karte mit Orten (Tab `Karte_Orte`), Adresssuche, Standort, Datenschutztext.
  - Zwischendurch (1.3.2): Editor-Funktion `fehlendeTabsAnlegen` (neue Tabs nicht mehr von Hand anlegen).
  - 16.3 (1.3.3): Route planen mit kürzester Reihenfolge, Aufteilen, Summen und Nachricht zum Kopieren.
  - 16.4 (1.3.4): Runden speichern und gemeinsam abhaken (Tab `Karte_Runden`).
  - 16.5 (1.3.5): Echte Wege zu Fuß oder mit dem Rad, Linie entlang der Straßen, geschätzte Zeit.
  - Zwischendurch (1.3.6): Route durch alle Orte beim Öffnen der Karte. 42 Orte für FFF direkt im Sheet eingetragen.
  - 16.6 (1.3.7): Abschluss, Plan eingearbeitet und gelöscht, Anleitung ergänzt.
- **Etappe 17** (1.4.0 bis 1.4.4, 24.12.2026, Pull Requests #108 bis #112): Sicherheit und Datenschutz, Plan nur in den Projektdateien.
  - 17.1 (1.4.0): Texte zu Umfragen und Datenschutz, Gerätespeicher nach dem Abmelden, Name nur bei Aufrufen mit Anmeldung, kaputte Links.
  - 17.2 (1.4.1): Anmeldung (bekannte Geräte, längere PINs, E-Mail bei Sperre, Ablaufdatum) und sicheres Speichern im Skript.
  - 17.3 (1.4.2): Anonyme Umfragen, Regeln für Umfragen und fertige Protokolle im Skript.
  - 17.4 (1.4.3): Monatliches Aufräumen (Ausleihe, Reste, Fotos), Kommentare gehen mit, „Person entfernen“ im Sheet.
  - 17.5 (1.4.4): Fotos im Skript geprüft und begrenzt, Rechenaufgaben nur einmal gültig.
- **Etappe 18** (1.5.0 bis 1.5.11, 25.12.2026, Pull Requests ab #113): Optimierung des Layouts, weniger Knöpfe und Filter auf einmal, Seite für Seite.
  - 18.1 (1.5.0, 1.5.1): ToDos mit Schnellfiltern, Trichter, „Freie Hüte“.
  - 18.2 (1.5.2): Mobi (Social Media) mit „+ Neu“, Trichter, Stift und Umschalter.
  - 18.3 (1.5.3): Projekte mit den Unterreitern Projekte, Aktionsideen, Learnings, ohne doppelte Liste, Stift zum Bearbeiten und Löschen.
  - 18.4 (1.5.4): Material mit Trichter und einer Reihe für Ausleihen, Zurückgeben, Vormerken.
  - 18.5 (1.5.5): Kalender mit den Unterreitern „Unser Kalender“ und „Aktionskalender“, „+ Neu“ (auch aus Vorlage), Umschalter, Trichter auch am PC.
  - 18.5b (1.5.6): Karte in Mobi mit „+ Neu“, Umschalter „Orte | Route“, Symbolen auf der Karte und einem Kasten für die Route.
  - 18.6 (1.5.7): Start mit Pfeilen und Symbolen in den Kacheln, „+ Neu“, Pinnwand kürzer.
  - 18.7 (1.5.8): Dokumentation und Wiki mit breiten Knöpfen wie Mobi, „+ Neu“ in Dokumentation, Team und Wiki, Trichter bei Reden und Team.
  - 18.8 (1.5.9): Handy: „Mehr“ öffnet ein Popup mit den übrigen Reitern. PC: Name, Abmelden, Darstellung hinter dem Namen, alle Reiter sichtbar.
  - 18.9 (1.5.10): Wischen am Handy wechselt den Reiter, Hinweis „Neue Version da“ am Handy über die ganze Breite.
  - Abschluss (1.5.11): Plan eingearbeitet (4.12) und gelöscht.
- **Etappe 15** (Pull Request #99, gebaut 27.11.2026, wieder aufgenommen 25.12.2026 mit 1.6.0): Bollerwagen.
  - 15.0 (1.6.0): Geteiltes Material für alle Gruppen (Spalte `Material.geteilt`, Skript `Daten.gs`, `Ausleihe.gs`, `Schema.gs`).
  - 15.1 (1.6.1): Bereich „Bollerwagen“ im Material, Inhaltsliste `texte/bollerwagen/inhalt.txt` mit drei Aufbauten. Die 12 Teile stehen als FFF-Material (für alle Gruppen) im Sheet.
  - 15.2 (1.6.2): Aufbau-Anleitung zum Weiterklicken, drei Aufbauten, Zeichnung je Schritt, Fotos werden nachgereicht.
  - 15.3 (1.6.3): Öffentliche Wiki-Seite „Bollerwagen ausleihen und aufbauen“. Plan eingearbeitet und gelöscht.
  - Nachbesserung (1.6.4): Anleitung mit weniger Text, Kontrollbildern und Abbau, ein Knopf im Material.
  - Nachbesserung (1.6.5): eigene Seite „Demo-Bollerwagen“ wie Material, Anleitung in neuer Reihenfolge mit neuen Bildern.
  - Nachbesserung (1.6.6): Beim Bollerwagen von Foodsharing steht „Extra anfragen und ausleihen“.
  - Nachbesserung (1.6.7): Abbau mit „Kabel ordentlich zusammenrollen“ und „In den Keller räumen“. Der Wagen von Foodsharing hat immer alle Wände, das steht dort nicht mehr dabei.
- **Einzelschritt** (1.6.8, 29.12.2026): Karte in Mobi: Orte für die Route an- und abwählen. Nachbesserung (1.6.9): Haken in der Kachel des Orts, auch in gespeicherten Runden. (1.6.10): „Alle Orte“ und „Ohne Schulen“ in einer Zeile, Kopieren nimmt die angehakten Orte.

---

## Anhang A: Standard-ToDos beim Anlegen eines Projekts

Zum Nachlesen. Die App liest die Werte aus `js/vorlagen.js` (Liste `STANDARD_TODOS`). Wer dort etwas ändert, ändert es auch hier.

- Reiter Projekte → „+ Neu“ (oder „Als Projekt starten“ bei einer Aktionsidee). Unter den Feldern steht die Liste, alle mit Haken. Haken weg = wird nicht angelegt.
- Die Fälligkeit wird vom **Aktionsdatum** zurückgerechnet („Tage vorher“). Ändert man das Aktionsdatum im Formular, rechnen sich die Daten neu,
  außer den selbst geänderten. Ohne Aktionsdatum kein Fälligkeitsdatum.
- Die ToDos gehören zum Projekt, aber zu keinem Meilenstein („Ohne Meilenstein“).
- **Alle Tage sind Annahmen (Platzhalter).**

| ToDo | Tage vorher |
|---|---|
| Bühne? | 21 |
| Band? | 21 |
| Uploadplan erstellen | 14 |
| Band anfragen | 14 |
| Anfrage Bollerwagen Foodsharing | 14 |
| Presseverteiler prüfen | 8 |
| Reden festlegen | 7 |
| Awareness-Team festlegen | 5 |
| Person für Fotos festlegen | 3 |

Meilenstein-Vorlagen: „Genehmigung und Anmeldung“ (darin „Versammlungsleitung festlegen“ an zweiter Stelle, 21 Tage vorher, wie „Versammlung bei
der Stadt anmelden“), „Material und Aufbau“, „Nachbereitung“. Die Vorlagen „Mobi“ und „Pressearbeit“ gibt es nicht mehr; ihre Aufgaben stecken in den
Standard-Beiträgen (Anhang B) und den Standard-ToDos. Ein ToDo legt keinen Beitrag von selbst an.

Ändern: eine Zeile in `js/vorlagen.js` unter `STANDARD_TODOS`, zum Beispiel `{ text: 'Band anfragen', tage_vorher: 14 }` → `tage_vorher: 21`.
Danach Version hochzählen und diesen Anhang anpassen.

## Anhang B: Mobi-Standard-Beiträge

Zum Nachlesen. Die App liest die Werte aus `js/kanaele.js` (Liste `STANDARD_BEITRAEGE`). Wer dort etwas ändert, ändert es auch hier.

- Im Projekt (Teil „Mobi“) „+ Beiträge planen“ und „+ Einzelner Beitrag“, im Reiter Mobi beides über „+ Neu“.
- **Bezugsdatum** ist das Aktionsdatum (bei einer Veranstaltung ihr Datum). **Tage vorher**: 0 = am Tag, negativ = danach.
  Ohne Bezugsdatum kein Datum (in der Vorschau eintragbar). In der Vorschau lässt sich jeder Beitrag abwählen und ändern.
- Gleicher Titel auf gleichem Kanal im Projekt wird nicht noch einmal angelegt („Gibt es schon“). Neue Beiträge starten mit Status „Idee“.
- Danke- und Rückblick-Beiträge (Titel enthält „Danke“ oder „Rückblick“) liegen absichtlich nach der Aktion und sind im Kalender nicht pink.
- **Alle Tage sind Annahmen (Platzhalter).** Die Instagram-Liste hat die Person genannt, die Tage und alle anderen Kanäle sind Vorschläge.

**Instagram (Social Media)**

| Beitrag | Format | Tage vorher |
|---|---|---|
| Heute Demo | Beitrag | 0 |
| Packliste | Beitrag | 1 |
| Awarenesskonzept | Beitrag | 5 |
| Demosprüche | Beitrag | 4 |
| Reel 1 / 2 / 3 | Reel | 10 / 7 / 3 |
| Thema-Post 1 bis 6 | Beitrag | 7, 6, 5, 4, 3, 2 |
| Story 1 / 2 / 3 (am Tag) | Story | 3 / 1 / 0 |
| Danke-Post | Beitrag | -1 (danach) |

**Weitere Kanäle**

| Kanal (Gruppe) | Beitrag | Format | Tage vorher |
|---|---|---|---|
| Facebook (Social Media) | Veranstaltung / Erinnerung | Beitrag | 10 / 1 |
| TikTok (Social Media) | Video 1 / Video 2 | Video | 7 / 2 |
| Pressemitteilung (Digital) | Pressemitteilung / Pressemitteilung Rückblick | Text | 7 / -1 |
| Webseite (Digital) | Ankündigung / Rückblick auf der Webseite | Text | 10 / -3 |
| Newsletter (Digital) | Newsletter | Text | 5 |
| WhatsApp und Telegram (Digital) | Ankündigung / Erinnerung | Text | 7 / 1 |
| Unimail (Digital) | Unimail | Text | 5 |
| Radio (Digital) | O-Ton Radio | Sonstiges | 3 |
| Mail an Fördermitglieder (Hamburg) (Digital, nur gp) | Mail an Fördermitglieder | Text | 5 |
| Plakate und Flyer (Print) | Plakate und Flyer | Sonstiges | 14 |
| Kreideaktion (Print) | Kreideaktion | Sonstiges | 1 |
| Werbung über andere Gruppen (Extern) | Anfrage an andere Gruppen | Text | 10 |
| Schuldelis (Extern) | Schuldelis informieren | Text | 7 |
| Sonstiges | eigener Titel, Datum selbst eintragen | Sonstiges | – |

Ändern: eine Zeile in `js/kanaele.js` unter `STANDARD_BEITRAEGE`, zum Beispiel `{ name: 'Packliste', format: 'beitrag', tage_vorher: 1 }` → `tage_vorher: 2`.
Danach Version hochzählen und diesen Anhang anpassen.
