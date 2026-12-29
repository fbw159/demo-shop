import { SHOP, IKON, bild, esc, euro, fuellen, STEUER } from '../vorlage.mjs';
import { GESTALTEN, FARBEN } from '../daten/produkte.mjs';

export default () => {
  const p = GESTALTEN.LD;
  return {
    pfad: 'druckauftrag.html', titel: 'Eigene Datei drucken lassen, 3D-Druck in Rostock', js: ['druckauftrag'],
    text: 'STL, 3MF oder OBJ hochladen und den Richtpreis sofort sehen. Wir drucken in PLA, ab einem Stück, in 17 Farben. Festes Angebot per E-Mail.',
    ld: { '@context': 'https://schema.org', '@type': 'Service', name: '3D-Druck nach eigener Datei', provider: { '@type': 'Organization', name: SHOP.name }, areaServed: 'DE' },
    inhalt: (w) => `<div class="huelle">
<div class="seitenkopf"><h1 id="titel" tabindex="-1">Eigene Datei drucken&nbsp;lassen</h1><p class="vorspann" id="vorspann">Datei auswählen, Farbe und Stückzahl festlegen, Richtpreis sehen. Ihre Anfrage ist kostenlos und unverbindlich. Danach bekommen Sie ein festes Angebot per E-Mail.</p></div>
<div id="auftrag">
<form id="anfrage" class="korb-raster anfrage" novalidate>
<div class="block" id="b-datei">
<div class="ablage" id="ablage">${IKON.hoch}<b>Datei auswählen<span class="nur-maus"> oder hierher ziehen</span></b><p>STL, 3MF, OBJ oder STEP, bis 100 MB. Auch mehrere auf einmal.</p><input type="file" id="wahl" multiple accept=".stl,.3mf,.obj,.step,.stp,model/stl,model/3mf,model/obj" aria-label="Dateien auswählen"></div>
<p class="leise" style="margin:10px 0 0">Ihre Datei wird hier im Browser gelesen und erst mit der Anfrage übertragen. Noch keine Datei? <button type="button" class="textknopf" id="beispiel" style="padding:0">Beispielteil laden</button></p>
<div id="datei-meldung" role="status"></div>
<ul class="dateien" id="dateien"></ul>
</div>
<aside class="richtpreis klebt" id="richtpreis" aria-live="polite" aria-labelledby="rp"><h2 id="rp" style="font-size:1.2rem;margin-bottom:12px">Richtpreis</h2><div id="rp-inhalt"><p class="preis">ab ${euro(1290)}</p><p>Sobald Ihre Datei geladen ist, steht hier der Preis für Ihr Teil.</p></div></aside>
<div class="block" id="b-angaben"><h2>Ihre Angaben</h2>
<label class="feld"><span>Wofür ist das Teil?</span><input class="eingabe" id="zweck" type="text" maxlength="200" required><small>Zum Beispiel „Halter für eine Lichterkette, innen“. Manche Teile dürfen wir nicht drucken, deshalb fragen wir.</small></label>
<label class="haken"><input type="checkbox" id="passgenau"><span>Das Teil muss genau passen. Üblich sind Abweichungen bis 0,3 mm, ab 100 mm Länge 0,3 %.</span></label>
<label class="feld" style="margin-top:14px"><span>Nachricht <span class="leise">(freiwillig)</span></span><textarea class="eingabe" id="nachricht" maxlength="1500"></textarea></label>
<div class="paar"><label class="feld"><span>Ihr Name</span><input class="eingabe" id="name" type="text" maxlength="80" autocomplete="name" required></label>
<label class="feld"><span>E-Mail-Adresse</span><input class="eingabe" id="email" type="email" inputmode="email" maxlength="120" autocomplete="email" required></label></div>
<label class="feld"><span>Postleitzahl <span class="leise">(freiwillig, für den Versand)</span></span><input class="eingabe" id="plz" type="text" inputmode="numeric" maxlength="5" autocomplete="postal-code" style="max-width:11rem"></label>
<label class="haken"><input type="checkbox" id="rechte"><span>Ich darf diese Datei drucken lassen, und das Teil steht nicht auf der Liste <a href="${w}was-wir-nicht-drucken.html" target="_blank">„Was wir nicht drucken“</a>.</span></label>
<button class="knopf voll" type="submit" disabled data-bereit style="margin-top:16px">Anfrage senden</button>
<p class="leise" style="margin:12px 0 0">Ihre Datei nutzen wir nur für diese Anfrage. <a href="${w}datenschutz.html">Datenschutz</a></p>
</div>
</form>
</div>
<div id="gesendet" class="lesen" hidden></div>

<section class="abschnitt" aria-labelledby="was"><div class="zweispalt">
<div><h2 id="was">Was wir drucken</h2>
<ul class="punkte" style="margin-top:18px"><li>PLA in 17 Farben, auch mehrfarbig</li><li>Teile bis 256 × 256 × 256 mm</li><li>Schichthöhe 0,2 mm, auf Wunsch feiner</li><li>Ein Stück oder eine kleine Serie</li></ul>
<p>PLA ist steif und lässt sich sauber drucken, wird aber ab etwa 55 °C weich. Für draußen, fürs Auto oder neben der Heizung ist es das falsche Material. Ob Ihr Teil für seinen Zweck hält und passt, prüfen wir nicht.</p>
<p><a href="${w}was-wir-nicht-drucken.html">Was wir nicht drucken</a></p></div>
<div><div class="bild ton-s" style="aspect-ratio:4/3">${bild(w, p.bilder[0], { sizes: '(min-width: 960px) 45vw, 100vw' })}</div><p class="galerie-hinweis"><span>Computeransicht des Modells – kein Foto des fertigen Drucks.</span></p></div>
</div></section>

<section class="abschnitt" aria-labelledby="pb"><div class="zweispalt">
<div><h2 id="pb">Was es kostet</h2><p class="vorspann" style="margin-top:14px">Der Preis richtet sich nach Material und Druckzeit. Bei mehreren gleichen Teilen verteilt sich der Aufwand für das Einrichten.</p><p>${STEUER}, zuzüglich <a href="${w}versand-zahlung.html">Versand</a>. Abholen in Rostock kostet nichts. Aufwendige Nacharbeit wie Schleifen oder Kleben bieten wir vorher gesondert an.</p></div>
<table class="beispiele"><thead><tr><th scope="col">Beispiel</th><th scope="col">Material und Zeit</th><th scope="col">Richtpreis</th></tr></thead><tbody>
<tr><th scope="row">Kleinteil: Knopf, Clip oder Kappe</th><td>15 g, 45 min</td><td>12,90&nbsp;€</td></tr>
<tr><th scope="row">Halterung fürs Regal</th><td>60 g, 2:30 h</td><td>18,70&nbsp;€</td></tr>
<tr><th scope="row">20 gleiche Clips</th><td>160 g, 8 h</td><td>36,90&nbsp;€</td></tr>
<tr><th scope="row">Gehäuse</th><td>180 g, 7 h</td><td>37,40&nbsp;€</td></tr>
<tr><th scope="row">Großes Teil</th><td>450 g, 16 h</td><td>77,90&nbsp;€</td></tr>
</tbody></table></div></section>

<section class="abschnitt" aria-labelledby="farben"><h2 id="farben">Unsere Farben</h2>
<p class="vorspann" style="margin:12px 0 24px">„Matte“ wirkt samtig, „Basic“ glänzt leicht. Am Bildschirm sehen Farben immer etwas anders aus als in der Hand.</p>
<ul class="palette">${FARBEN.map(([n, c, a]) => `<li><i style="--c:${c}"></i><span>${n}<small>PLA ${a}</small></span></li>`).join('')}</ul></section>

<section class="abschnitt" aria-labelledby="wie"><div class="zweispalt"><div><h2 id="wie" style="margin-bottom:22px">So geht es weiter</h2><ol class="schritte">
<li><h3>Sie schicken die Datei</h3><p>Mit Farbe, Stückzahl und einem Satz dazu, wofür das Teil gedacht ist.</p></li>
<li><h3>Wir prüfen und machen ein Angebot</h3><p>Lässt sich das Teil drucken, bekommen Sie einen festen Preis mit Lieferzeit. ${fuellen('Wir halten uns {{~14 Tage}} daran.', w)}</p></li>
<li><h3>Sie sagen Ja</h3><p>Eine kurze Antwort auf unsere E-Mail genügt. Erst dann entsteht ein Vertrag.</p></li>
<li><h3>Wir drucken</h3><p>Das fertige Teil kommt mit der Post${SHOP.abholung ? ', oder Sie holen es in Rostock ab' : ''}. Ihre Datei löschen wir ${fuellen('{{~30 Tage}} nach der Lieferung', w)}.</p></li></ol></div>
<div><div class="sicherheit"><h2>Sicherheitshinweise</h2><p>${esc(p.sicherheit)}</p></div>
<p class="leise" style="margin-top:16px">Was wir nach Ihrer Datei fertigen, können Sie nicht widerrufen (§ 312g Abs. 2 Nr. 1 BGB). Ihre Rechte bei Mängeln haben Sie trotzdem.</p></div></div></section>
</div>`,
  };
};
