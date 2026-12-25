// Personen.gs – „Person entfernen“ im Sheet-Menü „AktionsDeck“ (seit 1.4.3): entfernt einen Namen aus den Daten einer Gruppe.
// Für den Fall, dass jemand austritt oder um Löschung bittet. Nur im Sheet, nicht in der App.
// - Einträge bleiben. Statt des Namens steht dort NAME_INAKTIV (Aufraeumen.gs), auch im Log.
// - Bei Verantwortlichen fällt der Name aus der Liste. Die Karte im Team und die Kapazität werden gelöscht.
// - Protokolle ändert das Skript nie. Es nennt nur die Zeilen, in denen der Name noch in einem Text steht.

var PERSON_LISTEN = { ToDos: ['verantwortlich'], Meilensteine: ['verantwortlich'], Mobi_Plan: ['verantwortlich'] };
var PERSON_FELDER = {
  Ausleihe: ['person'], Umfrage_Antworten: ['person'], ToDos: ['erledigt_von'], Finanzen: ['bezahlt_von'], Reden: ['redner']
};

function personEntfernen() {
  var ui = SpreadsheetApp.getUi();
  try {
    var r1 = ui.prompt('Person entfernen', 'Abkürzung der Gruppe (zum Beispiel fff):', ui.ButtonSet.OK_CANCEL);
    if (r1.getSelectedButton() !== ui.Button.OK) return;
    var g = lies('Gruppen').zeilen.filter(function (z) { return textKlein(z.kurzname) === textKlein(r1.getResponseText()); })[0];
    if (!g || !textKlein(r1.getResponseText())) { ui.alert('Diese Gruppe gibt es nicht. Es wurde nichts geändert.'); return; }
    var r2 = ui.prompt('Person entfernen', 'Name der Person, genau wie in der App:', ui.ButtonSet.OK_CANCEL);
    if (r2.getSelectedButton() !== ui.Button.OK) return;
    var name = textVon(r2.getResponseText());
    if (name.length < 2 || textKlein(name) === textKlein(NAME_INAKTIV) || textKlein(name) === textKlein(NAME_ENTFERNT)) {
      ui.alert('Bitte einen Namen mit mindestens 2 Zeichen angeben. Es wurde nichts geändert.');
      return;
    }
    var vorher = personLauf(g.gruppe_id, name, false);
    if (!vorher.summe) {
      ui.alert('„' + name + '“ kommt bei ' + g.name + ' in keinem Namensfeld vor.' + personTexte(vorher.texte));
      return;
    }
    var ok = ui.alert('„' + name + '“ bei ' + g.name + ' wirklich entfernen?',
      'Betroffen:\n' + vorher.zeilen.join('\n') +
      '\n\nDie Einträge bleiben, der Name verschwindet. Das lässt sich nur über den Versionsverlauf rückgängig machen. ' +
      'Heißen zwei Personen in der Gruppe so, trifft es beide.', ui.ButtonSet.YES_NO);
    if (ok !== ui.Button.YES) return;
    var e = mitSperre(function () { return personLauf(g.gruppe_id, name, true); });
    ui.alert('„' + name + '“ ist entfernt (' + e.summe + ' Stellen).' + personTexte(e.texte));
  } catch (e2) {
    ui.alert('FEHLER: ' + (e2 && e2.message ? e2.message : e2) + '\n\nBitte diesen Text kopieren und mir schicken.');
  }
}

function personTexte(texte) {
  if (!texte.length) return '';
  return '\n\nDer Name steht noch in Texten. Diese Stellen ändert das Skript nicht, bitte selbst ansehen:\n' +
    texte.slice(0, 20).join('\n') + (texte.length > 20 ? '\n… und ' + (texte.length - 20) + ' weitere' : '');
}

// Kommt der Name als ganzes Wort im Text vor? („Ben“ nicht in „Bente“)
function personImText(text, name) {
  var t = String(text).toLowerCase();
  var n = name.toLowerCase();
  function buchstabe(c) { return c !== '' && (/[0-9_]/.test(c) || c.toLowerCase() !== c.toUpperCase()); }
  for (var i = t.indexOf(n); i >= 0; i = t.indexOf(n, i + 1)) {
    if (!buchstabe(t.charAt(i - 1)) && !buchstabe(t.charAt(i + n.length))) return true;
  }
  return false;
}

// echt = false: nur zählen. Gibt { summe, zeilen (Text je Tab), texte (Fundstellen in freien Texten) } zurück.
function personLauf(gid, name, echt) {
  var k = textKlein(name);
  var summe = 0;
  var zeilenText = [];
  var texte = [];

  Object.keys(TABELLEN).forEach(function (tab) {
    var t = lies(tab);
    pruefeKopf(tab, t.kopf);
    var eigene = t.zeilen.filter(function (z) { return String(z.gruppe_id) === String(gid); });
    var n = 0;

    if (tab !== 'Protokolle') {
      if (tab === 'Personen') n += personKarten(t, eigene, gid, k, echt);
      ['erstellt_von', 'geaendert_von'].concat(PERSON_FELDER[tab] || []).forEach(function (sp) {
        var liste = eigene.filter(function (z) { return textKlein(z[sp]) === k; });
        n += liste.length;
        var felder = {};
        felder[sp] = NAME_INAKTIV;
        if (echt) schreibeSpalten(t, liste, felder);
        liste.forEach(function (z) { z[sp] = NAME_INAKTIV; });
      });
      (PERSON_LISTEN[tab] || []).forEach(function (sp) {
        var liste = eigene.filter(function (z) {
          var w = teamNamenErsetzen(z[sp], name, '');
          if (w === null) return false;
          z._neu = {};
          z._neu[sp] = w;
          return true;
        });
        n += liste.length;
        if (echt) teamZellenSchreiben(t, liste);
        liste.forEach(function (z) { z[sp] = z._neu[sp]; delete z._neu; });
      });
    }
    if (n) zeilenText.push(tab + ': ' + n);
    summe += n;

    // Freie Texte: nur melden
    var spalten = tab === 'Protokolle' ? TABELLEN[tab].concat(['erstellt_von', 'geaendert_von']) : TABELLEN[tab];
    eigene.forEach(function (z) {
      var wo = spalten.filter(function (sp) { return typeof z[sp] === 'string' && personImText(z[sp], name); });
      if (wo.length) texte.push('Tab ' + tab + ', Zeile ' + z._zeile + ' (' + wo.join(', ') + ')');
    });
  });

  var log = lies('Log');
  var logZeilen = log.zeilen.filter(function (z) { return String(z.gruppe_id) === String(gid) && textKlein(z.anzeigename) === k; });
  if (logZeilen.length) zeilenText.push('Log: ' + logZeilen.length);
  if (echt) schreibeSpalten(log, logZeilen, { anzeigename: NAME_INAKTIV });
  summe += logZeilen.length;
  if (echt && summe) protokoll({ gruppe_id: gid }, 'person_entfernt', '', [''], 'Admin im Sheet');
  return { summe: summe, zeilen: zeilenText, texte: texte };
}

// Karte im Team (Tab Personen) und ihre Kapazität: Name und Notiz leeren, dann wie „Mich austragen“ löschen
function personKarten(t, eigene, gid, k, echt) {
  var karten = eigene.filter(function (z) { return textKlein(z.name) === k; });
  if (!karten.length) return 0;
  var ids = {};
  karten.forEach(function (z) { ids[String(z.id)] = true; z.name = NAME_INAKTIV; z.notiz = ''; });
  if (!echt) return karten.length;
  var zeit = jetzt();
  schreibeSpalten(t, karten, { name: NAME_INAKTIV, rollen: '', notiz: '', geloescht: true, geaendert_am: zeit });
  var kt = lies('Kapazitaet');
  schreibeSpalten(kt, kt.zeilen.filter(function (z) { return String(z.gruppe_id) === String(gid) && ids[String(z.person_id)]; }),
    { notiz: '', geloescht: true, geaendert_am: zeit });
  return karten.length;
}
