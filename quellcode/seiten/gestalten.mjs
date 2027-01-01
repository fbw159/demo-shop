import { SHOP, IKON, bild, istFoto, bildHinweis, esc, euro, trenn, STEUER, hersteller, fuellen, abPreis } from '../vorlage.mjs';
import { GESTALTEN, NICHT_WIDERRUFBAR, HAKEN_KURZ } from '../daten/produkte.mjs';

const galerie = (w, p) => `<div class="galerie" id="galerie">
<div class="galerie-bild">${p.bilder.map((b, i) => `<div class="tafel-bild${i ? ' aus' : ''}" data-nr="${i}" data-datei="${b.datei}"${istFoto(b) ? ' data-foto' : ''}>${bild(w, b, { sizes: '(min-width: 760px) 52vw, 100vw', eager: i === 0, klasse: `ton-${b.ton}` })}</div>`).join('')}</div>
<p class="galerie-hinweis">${bildHinweis(p.bilder[0])}<span data-vergleich hidden>Zum Vergleich: Karte im Scheckkartenformat (85,6 × 54 mm).</span></p>
<ul class="daumen" aria-label="Bilder">${p.bilder.map((b, i) => `<li><button type="button" class="ton-${b.ton}" data-zu="${i}" aria-label="Bild ${i + 1}: ${esc(b.alt)}"${i ? '' : ' aria-current="true"'}><img src="${w}bilder/produkte/${b.datei}-540.webp" alt="" width="76" height="76" loading="lazy" decoding="async"></button></li>`).join('')}</ul>
</div>`;

const TEXT = {
  SK: {
    titel: 'Ihr Ort als 3D-Stadtkarte', pfad: 'stadtkarte.html', ziel: 'gestalten/stadtkarte.html', knopf: 'Karte jetzt gestalten',
    vor: 'Das erste Zuhause, der Ort der Hochzeit, die alte Heimat: Sie wählen den Ausschnitt, wir drucken ihn mit Häusern, Straßen, Wasser und Gelände.',
    meta: 'Ihr Ort als 3D-Stadtkarte zum Hinstellen oder Aufhängen, bunt oder ganz in Weiß: Ausschnitt, Form und Text selbst wählen, in 3D ansehen und bestellen.',
    punkte: ['Fünf Formen: Quadrat, Rechteck, Kreis, Sechseck, Herz', 'Zum Aufhängen oder zum Hinstellen, mit Standfüßen oder bei Kreis und Herz mit einem Ständer', 'Zwei Zeilen Text, zum Beispiel Ort und Datum', 'Auf Wunsch ein Herz, ein Stern oder ein Pin an der Stelle, die Sie markieren', 'Bunt: weiße Häuser, blaues Wasser, grüne Parks, schwarze Straßen und Schrift', 'Oder ganz in Weiß: Wasser, Straßen und Häuser als Relief, nur die Schrift schwarz und die Markierung rot'],
    schritte: [['Ort suchen', 'Karte verschieben und zoomen. Was im Rahmen liegt, wird gedruckt.'], ['Form, Größe, Farben und Text wählen', 'Alles sehen Sie sofort auf der Karte.'], ['In 3D ansehen', 'Ihr Browser berechnet die Karte so, wie sie gedruckt wird. Das dauert je nach Ausschnitt eine Weile. Bunt oder weiß können Sie hier noch umschalten.'], ['In den Warenkorb legen', 'Bis zum Klick auf „zahlungspflichtig bestellen“ können Sie alles ändern.']],
    mehr: ['In Deutschland folgen die Häuser amtlichen Daten, für den Druck vereinfacht. Die Höhen verstärken wir, damit man sie fühlen kann.', 'Kirchen und bekannte Wahrzeichen heben wir hervor, über hundert davon haben wir einzeln ausgearbeitet. Welche auf Ihrer Karte stehen, sehen Sie in der 3D-Ansicht. Nur auf sehr großen Ausschnitten fehlen sie.', 'Neubauten, kleine Gebäude und schmale Wege können fehlen. Unsere Karten sind Dekoration und nicht zum Zurechtfinden gedacht.'],
    quellen: () => `Kartendaten © OpenStreetMap-Mitwirkende (ODbL), <a href="https://www.openstreetmap.org/copyright">openstreetmap.org/copyright</a>. 3D-Gebäude und Gelände in Deutschland: © GeoBasis-DE / BKG ${SHOP.angaben.JAHR} (Daten verändert), CC BY 4.0. Karte auf den Bildern außerdem © GeoBasis-DE/M-V 2025. Für den Druck vereinfacht, Höhen verstärkt.`,
  },
  TO: {
    titel: 'Berge, Inseln und Küsten als 3D-Reliefkarte', pfad: 'reliefkarte.html', ziel: 'gestalten/reliefkarte.html', knopf: 'Reliefkarte jetzt gestalten',
    vor: 'Das Tal aus dem letzten Urlaub, die Lieblingsinsel, die eigene Wanderung: Sie wählen das Gebiet, wir drucken es als Relief zum Anfassen.',
    meta: 'Gebirge, Insel oder Küste als 3D-Reliefkarte: Gebiet, Form und Text selbst wählen, auf Wunsch mit Ihrer eigenen Strecke, in 3D ansehen und bestellen.',
    punkte: ['Jedes Gebiet, vom einzelnen Tal bis zum ganzen Kontinent', 'Vier Formen: Quadrat, Rechteck, Kreis, Sechseck', 'Mit weißem Rahmen zum Aufhängen oder auf zwei Standfüßen, den Kreis nur zum Aufhängen', 'Ohne Rahmen: das Relief bis zum Rand, auf Wunsch bis zu sieben Karten aneinander', 'Meer und große Seen mit feinen Wellen oder mit Blick auf den Grund', 'Zwei Zeilen Text auf dem Rahmen, zum Beispiel Name und Höhe', 'Auf Wunsch ein Herz, ein Stern oder ein Pin an der Stelle, die Sie markieren', 'Ihre Wanderung oder Radtour als rote Linie, aus einer GPX-Datei von Uhr, Handy oder Tourenplaner'],
    schritte: [['Gebiet suchen', 'Karte verschieben und zoomen. Was im Rahmen liegt, wird gedruckt.'], ['Form, Größe, Wasser und Text wählen', 'Meer und große Seen bekommen Wellen oder zeigen ihren Grund. Hier laden Sie auf Wunsch auch Ihre Strecke.'], ['In 3D ansehen', 'Ihr Browser berechnet das Relief so, wie es gedruckt wird. Sie können es noch flacher oder höher stellen und Flüsse und Seen ausschalten.'], ['In den Warenkorb legen', 'Bis zum Klick auf „zahlungspflichtig bestellen“ können Sie alles ändern.']],
    mehr: ['Land wird grün, Wasser blau, Fels grau und Schnee weiß. Wo Fels und Schnee anfangen, richtet sich nach dem Klima der Gegend.', 'Damit man auch sanfte Hügel sieht und fühlt, verstärken wir die Höhen je nach Gebiet. Wie stark, steht in der 3D-Ansicht.', 'Der Meeresboden entsteht aus echten Tiefendaten. Wo es keine gibt, bilden wir ihn aus der Form der Küste nach, den Grund der meisten Seen aus der größten Tiefe und der Form des Ufers. Was nachgebildet ist, steht in der 3D-Ansicht. Die feinen Linien am Grund sind die Stufen beim Drucken, Schicht für Schicht.', 'Ohne Rahmen hängt jede Karte an einem kleinen Aufhänger auf der Rückseite. Mehrere Karten halten Klammern von hinten zusammen, das Relief läuft über die Fugen weiter.', 'Straßen, Wege und Orte sind nicht eingezeichnet. Unsere Karten sind Dekoration und nicht zum Zurechtfinden gedacht.'],
    quellen: (w) => `Reliefkarten auf den Bildern: Höhen © GeoBasis-DE / BKG ${SHOP.angaben.JAHR} (Daten verändert), CC BY 4.0, Mapterhorn und Copernicus, Gewässer © OpenStreetMap-Mitwirkende (ODbL). Alle Angaben dazu stehen unter <a href="${w}quellen-lizenzen.html#reliefkarten">Quellen und Lizenzen</a>, die Quellen Ihrer eigenen Karte in der 3D-Ansicht und auf dem Beileger. Für den Druck vereinfacht, Höhen angepasst.`,
  },
  LI: {
    titel: 'Ihr Foto als Leuchtbild', pfad: 'leuchtbild.html', ziel: 'gestalten/leuchtbild.html?form=bild', knopf: 'Leuchtbild jetzt gestalten',
    vor: 'Bei Tageslicht ein feines weißes Relief. Stellen Sie ein LED-Teelicht dahinter, erscheint Ihr Foto in feinen Graustufen.',
    meta: 'Lithophanie aus Ihrem Foto: am Tag ein weißes Relief, mit LED-Licht dahinter Ihr Bild. Größe, Form und Halter selbst wählen, in 3D ansehen.',
    punkte: ['Flach, in sechs Umrissen vom Rechteck bis zum Herz: mit Leuchtsockel für LED-Teelichter, mit Standfuß oder ohne Halterung', 'Gebogen: auf einem Bogenfuß, mit oder ohne Platz für LED-Teelichter, oder ohne Halterung', 'Farbe der Halterung nach Wahl', 'Feine Schichten von 0,12 mm', 'Das Foto bleibt in Ihrem Browser, bis Sie bestellen'],
    schritte: [['Foto laden', 'JPG, PNG oder WebP. Helle Bilder mit klaren Kontrasten wirken am besten.'], ['Ausschnitt, Form und Größe wählen', 'Ziehen Sie einen Rahmen um das, was zu sehen sein soll.'], ['Im Licht ansehen', 'Die Vorschau schaltet das Licht an und aus.'], ['In den Warenkorb legen', 'Bis zum Klick auf „zahlungspflichtig bestellen“ können Sie alles ändern.']],
    mehr: ['Lithophanien gab es schon im 19. Jahrhundert, damals aus Porzellan. Das Prinzip ist geblieben: Wo das Bild hell ist, ist die Platte dünn und lässt viel Licht durch.', 'Je nach Größe empfehlen wir ein oder zwei LED-Teelichter. Im echten Licht wirkt das Bild etwas anders als in der Vorschau.', SHOP.zeige.lampe && 'Rundherum statt flach? Ihr Foto gibt es auch als <a href="fotolampe.html">runde Lampe</a>.'].filter(Boolean),
  },
  'LI-L': {
    titel: 'Ihr Foto als runde Lampe', pfad: 'fotolampe.html', ziel: 'gestalten/leuchtbild.html?form=lampe', knopf: 'Lampe jetzt gestalten',
    vor: 'Bei Tageslicht ein weißer Zylinder mit feinem Relief. Mit LED-Teelichtern darin leuchtet Ihr Foto rundherum.',
    meta: 'Runde Lampe aus Ihrem Foto: am Tag ein weißes Relief, mit LED-Teelichtern darin leuchtet Ihr Bild rundherum. Größe und Sockelfarbe wählen, in 3D ansehen.',
    punkte: ['Drei Größen: Ø 8, 10 oder 12 cm, die Höhe richtet sich nach Ihrem Foto', 'Ihr Foto steht je nach Format ein- bis viermal ringsum, damit man es von jeder Seite sieht', 'Farbe des Sockels nach Wahl', 'Weißer Deckel, der das Licht zurückwirft. Er liegt lose auf, darunter stehen die Teelichter', 'Feine Schichten von 0,12 mm', 'Das Foto bleibt in Ihrem Browser, bis Sie bestellen'],
    schritte: [['Foto laden', 'JPG, PNG oder WebP. Helle Bilder mit klaren Kontrasten wirken am besten.'], ['Ausschnitt, Größe und Sockelfarbe wählen', 'Ziehen Sie einen Rahmen um das, was zu sehen sein soll.'], ['Im Licht ansehen', 'Die Vorschau dreht sich mit der Maus oder dem Finger und schaltet das Licht an und aus.'], ['In den Warenkorb legen', 'Bis zum Klick auf „zahlungspflichtig bestellen“ können Sie alles ändern.']],
    mehr: ['Wo das Bild hell ist, ist die Wand dünn und lässt viel Licht durch, wo es dunkel ist, ist sie dicker. Das nennt man Lithophanie, im 19. Jahrhundert gab es das schon aus Porzellan.', 'In die kleine und die mittlere Lampe passt ein LED-Teelicht, in die große passen mehrere. Im echten Licht wirkt das Bild etwas anders als in der Vorschau.', 'Lieber flach oder gebogen? Das gibt es als <a href="leuchtbild.html">Leuchtbild</a>.'],
  },
  FI: {
    titel: 'Ihre eigenen Tabletop-Figuren', pfad: 'tabletop-figuren.html', ziel: 'gestalten/figuren.html?form=figuren', knopf: 'Figur jetzt gestalten',
    vor: 'Eine Ritterin, ein Ork oder gleich ein ganzer Goblin-Trupp für den Spieltisch: Sie wählen Volk, Ausrüstung und Farben, wir drucken Ihre Figuren flach und farbig, vorn und hinten mit eigenem Bild.',
    meta: 'Fantasy-Figuren für den Spieltisch selbst gestalten: zwölf Völker, Reiter und Tiere, Waffen, Rüstung und Farben wählen, in 3D ansehen und bestellen. Farbig gedruckt, nichts zu bemalen.',
    punkte: ['Zwölf Völker: Mensch, Elf, Zwerg, Halbling, Ork, Goblin, Skelett, Echse, Dämon, Troll, Minotaurus und Golem', 'Zu Fuß, beritten oder ein Tier allein, mit 35 Vorlagen zum Loslegen', 'Waffe, Schild, Rüstung, Kopfbedeckung, Haare und Umhang einzeln wählbar', 'Vier Farben je Figur, 19 stehen zur Wahl', '32 mm für den Spieltisch, 54 und 75 mm für Vitrine und Regal', 'Sieben Böden für die Base, auf Wunsch mit Namen'],
    schritte: [['Figur aussuchen', 'Vorlage antippen oder eine zufällige würfeln.'], ['Anpassen und färben', 'Jede Änderung sehen Sie sofort in 3D, auch von hinten.'], ['Trupp zusammenstellen', 'Gleiche Figuren hochzählen, andere dazunehmen. Nach der ersten kostet jede weniger.'], ['In den Warenkorb legen', 'Bis zum Klick auf „zahlungspflichtig bestellen“ können Sie alles ändern.']],
    mehr: ['Unsere Figuren sind flach, wie ein kräftiger Aufsteller, und keine rundum geformten Miniaturen. Dafür sind sie farbig gedruckt: Sie brauchen weder Pinsel noch Farbe.', 'Figur und Base kommen in zwei Teilen zum Zusammenstecken. Mit einem Tropfen Sekundenkleber im Schlitz sitzt die Figur auch im Getümmel fest.', 'Alle Motive haben wir selbst entworfen. Sie gehören zu keinem bestimmten Spiel und passen auf jeden Tisch.', 'Dazu gibt es <a href="tabletop-zubehoer.html">Würfeltürme, Gelände und Spielhilfen</a>.'],
  },
  'FI-Z': {
    titel: 'Würfeltürme, Gelände und Spielhilfen', pfad: 'tabletop-zubehoer.html', ziel: 'gestalten/figuren.html?form=zubehoer', knopf: 'Zubehör jetzt gestalten',
    vor: 'Vom Wachturm, durch den die Würfel poltern, bis zum Messdolch: 16 Teile und Sets für den Spieltisch, alle in Ihren Farben.',
    meta: 'Würfeltürme, Würfelboxen, Mauern, Bäume und Spielhilfen für Tabletop und Rollenspiel: Farben, Zeichen und Text selbst wählen, in 3D ansehen und bestellen.',
    punkte: ['Drei Würfeltürme, dazu Box, Fass, Arena und Kerker für Ihre Würfel', 'Sechs Sets Gelände: Mauern, Bäume, Lager, Ruinen, Hügel und Flächen', 'Zustandsringe, Marschblock und Messklingen in Zoll und Zentimetern', 'Jeder Bereich in seiner eigenen Farbe, 19 stehen zur Wahl', 'Auf Banner und Deckel ein Zeichen nach Wahl, vom zwanzigseitigen Würfel bis zur Krone', 'Taverne, Wappenbox und Würfelkerker auf Wunsch mit eigenem Text'],
    schritte: [['Teil aussuchen', 'Alle 16 stehen mit Bild und Preis zur Wahl.'], ['Farben, Zeichen und Text wählen', 'Das Modell zeigt jede Änderung sofort.'], ['In 3D ansehen', 'Drehen und zoomen, bis alles passt.'], ['In den Warenkorb legen', 'Bis zum Klick auf „zahlungspflichtig bestellen“ können Sie alles ändern.']],
    mehr: ['Alles wird gesteckt, geschraubt oder gelegt, Kleber brauchen Sie nicht. In die Würfeltürme passen Würfel bis 25 mm.', 'Die Größen passen zu Figuren im Maßstab 32 mm: Die Mauern stehen in einem Raster von einem Zoll, die Ringe gibt es für die üblichen Bases.', 'Würfel und Figuren auf den Bildern sind nicht dabei. Passende Figuren gestalten Sie unter <a href="tabletop-figuren.html">Tabletop-Figuren</a>.'],
  },
};

/** Figuren: erste, jede andere und jede gleiche Figur, je Größe. */
const figurenpreise = (p) => `<table class="beispiele groessen zwei drei"><caption class="unsichtbar">Größen und Preise</caption><thead><tr><th scope="col">Größe</th><th scope="col">Erste Figur</th><th scope="col">Jede andere</th><th scope="col">Jede gleiche</th></tr></thead><tbody>${p.groessen.map(([n, m, c], i) => `<tr><th scope="row">${n}<small>${m}</small></th><td>${euro(c)}</td><td>${euro(p.weitere[i])}</td><td>${euro(p.gleiche[i])}</td></tr>`).join('')}</tbody></table>
<p class="leise dazu">Zum Beispiel ein Ork und fünf gleiche Goblins in Klein: ${euro(p.groessen[0][2] + p.weitere[0] + 4 * p.gleiche[0])}. Reiter und Tiere kosten dasselbe, der Name auf der Base nichts extra.</p>`;
/** Größen und Preise, beim Tabletop-Zubehör die Teile (jedes führt gleich zu seiner Gestaltung). Bei der Stadtkarte zwei Preise je Größe (bunt, weiß), darunter, was Standfüße, Ständer oder die eigene Strecke kosten. */
const preisliste = (p, w) => (p.weitere ? figurenpreise(p) : p.aufpreis && p.aufpreis.weiss ? `<table class="beispiele groessen zwei"><caption class="unsichtbar">Größen und Preise</caption><thead><tr><th scope="col">Größe</th><th scope="col">Bunt</th><th scope="col">Weiß</th></tr></thead><tbody>${p.groessen.map(([n, m, c]) => `<tr><th scope="row">${n}<small>${m}</small></th><td>${euro(c)}</td><td>${euro(c + p.aufpreis.weiss)}</td></tr>`).join('')}</tbody></table>
<p class="leise dazu">Zum Aufhängen. Mit zwei Standfüßen ${euro(p.aufpreis.fuesse)} mehr, Kreis und Herz mit Ständer ${euro(p.aufpreis.staender)} mehr.</p>`
  : `<table class="beispiele groessen${p.groessen[0][3] ? ' teile' : ''}"><caption class="unsichtbar">Größen und Preise</caption><tbody>${p.groessen.map(([n, m, c, teil]) => `<tr><th scope="row">${teil ? `<a href="${w}gestalten/${p.gestaltung}.html?form=${teil.id}">${n}</a>` : n}</th><td>${m}</td><td>${euro(c)}</td></tr>`).join('')}</tbody></table>${p.aufpreis ? `
<p class="leise dazu">Je Karte, zum Aufhängen. Mit zwei Standfüßen ${euro(p.aufpreis.fuesse)} mehr, mit Ihrer eigenen Strecke ${euro(p.aufpreis.strecke)} mehr.</p>` : ''}`);
/** Teuerste Zusammenstellung und Zahl der Preise, für Suchmaschinen. */
const spanne = (p) => { const a = p.aufpreis || {}; return { hoch: Math.max(...p.groessen.map((g) => g[2])) + (a.staender || 0) + (a.strecke ? a.fuesse + a.strecke : 0), zahl: p.groessen.length * (a.weiss ? 6 : a.strecke ? 4 : 1) }; };

export default (k) => {
  const p = GESTALTEN[k], t = TEXT[k], v = SHOP.versand[p.v], wahlweise = p.art === 'wahlweise';          // ohne eigenen Text ist es Katalogware (AGB 2.1)
  const gross = { LI: ['die große Fassung', 'P'], 'FI-Z': ['Würfeltürme, Fass und Kerker', 'M'] }[k];          // was in einer größeren Versandart kommt
  return {
    pfad: t.pfad, titel: t.titel, text: t.meta, js: ['galerie'],
    ld: { '@context': 'https://schema.org', '@type': 'Product', name: p.titel, sku: p.id, description: t.vor, material: p.material, brand: { '@type': 'Brand', name: SHOP.name }, offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: (abPreis(p) / 100).toFixed(2), highPrice: (spanne(p).hoch / 100).toFixed(2), offerCount: spanne(p).zahl } },
    inhalt: (w) => `<div class="huelle">
<article class="produkt" data-galerie data-vergleich-bilder="${p.bilder.filter((b) => b.vergleich).map((b) => b.datei).join(' ')}">
${galerie(w, p)}
<div class="kaufen">
<h1>${trenn(t.titel)}</h1>
<p class="vorspann" style="margin:14px 0 0">${t.vor}</p>
<div class="preisblock"><p class="preis">ab ${euro(abPreis(p))}</p><p>${STEUER}. Zuzüglich <a href="${w}versand-zahlung.html">Versandkosten</a>.</p></div>
${preisliste(p, w)}
<div class="kaufreihe"><a class="knopf voll" href="${w}${t.ziel}">${t.knopf}</a></div>
<p class="lieferzeile">${IKON.uhr}<span>Lieferzeit: ${wahlweise ? `${fuellen(`{{~${SHOP.lieferzeit.katalog}}}`, w)}, mit eigenem Text ` : ''}${fuellen(`{{~${SHOP.lieferzeit.persoenlich}}}`, w)} ab Auftragsbestätigung.</span></p>
<p class="lieferzeile">${IKON.paket}<span>${!gross ? `${v.name}, ${euro(v.cent)}` : `${v.name} ${euro(v.cent)}, ${gross[0]} als ${SHOP.versand[gross[1]].name} ${euro(SHOP.versand[gross[1]].cent)}`}${SHOP.abholung ? ', oder kostenlose Abholung in Rostock nach Absprache' : ''}.</span></p>
${wahlweise ? `<p class="meldung">Ohne eigenen Text können Sie den Kauf innerhalb von 14 Tagen widerrufen. Steht ein Name oder Text darauf, den Sie eingegeben haben, geht das nicht: Dann ist es nach Ihren persönlichen Vorgaben angefertigt (§ 312g Abs. 2 Nr. 1 BGB). Ihre gesetzlichen Rechte bei Mängeln haben Sie immer. <a href="${w}widerrufsbelehrung.html">Zur Widerrufsbelehrung</a></p>` : `<p class="meldung">${NICHT_WIDERRUFBAR}</p>`}
${p.haken ? `<p class="meldung warnung"><strong>Bitte beachten:</strong> ${HAKEN_KURZ.lithophanie}. Das bestätigen Sie an der Kasse noch einmal.</p>` : ''}
</div>
</article>

<div class="einzelheiten">
<div><h2>So geht’s</h2><ol class="schritte">${t.schritte.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol></div>
<div><h2>Das können Sie wählen</h2><ul class="punkte">${t.punkte.map((x) => `<li>${x}</li>`).join('')}</ul>${t.mehr.map((x) => `<p>${x}</p>`).join('')}</div>
<div><h2>Maße und Material</h2><dl class="angaben">
<div><dt>Modell</dt><dd>${p.titel}${p.haken ? ' (Lithophanie)' : ''}, ${p.id}</dd></div>
<div><dt>Maße</dt><dd>${p.masse}</dd></div>
<div><dt>Material</dt><dd>${p.material}</dd></div>
<div><dt>Dabei</dt><dd>${p.dabei}</dd></div>
<div><dt>Nicht dabei</dt><dd>${p.nichtDabei}</dd></div>
<div><dt>Hersteller</dt><dd>${hersteller(w)}</dd></div></dl></div>
<section class="sicherheit" aria-labelledby="sicher"><h2 id="sicher">Sicherheitshinweise</h2><p>${esc(p.sicherheit)}</p></section>
${t.quellen ? `<p class="leise">${t.quellen(w)}</p>
<p class="leise">Beim Gestalten lädt Ihr Browser die Karten direkt bei den Kartendiensten. Welche das sind, steht in der <a href="${w}datenschutz.html">Datenschutzerklärung</a>.</p>` : p.haken ? `<p class="leise">Beispielfoto: Stefan van der Walt, <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.de">CC0</a>.</p>` : ''}
</div>
</div>`,
  };
};
