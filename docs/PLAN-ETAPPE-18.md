# Plan Etappe 18: Optimierung des Layouts

Stand: 25.12.2026, App-Version 1.5.10.

**Ziel (Wunsch der Person, 25.12.2026):** Alle Funktionen bleiben, aber es sind weniger Knöpfe und Filter auf einmal zu sehen.
**Ablauf:** Seite für Seite. Je Seite: Vorschlag mit Bildern, besprechen, bestätigen, dann ein Pull Request. Sheet und Skript bleiben unverändert.

## Grundsätze für alle Seiten (Vorschlag)

- Oben steht nur der wichtigste Knopf der Seite.
- Was man oft braucht, ist mit einem Tipp da. Der Rest liegt hinter einem Trichter oder einem Menü.
- Gleiche Dinge sehen auf jeder Seite gleich aus.

## Seiten

| Schritt | Seite | Was auffällt | Stand |
|---|---|---|---|
| 18.1 | ToDos | Archiv, Zahlenzeile, Suche, 3 Auswahlfelder, „Nur meine“ | bestätigt am 25.12.2026, gebaut (1.5.1) |
| 18.2 | Mobi | 4 Knöpfe oben, 2 Reihen Umschalter, Suche, 4 Auswahlfelder, „Nur meine“ | bestätigt am 25.12.2026, gebaut (1.5.2) |
| 18.3 | Projekte | laufende Projekte am Handy doppelt, Suche, Auswahlfeld | bestätigt am 25.12.2026, gebaut (1.5.3) |
| 18.4 | Material | 4 Knöpfe, Suche, 3 Auswahlfelder | bestätigt am 25.12.2026, gebaut (1.5.4) |
| 18.5 | Kalender | bis zu 10 Häkchen am PC, mehrere Knopfreihen | bestätigt am 25.12.2026, gebaut (1.5.5) |
| 18.5b | Karte in Mobi | „+ Ort“ in die Zeile der Überschrift, alles unter der Karte neu ordnen | bestätigt am 25.12.2026, gebaut (1.5.6) |
| 18.6 | Start | sehr lang am Handy, viele kleine Knöpfe, leere Lücken | bestätigt am 25.12.2026, gebaut (1.5.7) |
| 18.7 | Dokumentation, Team, Wiki | Umschalter sehen verschieden aus, Auswahlfelder | bestätigt am 25.12.2026, gebaut (1.5.8) |
| 18.8 | Seitenleiste am PC und „Mehr“ | Team, Wiki, Cloud rutschen am PC in „Mehr“ | bestätigt am 25.12.2026, gebaut (1.5.9) |
| 18.9 | Allgemein, nach allen Reitern | Hinweis „Neue Version“ breiter, möglichst über den ganzen Bildschirm; Wischen nach links und rechts wechselt den Reiter | bestätigt am 25.12.2026, gebaut (1.5.10) |

## 18.1 ToDos (bestätigt)

- Die Zeile „13 offen · 2 überfällig …“ und das Häkchen „Nur meine“ werden zu kleinen Knöpfen mit Zahl: „Überfällig 2“, „Heute 2“, „Für mich 4“. Knöpfe mit 0 fallen weg.
- Verantwortliche, Termine und Priorität liegen hinter dem Trichter. Eine Zahl zeigt, wie viele Filter gelten. „Filter zurücksetzen“ steht im Kasten.
- „Archiv“ steht wie bisher neben „+ Neu“ (Wunsch der Person).
- PC: Die Spalte „Status“ fällt weg, weil in jeder Tabelle überall dasselbe steht.
- „Stand“ zeigt heute nur die Uhrzeit.
- Der Trichter gilt auch am PC. Der rote Kasten heißt „Freie Hüte (n)“ statt „Noch offen“.
  Im Projekt heißt der Kasten seit 18.3 auch so.

## 18.2 Mobi, Unterreiter Social Media (bestätigt mit Änderungen)

- Oben nur „Archiv“ und „+ Neu“. „+ Neu“ fragt nach Projekt oder Veranstaltung und nach mehreren oder einem Beitrag.
- Trichter für Kanal, Projekt, Verantwortliche, Status und „Nur meine“. Rechts daneben ein Stift für „Mehrere bearbeiten“.
- Liste, Kanban, Zeitstrahl: ein Umschalter, am PC so breit wie der Unterreiter „Social Media“ darüber.
- Keine kleinen Knöpfe mit Zahl. Die Zahlen stehen in der Zeile mit „Stand“.
- Kalender und Karte in Mobi: mit 18.5 besprechen.

## 18.3 Projekte (bestätigt mit Änderungen)

- Drei Unterreiter wie in Mobi: Projekte, Aktionsideen, Learnings (Wunsch der Person). „+ Neu“ legt an, was gerade offen ist.
- Der Kasten „Laufende Projekte“ und das Auswahlfeld „Alle Projekte“ fallen weg. Jedes Projekt steht nur einmal da.
- Im Projekt: „Abschließen“ und ein Stift. „Löschen“ steht im Fenster hinter dem Stift.
- „Offene Hüte“ heißt auch im Projekt „Freie Hüte“.
- Die Jahresübersicht bleibt im Archiv.

## 18.4 Material (bestätigt)

- Trichter neben der Suche mit Kategorie, Ort und Status.
- Ausleihen, Zurückgeben, Vormerken: eine Reihe mit drei gleich breiten Knöpfen.
- „Stand“ zeigt heute nur die Uhrzeit.
- Der Bereich „Bollerwagen“ (Etappe 15) kommt später als eigene Zeile unter die drei Knöpfe und über die Suche.

## 18.5 Kalender (bestätigt)

- Oben „Archiv“ und „+ Neu“ (neue Veranstaltung oder aus Vorlage).
- Zwei Unterreiter: „Unser Kalender“ und „Aktionskalender“.
- Liste, Monat, Woche als ein Umschalter, so breit wie der Unterreiter darüber.
- Die Häkchen stehen auch am PC hinter dem Trichter.
- Kalender in Mobi: gleicher Aufbau, ohne die rosa Hinweiszeile.

## 18.5b Karte in Mobi (bestätigt)

- „+ Neu“ steht in der Zeile der Überschrift und legt einen Ort an.
- Umschalter „Orte | Route“ statt „Alle Orte“ und „Route planen“.
- „Mein Standort“ und „Alle Orte zeigen“ sind Symbole auf der Karte, unter + und −.
- Route: ein Kasten mit Titel, Menge und Strecke, darin „Kopieren“, „Speichern“ (oder „Löschen“) und „Andere Route“ in einer Reihe. Gespeicherte Runden zum Aufklappen darüber.
- Orte: die Auswahl steht neben der Überschrift „Orte“.
- „Andere Route“: kürzeres Formular, Material ohne Ort wird nicht angeboten.

## 18.6 Start (bestätigt mit Änderungen)

- Oben „Archiv“, „+ Neu“ (Umfrage oder Mitteilung) und die Glocke wie in den anderen Reitern, am Handy in einer eigenen Zeile unter dem Namen (Wunsch der Person).
- Schwarzes Brett: ein Stift statt „Lösen“ und „Bearbeiten“. Gelöst wird im Fenster mit „Angeheftet“.
- Projekte, ToDos, TOPs: ein Pfeil rechts in der Überschrift führt zum Reiter. „Alle aufklappen“ ist ein Symbol daneben.
- Pinnwand: „Senden“ neben dem Textfeld, Nadel und Papierkorb statt Knöpfen mit Text.
- Nicht gewünscht: „Beenden“ nur im Fenster, kürzere Schalter in den Projekten, „Erledigte anzeigen“ unter der Liste.

## 18.7 Dokumentation, Team, Wiki (bestätigt)

- Dokumentation: „Protokolle“ und „Reden“ als zwei breite Knöpfe wie bei Mobi. „+ Neu“ legt an, was gerade offen ist. Bei den Reden liegen Status und Jahr hinter dem Trichter.
- Team: „Alle Rollen“ liegt hinter dem Trichter. „+ Neu“ oben trägt jemanden ein, der Erklärtext steht im Fenster. Berg, Freie Hüte und Karten bleiben gleich.
- Wiki: Die drei Knöpfe sehen aus wie bei Mobi, ohne eigene Farben. „+ Neu“ steht oben neben der Überschrift.

## 18.8 Seitenleiste am PC und „Mehr“ (bestätigt mit Änderungen)

- PC: unten eine Zeile mit dem Namen. Ein kleines Popup zeigt „Name ändern“, „Abmelden“ und „Darstellung“. Alle Reiter stehen direkt in der Leiste, „Mehr ▾“ kommt nur bei sehr niedrigem Fenster.
- Handy: „Mehr“ öffnet ein kleines Popup direkt darüber mit den übrigen Reitern und „Einstellungen“ (Wunsch der Person, statt Kacheln).
- Die Seite „Mehr“ bleibt. Dort hat der Name einen Stift, „Abmelden“ ist hell und steht neben „Darstellung“.

## 18.9 Allgemein, nach allen Reitern (bestätigt mit Änderungen)

- Hinweis „Neue Version da“: am Handy ein Balken über die ganze Breite, direkt über der unteren Leiste. Am PC bleibt er, wie er ist (Wunsch der Person).
- Wischen am Handy: Start, Projekte, ToDos, Mobi, Material, Kalender, Dokumentation, Team, Wiki, Cloud, Seite „Mehr“ (Reihenfolge von der Person). An den Enden passiert nichts.
- Kein Wechsel auf der Karte, im Kanban, im Zeitstrahl, in breiten Tabellen, bei offenen Fenstern und Details, beim Tippen, bei laufender Auswahl und am Bildschirmrand.
- Unterreiter wechselt man weiter mit den Knöpfen.
