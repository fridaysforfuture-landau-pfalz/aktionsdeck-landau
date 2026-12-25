// Signal.gs – Signal-Link für Hilfe, ohne Login (seit 0.33.13, Schritt 11.11).
// Der Link steht nicht im Repo, sondern als Skripteigenschaft SIGNAL_LINK.
// Das Skript gibt ihn erst heraus, wenn eine kleine Rechenaufgabe richtig gelöst ist.
// Wege: POST { aktion:'signal' }                         -> { aufgabe:'3 + 4', schluessel }
//       POST { aktion:'signal', schluessel, antwort:'7' } -> { link } oder Fehler 'falsch'
// Die Aufgabe selbst merkt sich das Skript nicht: Der Schlüssel enthält den Ablauf und eine Signatur
// (mit dem Token-Geheimnis). Ein Schlüssel gilt 10 Minuten
// und seit 1.4.4 nur für einen Versuch (aufgabeFrisch, aufgabeVerbraucht; auch für Antrag.gs).

var SIGNAL_GUELTIG_MS = 10 * 60 * 1000;

function signalZufall(von, bis) {
  return von + Math.floor(Math.random() * (bis - von + 1));
}

// Bricht ab, wenn die Aufgabe schon benutzt ist. signatur = zweiter Teil des Schlüssels.
function aufgabeFrisch(signatur) {
  if (CacheService.getScriptCache().get('aufgabe_' + signatur)) {
    fehler('abgelaufen', 'Diese Rechenaufgabe ist schon benutzt. Hier ist eine neue.');
  }
}

// Merkt sich eine benutzte Aufgabe etwas länger, als ihr Schlüssel gilt
function aufgabeVerbraucht(signatur) {
  CacheService.getScriptCache().put('aufgabe_' + signatur, '1', 900);
}

function aktionSignal(p) {
  var link = String(PropertiesService.getScriptProperties().getProperty('SIGNAL_LINK') || '').trim();
  if (!/^https:\/\/\S+$/i.test(link)) fehler('fehlt', 'Der Signal-Link ist noch nicht eingetragen.');

  // Ohne Antwort: neue Aufgabe
  if (p.antwort === undefined || p.antwort === null || p.antwort === '') {
    var a = signalZufall(2, 9);
    var b = signalZufall(2, 9);
    var ablauf = String(Date.now() + SIGNAL_GUELTIG_MS);
    return {
      aufgabe: a + ' + ' + b,
      schluessel: ablauf + '.' + signiere('signal|' + ablauf + '|' + (a + b))
    };
  }

  // Mit Antwort: prüfen
  var teile = String(p.schluessel || '').split('.');
  var antwort = String(p.antwort).trim();
  if (teile.length !== 2 || !/^\d{13}$/.test(teile[0]) || !/^[\w=-]{20,100}$/.test(teile[1]) || !/^\d{1,2}$/.test(antwort)) {
    fehler('ungueltig', 'Die Aufgabe ist ungültig. Bitte neu laden.');
  }
  if (Number(teile[0]) < Date.now()) fehler('abgelaufen', 'Die Aufgabe ist abgelaufen. Hier ist eine neue.');
  aufgabeFrisch(teile[1]);
  aufgabeVerbraucht(teile[1]);   // auch bei falscher Antwort: Die App holt dann eine neue Aufgabe
  if (!gleich(signiere('signal|' + teile[0] + '|' + Number(antwort)), teile[1])) {
    fehler('falsch', 'Leider falsch. Hier ist eine neue Aufgabe.');
  }
  return { link: link };
}
