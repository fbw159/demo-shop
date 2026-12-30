import { marked } from 'marked';
import fs from 'node:fs';
import path from 'node:path';
import { SHOP, HIER, IKON, esc, euro, trenn, fuellen, bild, hatFotos, STEUER } from '../vorlage.mjs';
import { FARBEN, FARBEN_PETG, GESTALTEN, PRODUKTE } from '../daten/produkte.mjs';

const SEITE = (id) => `${PRODUKTE.find((p) => p.id === id).slug}.html`;

/** Rechtstext aus recht/*.md: Überschriften eine Ebene tiefer, Tabellen seitlich scrollbar, Anker für die Kapitel. */
function recht(name, w) {
  let roh = fs.readFileSync(path.join(HIER, 'recht', `${name}.md`), 'utf8');
  // In der Belehrung selbst gehört die ausgeschriebene Adresse der Widerrufsfunktion hin (Muster zu Art. 246a § 1 Abs. 2 EGBGB)
  if (name === 'widerruf') roh = roh.replace('{{LINK WIDERRUF}} ausüben', `<a href="${w}widerrufen.html">{{DOMAIN}}/widerrufen.html</a> ausüben`);
  const md = fuellen(roh, w).replace(/\(\*\)/g, '(&#42;)');      // „(*)“ im Muster-Formular ist kein Markdown
  const r = new marked.Renderer();
  r.heading = function h({ tokens, depth }) { const t = this.parser.parseInline(tokens); const id = t.replace(/<[^>]+>/g, '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return `<h${depth + 1} id="${id}">${t}</h${depth + 1}>\n`; };
  const html = marked.parse(md, { renderer: r, gfm: true });
  return stapeln(html.replace(/<table>/g, '<div class="tabelle" tabindex="0"><table>').replace(/<\/table>/g, '</table></div>').replace(/<div class="tabelle"><div class="tabelle" tabindex="0">/g, '<div class="tabelle" tabindex="0">').replace(/<\/table><\/div><\/div>/g, '</table></div>').replace(/<th>\s*<\/th>/g, '<td></td>'));
}
/** Tabellen ab drei Spalten stehen am Handy untereinander. Dafür bekommt jede Zelle den Namen ihrer Spalte mit. */
function stapeln(html) {
  return html.replace(/<div class="tabelle"[^>]*><table>[\s\S]*?<\/table><\/div>/g, (t) => {
    const namen = [...t.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
    if (namen.length < 3) return t;
    return t.replace('class="tabelle"', 'class="tabelle drei"').replace(/<tr>[\s\S]*?<\/tr>/g, (z) => { let i = -1; return z.replace(/<td>/g, () => (++i ? `<td data-spalte="${namen[i]}">` : '<td>')); });
  });
}
const rechtsseite = (pfad, titel, text, datei, extra = {}) => ({
  pfad, titel, text, klasse: 'rechtsseite',
  inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1>${trenn(titel)}</h1>${extra.vor ? `<p class="vorspann">${extra.vor(w)}</p>` : ''}</div><div class="lesen">${extra.davor ? extra.davor(w) : ''}${recht(datei, w)}${extra.danach ? extra.danach(w) : ''}</div></div>`,
});

export const agb = () => rechtsseite('agb.html', 'Allgemeine Geschäftsbedingungen', `Die Bedingungen für Bestellungen bei ${SHOP.name}.`, 'agb');
export const datenschutz = () => rechtsseite('datenschutz.html', 'Datenschutzerklärung', 'Welche Daten wir brauchen, wofür, wie lange und welche Rechte Sie haben.', 'datenschutz');
export const impressum = () => rechtsseite('impressum.html', 'Impressum', `Anbieter und Kontakt von ${SHOP.name}.`, 'impressum');
export const widerruf = () => rechtsseite('widerrufsbelehrung.html', 'Widerrufsbelehrung', 'Was Sie innerhalb von 14 Tagen widerrufen können und wie das geht.', 'widerruf', { davor: (w) => `<p><a class="knopf" href="${w}widerrufen.html">Vertrag widerrufen</a></p>` });
export const versand = () => rechtsseite('versand-zahlung.html', 'Versand und Zahlung', 'Versandkosten, Lieferzeiten, Abholung in Rostock und Zahlung.', 'versand');
export const nichtDrucken = () => rechtsseite('was-wir-nicht-drucken.html', 'Was wir nicht drucken', 'Diese Dinge drucken wir nicht, auch nicht nach Ihrer Datei.', 'nicht_drucken', { danach: (w) => `<p><a href="${w}kontakt.html">Zum Kontakt</a></p>` });
export const quellen = () => rechtsseite('quellen-lizenzen.html', 'Quellen und Lizenzen', 'Kartendaten, Marken, Bilder, Schriften und Software.', 'quellen', { danach: (w) => `<p><strong>Bilder.</strong> ${hatFotos ? 'Bilder mit dem Hinweis „Ansicht am Computer“ sind aus unseren Druckdaten entstanden, es sind keine Fotos.' : 'Alle Produktbilder sind am Computer aus unseren Druckdaten entstanden, es sind keine Fotos.'} Die Stadtkarte auf den Bildern zeigt die Rostocker Südstadt: © OpenStreetMap-Mitwirkende (ODbL), © GeoBasis-DE / BKG ${SHOP.angaben.JAHR} und © GeoBasis-DE/M-V 2025, Daten verändert. Das Beispielfoto beim Leuchtbild${SHOP.zeige.lampe ? ' und bei der Lampe' : ''} hat Stefan van der Walt aufgenommen und unter <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.de">CC0</a> freigegeben.</p>
${SHOP.zeige.reliefkarte ? `<p id="reliefkarten"><strong>Reliefkarten auf den Bildern.</strong> Zugspitze, Königssee und Rügen, für den Druck vereinfacht, Höhen angepasst. Die Strecke auf dem Bild mit der roten Linie ist ein Beispiel und keine echte Tour.</p>
<ul class="punkte"><li>Höhen: © GeoBasis-DE / BKG ${SHOP.angaben.JAHR} (Daten verändert), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, Geländemodell DGM5 (<a href="https://basemap.de">basemap.de</a>)</li>
<li>Höhen außerhalb Deutschlands über <a href="https://mapterhorn.com">Mapterhorn</a>, Daten verändert, alle unter CC BY 4.0: BEV – Bundesamt für Eich- und Vermessungswesen (Digitales Geländehöhenmodell), Land Salzburg (Digitales Geländemodell 1 m), geoland.at / Land Kärnten (Digital Elevation Model Austria), Bayerische Vermessungsverwaltung (Digitales Geländemodell 1 m)</li>
<li>Copernicus GLO-30: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</li>
<li>Rügen außerdem: Terrain Tiles (Mapzen, AWS Open Data). EU-DEM: produced using Copernicus data and information funded by the European Union; 3DEP, SRTM and GMTED2010 data courtesy of the U.S. Geological Survey; ETOPO1: U.S. National Oceanic and Atmospheric Administration</li>
<li>Gewässer: © OpenStreetMap-Mitwirkende, <a href="https://www.openstreetmap.org/copyright">Open Database License (ODbL)</a></li></ul>
` : ''}<p><strong>Schriften.</strong> Archivo, Fira Sans und Pacifico, dazu für die Namen auf den Lesezeichen veränderte Fassungen von M PLUS Rounded 1c, Aleo, Sriracha, Leckerli One und Bangers. Alle stehen unter der SIL Open Font License 1.1.</p>
<p><strong>Hinweis zur Gewährleistung.</strong> Das Zeichen auf der Seite <a href="${w}gewaehrleistung.html">„Ihre gesetzlichen Gewährleistungsrechte“</a> stammt unverändert von der Europäischen Kommission.</p>` });

export const gewaehrleistung = () => ({
  pfad: 'gewaehrleistung.html', titel: 'Ihre gesetzlichen Gewährleistungsrechte', text: 'Der Hinweis der Europäischen Union zur gesetzlichen Gewährleistung.', klasse: 'rechtsseite',
  inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1>${trenn('Ihre gesetzlichen Gewährleistungsrechte')}</h1></div><div class="lesen">
<p><a href="${w}bilder/eu-gewaehrleistung.png"><img src="${w}bilder/eu-gewaehrleistung.png" width="1654" height="2339" alt="Hinweis der Europäischen Union zur gesetzlichen Gewährleistung für Waren" style="border:1px solid var(--linie)"></a></p>
<p>Mehr dazu auf der Seite der Europäischen Union: <a href="https://europa.eu/youreurope/garantien">europa.eu/youreurope/garantien</a></p>
<p><a href="${w}dokumente/EU-Hinweis_Gewaehrleistung.pdf">Den Hinweis als PDF öffnen</a></p>
<h2>Bei uns</h2>
<p>Für Verbraucher gelten die gesetzlichen Rechte bei Mängeln, zwei Jahre ab der Lieferung. Das gilt auch für Stücke, die wir nach Ihren Angaben gefertigt haben. Etwas stimmt nicht? <a href="${w}kontakt.html">Schreiben Sie uns</a>, am besten mit einem Foto und der Bestellnummer.</p></div></div>`,
});

export const ueberUns = () => {
  const kurz = SHOP.name.replace(/\s*3D$/i, '');          // „WeseBro 3D“ -> „WeseBro“ für die Überschrift zum Namen
  const wichtig = [
    ['Faire und transparente Preise', (w) => `Unsere Produkte haben feste Preise. Bei individuellen <a href="${w}druckauftrag.html">Druckaufträgen</a> erhalten Sie für geeignete Dateien direkt eine erste Preiseinschätzung.`],
    ['Keine großen Stückzahlen nötig', () => 'Ob Einzelstück oder mehrere Exemplare – wir kümmern uns auch um kleine Aufträge.'],
    ['Ehrliche Einschätzung', () => 'Nicht jede Idee eignet sich für den 3D-Druck. Wenn wir glauben, dass es eine bessere Lösung gibt, sagen wir das auch.'],
    ['Qualität statt Masse', () => 'Bevor ein Druck auf die Reise geht, wird er von uns kontrolliert. Schließlich soll am Ende nicht nur der Drucker zufrieden sein.'],
  ];
  return {
    pfad: 'ueber-uns.html', titel: 'Über uns', text: `Wer hinter ${SHOP.name} steht, was uns wichtig ist und wie 3D-Druck funktioniert.`,
    inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1>Zwei Rostocker, eine Leidenschaft für 3D-Druck</h1><p class="vorspann">Wir sind Börje und Lennart und kommen aus Rostock. Was 2019 als gemeinsames Interesse am 3D-Druck angefangen hat, ist mit ${esc(SHOP.name)} zu unserem eigenen kleinen Projekt geworden. Neben unseren eigentlichen Berufen fertigen wir hier eigene Produkte und individuelle Drucke – mit viel Freude am Detail und dem Anspruch, gute Ergebnisse abzuliefern.</p></div>
<div class="bild ton-e gruppe"><img src="${w}bilder/gruppe-1000.webp" srcset="${w}bilder/gruppe-1000.webp 1000w, ${w}bilder/gruppe-2000.webp 2000w" sizes="(min-width: 1360px) 1250px, 100vw" width="2000" height="840" alt="Stadtkarte, beide Leuchttürme, Namensschild, Untersetzer, Herzschale, zwei Schraubdosen und der Liegestuhl mit Handy nebeneinander" decoding="async"></div>
<p class="galerie-hinweis"><span>Ansicht am Computer, kein Foto.</span></p>
<div class="zweispalt" style="margin-top:clamp(30px,4vw,60px)">
<div><h2 style="margin-bottom:16px">Wer dahintersteckt</h2><p>Börje ist Maschinenbauingenieur, Lennart Bauingenieur. Technisches Verständnis, Konstruktion und ein Blick fürs Detail gehören für uns zum Alltag. Auch mit dem 3D-Druck beschäftigen wir uns mittlerweile seit einigen Jahren. Wir wissen daher ziemlich genau, was unsere Drucker können und worauf es bei einem guten Druck ankommt.</p></div>
${SHOP.nameErklaerung ? `<div><h2 style="margin-bottom:16px">Woher kommt ${esc(kurz)}?</h2><p>${esc(SHOP.nameErklaerung)}</p></div>` : ''}
</div>
<section class="abschnitt"><div class="schmal"><h2>Was uns wichtig ist</h2><ul class="punkte" style="margin-top:16px">${wichtig.map(([t, a]) => `<li><strong>${t}:</strong> ${a(w)}</li>`).join('')}</ul></div></section>
<section class="abschnitt"><div class="schmal"><h2 style="margin-bottom:16px">Wie funktioniert 3D-Druck eigentlich?</h2><p>Beim 3D-Druck entsteht ein Bauteil Schicht für Schicht. Dafür wird ein dünner Kunststofffaden erhitzt und vom Drucker in vielen feinen Bahnen abgelegt. Eine einzelne Schicht ist dabei meist nur 0,2&nbsp;mm hoch.</p><p>Wie viele Schichten dafür nötig sind, hängt vom jeweiligen Modell ab: Unser Leuchtturm auf der Startseite besteht beispielsweise aus 865 Schichten.</p><p>Auch mehrfarbige Drucke sind möglich. Dafür wechselt der Drucker während des Druckvorgangs automatisch zwischen verschiedenen Filamenten. Bei unseren eigenen Modellen können wir außerdem Maße, Farben und Beschriftungen gezielt anpassen. So wird beispielsweise aus einem einfachen Schriftzug ein individuelles Produkt mit Ihrem Wunschnamen.</p></div></section>
<section class="abschnitt"><div class="schmal"><h2>Ehrlich gesagt</h2><ul class="punkte" style="margin-top:16px"><li>Wir drucken fast alles aus PLA. Das Material lässt sich vielseitig einsetzen und bietet eine große Farbauswahl, verträgt aber weder Hitze noch Wetter. Nur die Untersetzer sind aus PETG, damit auch eine heiße Tasse darauf stehen darf (<a href="${w}material-pflege.html">Material und Pflege</a>).</li><li>Die typischen Schichten des 3D-Drucks bleiben sichtbar und teilweise auch fühlbar. Das gehört für uns einfach zum Verfahren dazu.</li><li>${hatFotos ? 'Einige unserer Produktbilder entstehen am Computer auf Grundlage der tatsächlichen Druckdaten, das steht dann jeweils darunter. Echte Fotos unserer Drucke werden nach und nach ergänzt.' : 'Unsere Produktbilder entstehen am Computer auf Grundlage der tatsächlichen Druckdaten. Echte Fotos unserer Drucke werden nach und nach ergänzt.'}</li></ul>
<div class="knopfreihe" style="margin-top:26px"><a class="knopf voll" href="${w}sortiment.html">Sortiment ansehen</a><a class="knopf" href="${w}kontakt.html">Kontakt</a></div></div></section></div>`,
  };
};

export const kontakt = () => ({
  pfad: 'kontakt.html', titel: 'Kontakt', text: 'So erreichen Sie uns: E-Mail, Telefon, Anschrift.',
  inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1>Kontakt</h1><p class="vorspann">Fragen zu einem Artikel, ein Sonderwunsch, zehn Sets für die Firma? Schreiben Sie uns.</p></div>
<div class="zweispalt"><dl class="angaben">
<div><dt>E-Mail</dt><dd>${fuellen('{{E-MAIL}}', w)}</dd></div><div><dt>Telefon</dt><dd>${fuellen('{{TELEFON}}', w)}</dd></div><div><dt>Anschrift</dt><dd>${fuellen('{{SHOPNAME}}<br>{{VORNAME NACHNAME 1}} und {{VORNAME NACHNAME 2}} GbR<br>{{STRASSE HAUSNUMMER}}<br>{{PLZ ORT}}', w)}</dd></div></dl>
<div><h2 style="font-size:1.4rem;margin-bottom:12px">Damit es schnell geht</h2><ul class="punkte"><li>Zu einer Bestellung: bitte die Bestellnummer nennen</li><li>Etwas ist beschädigt: am besten ein Foto anhängen</li><li>Druck nach Ihrer Datei: gleich hier <a href="${w}druckauftrag.html">hochladen und anfragen</a></li><li>Bestellung widerrufen: über <a href="${w}widerrufen.html">„Vertrag widerrufen“</a></li></ul>
<div class="sicherheit" style="margin-top:22px"><h2>Ein Stück ist gefährlich oder jemand hat sich verletzt?</h2><p>Benutzen Sie es nicht weiter und melden Sie sich bitte sofort: ${fuellen('{{E-MAIL}} oder {{TELEFON}}', w)}.</p></div></div></div></div>`,
});

export const material = () => ({
  pfad: 'material-pflege.html', titel: 'Material und Pflege', text: 'Was PLA und PETG können und was nicht, wie Sie Ihre Drucke reinigen und warum man Schichten sieht.',
  inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1>Material und Pflege</h1><p class="vorspann">Fast alles bei uns ist aus PLA gedruckt, einem Kunststoff, der sich sauber drucken lässt. Er ist fest, leicht und farbstark. Hitze verträgt er nicht. Deshalb sind unsere Untersetzer aus PETG, das hält mehr aus.</p></div>
<div class="lesen">
<h2>Vor Hitze schützen</h2><p>PLA wird ab etwa 55 °C weich und ist brennbar. Stellen Sie Ihre Stücke nicht in die pralle Sonne, ins heiße Auto oder auf die Heizung, und nicht neben offenes Feuer. Laterne${SHOP.zeige.lampe ? ', Leuchtbild und Fotolampe' : ' und Leuchtbild'} sind nur für LED-Licht.</p>
<h2>Untersetzer: heiße Tasse ja, Topf nein</h2><p>Untersetzer und ihre Halter sind aus PETG, das erst ab etwa 70 °C weich wird. Eine Tasse mit frisch aufgebrühtem Kaffee oder Tee darf darauf stehen. Für Töpfe, Pfannen, Kerzen und Teelichter sind sie nicht gemacht.</p>
<h2>Reinigen</h2><p>Mit einem feuchten Tuch und etwas Spülmittel abwischen. Nicht in die Spülmaschine, keine Lösungsmittel. Auf Untersetzern bleibt Kondenswasser stehen, wischen Sie es ab und zu ab. ${SHOP.zeige.reliefkarte ? 'Stadt- und Reliefkarte' : 'Stadtkarte'}, Leuchtbild und den Leuchtturm Warnemünde bitte nur mit einem weichen, trockenen Pinsel abstauben.</p>
<h2>Was zum 3D-Druck gehört</h2><p>Feine Linien sind die einzelnen Schichten. Irgendwo läuft eine senkrechte Naht, dort setzt die Düse in jeder Schicht neu an. Zwei Rollen derselben Farbe können sich leicht unterscheiden. Das alles ist bei diesem Verfahren üblich.</p>
<h2>Nur für innen</h2><p>In Sonne und Wetter verformen sich unsere Drucke und bleichen aus. Für Lebensmittel und als Spielzeug sind unsere Drucke nicht gedacht. Kleine Teile gehören nicht in die Hände von Kindern unter 3 Jahren.</p>
<h2>Entsorgen</h2><p>In den Restmüll, nicht in die Biotonne.</p>
<h2>Farben</h2><p>„Matte“ wirkt samtig, „Basic“ glänzt leicht. Bildschirme zeigen Farben unterschiedlich.</p></div>
<ul class="palette" style="margin-top:8px">${FARBEN.map(([n, c, a]) => `<li><i style="--c:${c}"></i><span>${n}<small>PLA ${a}</small></span></li>`).join('')}</ul>
<div class="lesen"><h2>Farben der Untersetzer</h2></div>
<ul class="palette" style="margin-top:8px">${FARBEN_PETG.map(([n, c]) => `<li><i style="--c:${c}"></i><span>${n}<small>PETG</small></span></li>`).join('')}</ul></div>`,
});

const F = [
  ['Bestellen', [
    ['Wann ist meine Bestellung verbindlich?', () => 'Mit dem Klick auf „zahlungspflichtig bestellen“ geben Sie uns ein Angebot. Innerhalb von drei Werktagen sagen wir Ihnen per E-Mail, ob wir es annehmen. Tun wir das, ist der Vertrag geschlossen, und erst dann buchen wir den Betrag ab.'],
    ['Kann ich ohne Kundenkonto bestellen?', () => 'Ja. Konten gibt es bei uns nicht.'],
    ['Ich habe mich beim Namen vertippt. Was jetzt?', (w) => `Antworten Sie gleich auf die Bestätigungs-E-Mail. Solange wir noch nicht gedruckt haben, lässt sich das ändern. Fällt uns selbst etwas auf, fragen wir nach.`],
    ['Gibt es das auch in einer anderen Farbe?', (w) => `Bei der <a href="${w}produkt/${SEITE('M24')}">Schraubdose mit Ihrem Deckel</a>, den <a href="${w}produkt/${SEITE('U18')}">Untersetzern „Trikots“</a> und den <a href="${w}produkt/${SEITE('U19')}">„Schallplatten“ mit Ihren Titeln</a> suchen Sie die Farben selbst aus, die <a href="${w}produkt/${SEITE('U03')}">„Mondphasen“</a> gibt es in Dunkelblau und in Schwarz.${SHOP.zeige.figuren ? ` Tabletop-Figuren und ihr Zubehör <a href="${w}tabletop-figuren.html">färben Sie selbst</a>.` : ''} Bei den anderen Modellen kommt es darauf an: <a href="${w}kontakt.html">Schreiben Sie uns</a>, was Sie sich vorstellen, dann sagen wir Ihnen, ob es geht und was es kostet.`],
    ['Kann ich Motive aus verschiedenen Untersetzer-Sets mischen?', (w) => `Ja, unter <a href="${w}produkt/${SEITE('U20')}">„Ihre Auswahl“</a> suchen Sie sich vier, sechs oder acht Motive zusammen, dazu eine Schale in Ihrer Farbe. Disketten, Moleküle und die Mathematik-Untersetzer haben eine eigene Form und bleiben unter sich.`],
    ['Bekomme ich mehr als 20 Stück?', (w) => `Größere Mengen bieten wir Ihnen gern an. <a href="${w}kontakt.html">Schreiben Sie uns</a> Artikel, Stückzahl und Wunschtermin.`]]],
  ['Lieferung', [
    ['Wie lange dauert es?', (w) => `Katalogware${SHOP.zeige.figuren ? ' und Tabletop-Figuren ohne eigenen Text' : ''} ${fuellen(`{{~${SHOP.lieferzeit.katalog}}}`, w)}, alles mit Namen, Karte oder Foto ${fuellen(`{{~${SHOP.lieferzeit.persoenlich}}}`, w)}, gerechnet ab dem Tag nach unserer Auftragsbestätigung. Der Versand ist darin enthalten.`],
    ['Was kostet der Versand?', (w) => `Je nach Artikel ${euro(SHOP.versand.W.cent)} bis ${euro(SHOP.versand.P.cent)}. Bei mehreren Artikeln zahlen Sie nur einmal, und zwar den höchsten Betrag. <a href="${w}versand-zahlung.html">Versand und Zahlung</a>`],
    ['Bekomme ich eine Sendungsnummer?', () => 'Bei Päckchen und Paketen ja, sie steht in der Versandbestätigung. Warensendungen haben keine.'],
    ['Liefern Sie ins Ausland?', () => 'Nein, nur an Adressen in Deutschland. Aus einem anderen Land der EU können Sie bestellen, wenn Sie eine Lieferadresse in Deutschland angeben.'],
    ['Kann ich abholen?', () => 'Ja, in Rostock, kostenlos und nach Absprache. Wählen Sie an der Kasse „Abholung in Rostock“.']]],
  ['Ware', [
    ['Darf eine heiße Tasse auf die Untersetzer?', () => 'Ja. Die Untersetzer sind aus PETG. Wir haben mehrmals hintereinander eine Tasse mit kochendem Wasser daraufgestellt, verzogen hat sich nichts. Töpfe und Pfannen sind zu heiß, sie gehören nicht darauf, Kerzen und Teelichter auch nicht.'],
    [SHOP.zeige.lampe ? 'Welches Licht passt in Laterne, Leuchtbild und Fotolampe?' : 'Welches Licht passt in Laterne und Leuchtbild?', () => `Gewöhnliche LED-Teelichter mit verschraubtem Batteriefach: in die Laterne bis Ø 39 mm, ins Leuchtbild${SHOP.zeige.lampe ? ' und in die Fotolampe' : ''} bis Ø 40 mm. Echte Kerzen sind tabu, das Material kann brennen. Die LED-Teelichter liegen nicht bei.`],
    ['Sind das Fotos?', () => 'Nein. Die Bilder haben wir am Computer aus unseren Druckdaten berechnet. Form und Maße entsprechen den Druckdaten. Farben können am Bildschirm anders wirken als in der Hand.'],
    ['Kann ich zurückgeben, was mir nicht gefällt?', (w) => `Katalogware können Sie als Verbraucher innerhalb von 14 Tagen widerrufen, auch wenn wir sie erst für Sie gedruckt haben. Stücke mit Ihrem Namen, Ihrer Karte oder Ihrem Foto nicht. <a href="${w}widerrufsbelehrung.html">Zur Widerrufsbelehrung</a>`]]],
  ['Eigene Datei', [
    ['Welche Dateien kann ich schicken?', () => 'STL, 3MF, OBJ und STEP. Für STL, 3MF und OBJ sehen Sie den Richtpreis sofort.'],
    ['Ich habe keine Datei, nur eine Idee.', (w) => `<a href="${w}kontakt.html">Schreiben Sie uns</a>, was Sie vorhaben, am besten mit einer Skizze. Manchmal gibt es schon ein Modell mit passender Lizenz, sonst sagen wir Ihnen, was zum Drucken noch fehlt.`],
    ['Hält das Teil?', () => 'Das können wir nicht zusagen. Wir prüfen, ob es sich drucken lässt. Tragende oder sicherheitswichtige Teile drucken wir nicht.']]],
];
export const fragen = () => ({
  pfad: 'fragen.html', titel: 'Fragen und Antworten', text: 'Antworten zu Bestellung, Lieferung, Material und Druck nach eigener Datei.',
  inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1>Fragen und Antworten</h1></div><div class="schmal">${F.map(([t, l]) => `<section class="block"><h2>${t}</h2>${l.map(([q, a]) => `<details class="frage"><summary>${q}</summary><div><p>${a(w)}</p></div></details>`).join('')}</section>`).join('')}<p>Ihre Frage ist nicht dabei? <a href="${w}kontakt.html">Schreiben Sie uns.</a></p></div></div>`,
});

export const fehlt = () => ({
  pfad: '404.html', titel: 'Seite nicht gefunden', text: 'Diese Seite gibt es nicht.', verborgen: true,
  inhalt: (w) => `<div class="huelle"><div class="seitenkopf"><h1>Hier ist nur Wasser.</h1><p class="vorspann">Die Seite gibt es nicht oder nicht mehr.</p><div class="knopfreihe" style="margin-top:26px"><a class="knopf voll" href="${w}sortiment.html">Sortiment ansehen</a><a class="knopf" href="${w}index.html">Zur Startseite</a></div></div></div>`,
});
