import { SHOP, IKON, esc, fuellen, euro } from '../vorlage.mjs';

const ENTWURF = SHOP.entwurf;

export const warenkorb = () => ({
  pfad: 'warenkorb.html', titel: 'Warenkorb', js: ['vorschau', 'korb'], verborgen: true,
  text: 'Ihr Warenkorb.',
  inhalt: (w) => `<div class="huelle">
<div class="seitenkopf"><h1>Warenkorb</h1></div>
<div id="korb-voll" hidden><div class="korb-raster">
<div><ul class="posten" id="posten"></ul><p style="margin:20px 0 0"><a href="${w}sortiment.html">Weiter einkaufen</a></p></div>
<aside class="summe klebt" aria-labelledby="summe-t"><h2 id="summe-t">Zusammen</h2><div id="summe"></div>
<a class="knopf voll ganz" href="${w}kasse.html" style="margin-top:18px">Zur Kasse</a>
<p class="leise" style="margin:14px 0 0">Bestellen Sie mehrere Artikel, zahlen Sie den Versand nur einmal. <a href="${w}versand-zahlung.html">Versand und Zahlung</a></p></aside>
</div></div>
<div id="korb-leer" hidden><p class="vorspann">Noch ist nichts drin.</p><div class="knopfreihe"><a class="knopf voll" href="${w}sortiment.html">Sortiment ansehen</a><a class="knopf" href="${w}stadtkarte.html">Stadtkarte gestalten</a></div></div>
<p class="unsichtbar" role="status" id="korb-meldung"></p>
<noscript><p class="meldung warnung">Für den Warenkorb braucht Ihr Browser JavaScript. Sie können auch per E-Mail bestellen: ${fuellen('{{E-MAIL}}', w)}</p></noscript>
</div>`,
});

const feld = (id, name, { auto = '', typ = 'text', hilfe = '', max = 80, modus = '', frei = false, wert = '' } = {}) => `<label class="feld"><span>${name}${frei ? ' <span class="leise">(freiwillig)</span>' : ''}</span><input class="eingabe" id="${id}" name="${id}" type="${typ}" maxlength="${max}"${auto ? ` autocomplete="${auto}"` : ''}${modus ? ` inputmode="${modus}"` : ''}${wert ? ` value="${wert}"` : ''}${frei ? '' : ' required'}>${hilfe ? `<small>${hilfe}</small>` : ''}</label>`;

export const kasse = () => ({
  pfad: 'kasse.html', titel: 'Kasse', js: ['vorschau', 'kasse'], verborgen: true, klasse: 'kassenseite',
  text: 'Adresse, Zahlung und Bestellübersicht.',
  inhalt: (w) => `<div class="huelle">
<div class="seitenkopf"><h1 id="kassentitel" tabindex="-1">Kasse</h1>
<ol class="weg-kasse" id="weg"><li data-s="adresse" aria-current="step">Adresse</li><li data-s="pruefen">Prüfen</li><li data-s="fertig">Fertig</li></ol></div>

<div id="schritt-adresse"><div class="korb-raster kasse">
<form id="adressform" novalidate>
<p class="vorspann">Wir liefern an Adressen in Deutschland. Sie zahlen mit ${esc(SHOP.zahlungsart)}. <a href="${w}versand-zahlung.html" target="_blank">Versand und Zahlung</a></p>
<div class="block"><h2>Lieferung</h2>
<fieldset class="wahl" id="lieferart"><legend class="unsichtbar">Wie möchten Sie die Ware bekommen?</legend><div class="wahl-reihe">
<label><input type="radio" name="lieferart" value="versand" checked><span>Versand<small data-versandtext></small></span></label>
${SHOP.abholung ? '<label><input type="radio" name="lieferart" value="abholung"><span>Abholung in Rostock<small>kostenlos, Termin nach Absprache</small></span></label>' : ''}
</div></fieldset></div>
<div class="block"><h2 id="adresse-t">Ihre Lieferadresse</h2>
<p class="leise" id="abhol-text" hidden>Bei Abholung brauchen wir nur die Adresse für Ihre Rechnung. Den Termin stimmen wir mit Ihnen ab, sobald alles fertig ist.</p>
${feld('name', 'Vor- und Nachname', { auto: 'name' })}
${feld('zusatz', 'Firma oder Adresszusatz', { auto: 'address-line2', frei: true })}
${feld('strasse', 'Straße und Hausnummer', { auto: 'address-line1' })}
<div class="paar eins-zwei">${feld('plz', 'Postleitzahl', { auto: 'postal-code', modus: 'numeric', max: 5 })}${feld('ort', 'Ort', { auto: 'address-level2' })}</div>
${feld('email', 'E-Mail-Adresse', { auto: 'email', typ: 'email', modus: 'email', max: 120, hilfe: 'für die Bestätigung und falls wir eine Frage haben' })}
${feld('telefon', 'Telefon', { auto: 'tel', typ: 'tel', modus: 'tel', max: 30, frei: true })}
<label class="haken"><input type="checkbox" id="andere"><span>Die Rechnung geht an eine andere Adresse</span></label>
<div id="rechnung" hidden style="padding-top:14px">
${feld('r_name', 'Name oder Firma', { auto: 'billing name' })}
${feld('r_strasse', 'Straße und Hausnummer', { auto: 'billing address-line1' })}
<div class="paar eins-zwei">${feld('r_plz', 'Postleitzahl', { auto: 'billing postal-code', max: 10 })}${feld('r_ort', 'Ort', { auto: 'billing address-level2' })}</div>
${feld('r_land', 'Land', { auto: 'billing country-name', wert: 'Deutschland' })}
</div></div>
<div class="block"><h2>Zahlung</h2>
<label class="zahlart"><input type="radio" name="zahlung" value="${esc(SHOP.zahlungsart)}" checked><span><strong>${esc(SHOP.zahlungsart)}</strong><br>Sie geben den Betrag mit der Bestellung frei. Wir buchen ihn erst ab, wenn wir Ihre Bestellung annehmen.</span></label>
</div>
<div class="block"><label class="feld"><span>Nachricht an uns <span class="leise">(freiwillig)</span></span><textarea class="eingabe" id="nachricht" maxlength="600"></textarea></label></div>
<div class="knopfreihe"><button class="knopf voll" type="submit" disabled data-bereit>Weiter zur Übersicht</button><a class="knopf still" href="${w}warenkorb.html">Zurück zum Warenkorb</a></div>
</form>
<aside class="summe klebt" aria-labelledby="s1"><h2 id="s1">Ihre Bestellung</h2><div data-summe></div></aside>
</div></div>

<div id="schritt-pruefen" class="pruefen" hidden>
<div id="kassen-meldung" role="alert"></div>
<div class="vorab">
<p>Es gelten unsere <a href="${w}agb.html" target="_blank">AGB</a>. Hier finden Sie die <a href="${w}widerrufsbelehrung.html" target="_blank">Widerrufsbelehrung</a>, die <a href="${w}datenschutz.html" target="_blank">Datenschutzerklärung</a> und <a href="${w}gewaehrleistung.html" target="_blank">Ihre gesetzlichen Gewährleistungsrechte</a>.</p>
<button type="button" class="eu-knopf" id="eu-gross" aria-label="Hinweis zur gesetzlichen Gewährleistung vergrößern"><img class="eu-hinweis" src="${w}bilder/eu-gewaehrleistung.png" width="1654" height="2339" alt="Hinweis der Europäischen Union zur gesetzlichen Gewährleistung: In der EU haben Sie Anspruch auf mindestens zwei Jahre gesetzliche Gewährleistung. Der volle Text steht als PDF auf der Seite „Ihre gesetzlichen Gewährleistungsrechte“."></button>
<div id="haken-liste" class="block"></div>
</div>
<form id="bestellform" novalidate>
<section class="uebersicht" aria-labelledby="ueb"><h2 id="ueb">Ihre Bestellung im Überblick</h2><div id="ueb-inhalt"></div></section>
<button class="knopf voll ganz bestellen" type="submit" id="bestellen">zahlungspflichtig bestellen</button>
</form>
</div>

<div id="schritt-fertig" class="lesen" hidden></div>
<div id="kasse-leer" hidden><p class="vorspann">Ihr Warenkorb ist leer.</p><a class="knopf voll" href="${w}sortiment.html">Sortiment ansehen</a></div>
<noscript><p class="meldung warnung">Für die Kasse braucht Ihr Browser JavaScript. Sie können auch per E-Mail bestellen: ${fuellen('{{E-MAIL}}', w)}</p></noscript>
</div>`,
});

export const widerrufen = () => ({
  pfad: 'widerrufen.html', titel: 'Vertrag widerrufen', js: ['widerruf'],
  text: 'Hier widerrufen Sie Ihre Bestellung, ohne Anmeldung und ohne Angabe von Gründen.',
  inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1 id="wt" tabindex="-1">Vertrag widerrufen</h1></div><div class="schmal">
<form id="w-form" novalidate>
<p class="vorspann">Hier können Sie Ihre Bestellung innerhalb der Widerrufsfrist widerrufen. Nicht widerrufen können Sie Ware, die wir nach Ihren Angaben gefertigt haben. Einzelheiten stehen in der <a href="${w}widerrufsbelehrung.html">Widerrufsbelehrung</a>.</p>
${feld('w_name', 'Ihr Name', { auto: 'name' })}
${feld('w_nummer', 'Bestellnummer', { max: 40, hilfe: `steht in der Bestätigung, zum Beispiel ${SHOP.kuerzel}-270115-7K3Q` })}
<fieldset class="wahl"><legend>Was möchten Sie widerrufen?</legend><div class="wahl-reihe"><label><input type="radio" name="w_was" value="alles" checked><span>Die ganze Bestellung</span></label><label><input type="radio" name="w_was" value="teil"><span>Nur diese Artikel</span></label></div></fieldset>
<div id="w-teil" hidden><label class="feld"><span>Welche Artikel?</span><textarea class="eingabe" id="w_artikel" maxlength="600"></textarea></label></div>
${feld('w_mail', 'E-Mail-Adresse für die Bestätigung', { auto: 'email', typ: 'email', modus: 'email', max: 120 })}
<label class="feld"><span>Nachricht <span class="leise">(freiwillig)</span></span><textarea class="eingabe" id="w_text" maxlength="1000"></textarea></label>
<button class="knopf voll" type="submit" disabled data-bereit>Weiter</button>
</form>
<div id="w-pruefen" hidden><p>Bitte prüfen Sie Ihre Angaben. Mit dem Knopf darunter erklären Sie den Widerruf.</p><dl class="angaben" id="w-angaben"></dl><div class="knopfreihe" style="margin-top:24px"><button class="knopf voll" type="button" id="w-ja">Widerruf bestätigen</button><button class="knopf still" type="button" id="w-zurueck">Angaben ändern</button></div></div>
<div id="w-fertig" hidden></div>
<noscript><p class="meldung warnung">Ohne JavaScript funktioniert dieses Formular nicht. Schicken Sie uns Ihren Widerruf bitte per E-Mail: ${fuellen('{{E-MAIL}}', w)}</p></noscript>
</div></div>`,
});
