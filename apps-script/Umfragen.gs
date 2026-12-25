// Umfragen.gs – Abstimmen (seit 1.4.2). create und update für den Tab "Umfrage_Antworten" laufen hier durch (Daten.gs).
//
// Umfrage MIT „namentlich“: eine Zeile je Person mit Name und Auswahl. Die eigene Stimme lässt sich ändern, solange die Umfrage läuft.
// Umfrage OHNE „namentlich“ (anonym): Wer abgestimmt hat und was gewählt wurde, steht getrennt:
//   - eine Zeile je Person: person = Name, auswahl = leer (damit jede Person nur einmal abstimmt)
//   - eine Zeile je Umfrage: person = leer, auswahl = "summe:3|0|5" (nur Zahlen je Antwort, ohne Name und Zeit der Stimmen)
//   Eine Stimme lässt sich darum nicht mehr ändern.
// Die App bekommt bei anonymen Umfragen nie eine Auswahl zu einem Namen, auch nicht bei alten Stimmen von vor 1.4.2.
// Alte Stimmen trennt "umfragenAnonymisieren" (einmal im Editor ausführen).

var SUMME_VORSATZ = 'summe:';

function umfrageOptionen(u) {
  return textVon(u.optionen).split('\n').map(function (t) { return t.trim(); }).filter(Boolean);
}

// "0,2" -> [0, 2]. Bricht ab, wenn etwas nicht zur Umfrage passt.
function umfrageAuswahl(u, v) {
  var anzahl = umfrageOptionen(u).length;
  var liste = textVon(v).split(',').map(function (t) { return t.trim(); }).filter(Boolean);
  var gesehen = {};
  liste.forEach(function (t) {
    if (!/^\d{1,2}$/.test(t) || Number(t) >= anzahl || gesehen[Number(t)]) fehler('ungueltig', 'Diese Antwort gibt es in der Umfrage nicht.');
    gesehen[Number(t)] = true;
  });
  if (!liste.length) fehler('ungueltig', 'Bitte eine Antwort auswählen.');
  if (liste.length > 1 && !truthy(u.mehrfach)) fehler('ungueltig', 'Bei dieser Umfrage geht nur eine Antwort.');
  return liste.map(Number);
}

function istSumme(z) {
  return textVon(z.auswahl).indexOf(SUMME_VORSATZ) === 0;
}

// Zahlen je Antwort aus der Summen-Zeile und aus alten Stimmen, bei denen die Auswahl noch beim Namen steht
function umfrageZahlen(u, zeilen) {
  var zahlen = umfrageOptionen(u).map(function () { return 0; });
  zeilen.forEach(function (z) {
    if (istSumme(z)) {
      textVon(z.auswahl).slice(SUMME_VORSATZ.length).split('|').forEach(function (n, i) {
        if (i < zahlen.length) zahlen[i] += Number(n) || 0;
      });
    } else {
      textVon(z.auswahl).split(',').forEach(function (t) {
        if (/^\s*\d+\s*$/.test(t) && Number(t) < zahlen.length) zahlen[Number(t)] += 1;
      });
    }
  });
  return zahlen;
}

function umfrageZeilen(zeilen, gid, umfrageId) {
  return zeilen.filter(function (z) {
    return String(z.gruppe_id) === String(gid) && !truthy(z.geloescht) && String(z.umfrage_id) === String(umfrageId);
  });
}

// Schreibt die Summen-Zeile (ändern oder neu). Zeit und Name kommen aus der Umfrage, nicht von der Stimme.
function umfrageSummeSchreiben(ctx, t, u, zeilen, zahlen) {
  var text = SUMME_VORSATZ + zahlen.join('|');
  var da = zeilen.filter(istSumme)[0];
  if (da) {
    t.sh.getRange(da._zeile, t.kopf.indexOf('auswahl') + 1).setValue(text);
    return;
  }
  var o = neuerEintrag('Umfrage_Antworten', ctx, { umfrage_id: String(u.id), person: '', auswahl: text }, 'App', textVon(u.erstellt_am) || jetzt());
  anhaengen(t.sh, [zeilenArray(t.kopf, o)]);
}

// create: neue Stimme
function aktionAbstimmen(ctx, p) {
  var anzeige = anzeigename(p);
  pruefeFelder('Umfrage_Antworten', p.daten);
  var person = typisieren(p.daten.person, 'person', 'Umfrage_Antworten').trim();
  if (!person) fehler('ungueltig', 'Bitte zuerst einen Namen angeben („Name ändern“).');
  return mitSperre(function () {
    var ut = lies('Umfragen');
    var u = eintragFinden(ut, ctx, p.daten.umfrage_id);
    if (truthy(u.beendet)) fehler('ungueltig', 'Diese Umfrage ist beendet.');
    var wahl = umfrageAuswahl(u, p.daten.auswahl);
    var t = lies('Umfrage_Antworten');
    pruefeKopf('Umfrage_Antworten', t.kopf);
    var zeilen = umfrageZeilen(t.zeilen, ctx.gruppe_id, u.id);
    if (zeilen.some(function (z) { return !istSumme(z) && textKlein(z.person) === textKlein(person); })) {
      fehler('ungueltig', 'Unter dem Namen „' + person + '“ wurde schon abgestimmt.');
    }
    var namentlich = truthy(u.namentlich);
    var o = neuerEintrag('Umfrage_Antworten', ctx, {
      umfrage_id: String(u.id), person: person, auswahl: namentlich ? wahl.join(',') : ''
    }, anzeige, jetzt());
    if (!namentlich) {
      // Nur die Summen-Zeile zählen: Alte Stimmen mit Name stehen noch einzeln da und würden sonst doppelt zählen
      var zahlen = umfrageZahlen(u, zeilen.filter(istSumme));
      wahl.forEach(function (i) { zahlen[i] += 1; });
      umfrageSummeSchreiben(ctx, t, u, zeilen, zahlen);
    }
    anhaengen(t.sh, [zeilenArray(t.kopf, o)]);
    protokoll(ctx, 'create', 'Umfrage_Antworten', [o.id], anzeige);
    return o;
  });
}

// update: eigene Stimme ändern, nur bei namentlichen Umfragen (innerhalb der Sperre von aktionUpdate)
function umfrageStimmePruefen(ctx, z, neu, anzeige) {
  if (Object.keys(neu).some(function (sp) { return sp !== 'auswahl'; })) fehler('ungueltig', 'Bei einer Stimme lässt sich nur die Auswahl ändern.');
  if (istSumme(z)) fehler('ungueltig', 'Dieser Eintrag lässt sich nicht ändern.');
  var u = eintragFinden(lies('Umfragen'), ctx, z.umfrage_id);
  if (truthy(u.beendet)) fehler('ungueltig', 'Diese Umfrage ist beendet.');
  if (!truthy(u.namentlich)) fehler('ungueltig', 'Bei anonymen Umfragen lässt sich eine Stimme nicht mehr ändern.');
  if (textKlein(z.person) !== textKlein(anzeige)) fehler('ungueltig', 'Das ist nicht deine Stimme.');
  neu.auswahl = umfrageAuswahl(u, neu.auswahl).join(',');
}

// update einer Umfrage: Nach der ersten Stimme bleiben Antworten und „namentlich“ fest
function umfrageAenderungPruefen(ctx, z, neu) {
  if (!neu.hasOwnProperty('optionen') && !neu.hasOwnProperty('namentlich')) return;
  if (umfrageZeilen(lies('Umfrage_Antworten').zeilen, ctx.gruppe_id, z.id).length) {
    fehler('ungueltig', 'Es wurde schon abgestimmt. Die Antworten und „namentlich“ lassen sich nicht mehr ändern.');
  }
}

// Lesen: So gehen die Stimmen an die App. zeilen = schon gefilterte Zeilen der Gruppe (Daten.gs).
// Anonyme Umfragen: Namen ohne Auswahl, dazu je Umfrage eine Zeile mit "summe" (immer, auch ohne Stimmen).
function umfrageListe(gid, zeilen) {
  var namentlich = {};
  var ergebnis = [];
  var umfragen = liesGemerkt('Umfragen').zeilen.filter(function (u) {
    return String(u.gruppe_id) === String(gid) && !truthy(u.geloescht);
  });
  umfragen.forEach(function (u) { if (truthy(u.namentlich)) namentlich[String(u.id)] = true; });
  zeilen.forEach(function (z) {
    if (istSumme(z)) return;
    if (!namentlich[String(z.umfrage_id)] && !truthy(z.geloescht)) z.auswahl = '';
    ergebnis.push(z);
  });
  var alle = liesGemerkt('Umfrage_Antworten').zeilen;
  umfragen.forEach(function (u) {
    if (namentlich[String(u.id)]) return;
    ergebnis.push({
      id: 'summe_' + u.id, gruppe_id: String(gid), umfrage_id: String(u.id), person: '', auswahl: '',
      summe: umfrageZahlen(u, umfrageZeilen(alle, gid, u.id)).join('|'), geloescht: false
    });
  });
  return ergebnis;
}

// EINMAL im Editor ausführen (nach dem Einspielen von 1.4.2): trennt bei alten anonymen Umfragen Name und Auswahl.
// Mehrmals ausführen schadet nicht.
function umfragenAnonymisieren() {
  mitSperre(function () {
    var t = lies('Umfrage_Antworten');
    pruefeKopf('Umfrage_Antworten', t.kopf);
    var umfragen = lies('Umfragen').zeilen;
    var bekannt = {};
    var getrennt = 0;
    umfragen.forEach(function (u) {
      bekannt[String(u.id)] = true;
      if (truthy(u.namentlich)) return;
      var ctx = { gruppe_id: u.gruppe_id };
      var zeilen = umfrageZeilen(t.zeilen, u.gruppe_id, u.id);
      var alt = zeilen.filter(function (z) { return !istSumme(z) && textVon(z.auswahl) !== ''; });
      if (!alt.length) return;
      umfrageSummeSchreiben(ctx, t, u, zeilen, umfrageZahlen(u, zeilen));
      schreibeSpalten(t, alt, { auswahl: '' });
      getrennt += alt.length;
    });
    // Gelöschte Stimmen und Stimmen zu Umfragen, die es nicht mehr gibt: Auswahl leeren
    var rest = t.zeilen.filter(function (z) {
      return textVon(z.auswahl) !== '' && !istSumme(z) && (!bekannt[String(z.umfrage_id)] || truthy(z.geloescht));
    });
    schreibeSpalten(t, rest, { auswahl: '' });
    Logger.log('Fertig: ' + getrennt + ' Stimmen getrennt, ' + rest.length + ' alte Reste geleert.');
  });
}
