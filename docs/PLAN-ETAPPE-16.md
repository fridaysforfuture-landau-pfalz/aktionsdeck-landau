# Plan: Mobi mit Unterreitern und Karte für Plakate und Flyer

Stand: 21.12.2026 · **Etappe 16** · Alle Antworten der Person sind eingearbeitet (Abschnitt 7). 16.1 und 16.2 gemergt (PR #100, #101).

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
  Eigener kleiner Kartenbaustein `js/ui/karte.js` **ohne Bibliothek**: verschieben mit Finger oder Maus, zoomen mit zwei Fingern,
  Mausrad oder + / −. Unten rechts „© OpenStreetMap-Mitwirkende“ (Pflicht). Datenschutztext ergänzt.
- **Punkte** mit Buchstaben: P (Plakate), F (Flyer), K (Kreide), ★ (Treffpunkt). Antippen zeigt ein Fenster mit Name, Adresse,
  was und wie viele, „Bearbeiten“ und „Navigation“ (Google Maps mit diesem Ziel, zu Fuß).
- **Ort anlegen:** lange auf die Karte tippen (am PC rechte Maustaste), oder „+ Ort“ und dann **Adresse suchen** (Dienst Nominatim
  von OpenStreetMap, nur beim Knopfdruck), „📍 Mein Standort“ oder „Auf der Karte tippen“.
- **Ort bearbeiten:** alles änderbar, auch was der Ort nimmt (zum Beispiel nur noch Flyer oder nur A4-Plakate), Punkt neu setzen, pausieren, löschen.
- **Was ein Ort nimmt** (feste Liste in `js/karte-arten.js`): Plakat A1, A2, A3, A4, Flyer A5, A6, Kreide; je Material eine Anzahl.
- **Daten im Sheet:** neuer Daten-Tab `Karte_Orte`: `name, ort_art, adresse, lat, lng, material, notiz, aktiv`
  (`material` als Text, zum Beispiel `plakat_a3=2;flyer_a5=20`). Nur `Schema.gs` ändert sich. Jede Gruppe sieht nur ihre Orte.

## 4. Route (schnellste Reihenfolge)

Das Handy rechnet selbst (erst immer zum nächsten Ort, dann Teilstücke umdrehen und Orte umsetzen, bis nichts mehr kürzer wird).
Bei 20 bis 100 Orten dauert das unter einer Sekunde. **Keine Grenze von 20 Punkten, keine Grenze, wie oft man rechnet.**

- Auswahl „Was verteilen?“: ein oder mehrere Materialien (zum Beispiel Plakat A3 und Flyer A5) **oder Kreide als eigene Runde**.
  Es kommen nur Orte, die eins davon nehmen. Projekt wählbar (Überschrift der Nachricht).
- **Start:** ein Treffpunkt (Vorschlag: Ort „Drucker / Poolraum Uni“ mit Art Treffpunkt) oder „📍 Mein Standort“.
  **Ende:** offen (Route endet, wo es am kürzesten ist) oder an einem gewählten Ort (zum Beispiel in der Innenstadt). Zurück zum Start ist möglich.
- Zuerst Luftlinie (16.3), dann echte Wege zu Fuß (Standard) oder mit dem Rad (16.5).
- **Aufteilen auf mehrere Leute:** „In 2, 3, 4 … Teile teilen“, je Teil eine eigene, kurze Route und Liste.

## 5. Liste, Nachricht und Abhaken

- Liste in der Reihenfolge der Route: Nummer, Name, Adresse, „2 × Plakat A3“, „20 × Flyer A5“, Notiz. Oben die Summen
  (so viele Plakate druckt ihr). „📋 Als Nachricht kopieren“ für Signal.
- **Runden speichern und gemeinsam abhaken:** Eine Runde (Auswahl, Reihenfolge, Teile) wird gespeichert. Unterwegs hakt man im Handy ab
  und drückt zwischendurch „Speichern“. Dann sehen alle den Stand. Dafür kommt ein zweiter Tab `Karte_Runden` dazu.

## 6. Schritte (je ein Zweig und ein Pull Request)

- **16.1 Mobi mit Unterreitern** (1.3.0, PR #100).
- **16.2 Karte und Orte** (1.3.1, PR #101): Kartenbaustein, Tab `Karte_Orte`, Orte anlegen (lange tippen, Adresse, Standort), ändern, löschen, Datenschutz.
- Zwischendurch (1.3.2, PR #102): Editor-Funktion `fehlendeTabsAnlegen`.
- **16.3 Route und Liste** (1.3.3): Auswahl, Projekt, Start und Ende, Reihenfolge (Luftlinie), Nummern und Linie, Liste, Summen, Nachricht, Aufteilen.
- **16.4 Runden speichern und abhaken** (1.3.4, gebaut): Tab `Karte_Runden`, Abhaken im Handy, „Speichern“, alle sehen den Stand.
- **16.5 Echte Wege** (1.3.5, gebaut): zu Fuß oder mit dem Rad über `routing.openstreetmap.de`, Linie entlang der Straßen.
- Zwischendurch (1.3.6): Route durch alle Orte beim Öffnen der Karte (Wunsch 24.12.2026).
- **16.6 Abschluss** (1.3.7): Anleitung, Entwicklung App, Plan in `docs/STAND.md`.

## 7. Antworten der Person (20.12.2026)

- Mobi mit Unterreitern Social Media (Liste, Zeitstrahl, Kanban), Kalender, Karte. Interaktive Karte (OpenStreetMap), Punkte ergänzbar.
- Schnellste Route für viele Punkte je nach dem, was man verteilt; Liste in Reihenfolge, als Nachricht kopierbar, je Ort was und wie viele, Summe.
- Erst Plakate und Flyer (DIN A5) in Läden und Restaurants, keine Briefkasten-Gebiete. Kreidemalen als eigene Route.
- Bollerwagen (#99) bleibt offen, die Karte kommt zuerst. Jede Gruppe sieht nur ihre eigene Karte.
- Rückfragen (20./21.12.2026): 1 beides, meist zu Fuß. 2 Start meist Drucker / Poolraum an der Uni, Ende gern in der Innenstadt, nicht zurück.
  3 zwischen 20 und 100 Orte. 4 gemeinsam abhaken wäre super, im Handy mit „Speichern“ zwischendurch geht auch. 5 Aufteilen ja.
  6 Hinzufügen mit Adresse ja. 7 „5 Flyer“ hieß „DIN A5 Flyer“. 8 Projekt ja, für Überschrift und welche Plakate.
  Dazu: Orte bearbeiten (zum Beispiel Laden nimmt nur noch Flyer oder A4-Plakate).
