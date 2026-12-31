import { SHOP, SELBST, bild, esc, euro, ware, IKON, preisText } from '../vorlage.mjs';
import { PRODUKTE, GESTALTEN } from '../daten/produkte.mjs';

const P = Object.fromEntries(PRODUKTE.map((p) => [p.id, p]));

/** Pegellatte: Die Zentimeter liegen auf denselben Bildhöhen wie am Turm (Perspektive aus der Kamera des Bildes). */
export function pegel(skala, { bis = 200, H = 1180 } = {}) {
  const y = (z) => { let i = 0; while (i < skala.length - 2 && skala[i + 1][0] < z) i++; const [a, , ya] = skala[i], [b, , yb] = skala[i + 1]; return ya + ((yb - ya) * (z - a)) / (b - a); };
  const r = (v) => Math.round(v * 10) / 10;
  let s = `<rect class="pegel-tafel" x="0" y="${r(y(bis) - 6)}" width="120" height="${r(y(0) - y(bis) + 12)}" rx="5"/>`, d = '';
  for (let cm = 0; cm < bis / 10; cm++) {
    const links = cm % 2 === 0, x0 = links ? 58 : 85, z0 = cm * 10;
    const kasten = (xa, xb, za, zb) => { d += `M${xa} ${r(y(za))}H${xb}V${r(y(zb))}H${xa}Z`; };
    kasten(links ? 58 : 105, links ? 65 : 112, z0, z0 + 10);
    for (const t of [0, 4, 8]) kasten(x0, x0 + 27, z0 + t, z0 + t + 2);
  }
  s += `<path class="pegel-strich" d="${d}"/>`;
  for (let cm = 0; cm <= bis / 10; cm += 5) s += `<text class="pegel-zahl" x="49" y="${r(y(cm * 10) + (cm === 0 ? 0 : cm * 10 === bis ? 32 : 13))}" text-anchor="end">${cm}</text>`;
  return `<svg viewBox="0 0 120 ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${s}</svg>`;
}

export default (bilder) => ({
  pfad: 'index.html', titel: 'Start', js: ['start'], hier: 'index.html',
  text: 'Leuchttürme, Untersetzer, Karten und Leuchtbilder: eigene Entwürfe aus Rostock, Schicht für Schicht gedruckt. Auch Drucke aus Ihrer eigenen Datei.',
  ld: { '@context': 'https://schema.org', '@type': 'Store', name: SHOP.name, description: SHOP.zusatz, address: { '@type': 'PostalAddress', addressLocality: 'Rostock', addressCountry: 'DE' } },
  inhalt: (w) => {
    const sk = GESTALTEN.SK, to = SELBST.includes('TO') && GESTALTEN.TO, li = GESTALTEN.LI, ld = GESTALTEN.LD, fi = SELBST.includes('FI') && GESTALTEN.FI, f = bilder.folge;
    const sets = PRODUKTE.filter((p) => p.gruppen.includes('untersetzer'));
    return `<section class="held" id="held" data-bilder="${f.anzahl}" data-druck="${f.druck}">
<div class="huelle">
<div class="held-text">
<h1>Schicht für Schicht aus&nbsp;Rostock.</h1>
<p class="vorspann">Eigene Ideen, besondere Details und Produkte aus dem 3D-Druck. Von Leuchttürmen und Stadtkarten bis hin zu praktischen Alltagshelfern – entworfen und gefertigt in Rostock.</p>
<p class="vorspann">Viele unserer Produkte entstehen erst nach Ihrer Bestellung. So können wir auch individuelle Wünsche berücksichtigen.</p>
<div class="knopfreihe"><a class="knopf voll" href="${w}sortiment.html">Sortiment entdecken</a><a class="knopf zweit" href="${w}druckauftrag.html">Eigenes Modell drucken lassen</a></div>
<p class="held-stand" data-stand></p>
</div>
<div class="held-buehne">
<div class="held-bild">
<div class="held-schein" aria-hidden="true"></div>
<picture class="held-erst"><source type="image/avif" srcset="${w}bilder/druck/klein/${f.erst}.avif 540w, ${w}bilder/druck/gross/${f.erst}.avif 900w" sizes="(min-width: 960px) 520px, 40vw"><img src="${w}bilder/druck/klein/${f.erst}.webp" width="900" height="1180" alt="Der Leuchtturm „Hafenlicht“ während des Drucks: Die Düse legt gerade eine Schicht" fetchpriority="high"></picture>
<canvas width="900" height="1180" hidden></canvas>
<img class="bei-nacht" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" data-src="${w}bilder/druck/nacht.avif" width="900" height="1180" alt="" aria-hidden="true">
<div class="pegel" data-skala='${JSON.stringify(f.skala)}' role="slider" tabindex="0" aria-orientation="vertical" aria-label="Druckhöhe des Leuchtturms" aria-valuemin="0" aria-valuemax="100" aria-valuenow="30" hidden>${pegel(f.skala)}<div class="pegel-stand"><span class="pegel-griff"><svg viewBox="0 0 20 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l5-5 5 5M5 15l5 5 5-5"/></svg></span></div></div>
</div>
<p class="held-stand" data-stand></p>
</div>
</div>
</section>

<section class="abschnitt" aria-labelledby="selbst"><div class="huelle">
<h2 class="unsichtbar" id="selbst">Selbst gestalten</h2>
<div class="wege${to ? ' vier' : ''}">
<a class="weg${to ? '' : ' gross'} ton-e" href="${w}stadtkarte.html"><div class="weg-text"><h3>Ihr Ort als 3D-Karte</h3><p>Machen Sie einen Ort zu etwas Besonderem. Wählen Sie Ihren Wunschausschnitt, die Gestaltung und einen passenden Text. Ob farbenfroh oder schlicht in Weiß – Ihre persönliche Karte entsteht nach Ihren Vorstellungen.</p><p class="preis-ab">ab ${euro(sk.cent)}</p><p class="mehr">Stadtkarte gestalten</p></div><div class="weg-bild">${bild(w, { datei: 'sk_1_e', alt: sk.bilder[0].alt }, { sizes: to ? '(min-width: 960px) 30vw, 100vw' : '(min-width: 960px) 56vw, 100vw' })}</div></a>
${to ? `<a class="weg ton-n" href="${w}reliefkarte.html"><div class="weg-text"><h3>Berge und Inseln als Relief</h3><p>Das Tal aus dem Urlaub, die Lieblingsinsel oder Ihre eigene Wanderung mit Bergen, Wasser und Schnee zum Anfassen.</p><p class="preis-ab">ab ${euro(to.cent)}</p><p class="mehr">Reliefkarte gestalten</p></div><div class="weg-bild">${bild(w, to.bilder[0], { sizes: '(min-width: 960px) 30vw, 100vw' })}</div></a>
` : ''}<a class="weg ton-d" href="${w}leuchtbild.html"><div class="weg-text"><h3>Aus Ihrem Foto wird ein Leuchtbild</h3><p>Ein persönliches Foto als besonderes Lichtobjekt. Im Tageslicht erscheint es als weißes Relief. Mit einem LED-Teelicht dahinter wird Ihr Motiv sichtbar.${SELBST.includes('LI-L') ? ' Auch als runde Lampe.' : ''}</p><p class="preis-ab">ab ${euro(li.cent)}</p><p class="mehr">Leuchtbild gestalten</p></div><div class="weg-bild">${bild(w, li.bilder[0], { sizes: '(min-width: 960px) 30vw, 100vw' })}</div></a>
<a class="weg ton-s" href="${w}druckauftrag.html"><div class="weg-text"><h3>Ihre Datei wird zum fertigen Druck</h3><p>Sie haben bereits ein eigenes 3D-Modell? Laden Sie Ihre Datei hoch und erhalten Sie für geeignete Formate direkt eine erste Preiseinschätzung. Ihr verbindliches Angebot schicken wir Ihnen anschließend per E-Mail.</p><p class="preis-ab">ab ${euro(ld.cent)}</p><p class="mehr">Datei hochladen</p></div><div class="weg-bild">${bild(w, ld.bilder[0], { sizes: '(min-width: 960px) 30vw, 100vw' })}</div></a>
${fi ? `<a class="weg breit ton-n" href="${w}tabletop-figuren.html"><div class="weg-text"><h3>Ihr Trupp für den Spieltisch</h3><p>Ritterin, Ork oder Goblin: Volk, Ausrüstung und Farben wählen Sie selbst, wir drucken die Figuren farbig, vorn und hinten. Dazu gibt es Würfeltürme und Gelände.</p><p class="preis-ab">ab ${euro(fi.cent)}</p><p class="mehr">Figur gestalten</p></div><div class="weg-bild">${bild(w, fi.bilder.find((b) => b.datei === 'fi_4'), { sizes: '(min-width: 960px) 30vw, 100vw' })}${bild(w, GESTALTEN['FI-Z'].bilder.find((b) => b.datei === 'fz_2'), { sizes: '(min-width: 760px) 30vw, 1px' })}</div></a>
` : ''}</div><p class="leise preis-hinweis">Alle Preise zuzüglich <a href="${w}versand-zahlung.html">Versandkosten</a>. Die Produktbilder sind am Computer erstellte Darstellungen und keine Fotografien.</p></div></section>

<section class="abschnitt" aria-labelledby="kueste"><div class="huelle">
<div class="abschnitt-kopf"><div><h2 id="kueste">Ein Stück Ostsee für Zuhause</h2><p>Leuchttürme, Kompassrosen und kleine Helfer mit Küstencharakter. In unserer Kollektion finden Sie maritime Motive und eigene Entwürfe, die ein bisschen Ostsee in den Alltag bringen.</p></div><a href="${w}sortiment.html#kueste">Alles aus Küste und Hafen</a></div>
<ul class="waren vier">${['M01', 'R03', 'M06', 'M08'].map((id) => ware(w, P[id])).join('\n')}</ul>
</div></section>

<section class="abschnitt probe-abschnitt" aria-labelledby="probe"><div class="probe" id="namensprobe"><div class="huelle">
<div class="probe-eingabe"><div><h2 id="probe">Mit Ihrem Namen</h2><p class="vorspann" style="margin:12px 0 0">Machen Sie unsere Produkte zu Ihren eigenen. Tragen Sie einen Namen oder einen kurzen Text ein und sehen Sie direkt, wie Ihre persönliche Variante aussehen wird.</p><p class="vorspann" style="margin:12px 0 0">Ihr Text wird auf allen fünf ausgewählten Produkten gleichzeitig angezeigt.</p></div>
<label><span class="feldname">Ihr Name</span><input class="eingabe" id="probe-name" type="text" maxlength="40" value="Jansen" autocomplete="off" spellcheck="false"><span class="fehler" id="probe-hinweis" role="status"></span></label></div>
<ul class="probe-raster">${[['U18', 'trikot'], ['M13', 'tuerschild'], ['M12', 'namensschild'], ['M17', 'herzschale'], ['M18', 'lesezeichen']].map(([id, v]) => `<li class="ware"><div class="vorschau" data-vorschau="${v}"></div><h3><a href="${w}produkt/${P[id].slug}.html" data-namenslink="${id}">${esc(P[id].titel)}</a></h3><p class="preis">${preisText(P[id])}</p></li>`).join('')}</ul>
</div></div></section>

<section class="abschnitt" aria-labelledby="sets"><div class="huelle">
<div class="abschnitt-kopf"><div><h2 id="sets">Untersetzer, wie sie zusammengehören</h2><p>Entdecken Sie ${sets.length} verschiedene Untersetzer-Sets. Jedes Set kommt mit einem passenden Halter, in dem die Untersetzer ordentlich ihren Platz finden. Die Motive liegen bündig in der Oberfläche.</p><p style="margin-top:8px">Sie hätten lieber eine eigene Zusammenstellung? Kein Problem: <a href="${w}produkt/${P.U20.slug}.html">Stellen Sie sich Ihr Set selbst zusammen</a>.</p><p style="margin-top:8px">Auch eine heiße Tasse darf darauf stehen. Töpfe und Pfannen bitte nicht.</p></div><div class="blaettern"><a href="${w}sortiment.html#untersetzer">Alle Untersetzer ansehen</a><button class="kopf-knopf" type="button" data-blatt="-1" aria-label="Zurückblättern" disabled><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></button><button class="kopf-knopf" type="button" data-blatt="1" aria-label="Weiterblättern"><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg></button></div></div>
<ul class="streifen" tabindex="0" aria-label="Untersetzer-Sets, seitlich scrollen">${sets.map((p) => ware(w, p, { bildNr: 1, sizes: '(min-width: 1250px) 300px, (min-width: 830px) 24vw, 200px' })).join('\n')}</ul>
</div></section>

<section class="abschnitt" aria-labelledby="ablauf"><div class="huelle"><div class="ablauf">
<div class="bild ton-s"><img src="${w}bilder/makro-900.webp" srcset="${w}bilder/makro-900.webp 900w, ${w}bilder/makro-1800.webp 1800w" sizes="(min-width: 960px) 52vw, 100vw" width="1800" height="1000" alt="Nahaufnahme: Die Düse legt eine rote Schicht auf den Turm, innen ist das Füllgitter zu sehen" loading="lazy" decoding="async"></div>
<div><h2 id="ablauf" style="margin-bottom:22px">Vom ersten Klick bis zur Lieferung</h2>
<ol class="schritte">
<li><h3>Sie bestellen oder gestalten</h3><p>Wählen Sie Ihr Produkt oder gestalten Sie es nach Ihren Vorstellungen. Die Zahlung wird erst eingezogen, wenn wir Ihre Bestellung angenommen haben.</p></li>
<li><h3>Wir schauen alles durch</h3><p>Wir prüfen Ihre Bestellung und geben Ihnen innerhalb von drei Werktagen Bescheid. Falls Angaben fehlen oder uns ein Fehler auffällt, melden wir uns vorher bei Ihnen.</p></li>
<li><h3>Ihr Produkt entsteht</h3><p>Jetzt geht es an den Drucker. Schicht für Schicht wird Ihr Produkt aus Kunststoff aufgebaut. Unser Leuchtturm „Hafenlicht“ benötigt dafür beispielsweise knapp drei Stunden.</p></li>
<li><h3>Wir machen uns auf den Weg zu Ihnen</h3><p>Nach unserer Auftragsbestätigung dauert es ${SHOP.lieferzeit.katalog}, bis Ihre Bestellung bei Ihnen ist. Individuelle Produkte mit Namen, eigener Karte oder Foto benötigen ${SHOP.lieferzeit.persoenlich}.</p><p style="margin-top:6px">Eine kostenlose Abholung in Rostock ist nach Absprache ebenfalls möglich.</p></li>
</ol></div>
</div></div></section>

<section class="abschnitt" aria-labelledby="auftrag"><div class="huelle"><div class="zweispalt">
<div><h2 id="auftrag">Sie haben eine eigene Idee?</h2><p class="vorspann" style="margin:16px 0 0">Ob Ersatzteil, Halterung oder ein ganz neues Projekt: Schicken Sie uns Ihre 3D-Datei und wir schauen, was daraus werden kann.</p><p class="vorspann" style="margin:12px 0 22px">Wir fertigen individuelle Drucke aus PLA – vom einzelnen Kleinteil bis zum Gehäuse oder Prototyp. Dabei stehen Ihnen 17 Farben zur Auswahl.</p>
<div class="knopfreihe"><a class="knopf voll" href="${w}druckauftrag.html">Datei hochladen</a><a class="knopf" href="${w}was-wir-nicht-drucken.html">Was wir nicht drucken</a></div></div>
<table class="beispiele"><caption class="unsichtbar">Preisbeispiele für den Druck nach Ihrer Datei</caption><thead><tr><th scope="col">Beispiel</th><th scope="col">Material und Zeit</th><th scope="col">Preis</th></tr></thead><tbody>
<tr><th scope="row">Kleinteil: Knopf, Clip oder Kappe</th><td>15 g, 45 min</td><td>12,90&nbsp;€</td></tr>
<tr><th scope="row">Halterung fürs Regal</th><td>60 g, 2:30 h</td><td>18,70&nbsp;€</td></tr>
<tr><th scope="row">20 gleiche Clips</th><td>160 g, 8 h</td><td>36,90&nbsp;€</td></tr>
<tr><th scope="row">Gehäuse</th><td>180 g, 7 h</td><td>37,40&nbsp;€</td></tr>
</tbody></table>
</div></div></section>`;
  },
});
