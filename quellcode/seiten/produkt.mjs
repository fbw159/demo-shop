import { SHOP, IKON, bild, istFoto, bildHinweis, esc, euro, trenn, ware, seiteVon, STEUER, hersteller, fuellen, preisText } from '../vorlage.mjs';
import { PRODUKTE, NICHT_WIDERRUFBAR, HAKEN_KURZ, GRUPPEN } from '../daten/produkte.mjs';
import { gilt } from '../js/gilt.js';
import trikotFelder from './trikots.mjs';
import auswahlFelder from './auswahl.mjs';

/** Maßskala im Bild: senkrechte Tafel links, gepunktete Linie zur Oberkante des Modells. */
export function massstab(sk) {
  if (!sk || !sk.skala) return '';
  const S = sk.skala, y = (z) => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < z) i++; const [a, , ya] = S[i], [b, , yb] = S[i + 1]; return ya + ((yb - ya) * (z - a)) / (b - a); };
  const x = (z) => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < z) i++; const [a, xa] = S[i], [b, xb] = S[i + 1]; return xa + ((xb - xa) * (z - a)) / (b - a); };
  const r = (v) => Math.round(v * 10) / 10, bis = Math.floor(sk.hoehe / 10) * 10, x0 = 96;
  let d = '';
  for (let cm = 0; cm < bis / 10; cm++) {
    const li = cm % 2 === 0, a = li ? x0 + 6 : x0 + 28;
    d += `M${li ? x0 + 6 : x0 + 44} ${r(y(cm * 10))}h6V${r(y(cm * 10 + 10))}h-6Z`;
    for (const t of [0, 4, 8]) d += `M${a} ${r(y(cm * 10 + t))}h22V${r(y(cm * 10 + t + 2))}h-22Z`;
  }
  const zahlen = []; for (let cm = 0; cm <= bis / 10; cm += 5) zahlen.push(`<text class="zahl" x="${x0 - 8}" y="${r(y(cm * 10) + 8)}" text-anchor="end">${cm}</text>`);
  const h = sk.hoehe, wert = (h / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 });
  return `<svg class="massstab" viewBox="0 0 1080 1080" aria-hidden="true"><rect class="tafel" x="${x0}" y="${r(y(bis) - 4)}" width="56" height="${r(y(0) - y(bis) + 8)}" rx="4"/><path class="strich" d="${d}"/>${zahlen.join('')}<path class="linie" d="M${x0 + 66} ${r(y(h))}H${r(x(h) - 12)}"/><text class="wert" x="${x0 + 68}" y="${r(y(h) - 14)}">${wert} cm</text></svg>`;
}

/** Farbfelder zum Anklicken, dahinter der Name der gewählten. Ein Feld ohne Farbwert („wie die Dose“) trägt Text und ist doppelt so breit. */
const vor = (f) => f.wahl.find((w) => w[0] === f.vor) || f.wahl[0];          // was zu Beginn gewählt ist
const farbfeld = (f, zu) => `<fieldset class="farbwahl"${zu}><legend>${f.name}: <span data-gewaehlt>${vor(f)[1]}</span></legend><div class="farben${f.wahl.length > 10 ? ' zwoelf' : f.wahl.length > 8 ? ' neun' : ''}">${f.wahl.map(([v, n, c]) => `<label title="${n}"${c ? '' : ' class="wort"'}><input type="radio" name="p-${f.id}" value="${v}" data-feld="${f.id}" aria-label="${n}"${v === vor(f)[0] ? ' checked' : ''}><span${c ? ` style="--c:${c}"` : ''}>${c ? '' : n}</span></label>`).join('')}</div></fieldset>`;
/** Größe, Anzahl oder Farbe des Artikels; Farben als Felder wie bei der Farbwahl. */
const varianten = ({ name, liste }) => (liste.every((q) => q.farbe)
  ? `<fieldset class="farbwahl"><legend>${name}: <span data-variante>${liste[0].name}</span></legend><div class="farben">${liste.map((q, i) => `<label title="${q.name}"><input type="radio" name="variante" value="${q.id}" aria-label="${q.name}"${i ? '' : ' checked'}><span style="--c:${q.farbe}"></span></label>`).join('')}</div></fieldset>`
  : `<fieldset class="wahl"><legend>${name}</legend><div class="wahl-reihe">${liste.map((q, i) => `<label><input type="radio" name="variante" value="${q.id}"${i ? '' : ' checked'}><span>${q.name}<small>${q.sub || euro(q.cent)}</small></span></label>`).join('')}</div></fieldset>`);
/** Zwei Zeilen auf einem Etikett: Die Kundin schreibt gleich an die Stelle, an der es gedruckt wird. */
const etikett = (a, b, zu) => `<div class="diskette${a.mitte ? ' platte' : ''}"${zu}><p aria-hidden="true">${a.zu}</p><div class="etikett"${a.mitte ? ` data-mitte="${a.mitte}"` : ''}>${[a, b].map((x, i) => `<label class="feld"><span class="unsichtbar">${x.name}</span><input class="eingabe ${i ? 'klein' : 'gross'}" type="text" data-feld="${x.id}" maxlength="${x.max * 2 + 20}" placeholder="${esc(x.muster)}" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>`).join('')}</div></div>`;
const feld = (f, i, alle, sicht = () => true) => {
  const zu = sicht(f) ? '' : ' hidden';
  if (f.zu && !f.wahl) { const l = alle.filter((x) => x.zu && !x.wahl), n = l.indexOf(f); return n % 2 ? '' : `${n ? '' : '<div class="disketten">'}${etikett(f, l[n + 1], zu)}${n === l.length - 2 ? '</div>' : ''}`; }
  if (f.farbe) return farbfeld(f, zu);
  if (f.wahl) return `<fieldset class="wahl"${zu}><legend>${f.name}</legend><div class="wahl-reihe">${f.wahl.map(([v, n], i) => `<label><input type="radio" name="p-${f.id}" value="${v}" data-feld="${f.id}"${i ? '' : ' checked'}><span${f.schrift ? ` class="schrift-${v}"` : ''}>${n}</span></label>`).join('')}</div></fieldset>`;
  return `<label class="feld"${zu}><span>${esc(f.name)}${f.pflicht || alle.length === 5 ? '' : ` <span class="leise">(${f.zusatz || 'freiwillig'})</span>`}</span><input class="eingabe" type="text" data-feld="${f.id}" maxlength="${f.max * 2 + 20}"${f.muster ? ` placeholder="${esc(f.muster)}"` : ''}${f.pflicht ? ' required' : ''} autocomplete="off" autocapitalize="${f.roh ? 'none' : 'words'}" spellcheck="false">${f.hilfe ? `<small>${esc(f.hilfe)}</small>` : ''}</label>`;
};

export default (p, bilder) => {
  const pers = p.art === 'persoenlich', wahlweise = p.art === 'wahlweise';
  const erste = p.varianten ? p.varianten.liste[0] : null;
  const v = SHOP.versand[(erste || p).v];
  const zeit = pers ? SHOP.lieferzeit.persoenlich : SHOP.lieferzeit.katalog;
  const vorgabe = Object.fromEntries((p.felder || []).map((f) => [f.id, f.wahl ? vor(f)[0] : ''])), sicht = (f) => gilt(f, vorgabe, erste && erste.id);          // was zu Beginn zu sehen ist
  const verwandt = [...PRODUKTE.filter((q) => q.id !== p.id && q.gruppen[0] === p.gruppen[0]), ...PRODUKTE.filter((q) => q.id !== p.id && q.gruppen[0] !== p.gruppen[0] && q.gruppen.some((g) => p.gruppen.includes(g)))];
  // bei den vielen Untersetzern nicht immer dieselben vier zeigen
  const start = p.gruppen[0] === 'untersetzer' ? PRODUKTE.indexOf(p) : 0;
  const partner = p.auch && PRODUKTE.find((q) => q.id === p.auch[0]);          // dieselbe Ware, einmal fertig gestaltet und einmal nach Wunsch
  const passend = verwandt.map((q, i) => [q, (((i - start) % verwandt.length) + verwandt.length) % verwandt.length]).sort((a, b) => (b[0] === partner) - (a[0] === partner) || a[1] - b[1]).slice(0, 4).map((q) => q[0]);
  const gruppe = GRUPPEN.find((g) => g.id === p.gruppen[0]);
  const fuenf = (p.felder || []).filter((x) => !x.wahl).length === 5;          // Lesezeichen: fünf Namen nebeneinander, darunter die Schrift
  return {
    pfad: `produkt/${p.slug}.html`, titel: p.untertitel ? `${p.titel}, ${p.untertitel}` : p.titel, js: p.vorschau === 'trikots' ? ['trikots', 'produkt'] : p.wunsch ? ['wunsch', 'produkt'] : ['produkt'], hier: 'sortiment.html',
    text: `${p.text[0]} ${preisText(p).replace(/^ab/, 'Ab')} zuzüglich Versand.`.slice(0, 300),
    ld: { '@context': 'https://schema.org', '@type': 'Product', name: p.titel, sku: p.id, description: p.text.join(' '), material: p.material, ...(SHOP.angaben.DOMAIN ? { image: p.bilder.slice(0, 3).map((b) => `https://${SHOP.angaben.DOMAIN}/bilder/produkte/${b.datei}-1080.webp`), url: `https://${SHOP.angaben.DOMAIN}/${`produkt/${p.slug}.html`}` } : {}), brand: { '@type': 'Brand', name: SHOP.name }, offers: p.varianten ? { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: (Math.min(...p.varianten.liste.map((q) => q.cent)) / 100).toFixed(2), highPrice: (Math.max(...p.varianten.liste.map((q) => q.cent)) / 100).toFixed(2), offerCount: p.varianten.liste.length } : { '@type': 'Offer', priceCurrency: 'EUR', price: (p.cent / 100).toFixed(2) } },
    inhalt: (w) => `<div class="huelle">
<article class="produkt" data-produkt="${p.id}">
<div class="galerie" id="galerie">
<div class="galerie-bild">${p.bilder.map((b, i) => `<div class="tafel-bild${i ? ' aus' : ''}" data-nr="${i}" data-datei="${b.datei}"${istFoto(b) ? ' data-foto' : ''}>${bild(w, b, { sizes: '(min-width: 760px) 50vw, 100vw', eager: i === 0, klasse: `ton-${b.ton}` })}${b.skala && !istFoto(b) ? massstab({ ...bilder.produkte[b.datei], hoehe: b.skala }) : ''}</div>`).join('')}${p.felder ? '<div class="tafel-bild live-tafel aus" data-datei="vorschau" hidden></div>' : ''}</div>
<p class="galerie-hinweis">${bildHinweis(p.bilder[0])}<span data-vergleich hidden>Zum Vergleich: Karte im Scheckkartenformat (85,6 × 54 mm).</span></p>
${p.bilder.length > 1 || p.felder ? `<ul class="daumen" aria-label="Bilder">${p.bilder.map((b, i) => `<li><button type="button" class="ton-${b.ton}" data-zu="${i}" aria-label="Bild ${i + 1}: ${esc(b.alt)}"${i ? '' : ' aria-current="true"'}><img src="${w}bilder/produkte/${b.datei}-540.webp" alt="" width="76" height="76" loading="lazy" decoding="async"></button></li>`).join('')}${p.felder ? `<li class="ton-n" hidden><span class="vorschau" data-vorschau-klein aria-hidden="true"></span><button type="button" data-zu="${p.bilder.length}" aria-label="Ihre Vorschau"></button></li>` : ''}</ul>` : ''}
</div>

<div class="kaufen">
<p class="krume"><a href="${w}sortiment.html">Sortiment</a> / <a href="${w}sortiment.html#${gruppe.id}">${gruppe.name}</a></p>
<h1>${trenn(p.titel)}</h1>
${p.untertitel ? `<p class="untertitel">${esc(p.untertitel)}</p>` : ''}
<div class="preisblock"><p class="preis" data-preis>${euro((erste || p).cent)}</p><p>${STEUER}. Zuzüglich <a href="${w}versand-zahlung.html">Versandkosten</a> <span class="nu" data-versand>(${v.kurz}, ${euro(v.cent)})</span>.</p></div>
<p class="kurztext">${esc(p.text[0])}</p>
${partner ? `<p class="kurztext">${esc(p.auch[1])}: <a href="${w}${seiteVon(partner)}">${esc(partner.titel)}</a></p>\n` : ''}<form id="kaufform" novalidate>
${p.varianten ? varianten(p.varianten) : ''}
${p.felder ? `<fieldset class="personal"><legend>${p.felderTitel || (wahlweise ? 'Mit Namen? Hier eintragen' : 'Ihre Angaben')}</legend>
<div class="live${p.haftet ? ' haftet' : ''}"><div class="vorschau" data-vorschau="${p.vorschau}"></div><p>${p.vorschau === 'wlan' ? 'Ihr Code entsteht hier im Browser. Name und Passwort verlassen Ihr Gerät erst mit der Bestellung.' : `Die Vorschau zeigt ungefähr, wie Ihr fertiges Produkt aussehen wird${{ schallplatten: ', unten die Kiste von vorn', auswahl: ', unten die Schale von vorn' }[p.vorschau] || ''}. Bitte kontrollieren Sie Ihre Eingaben sorgfältig. Wir übernehmen Ihren Text genau so, wie Sie ihn eingeben.`}</p>${p.vorschau === 'organizer' ? '<p class="eigen" data-eigen hidden></p>' : ''}</div>
${p.vorschau === 'trikots' ? trikotFelder(p, farbfeld, sicht) : p.vorschau === 'auswahl' ? auswahlFelder(p, w, farbfeld, sicht) : `<p class="leise nur-breit">${p.programm ? 'Das große Bild zeigt gleich, was Sie wählen.' : 'Beim Tippen wird Ihre Vorschau automatisch aktualisiert.'}</p>
${p.felderHilfe ? `<p class="leise">${p.felderHilfe}</p>` : ''}${(fuenf ? [p.felder.filter((x) => !x.wahl), p.felder.filter((x) => x.wahl)] : [p.felder]).map((l, n) => `<div${fuenf && !n ? ' class="fuenf"' : ''}>${l.map((x, i, alle) => feld(x, i, alle, sicht)).join('')}</div>`).join('')}`}
</fieldset>` : ''}
<div class="kaufreihe"><div class="menge"><button type="button" data-menge="-1" aria-label="Eins weniger" disabled>${IKON.minus}</button><input type="number" id="menge" value="1" min="1" max="20" inputmode="numeric" aria-label="Menge"><button type="button" data-menge="1" aria-label="Eins mehr">${IKON.plus}</button></div>
<button class="knopf voll" type="submit" disabled data-bereit>In den Warenkorb</button></div>
<p class="leise" id="zuviel" role="status" hidden>Mehr als 20 Stück gewünscht? <a href="${w}kontakt.html">Schreiben Sie uns gerne eine Anfrage.</a></p>
</form>
<p class="lieferzeile">${IKON.uhr}<span>Lieferzeit: <span data-zeit>${fuellen(`{{~${zeit}}}`, w)}</span> ab Auftragsbestätigung.</span></p>
<p class="lieferzeile">${IKON.paket}<span>Versand innerhalb Deutschlands${SHOP.abholung ? ' oder kostenlose Abholung in Rostock nach Absprache' : ''}.</span></p>
${pers ? `<p class="meldung">${NICHT_WIDERRUFBAR}</p>` : ''}${wahlweise ? `<p class="meldung" data-nur-mit-namen hidden>${NICHT_WIDERRUFBAR}</p>` : ''}
${(p.haken || []).filter((h) => HAKEN_KURZ[h]).length ? `<p class="meldung warnung"><strong>Bitte beachten:</strong> ${(p.haken || []).map((h) => HAKEN_KURZ[h]).filter(Boolean).join(', ')}. Das bestätigen Sie an der Kasse noch einmal.</p>` : ''}
</div>
</article>

<div class="einzelheiten">
<div><h2>Einzelheiten</h2>${p.text.slice(1).map((t) => `<p>${esc(t)}</p>`).join('')}
<ul class="punkte">${p.punkte.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
${p.motive ? `<p><strong>Motive:</strong> ${p.motive.map(esc).join(', ')}.</p>` : ''}
${p.ersatz ? `<p>${{ Deckel: 'Deckel können Sie einzeln bei uns nachbestellen.', 'Dübel': 'Dübel können Sie einzeln bei uns nachbestellen.', Druckteller: 'Druckteller können Sie einzeln bei uns nachbestellen.' }[p.ersatz]} <a href="${w}kontakt.html">Schreiben Sie uns.</a></p>` : ''}
${p.marke ? `<p class="leise">${p.marke}</p>` : ''}</div>
<div><h2>Maße und Material</h2><dl class="angaben">
<div><dt>Modell</dt><dd data-nummer>${(erste || p).id}</dd></div>
<div><dt>Maße</dt><dd data-masse>${esc((erste || p).masse || p.masse)}</dd></div>
<div><dt>Material</dt><dd>${esc(p.material)}</dd></div>
<div><dt>Dabei</dt><dd data-dabei>${esc((erste && erste.dabei) || p.dabei)}</dd></div>
${p.nichtDabei ? `<div><dt>Nicht dabei</dt><dd data-nicht-dabei>${esc((erste && erste.nichtDabei) || p.nichtDabei)}</dd></div>` : ''}
<div><dt>Hersteller</dt><dd>${hersteller(w)}</dd></div>
</dl></div>
<section class="sicherheit" aria-labelledby="sicher"><h2 id="sicher">Sicherheitshinweise</h2><p>${esc(p.sicherheit)}</p></section>
<div><h2>Gut zu wissen</h2><p>Unsere Produkte entstehen im 3D-Druck. Dabei können feine Schichtlinien, eine sichtbare Naht und leichte Farbunterschiede auftreten. Das sind typische Merkmale des Druckverfahrens. <a href="${w}material-pflege.html">Material und Pflege</a></p>${!pers ? `<p>${wahlweise ? 'Wenn Sie keinen eigenen Text angeben, können Sie den Kauf innerhalb von 14 Tagen widerrufen.' : 'Sie können diesen Artikel innerhalb von 14 Tagen widerrufen.'} <a href="${w}widerrufsbelehrung.html">Zur Widerrufsbelehrung</a></p>` : ''}</div>
</div>

<section class="abschnitt" aria-labelledby="auch"><div class="abschnitt-kopf"><h2 id="auch">Das könnte Ihnen auch gefallen</h2></div><ul class="waren vier">${passend.map((q) => ware(w, q)).join('\n')}</ul></section>
</div>`,
  };
};
