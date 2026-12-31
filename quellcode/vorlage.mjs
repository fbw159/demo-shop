// Gemeinsame Bausteine aller Seiten: Kopf, Fuß, Bilder, Karten, Rechtstexte
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HIER = path.dirname(fileURLToPath(import.meta.url));
export const ZIEL = path.join(HIER, '..');          // die fertige Seite liegt im Hauptordner des Repos, von dort zeigt GitHub Pages sie
export const SHOP = JSON.parse(fs.readFileSync(path.join(HIER, 'shop.json'), 'utf8'));
SHOP.angaben.JAHR = String(new Date().getFullYear());          // für ©, auch bei den Kartendaten: das Jahr des letzten Abrufs
/** Solange der Shop eine Demo ist: { zugang: Prüfsumme des Codes, pfad: Unterordner im Netz }. Vor dem Start in shop.json auf null. */
export const DEMO = SHOP.demo || null;
/** Was sich selbst gestalten lässt, in der Reihenfolge des Shops. Schlüssel aus GESTALTEN in daten/produkte.mjs, an und aus in shop.json unter „zeige“. */
export const SELBST = ['SK', SHOP.zeige.reliefkarte && 'TO', 'LI', SHOP.zeige.lampe && 'LI-L', ...(SHOP.zeige.figuren ? ['FI', 'FI-Z'] : [])].filter(Boolean);

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const euro = (cent) => (cent / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€';
// weiche Trennstellen für lange Wörter in Überschriften
const TRENNEN = { Kopfhörerhalter: 'Kopfhörer|halter', Batteriespender: 'Batterie|spender', Spielkartenbox: 'Spielkarten|box', Namensschild: 'Namens|schild', Schallplatten: 'Schall|platten', Schaltzeichen: 'Schalt|zeichen', Lesezeichen: 'Lese|zeichen', Widerrufsbelehrung: 'Widerrufs|belehrung', Datenschutzerklärung: 'Datenschutz|erklärung', Gewährleistungsrechte: 'Gewähr|leistungs|rechte', Stadtkarte: 'Stadt|karte', Reliefkarte: 'Relief|karte', Fotolampe: 'Foto|lampe', Drachenschlund: 'Drachen|schlund', Geländeflächen: 'Gelände|flächen', Zustandsringe: 'Zustands|ringe', Messschwert: 'Mess|schwert', Untersetzer: 'Unter|setzer', Wellenmuster: 'Wellen|muster', Kompassrose: 'Kompass|rose', Elementsymbolen: 'Element|symbolen', Warnemünde: 'Warne|münde' };
export const trenn = (s) => esc(s).replace(/3D-[A-Za-zäöüß]+/g, (w) => `<span class="nu">${w}</span>`).replace(/(?<![\w-<])[A-Za-zÄÖÜäöüß-]+/g, (w) => (TRENNEN[w] ? TRENNEN[w].replace(/\|/g, '&shy;') : w));

export const IKON = {
  suche: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>',
  korb: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h16l-1.6 11H5.6z"/><path d="M8.5 11.5V7a3.5 3.5 0 0 1 7 0v4.5"/></svg>',
  menue: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7h17M3.5 12h17M3.5 17h17"/></svg>',
  zu: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>',
  minus: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
  plus: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>',
  paket: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/></svg>',
  uhr: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2.2"/></svg>',
  zurueck: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
  vor: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>',
  hoch: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4.5M7.5 9 12 4.5 16.5 9M4.5 15.5v4h15v-4"/></svg>',
};

/** Zeichen: ein Leuchtturm aus gestapelten Filamentbahnen, oben brennt Licht. */
export const LOGO = (hell = false) => {
  const c = hell ? '#fff' : '#0a2989', b = [[2, 38], [5, 32], [8, 26], [6, 30]], y = [44.4, 37.6, 30.8, 24];
  return `<svg viewBox="0 0 42 51" aria-hidden="true">${b.map(([x, w], i) => `<rect x="${x}" y="${y[i]}" width="${w}" height="5.4" rx="2.7" fill="${c}"/>`).join('')}<rect x="14" y="12.4" width="14" height="10.2" rx="2.7" fill="#ffc03a"/><rect x="10" y="5.6" width="22" height="5.4" rx="2.7" fill="${c}"/></svg>`;
};

// ------------------------------------------------------------------ Bilder
const dabei = new Map();
export function bildDa(datei) {
  if (!dabei.has(datei)) dabei.set(datei, fs.existsSync(path.join(ZIEL, 'bilder/produkte', `${datei}-1080.webp`)));
  return dabei.get(datei);
}
const BILDDATEN = JSON.parse(fs.readFileSync(path.join(HIER, 'daten/bilder.json'), 'utf8')).produkte;
/** Echte Fotos liegen in quellcode/fotos (siehe werkzeuge/bilder.mjs), alles andere ist am Computer entstanden. */
export const istFoto = (b) => Boolean((BILDDATEN[b.datei] || {}).foto);
export const hatFotos = Object.values(BILDDATEN).some((b) => b.foto);
export const bildHinweis = (b) => `<span data-render${istFoto(b) ? ' hidden' : ''}>Computeransicht des Modells – kein Foto des fertigen Drucks.</span>`;
/** <picture> mit AVIF und WebP in zwei Größen. */
export function bild(w, b, { sizes = '50vw', klasse = '', eager = false, alt = b.alt, ohneSize = false } = {}) {
  const p = `${w}bilder/produkte/${b.datei}`;
  const satz = (e) => `${p}-540.${e} 540w, ${p}-1080.${e} 1080w`;
  return `<picture${klasse ? ` class="${klasse}"` : ''}><source type="image/avif" srcset="${satz('avif')}" sizes="${sizes}"><img src="${p}-540.webp" srcset="${satz('webp')}" sizes="${sizes}"${ohneSize ? '' : ' width="1080" height="1080"'} alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>`;
}

export const abPreis = (p) => (p.varianten ? Math.min(...p.varianten.liste.map((v) => v.cent)) : p.cent);
/** „ab“ nur, wenn es nicht überall dasselbe kostet (die Mondphasen gibt es in zwei Farben zum selben Preis). */
export const preisText = (p) => (p.groessen || (p.varianten && p.varianten.liste.some((v) => v.cent !== abPreis(p))) ? `ab ${euro(abPreis(p))}` : euro(p.cent));
export const seiteVon = (p) => `produkt/${p.slug}.html`;

/** Ware im Raster. */
// 41vw statt der echten knapp 47vw: Handys mit dreifacher Dichte nehmen so das 540er Bild, der Unterschied ist nicht zu sehen
export function ware(w, p, { sizes = '(min-width: 1080px) 24vw, (min-width: 700px) 32vw, 41vw', bildNr = 0, h = 'h3', eager = false } = {}) {
  const b = p.bilder[bildNr], z = p.bilder[bildNr === 0 ? 1 : 0];
  const text = [p.titel, p.untertitel, p.kurz, p.suche, ...(p.motive || []), (p.gruppen || []).includes('name') && 'mit namen personalisiert'].filter(Boolean).join(' ').toLowerCase();
  return `<li class="ware"${p.id === 'LD' ? ' data-abschluss' : ''} data-gruppen="${(p.gruppen || []).join(' ')}" data-cent="${abPreis(p)}" data-text="${esc(text)}">
<div class="bild ton-${b.ton}">${bild(w, b, { sizes, eager })}${z ? `<div class="zweit ton-${z.ton}" aria-hidden="true">${bild(w, z, { sizes, alt: '' })}</div>` : ''}</div>
<${h}><a href="${w}${p.seite || seiteVon(p)}">${trenn(p.titel)}${p.untertitel ? ` <span class="unsichtbar">${esc(p.untertitel)}</span>` : ''}</a></${h}>
<p>${esc(p.kurz)}</p>
<p class="preis">${preisText(p)}</p>
</li>`;
}

// ------------------------------------------------------------------ Angaben und Rechtstexte
const LINKS = { 'LINK WIDERRUF': ['widerrufen.html', 'Vertrag widerrufen'], 'LINK WIDERRUFSBELEHRUNG': ['widerrufsbelehrung.html', 'Widerrufsbelehrung'], 'LINK LISTE': ['was-wir-nicht-drucken.html', 'Was wir nicht drucken'], 'LINK LIZENZEN.TXT': ['dokumente/LIZENZEN.txt', 'Lizenztexte'] };
const FEST = {
  SHOPNAME: SHOP.name,
  DATUM: SHOP.rechtstexteStand,
  'NAME, LIEFERADRESSE UND E-MAIL-ADRESSE': 'Name, Lieferadresse und E-Mail-Adresse',
  'WARENKORB UND SITZUNG DES SHOPS': 'shop.korb.v1<br>Datenbank „shop“<br>shop.kasse.v1<br>shop.fertig.v1',
  INHALT: `Ihr Warenkorb mit allen Eingaben, die Druckaufträge Ihrer Karten${SHOP.zeige.figuren ? ', Figuren' : ''} und Leuchtbilder samt Foto und Ihre Angaben an der Kasse. Das alles bleibt in Ihrem Browser, bis Sie bestellen. Danach steht dort noch die Bestätigung Ihrer Bestellung.`,
  DAUER: 'Bis Sie bestellen oder den Artikel entfernen. Nach 30 Tagen löscht die Seite beides, sobald Sie das nächste Mal vorbeikommen. Die Angaben an der Kasse und die Bestätigung bleiben nur, bis Sie den Tab schließen.',
};
export const offeneFelder = new Set();
/** {{Feld}} -> Angabe aus shop.json oder gelb markierter Platzhalter; {{~Wert}} -> Vorschlagswert; {{#lampe}}…{{/lampe}} -> nur, wenn die Lampe im Shop ist (ebenso reliefkarte und figuren). */
export function fuellen(t, w = '') {
  return t
    .replace(/\{\{#(reliefkarte|lampe|figuren)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, k, x) => (SHOP.zeige[k] ? x : ''))
    .replace(/\{\{#klein\}\}([\s\S]*?)\{\{\/klein\}\}/g, SHOP.kleinunternehmer ? '$1' : '')
    .replace(/\{\{#regel\}\}([\s\S]*?)\{\{\/regel\}\}/g, SHOP.kleinunternehmer ? '' : '$1')
    .replace(/\{\{~([\s\S]*?)\}\}/g, (_, v) => (SHOP.vorschlaegeBestaetigt || !SHOP.entwurf ? v : `<mark class="vorschlag" title="Vorschlag, noch zu bestätigen">${v}</mark>`))
    .replace(/\{\{([\s\S]*?)\}\}/g, (_, k) => {
      if (LINKS[k]) return `<a href="${w}${LINKS[k][0]}">${LINKS[k][1]}</a>`;
      if (FEST[k]) return FEST[k];
      const v = SHOP.angaben[k];
      if (v) return k === 'E-MAIL' ? `<a href="mailto:${v}">${v}</a>` : k === 'TELEFON' ? `<a href="tel:${v.replace(/[^+\d]/g, '')}">${v}</a>` : esc(v);
      offeneFelder.add(k);
      return `<mark class="offen">[${k}]</mark>`;
    });
}
export const hersteller = (w) => fuellen('{{SHOPNAME}}, {{VORNAME NACHNAME 1}} und {{VORNAME NACHNAME 2}} GbR, {{STRASSE HAUSNUMMER}}, {{PLZ ORT}}, {{E-MAIL}}', w);
export const STEUER = SHOP.kleinunternehmer ? 'Endpreis, keine Umsatzsteuer gemäß § 19 UStG' : 'inklusive gesetzlicher Umsatzsteuer';

// ------------------------------------------------------------------ Seite
export const HAUPT = [['sortiment.html', 'Sortiment'], ['stadtkarte.html', 'Stadtkarte'], SHOP.zeige.reliefkarte && ['reliefkarte.html', 'Reliefkarte'], ['leuchtbild.html', 'Leuchtbild'], SHOP.zeige.figuren && ['tabletop-figuren.html', 'Figuren'], ['druckauftrag.html', 'Druckauftrag'], ['ueber-uns.html', 'Über uns']].filter(Boolean);

/**
 * Prüfsumme des Zugangscodes, im Browser und hier dieselbe. Sie schützt nichts, Repo und Seiten sind öffentlich. Sie sorgt nur dafür,
 * dass niemand zufällig in der Demo landet. Neuer Code: node werkzeuge/zugang.mjs <code>
 */
export function pruefsumme(t) { let a = 2166136261, b = 3339451269; for (const c of String(t).trim().toLowerCase()) { a = Math.imul(a ^ c.codePointAt(0), 16777619); b = Math.imul(b ^ c.codePointAt(0), 2246822519); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
/** Steht ganz oben im Kopf jeder Seite: Wer den Link mit Code (?code=…) einmal geöffnet hat, darf überall hin, alle anderen kommen auf zugang.html. */
export const demoTor = (w) => (DEMO ? `<script>(() => {
const H = ${JSON.stringify(DEMO.zugang)}, K = 'shop.demo.v1', P = ${pruefsumme}, u = new URL(location.href), c = u.searchParams.get('code');
let da = c !== null && P(c) === H;
if (da) { try { localStorage.setItem(K, H); } catch { window.name = K + H; } } else { try { da = localStorage.getItem(K) === H; } catch { /* Speicher gesperrt */ } da ||= window.name === K + H; }
if (c !== null) u.searchParams.delete('code');
if (da) { if (c !== null) history.replaceState(history.state, '', u); return; }
const w = new URL(${JSON.stringify(w || './')}, u), z = new URL('zugang.html', w);
z.searchParams.set('weiter', u.pathname.startsWith(w.pathname) ? u.pathname.slice(w.pathname.length) + u.search + u.hash : '');
if (c !== null) z.searchParams.set('falsch', '1');
location.replace(z);
})()</script>
` : '');
export const demoStreifen = DEMO ? '<p class="demo"><span><strong>Demo:</strong> Hier wird noch nichts verkauft.<span class="mehr"> Sie können alles ausprobieren, Bestellungen kommen nicht bei uns an.</span></span></p>\n' : '';

export function kopf(w, hier = '') {
  const punkt = ([h, n]) => `<a href="${w}${h}"${h === hier ? ' aria-current="page"' : ''}>${n}</a>`;
  return `<a class="sprung" href="#inhalt">Zum Inhalt springen</a>
${demoStreifen}<header class="kopf"><div class="huelle">
<a class="marke" href="${w}index.html" aria-label="${esc(SHOP.name)}, zur Startseite">${LOGO()}<span class="marke-name">${esc(SHOP.name)}</span></a>
<nav class="haupt" aria-label="Hauptmenü">${HAUPT.map(punkt).join('')}</nav>
<a class="kopf-knopf" href="${w}sortiment.html#suche" aria-label="Sortiment durchsuchen">${IKON.suche}</a>
<a class="kopf-knopf" id="korb-knopf" href="${w}warenkorb.html" aria-label="Warenkorb, leer">${IKON.korb}<span class="korbzahl" hidden></span></a>
<button class="kopf-knopf menue-knopf" type="button" aria-expanded="false" aria-controls="menue" aria-label="Menü">${IKON.menue}</button>
</div></header>
<nav class="menue" id="menue" aria-label="Menü" hidden>${HAUPT.map(punkt).join('')}<div class="klein">${[['fragen.html', 'Fragen und Antworten'], ['versand-zahlung.html', 'Versand und Zahlung'], ['material-pflege.html', 'Material und Pflege'], ['kontakt.html', 'Kontakt']].map(punkt).join('')}</div></nav>`;
}

export function fuss(w) {
  const li = (h, n) => `<li><a href="${w}${h}">${n}</a></li>`;
  return `<footer class="fuss"><div class="huelle"><div class="fuss-raster">
<div><a class="marke" href="${w}index.html" aria-label="${esc(SHOP.name)}, zur Startseite">${LOGO(true)}<span class="marke-name">${esc(SHOP.name)}</span></a>
<p>${esc(SHOP.zusatz)}. Eigene Entwürfe, Karten und Leuchtbilder nach Ihren Wünschen und Drucke aus Ihrer Datei.</p>
<p>${fuellen('{{E-MAIL}}', w)}<br>${fuellen('{{TELEFON}}', w)}</p></div>
<div><h2>Einkaufen</h2><ul>${li('sortiment.html', 'Sortiment')}${li('stadtkarte.html', 'Stadtkarte gestalten')}${SHOP.zeige.reliefkarte ? li('reliefkarte.html', 'Reliefkarte gestalten') : ''}${li('leuchtbild.html', 'Leuchtbild gestalten')}${SHOP.zeige.lampe ? li('fotolampe.html', 'Fotolampe gestalten') : ''}${SHOP.zeige.figuren ? `${li('tabletop-figuren.html', 'Tabletop-Figuren gestalten')}${li('tabletop-zubehoer.html', 'Tabletop-Zubehör gestalten')}` : ''}${li('druckauftrag.html', 'Eigene Datei drucken lassen')}${li('was-wir-nicht-drucken.html', 'Was wir nicht drucken')}</ul></div>
<div><h2>Hilfe</h2><ul>${li('versand-zahlung.html', 'Versand und Zahlung')}${li('fragen.html', 'Fragen und Antworten')}${li('material-pflege.html', 'Material und Pflege')}${li('kontakt.html', 'Kontakt')}${li('ueber-uns.html', 'Über uns')}</ul></div>
<div><h2>Rechtliches</h2><ul>${li('impressum.html', 'Impressum')}${li('datenschutz.html', 'Datenschutz')}${li('agb.html', 'AGB')}${li('widerrufsbelehrung.html', 'Widerrufsbelehrung')}${li('gewaehrleistung.html', 'Ihre gesetzlichen Gewährleistungsrechte')}${li('quellen-lizenzen.html', 'Quellen und Lizenzen')}</ul>
<a class="knopf klein" href="${w}widerrufen.html">Vertrag widerrufen</a></div>
</div>
<p class="fuss-ende"><span>© ${SHOP.angaben.JAHR} ${esc(SHOP.name)}</span><span>${SHOP.kleinunternehmer ? 'Alle Preise sind Endpreise, keine Umsatzsteuer nach § 19 UStG, zuzüglich Versand.' : 'Alle Preise inklusive Umsatzsteuer, zuzüglich Versand.'}</span>${SHOP.entwurf ? `<span>${DEMO ? 'Demo' : 'Entwurf'}, Stand ${SHOP.stand}</span>` : ''}</p>
</div></footer>`;
}

/** Im sichtbaren Text der Seite: Zahl und Einheit sowie „§ 19“ bleiben in einer Zeile, kurze Wörter mit Bindestrich brechen nicht am Strich um. */
const EINHEIT = /(\d) (?=(?:mm|cm|m|km|ml|g|kg|mg|h|min|MB|GB|kB|dpi|°C|€|%|Uhr|Ohm|Stück|Werktage|Tage|Tagen|Stunden|Monate|Jahre|Cent)(?![\wäöüß]))/g;
const ZEICHEN = /(?<![\wäöüß])(§§?|Ø|Abs\.|Nr\.|Art\.|ab|bis|rund|etwa) (?=\d)|(Päckchen) (?=[SM](?![\wäöüß]))|(\d) (?=UStG)/g;
/** „64 × 92 mm“ und „Ø 40 mm“ bleiben zusammen. */
export const fest = (t) => t.replace(EINHEIT, '$1\u00a0').replace(/(\d) × (?=\d)/g, '$1\u00a0×\u00a0').replace(ZEICHEN, '$1$2$3\u00a0');
const kleben = (html) => html.replace(/(<(script|style|textarea|select|svg|title)\b[\s\S]*?<\/\2>)|(<[^>]*>)|([^<]+)/g, (alles, block, _n, marke, text) => (text ? fest(text).replace(/(?<![\w-])(?:E-Mail|QR-Code|QR-Codes|LED-Teelicht(?:er|ern|e|s)?|\dD-[A-ZÄÖÜ][a-zäöüß]{1,9})(?![a-zäöüß])/g, '<span class="nu">$&</span>') : alles));

/** Ganze HTML-Seite. s: {pfad, titel, text, inhalt, hier, js:[…], ld, klasse, verborgen, nackt}. nackt: ohne Kopf, Fuß und Zugangsprüfung (zugang.html). */
export function seite(s) {
  const w = s.pfad === '404.html' ? (DEMO ? DEMO.pfad : '/') : s.pfad.includes('/') ? '../' : '';          // die Fehlerseite erscheint unter jeder Adresse, deshalb mit vollem Pfad
  const titel = s.nackt ? s.titel : s.pfad === 'index.html' ? `${SHOP.name} – ${SHOP.zusatz}` : `${s.titel} – ${SHOP.name}`;
  const v = SHOP.version ? `?v=${SHOP.version}` : '';
  return `<!DOCTYPE html>
<html lang="de"${DEMO && !s.nackt ? ' data-demo' : ''}>
<head>
<meta charset="utf-8">
${s.nackt ? '' : demoTor(w)}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(s.text)}">
${SHOP.entwurf || s.verborgen ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titel)}">
<meta property="og:description" content="${esc(s.text)}">
<meta property="og:locale" content="de_DE">${SHOP.angaben.DOMAIN ? `\n<meta property="og:image" content="https://${SHOP.angaben.DOMAIN}/bilder/teilen.jpg">\n<link rel="canonical" href="https://${SHOP.angaben.DOMAIN}/${s.pfad === 'index.html' ? '' : s.pfad}">` : ''}
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${w}bilder/zeichen.svg" type="image/svg+xml">
<link rel="icon" href="${w}bilder/zeichen-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="${w}bilder/zeichen-180.png">
<link rel="preload" href="${w}schriften/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${w}css/shop.css${v}">
<script>document.documentElement.className='js'</script>
</head>
<body data-wurzel="${w}"${s.klasse ? ` class="${s.klasse}"` : ''}>
${s.nackt ? '' : `${kopf(w, s.hier || s.pfad)}
`}<main id="inhalt">
${kleben(s.inhalt(w))}
</main>
${s.nackt ? '' : `${fuss(w)}
`}${s.ld ? `<script type="application/ld+json">${JSON.stringify(s.ld).replace(/</g, '\\u003c')}</script>\n` : ''}${(s.nackt ? [] : ['app', ...(s.js || [])]).map((j) => `<script src="${w}js/${j}.js${v}" defer></script>`).join('\n')}
</body>
</html>
`;
}
