// Baut die Website aus diesem Ordner in den Hauptordner des Repos. Dort nichts von Hand ändern, der nächste Bau überschreibt es.
//   npm install            (einmalig)
//   node bauen.mjs         -> alles außer den Gestaltungsseiten (Ordner gestalten)
//   node bauen.mjs --generator=<Pfad zu Generator_3D-Shop/quellcode>   -> auch die Gestaltungsseiten, dort vorher einmal npm ci
// Name, Demo, Preise für Versand und Lohndruck, Lieferzeiten und Impressumsangaben stehen in shop.json, Artikel in daten/produkte.mjs.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { SHOP, DEMO, SELBST, HIER, ZIEL, LOGO, STEUER, seite, fest, offeneFelder, esc } from './vorlage.mjs';
import { PRODUKTE, GESTALTEN, HAKEN, FARBEN } from './daten/produkte.mjs';
import { ABLAGE } from './daten/ablage.mjs';
import { baueDruck } from './druck/bauen.mjs';
import start from './seiten/start.mjs';
import sortiment from './seiten/sortiment.mjs';
import produkt from './seiten/produkt.mjs';
import gestalten from './seiten/gestalten.mjs';
import druckauftrag from './seiten/druckauftrag.mjs';
import { warenkorb, kasse, widerrufen } from './seiten/kauf.mjs';
import * as texte from './seiten/texte.mjs';
import zugang from './seiten/zugang.mjs';

// Ohne Entwurf-Hinweis sagt der Shop „Ihre Bestellung ist aufgenommen“. Das darf er erst, wenn wirklich etwas ankommt.
if (!SHOP.entwurf && !SHOP.bestellungenGehenRaus) {
  console.error('Abgebrochen: In shop.json steht "entwurf" auf false, aber Bestellungen, Druckanfragen und Widerrufe werden noch nicht übertragen.\nErst anschließen (README.md, „Noch nicht angeschlossen“), dann "bestellungenGehenRaus" auf true setzen.');
  process.exit(1);
}
if (!SHOP.entwurf && DEMO) { console.error('Abgebrochen: In shop.json steht noch "demo". Für den echten Shop auf null setzen, sonst sagt jede Seite „Hier wird noch nichts verkauft“.'); process.exit(1); }
const lies = (...p) => fs.readFileSync(path.join(HIER, ...p), 'utf8');
const schreib = (p, t) => { const z = path.join(ZIEL, p); fs.mkdirSync(path.dirname(z), { recursive: true }); fs.writeFileSync(z, t); };
const bilder = JSON.parse(lies('daten/bilder.json'));
const gen = (process.argv.find((a) => a.startsWith('--generator=')) || '').split('=')[1];

// ------------------------------------------------------------------ Daten für die Skripte im Browser
const kurz = (b) => ({ datei: b.datei, ton: b.ton });
const katalog = {}, ohneAblage = PRODUKTE.filter((p) => !p.vorschau).flatMap((p) => (p.varianten ? p.varianten.liste : [p]).map((v) => v.id)).filter((id) => !ABLAGE[id]);
if (ohneAblage.length) console.error(`Achtung: In daten/ablage.mjs fehlt der Ort der Projektdatei zu ${ohneAblage.join(', ')}`);
for (const p of PRODUKTE) {
  katalog[p.id] = {
    id: p.id, slug: p.slug, titel: p.titel, untertitel: p.untertitel, art: p.art, cent: p.cent, v: p.v, bild: kurz(p.bilder[0]), masse: fest(p.masse), material: p.material, dabei: p.dabei, fehlt: p.fehlt && fest(p.fehlt),
    haken: p.haken, vorschau: p.vorschau, vergleich: p.bilder.filter((b) => b.vergleich).map((b) => b.datei),
    ohne: p.ohne, felder: p.felder && p.felder.map(({ id, name, max, muster, pflicht, wahl, vor, wert, leer, roh, wenn, mit, zu, zahl, kurz: k }) => ({ id, name, max, muster, pflicht, wahl: wahl && wahl.map((w) => w.slice(0, 2)), vor, wert, leer, roh, wenn, mit, zu, zahl, kurz: k })),
    beispiel: p.beispiel, programm: p.programm, motive: p.vorschau === 'auswahl' ? JSON.parse(lies('daten/auslage.json')).auswahl.namen : undefined,
    variante: p.varianten && p.varianten.name, ablage: p.vorschau ? undefined : Object.fromEntries((p.varianten ? p.varianten.liste : [p]).filter((v) => ABLAGE[v.id]).map((v) => [v.id, ABLAGE[v.id]])),
    varianten: p.varianten && p.varianten.liste.map((v) => ({ id: v.id, name: v.name, sub: v.sub && fest(v.sub), cent: v.cent, v: v.v, masse: fest(v.masse), dabei: v.dabei, nichtDabei: v.nichtDabei && fest(v.nichtDabei), fehlt: v.fehlt && fest(v.fehlt), titel: v.titel, bild: kurz(p.bilder.find((b) => b.datei === v.bild) || p.bilder[0]) })),
  };
}
for (const k of SELBST) {
  const p = GESTALTEN[k];
  katalog[k] = { id: p.id, slug: p.slug, seite: p.gestaltung || p.slug, titel: p.titel, art: p.art, v: p.v, bild: kurz(p.bilder[0]), masse: p.masse, material: p.material, dabei: p.dabei, fehlt: p.fehlt && fest(p.fehlt), haken: p.haken, vergleich: [], aufpreis: p.aufpreis, weitere: p.weitere, gleiche: p.gleiche, groessen: p.groessen.map(([name, sub, cent, teil], i) => ({ name, sub, cent, v: k === 'LI' && i === 2 ? 'P' : p.v, ...teil })) };
}
const druck = DEMO && DEMO.druckdateien ? await baueDruck() : null;          // Fassung der Druckprogramme oder null
if (!druck) fs.rmSync(path.join(ZIEL, 'druck'), { recursive: true, force: true });
const angabe = (k) => SHOP.angaben[k] || `[${k}]`;
const laden = {
  // Fußzeile aller E-Mails (07_E-Mail-Vorlagen) und Anschrift für Rücksendungen
  anbieter: `${SHOP.name} · ${angabe('VORNAME NACHNAME 1')} und ${angabe('VORNAME NACHNAME 2')} GbR\n${angabe('STRASSE HAUSNUMMER')}, ${angabe('PLZ ORT')} · Telefon ${angabe('TELEFON')} · ${angabe('E-MAIL')} · ${angabe('DOMAIN')}${SHOP.angaben['UST-IDNR.'] ? `\nUSt-IdNr. ${SHOP.angaben['UST-IDNR.']}` : ''}`,
  anschrift: `${SHOP.name}, ${angabe('STRASSE HAUSNUMMER')}, ${angabe('PLZ ORT')}`,
  name: SHOP.name, entwurf: SHOP.entwurf, druck, kuerzel: SHOP.kuerzel, versand: Object.fromEntries(Object.entries(SHOP.versand).map(([k, v]) => [k, { ...v, name: v.name.replace(/Päckchen (?=[SM]$)/, 'Päckchen\u00a0'), kurz: v.kurz.replace(/Päckchen (?=[SM]$)/, 'Päckchen\u00a0') }])), lieferzeit: SHOP.lieferzeit, lohndruck: SHOP.lohndruck, haken: HAKEN,
  steuer: SHOP.kleinunternehmer ? 'keine Umsatzsteuer nach §\u00a019\u00a0UStG' : 'inklusive Umsatzsteuer',
  dhlText: 'DHL darf mir den Liefertermin per E-Mail ankündigen. Dafür geben Sie meine E-Mail-Adresse an die DHL Paket GmbH weiter. Das kann ich jederzeit widerrufen.',
};

// ------------------------------------------------------------------ Skripte und Gestaltung
const wunsch = lies('daten/wunsch.json'), trikots = lies('daten/trikots.json'), auslage = lies('daten/auslage.json'), zeichen = JSON.parse(lies('daten/zeichen.json'));
for (const [n, d] of [['wunsch', wunsch], ['trikot', trikots]]) zeichen[n] = Object.keys(JSON.parse(d).schrift).concat(' ').map((c) => [c.codePointAt(0), c.codePointAt(0)]);          // Schriften aus js/wunsch.js und js/trikots.js
const gemeinsam = { bundle: true, format: 'iife', platform: 'browser', target: ['es2021', 'safari15'], minify: true, legalComments: 'none', logLevel: 'warning', write: false };
const js = await esbuild.build({
  ...gemeinsam, entryPoints: ['app', 'start', 'sortiment', 'produkt', 'vorschau', 'wunsch', 'trikots', 'korb', 'kasse', 'druckauftrag', 'widerruf', 'galerie'].map((n) => path.join(HIER, 'js', `${n}.js`)), outdir: path.join(ZIEL, 'js'),
  define: { KATALOG: JSON.stringify(katalog), LADEN: JSON.stringify(laden), LEER: JSON.stringify(bilder.leer), ZEICHEN: JSON.stringify(zeichen), WUNSCH: wunsch, TRIKOTS: trikots, AUSLAGE: auslage, FARBEN: JSON.stringify(FARBEN) },
});
const css = await esbuild.transform(lies('css/shop.css'), { loader: 'css', minify: true, target: ['chrome100', 'safari15', 'firefox100'] });
SHOP.version = createHash('sha256').update(js.outputFiles.map((f) => f.text).join('') + css.code).digest('hex').slice(0, 8);
fs.mkdirSync(path.join(ZIEL, 'js'), { recursive: true });
for (const f of js.outputFiles) fs.writeFileSync(f.path, f.text);
schreib('css/shop.css', css.code);

// ------------------------------------------------------------------ Seiten
const seiten = [
  start(bilder), sortiment(), ...PRODUKTE.map((p) => produkt(p, bilder)), ...SELBST.map((k) => gestalten(k)), druckauftrag(), warenkorb(), kasse(), widerrufen(),
  ...['widerruf', 'agb', 'datenschutz', 'impressum', 'gewaehrleistung', 'versand', 'nichtDrucken', 'quellen', 'ueberUns', 'material', 'fragen', 'kontakt', 'fehlt'].map((n) => texte[n]()),
  ...(DEMO ? [zugang()] : []),
];
// Vorschau-Skript vor den Seiten laden, die es brauchen
for (const s of seiten) if (s.js && (s.js.includes('start') || s.js.includes('produkt'))) s.js = ['vorschau', ...s.js];
for (const s of seiten) schreib(s.pfad, seite(s));
// Seiten, die es nicht mehr gibt (Artikel aus dem Sortiment, in shop.json ausgeschaltet), wieder entfernen
const da = new Set(seiten.map((s) => s.pfad)), weg = ['.', 'produkt'].flatMap((o) => fs.readdirSync(path.join(ZIEL, o)).filter((f) => f.endsWith('.html')).map((f) => path.posix.join(o, f))).filter((f) => !da.has(f));
for (const [k, n] of [['TO', 'reliefkarte'], ['FI', 'figuren']]) if (!SELBST.includes(k) && fs.existsSync(path.join(ZIEL, `gestalten/${n}.html`))) weg.push(`gestalten/${n}.html`);
for (const f of weg) fs.unlinkSync(path.join(ZIEL, f));
if (weg.length) console.log(`Entfernt, weil es sie im Shop nicht mehr gibt: ${weg.join(', ')}`);
schreib('bilder/zeichen.svg', LOGO().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ''));

// Für den Start im Netz: Seitenverzeichnis und robots.txt (im Entwurf bleibt alles für Suchmaschinen gesperrt)
const D = SHOP.angaben.DOMAIN;
schreib('robots.txt', SHOP.entwurf || !D ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: https://${D}/sitemap.xml\n`);
if (D) schreib('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${seiten.filter((s) => !s.verborgen).map((s) => `<url><loc>https://${D}/${s.pfad === 'index.html' ? '' : s.pfad}</loc></url>`).join('\n')}\n</urlset>\n`);

if (gen) { const { baueGestaltung } = await import('./gestalten/bauen.mjs'); await baueGestaltung(path.resolve(gen), { katalog, laden }); } else {
  // Die Gestaltungsseiten bleiben, wie sie sind; nur das gemeinsame Skript laden sie in der neuen Fassung, in Titel und Kopf steht der Name aus shop.json, und der Zugangscode zieht mit
  const N = esc(SHOP.name), ersetze = (datei, paare) => {
    const f = path.join(ZIEL, datei), t = fs.readFileSync(f, 'utf8'); let u = t;
    for (const [a, b] of paare) { if (!a.test(u)) throw new Error(`${datei}: ${a} nicht gefunden`); u = u.replace(a, b); }
    if (u !== t) fs.writeFileSync(f, u);
  };
  for (const n of ['stadtkarte', 'reliefkarte', 'leuchtbild', 'figuren'].map((x) => `gestalten/${x}.html`).filter((x) => fs.existsSync(path.join(ZIEL, x)))) {
    if (/class="demo"/.test(fs.readFileSync(path.join(ZIEL, n), 'utf8')) !== Boolean(DEMO)) { console.error(`Achtung: ${n} ist noch ${DEMO ? 'ohne' : 'mit'} Demo-Hinweis, bitte mit --generator=… bauen.`); process.exitCode = 1; continue; }
    ersetze(n, [
      [/(js\/app\.js\?v=)[0-9a-f]{8}/, `$1${SHOP.version}`],
      [/(<title>[^<]* – )[^<]*(<\/title>)/, (_, a, b) => a + N + b],
      [/(<a class="marke"[^>]*aria-label=")[^"]*(, zur Startseite">.*?<b>)[^<]*(<\/b>)/s, (_, a, b, c) => a + N + b + N + c],
      ...(DEMO ? [[/(const H = ")[0-9a-z]*(", K = 'shop\.demo\.v1')/, (_, a, b) => a + DEMO.zugang + b]] : []),
    ]);
  }
  ersetze('dokumente/LIZENZEN.txt', [[/^[^\n]*?(: Lizenzen der eingebetteten)/, (_, a) => SHOP.name + a]]);
}
console.log(`${seiten.length} Seiten, ${js.outputFiles.map((f) => `${path.basename(f.path)} ${(f.text.length / 1024).toFixed(0)} kB`).join(', ')}, shop.css ${(css.code.length / 1024).toFixed(0)} kB`);
if (offeneFelder.size) console.log(`Noch offen (gelb markiert): ${[...offeneFelder].join(' · ')}`);
if (offeneFelder.size && !SHOP.entwurf) { console.error('Achtung: Ohne diese Angaben darf die Seite nicht ins Netz.'); process.exitCode = 1; }
