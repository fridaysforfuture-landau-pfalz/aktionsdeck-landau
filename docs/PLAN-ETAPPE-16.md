# Plan: Mobi mit Unterreitern und Karte für Plakate und Flyer

Stand: 20.12.2026 · **Etappe 16** · Antworten der Person vom 20.12.2026 sind eingearbeitet (Abschnitt 7). Neue Rückfragen in Abschnitt 8.

## 1. Worum es geht

1. **Mobi bekommt drei Unterreiter:** „Social Media“ (darin wie bisher Liste, Kanban, Zeitstrahl), „Kalender“ und „Karte“.
2. **Karte:** eine bewegliche Karte von Landau (OpenStreetMap, kein festes Bild) mit den **Orten der Gruppe**:
   Stellen für Plakate und Läden, Cafés, Restaurants für Flyer. Orte kann man ergänzen, ändern und löschen.
   **Jede Gruppe sieht nur ihre eigene Karte.**
3. **Route:** Man wählt, was man verteilen will (Plakate, Flyer oder beides). Die App berechnet die **schnellste Reihenfolge**
   für alle passenden Orte, ohne Grenze von 20 Punkten, so oft man will, und zeichnet sie mit Nummern auf die Karte.
4. **Liste zum Kopieren:** dieselben Orte in der Reihenfolge der Route, je Ort, was dort hinkommt und wie viele.
   Oben die Summe (zum Beispiel „Plakate drucken: 34“, „Flyer: 85“). Ein Knopf „📋 Als Nachricht kopieren“ legt den Text
   zum Einfügen in Signal in die Zwischenablage.
5. Gebiete für Flyer in Briefkästen gibt es vorerst nicht.

## 2. Mobi mit Unterreitern

- Oben im Reiter Mobi drei Knöpfe: **Social Media · Kalender · Karte**. Adressen `#/g/<kurz>/mobi`, `…/mobi/kalender`, `…/mobi/karte`.
- **Social Media:** alles wie bisher. Darunter die bekannten Knöpfe Liste, Kanban, Zeitstrahl (der Knopf „Kalender“ wandert nach oben).
- **Kalender:** Heute springt der Knopf in den Reiter Kalender (Mobi-Ansicht). Vorschlag: Der Mobi-Kalender erscheint **direkt im Reiter Mobi**,
  man bleibt also in Mobi. Geht das nicht sauber, bleibt es beim Sprung, und ich schreibe es in den Pull Request.
- Die Wahl bleibt beim Reiterwechsel erhalten (wie heute die Ansicht).

## 3. Karte

- **Kartenbild live** von OpenStreetMap über den Server des Vereins FOSSGIS in Deutschland (`tile.openstreetmap.de`).
  Eigener kleiner Kartenbaustein `js/ui/karte.js` **ohne Bibliothek** (die App lädt keine fremden Skripte): Kacheln nebeneinander,
  verschieben mit Finger oder Maus, zoomen mit zwei Fingern, Mausrad oder + / −. Unten rechts „© OpenStreetMap-Mitwirkende“ (Pflicht).
  Der Datenschutztext (`texte/datenschutz.txt`) bekommt einen Absatz dazu. Die Nutzungsbedingungen von FOSSGIS prüfe ich vor dem Bau.
- **Punkte:** Farbe je Art (Plakat lila wie der Mobi-Kanal, Flyer orange, beides zweifarbig). Antippen zeigt ein kleines Fenster mit Name,
  Adresse, was und wie viele, „Bearbeiten“ und „Navigation“ (öffnet die Karten-App des Handys mit diesem Ziel).
- **Ort anlegen:** lange auf die Karte tippen, oder „📍 Hier“ (eigener Standort, nur nach Erlaubnis im Browser), dann Formular.
- **Daten im Sheet:** neuer Daten-Tab `Karte_Orte` (mit den üblichen Spalten `id, gruppe_id, erstellt_am, …, geloescht`):

| Spalte | Inhalt |
|---|---|
| `name` | zum Beispiel „Bäckerei am Rathausplatz“ oder „Laterne Ostring / Ecke Xylanderstraße“ |
| `adresse` | frei, für die Nachricht |
| `lat`, `lng` | Lage (Zahlen) |
| `ort_art` | Laden, Café, Restaurant, Plakatstelle, Schwarzes Brett, Sonstiges |
| `plakate` | Anzahl Plakate an diesem Ort (0 = keine) |
| `flyer` | Anzahl Flyer an diesem Ort (0 = keine, Vorschlag beim Anlegen: 5) |
| `notiz` | zum Beispiel „nur nach Absprache“ |
| `aktiv` | ja/nein (Ort vorübergehend auslassen, ohne ihn zu löschen) |

  Das Skript braucht nur den Eintrag in `apps-script/Schema.gs`. Lesen und Schreiben über die vorhandenen Aktionen.

## 4. Route (schnellste Reihenfolge)

Das ist ein bekanntes Rechenproblem („Problem des Handlungsreisenden“). Für einige hundert Orte rechnet das Handy selbst eine sehr gute
Reihenfolge in unter einer Sekunde (erst immer zum nächsten Ort, dann so lange Teilstücke umdrehen und Orte umsetzen, bis nichts mehr kürzer wird).
Es gibt dabei **keine Grenze von 20 Punkten und keine Grenze, wie oft man rechnet**, weil kein fremder Dienst zählt.

- **Stufe 1 (für den Anfang): Entfernung in Luftlinie.** Läuft ganz im Gerät, ohne Anfrage nach außen.
  In einer Innenstadt wie Landau ist die Reihenfolge damit fast immer dieselbe wie mit echten Wegen. Auf der Karte erscheinen gerade
  Linien mit Nummern, die Liste zeigt die ungefähre Strecke.
- **Stufe 2 (eigener Schritt): echte Wege zu Fuß oder mit dem Rad.** Die App fragt beim Knopfdruck **einmal** beim
  Routing-Server von FOSSGIS (`routing.openstreetmap.de`) eine Tabelle aller Wegzeiten ab und rechnet dann selbst wie in Stufe 1.
  Die Linie folgt dann den Straßen. Klappt die Anfrage nicht (offline, zu viele Orte), nimmt die App Luftlinie.
  Vorher prüfe ich die Nutzungsbedingungen und die Höchstzahl an Orten je Anfrage.
- **Start:** ein gewählter Ort (zum Beispiel euer Treffpunkt) oder „📍 Mein Standort“. Wahl: zurück zum Start oder nicht.

## 5. Liste und Nachricht

- Unter der Karte (am PC daneben): Auswahl „Was verteilen?“ (Plakate, Flyer, beides), Startpunkt, Knopf „Route berechnen“.
- Liste in der Reihenfolge der Route: Nummer, Name, Adresse, „2 Plakate“, „5 Flyer“, Notiz. Oben die Summen.
- **„📋 Als Nachricht kopieren“**, Beispiel:

```
Flyer-Runde (20.12.) – 12 Orte, 60 Flyer, etwa 4,2 km
1. Bäckerei am Rathausplatz, Rathausplatz 3 – 5 Flyer
2. Café am Markt, Marktstraße 10 – 5 Flyer
…
Karte: https://fridaysforfuture-landau.de/aktionsdeck-landau/#/g/fff/mobi/karte
```

## 6. Schritte (je ein Zweig und ein Pull Request)

Version: Die Karte kommt vor dem Bollerwagen. Darum bekommt sie **1.3.0**. Pull Request #99 (Bollerwagen, jetzt 1.3.0) zähle ich
später auf die dann nächste Version um, bevor er gemergt wird.

- **16.1 Mobi mit Unterreitern** (1.3.0): Knöpfe Social Media, Kalender, Karte; Karte zeigt zunächst „kommt im nächsten Schritt“.
  Sheet und Skript unverändert.
- **16.2 Karte und Orte** (1.3.1): Kartenbaustein, Tab `Karte_Orte`, Orte anlegen, ändern, löschen, Datenschutztext.
- **16.3 Route und Liste** (1.3.2): Auswahl, Reihenfolge (Luftlinie), Nummern auf der Karte, Liste, Summen, Nachricht kopieren, Navigation je Ort.
- **16.4 Echte Wege** (1.3.3): zu Fuß oder mit dem Rad über den Routing-Server, Linie entlang der Straßen (nur wenn die Nutzungsbedingungen passen).
- **16.5 Abschluss** (1.3.4): Anleitung (`texte/anleitung/`), `texte/entwicklung.txt`, Plan in `docs/STAND.md`.

## 7. Antworten der Person (20.12.2026)

- Mobi mit Unterreitern Social Media (Liste, Zeitstrahl, Kanban), Kalender, Karte.
- Interaktive Karte (Weg A, OpenStreetMap), kein Bild. Punkte ergänzbar.
- Schnellste Route für viele Punkte je nach dem, was man verteilt; bekannte Werkzeuge schaffen nur 20 Punkte und wenige Berechnungen.
- Liste der Orte in der richtigen Reihenfolge, als Nachricht kopierbar; je Ort, was und wie viele; Summe zum Drucken.
- Erst Plakate und Flyer in Läden und Restaurants. Keine Briefkasten-Gebiete.
- Bollerwagen (#99) bleibt offen, die Karte kommt zuerst. Jede Gruppe sieht nur ihre eigene Karte.

## 8. Neue Rückfragen

1. **Zu Fuß oder mit dem Rad** unterwegs (wichtig für Stufe 2)?
2. **Startpunkt:** Gibt es einen festen Treffpunkt? Soll die Route zum Start zurückführen?
3. **Wie viele Orte** werden es ungefähr (20, 100, 300)?
4. **Unterwegs abhaken:** nur im eigenen Handy (einfach), oder gespeichert, sodass alle sehen, was erledigt ist (braucht einen zweiten Tab)?
5. **Auf mehrere Leute aufteilen** („Runde in 3 Teile teilen“, je Teil eine eigene Liste)? Vorschlag: ja, in 16.3.
6. **Adresse suchen** beim Anlegen (Adresse tippen, Punkt erscheint)? Das bräuchte einen weiteren Dienst von OpenStreetMap (Nominatim).
   Vorschlag: zuerst nur Tippen auf die Karte und „📍 Hier“.
7. **Anzahl:** Heißt „5 Flyer“: 5 je Laden als Vorschlag beim Anlegen? Und bei Plakaten 1 je Ort?
8. **Projekt:** Soll man ein Projekt wählen können (für die Überschrift der Nachricht und einen Knopf aus dem Mobi-Beitrag „Plakate und Flyer“)?
