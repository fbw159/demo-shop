// Gestaltungsseiten des Shops: Stadtkarte, Reliefkarte, Leuchtbild (mit der runden Lampe) und Figuren (mit dem Zubehör) aus dem Quellcode des Generators 3D-Shop (Ordner quellcode/kunde).
// Rechenkern, Oberfläche und Prüfungen bleiben, wie sie dort sind. Geändert werden nur Kopfzeile, Farben, ein paar Sätze und
// der letzte Schritt: Statt „Auftrag abschicken“ (Herunterladen) kommt der Auftrag „In den Warenkorb“.
// Findet der Bau eine Stelle nicht mehr, bricht er ab – dann hat sich der Generator geändert und diese Datei muss nachziehen.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { SHOP, DEMO, SELBST, HIER, ZIEL, LOGO, IKON, demoTor, demoStreifen, esc, euro } from '../vorlage.mjs';
import { GESTALTEN } from '../daten/produkte.mjs';

const HERE = path.join(HIER, 'gestalten');
const b64 = (f) => fs.readFileSync(f).toString('base64');
const safeJs = (s) => s.replace(/<\/script/gi, '<\\/script');
function tausche(text, paare, wo) {
  for (const [a, b] of paare) { if (!text.includes(a)) throw new Error(`gestalten/bauen.mjs: Stelle in ${wo} nicht gefunden: ${a.slice(0, 90)}`); text = text.replace(a, () => b); }
  return text;
}

const SCHRIFTEN = ['@font-face{font-family:"Archivo";src:url("../schriften/archivo.woff2") format("woff2");font-weight:500 900;font-stretch:90% 125%;font-display:swap}',
  ...[400, 500, 600].map((w) => `@font-face{font-family:"Fira Sans";src:url("../schriften/fira-${w}.woff2") format("woff2");font-weight:${w};font-display:swap}`)].join('\n');

const ARTIKEL = { stadtkarte: 'SK', reliefkarte: 'TO', leuchtbild: 'LI', figuren: 'FI' };
const kopf = (seite) => `${demoStreifen}<header class="kopf">
  <a class="marke" href="../index.html" aria-label="${esc(SHOP.name)}, zur Startseite">${LOGO()}<b>${esc(SHOP.name)}</b></a>
  <nav aria-label="Shop"><a href="../${seite}.html">Größen und Preise</a><a href="../sortiment.html">Sortiment</a></nav>
  <a class="kopf-knopf" id="korb-knopf" href="../warenkorb.html" aria-label="Warenkorb, leer">${IKON.korb}<span class="korbzahl" hidden></span></a>
</header>`;
// Die Pflichtlinks der Fußzeile stehen hier am Ende der Leiste, in neuen Tabs, damit nichts vom Entwurf verloren geht
const RECHT = `<nav class="recht" aria-label="Rechtliches und Hilfe">${[['impressum', 'Impressum'], ['datenschutz', 'Datenschutz'], ['agb', 'AGB'], ['widerrufsbelehrung', 'Widerrufsbelehrung'], ['gewaehrleistung', 'Ihre gesetzlichen Gewährleistungsrechte'], ['versand-zahlung', 'Versand und Zahlung'], ['was-wir-nicht-drucken', 'Was wir nicht drucken'], ['quellen-lizenzen', 'Quellen und Lizenzen']].map(([h, n]) => `<a href="../${h}.html" target="_blank">${n}</a>`).join('')}<a class="btn small" href="../widerrufen.html" target="_blank">Vertrag widerrufen</a></nav>`;
const PREIS = '<div class="preis" id="preis" aria-live="polite"></div>\n      <button class="btn primary big" id="btn-weiter"';

export async function baueGestaltung(Q, { katalog }) {
  const q = (...p) => path.join(Q, ...p), lies = (...p) => fs.readFileSync(q(...p), 'utf8');
  const version = (lies('kunde/auftrag.js').match(/KUNDEN_VERSION = '([^']+)'/) || [])[1];
  const eigen = fs.readFileSync(path.join(HERE, 'gestalten.css'), 'utf8');

  // ---------------------------------------------------------------- Eingriffe in die Skripte
  // Die fertige Projektdatei rechnet nur die Demo gleich mit aus (shop.json, demo.druckdateien). Sonst fällt der ganze Teil weg: Sie entsteht dann bei uns im Generator
  const ohneDatei = (a, b) => (DEMO && DEMO.druckdateien ? [] : [[a, b], ['submit, onlyFile,', 'submit,']]);
  const texte = {
    'stadtkarte.js': [
      ["ansehen ? 'Auftrag abschicken' : 'Weiter zur 3D-Ansicht'", "ansehen ? 'In den Warenkorb' : 'Weiter zur 3D-Ansicht'"],
      ["const title = 'Auftrag wird abgeschickt';", "const title = 'Ihre Karte kommt in den Warenkorb';"],
      ...ohneDatei("const { mf, mfName } = await projectFile(title, nummer);", "const mf = null, mfName = '';"),
      ['drucken: printLines(S.built.report, p),', 'drucken: [],'],
      ['showDone(info, png, pkg.name, toDesign);', 'await showDone(info, png, pkg.name, toDesign, S.size);'],
      ["'persp', 0xe7edf1)", "'persp', 0xdfe7eb)"],
      ['Bei dieser Größe bis ${fmtKm(normal)} breit mit einzelnen Häusern – noch größer mit „Größeren Ausschnitt erlauben“.', 'Bis ${fmtKm(normal)} Breite drucken wir einzelne Häuser. Für mehr setzen Sie das Häkchen bei „Größeren Ausschnitt erlauben“.'],
      ['Bei dieser Größe bis ${fmtKm(normal)} breit – kleinere Ausschnitte zeigen mehr Einzelheiten.', 'Bis ${fmtKm(normal)} Breite drucken wir einzelne Häuser. Je kleiner der Ausschnitt, desto mehr Einzelheiten.'],
      ['`Fuß- und Radwege nur bis etwa ${fmtKm(pathsUpTo(p))}`', '`ohne Fuß- und Radwege, die gibt es nur bis etwa ${fmtKm(pathsUpTo(p))} Breite`'],
      // Was gerade passiert, in Alltagswörtern
      ["busy: (t, f, art) => busy(title, art === 'load' ? 'Kartendaten laden …' : t, f),", `busy: (t, f, art) => busy(title, art === 'load' ? 'Kartendaten laden …' : ({ 'Rechenkern starten …': 'Berechnung starten …', 'Umrisse …': 'Form festlegen …', 'Daten einordnen …': 'Kartendaten ordnen …', 'Körper erzeugen …': 'Karte zusammensetzen …', 'Platten belegen …': 'Gleich fertig …', 'Netze prüfen …': 'Modell prüfen …' })[t] || t, f),`],
      ['Unten <small>(optional)</small>', 'Unten <small>(freiwillig)</small>'],
      ['Der Auftrag ließ sich nicht abschicken (${e.message || e}).', 'Das hat nicht geklappt (${e.message || e}). Bitte versuchen Sie es noch einmal.'],
      ['const HERZ_ZEIGEN = true;', `const HERZ_ZEIGEN = ${SHOP.zeige.herzform};`],
      // Steuerzeichen und Ähnliches aus den Texten nehmen (js/app.js, rein)
      ['S.params.text.top = e.target.value;', 'S.params.text.top = window.HS.rein(e.target.value);'],
      ['{ bottom: e.target.value,', '{ bottom: window.HS.rein(e.target.value),'],
      ['aria-label="Schrift ${esc(label)}"', 'aria-label="${esc(sample)}, Schrift ${esc(label)}"'],
    ],
    'topografie.js': [
      ["ansehen ? 'Auftrag abschicken' : 'Weiter zur 3D-Ansicht'", "ansehen ? 'In den Warenkorb' : 'Weiter zur 3D-Ansicht'"],
      ["const title = 'Auftrag wird abgeschickt';", "const title = 'Ihre Karte kommt in den Warenkorb';"],
      ...ohneDatei("const { mf, mfName } = await projectFile(title, nummer);", "const mf = null, mfName = '';"),
      ['const drucken = printLines(S.built.report, p);', 'const drucken = [];'],
      ['showDone(info, png, pkg.name, toDesign);', 'await showDone(info, png, pkg.name, toDesign, S.size);'],
      ["'persp', 0xe7edf1)", "'persp', 0xdfe7eb)"],
      ['Der Auftrag ließ sich nicht abschicken (${e.message || e}).', 'Das hat nicht geklappt (${e.message || e}). Bitte versuchen Sie es noch einmal.'],
      // Was mehr kostet, steht gleich am Knopf
      ["p.shape === 'circle' ? 'nicht für den Kreis' : 'zum Hinstellen';", `p.shape === 'circle' ? 'nicht für den Kreis' : 'zum Hinstellen, +\u00a0${euro(GESTALTEN.TO.aufpreis.fuesse)}';`],
      ['Das Relief läuft über die Fugen weiter.` : S.adding', 'Das Relief läuft über die Fugen weiter, jede Karte kostet gleich viel.` : S.adding'],
      // Steuerzeichen und Ähnliches aus den Texten nehmen (js/app.js, rein)
      ['S.params.text.top = e.target.value;', 'S.params.text.top = window.HS.rein(e.target.value);'],
      ['{ bottom: e.target.value,', '{ bottom: window.HS.rein(e.target.value),'],
      ['{ name: e.target.value,', '{ name: window.HS.rein(e.target.value),'],
      ['aria-label="Schrift ${esc(label)}"', 'aria-label="${esc(sample)}, Schrift ${esc(label)}"'],
      // „Ändern“ im Warenkorb holt die eigene Strecke aus der Auftragsdatei zurück (seite.js, streckeZurueck)
      ['window.__kunde = { S,', 'window.__kunde = { strecke: (track, gpx) => { const p = S.params; p.gpx = { ...p.gpx, ...gpx, enabled: true }; S.track = track; S.trackKm = trackStats(track).distKm; applyPalette(p); sucher.setTrack(track); changed(); }, S,'],
    ],
    'lithophanie.js': [
      // Ohne eigenes Foto führt der Hauptknopf zur Fotoauswahl, mit Foto zur Übersicht (in 3D ist das Bild schon vorher zu sehen)
      ["ansehen ? 'Auftrag abschicken' : 'Weiter zur 3D-Ansicht'", "ansehen ? 'In den Warenkorb' : weiterText()"],
      ["$('#rechte').checked = false;       // die Bestätigung gilt nur für dieses Foto", "$('#rechte').checked = false;\n  if (S.phase !== 'ansehen') $('#btn-weiter').textContent = weiterText();"],
      ["(S.phase === 'ansehen' ? submit() : toView())", "(S.phase === 'ansehen' ? submit() : S.srcPhoto ? toView() : $('#datei').click())"],
      ['let p = { ...DEFAULTS };', "let p = { ...DEFAULTS, holderColor: '#000000', holderColorName: 'Schwarz' };"],          // wie auf den Bildern im Shop
      // heißt im Shop nicht Lithophanie; dass die LED-Teelichter fehlen, soll vor dem Warenkorb zu lesen sein
      ...[1, 2].map(() => ["renderSummary($('#zusammenfassung'), summary(S.p, S.model));", "renderSummary($('#zusammenfassung'), uebersicht());"]),
      ['function applySize() {\n', "function uebersicht() { return [...summary(S.p, S.model).filter(([k]) => k !== 'Produkt'), ['Nicht dabei', window.HS.K[window.HS.artikel()].fehlt]]; }\nfunction applySize() {\n"],
      ...[1, 2].map(() => ["'mit LED-Teelichtern bis Ø 40 mm']", "'mit Platz für LED-Teelichter bis Ø 40 mm (nicht dabei)']"]),
      ["'mit LED-Teelichtern bis Ø 40 mm, Deckel in Weiß'", "'mit Platz für LED-Teelichter bis Ø 40 mm (nicht dabei), Deckel in Weiß'"],
      ["const title = 'Auftrag wird abgeschickt';", "const title = 'Ihr Leuchtbild kommt in den Warenkorb';"],
      ...ohneDatei("const { p, model, mf, mfName } = await projectFile(title, nummer);", "const p = normalize({ ...S.p, name: nummer }), model = S.model, mf = null, mfName = '';"),
      ["busy(title, 'Lithophanie in Druckauflösung berechnen …', 0.15, null);", "busy(title, 'Leuchtbild in Druckauflösung berechnen …', 0.15, null);"],
      ['drucken: druckZeilen(model),', 'drucken: [],'],
      ['showDone(info, png, pkg.name, toDesign);', 'await showDone(info, png, pkg.name, toDesign, S.size);'],
      ['Der Auftrag ließ sich nicht abschicken (${e.message || e}).', 'Das hat nicht geklappt (${e.message || e}). Bitte versuchen Sie es noch einmal.'],
      ['const RAHMEN_ZEIGEN = true, LAMPE_ZEIGEN = true;', `const RAHMEN_ZEIGEN = ${SHOP.zeige.bilderrahmen}, LAMPE_ZEIGEN = ${SHOP.zeige.lampe};`],
      ['window.__kunde = { S,', 'window.__kunde = { schedule, normalize, render, offered, S,'],
      ['function applySize() {\n', "function weiterText() { return S.srcPhoto ? 'Weiter zur Übersicht' : 'Foto auswählen'; }\nfunction applySize() {\n"],
      ['cm (abgewickelt)`;', 'cm (flach gemessen)`;'], [".replace(' (abgewickelt)', '')", ".replace(' (flach gemessen)', '')"],
      ['die Lithophanie wird ${cm(S.p.width)} cm breit', 'das Leuchtbild wird ${cm(S.p.width)} cm breit'],
      ['const hell = liftNote();', "const klein = S.srcPhoto && Math.max(S.srcW, S.srcH) < 600 ? `Ihr Foto hat nur ${S.srcW} × ${S.srcH} Bildpunkte, gedruckt sieht es grob aus. Nehmen Sie möglichst das Original vom Handy oder von der Kamera, nicht die verkleinerte Fassung aus einem Chat.` : '', hell = [klein, liftNote()].filter(Boolean).join(' ');"],
      ['So leuchtet Ihre Lithophanie mit Licht von hinten.', 'So leuchtet Ihr Bild mit Licht von hinten.'],
      ['Gestalten und Abschicken funktioniert trotzdem.', 'Gestalten und Bestellen funktioniert trotzdem.'],
    ],
    'figuren.js': [
      ["ansehen ? 'Auftrag abschicken' : 'Weiter zur Übersicht'", "ansehen ? 'In den Warenkorb' : 'Weiter zur Übersicht'"],
      ["const title = 'Auftrag wird abgeschickt';", "const title = zb() ? 'Ihr Zubehör kommt in den Warenkorb' : 'Ihre Figuren kommen in den Warenkorb';"],
      ...ohneDatei('const { mf, mfName } = await projectFile(title, nummer);', "const mf = null, mfName = '';"),
      ['drucken: [...druckZeilen(e), ...e.zusammenbau],', 'drucken: [],'],
      ['showDone(info, png, pkg.name, toDesign);', 'await showDone(info, png, pkg.name, toDesign, S.size);'],
      ['foto(1200, 900, 0xe7edf1)', 'foto(1200, 900, 0xdfe7eb)'],
      ['Der Auftrag ließ sich nicht abschicken (${x.message || x}).', 'Das hat nicht geklappt (${x.message || x}). Bitte versuchen Sie es noch einmal.'],
      ...[1, 2].map(() => ['Gestalten und Abschicken funktioniert trotzdem.', 'Gestalten und Bestellen funktioniert trotzdem.']),
      // Auf der Unterseite steht der Name aus shop.json
      ['const HERSTELLER = DEFAULTS.hersteller;', `const HERSTELLER = ${JSON.stringify(SHOP.name)};`],
      // Steuerzeichen und Ähnliches aus den Texten nehmen (js/app.js, rein)
      ['const rein = (t) => t;', 'const rein = window.HS.rein;'],
      // Was mehr kostet, steht gleich dabei
      ["'Gleiche Figuren zählen Sie einfach hoch, für eine andere nehmen Sie „Weitere Figur“.'", 'window.HS.mehrpreis()'],
      ['<span>${esc(z.label)}</span></button>`', '<span>${esc(z.label)}</span><small>${window.HS.teilpreis(id)}</small></button>`'],
      ['gehen in zwei Aufträgen.', 'legen Sie bitte in zwei Schritten in den Warenkorb.'],
    ],
    'viewer.js': [          // Bühne des Leuchtbilds in den Farben des Shops
      ['const STAGE_OFF = 0xd9dce2, STAGE_ON = 0x0b0f18;', 'const STAGE_OFF = 0xdfe7eb, STAGE_ON = 0x16233f;'],
      ['this.ground.material.color.set(on ? 0x2a3142 : 0xbfc4cc);', 'this.ground.material.color.set(on ? 0x6a7da6 : 0xbfc4cc);'],
    ],
    'sucher.js': [
      // Auf dem Handy reicht der Rahmen fast bis zum Rand, dort lägen + und − auf ihm. Über dem Rahmen ist immer Platz.
      ["L.control.zoom({ position: 'bottomright',", "L.control.zoom({ position: window.innerWidth <= 600 ? 'topright' : 'bottomright',"],
    ],
  };
  const eingriff = {
    name: 'shop',
    setup(b) {
      b.onResolve({ filter: /auftrag\.js$/ }, (a) => (path.dirname(a.importer) === q('kunde') ? { path: path.join(HERE, 'auftrag.js') } : null));
      b.onResolve({ filter: /^generator-auftrag$/ }, () => ({ path: q('kunde/auftrag.js') }));
      b.onResolve({ filter: /^fflate$/ }, (a) => (a.importer.startsWith(HERE) ? { path: q('node_modules/fflate/esm/browser.js') } : null));
      b.onLoad({ filter: /(kunde[\\/](stadtkarte|topografie|lithophanie|sucher|figuren)|lithophanie[\\/]src[\\/]ui[\\/]viewer)\.js$/ }, (a) => { const n = path.basename(a.path); return { contents: tausche(fs.readFileSync(a.path, 'utf8'), texte[n], n), loader: 'js', resolveDir: path.dirname(a.path) }; });
    },
  };

  // Wahrzeichen: geschützte Namen gehören nicht in die Seite (wie in build.mjs des Generators)
  const listeKunde = {
    name: 'wahrzeichen-kunde',
    setup(b) {
      b.onLoad({ filter: /wahrzeichen_liste\.js$/ }, async (a) => {
        const { LISTE } = await import(`file://${a.path}`);
        return { contents: `export const LISTE = ${JSON.stringify(LISTE.map(([k, name, ort, lat, lon, h, , x]) => [k, x && (x.m || x.a) ? 'Bauwerk' : name, ort, lat, lon, h, '', ...(x ? [x] : [])]))};`, loader: 'js' };
      });
    },
  };
  const basis = {
    bundle: true, format: 'iife', platform: 'browser', target: ['es2020'], minify: true, write: false, legalComments: 'none', logLevel: 'warning',
    define: { 'import.meta.url': '"https://localhost/manifold.js"' }, alias: { 'manifold-3d': 'manifold-3d-stadt' }, external: ['node:*', 'module', 'fs', 'path', 'crypto', 'url', 'worker_threads'], absWorkingDir: Q,
  };
  const text = async (o) => (await esbuild.build(o)).outputFiles[0].text;
  const v = SHOP.version ? `?v=${SHOP.version}` : '';
  // Zeichen, die es in den Schriften der Karte gibt, als Bereiche [von, bis] (wie kartenZeichen in build.mjs des Generators)
  const opentype = createRequire(q('package.json'))('opentype.js'), zeichen = {};
  for (const { id } of JSON.parse(lies('stadtkarte/src/fonts/fonts.json'))) {
    const f = opentype.parse(new Uint8Array(fs.readFileSync(q('stadtkarte/src/fonts', `${id}.ttf`))).buffer), b = (zeichen[id] = []);
    for (const c of Object.entries(f.tables.cmap.glyphIndexMap).filter(([, g]) => g > 0).map(([k]) => Number(k)).sort((x, y) => x - y)) { const l = b[b.length - 1]; if (l && l[1] === c - 1) l[1] = c; else b.push([c, c]); }
  }
  const seiteJs = await text({ ...basis, alias: {}, entryPoints: [path.join(HERE, 'seite.js')], absWorkingDir: HIER });
  const vorneweg = `<script src="../js/app.js${v}"></script>\n<script>${safeJs(seiteJs)}</script>\n`;

  const gemeinsam = (html, name, titel, text2, paare) => tausche(html, [
    [/<title>[^<]*<\/title>/.exec(html)[0], `<title>${titel} – ${esc(SHOP.name)}</title>`],
    [/<meta name="description" content="[^"]*">/.exec(html)[0], `<meta name="description" content="${text2}">${SHOP.entwurf ? '\n<meta name="robots" content="noindex">' : ''}`],
    [/<link rel="icon"[^>]*>/.exec(html)[0], '<link rel="icon" href="../bilder/zeichen.svg" type="image/svg+xml">'],
    ['<meta charset="utf-8">\n', `<meta charset="utf-8">\n${demoTor('../')}`],
    ['<html lang="de">', `<html lang="de"${demoStreifen ? ' data-demo' : ''}>`],
    ['<body>', `<body data-wurzel="../" data-artikel="${ARTIKEL[name]}">`],
    ['<!--__KOPF__-->', kopf(name)],
    ['/*__FONTS__*/', SCHRIFTEN],
    ['/*__DESIGN_CSS__*/', `${lies('gemeinsam/design.css')}\n${eigen}`],
    ['<button class="btn primary big" id="btn-weiter"', PREIS],
    ['<aside class="leiste" aria-label="Gestaltung">', '<aside class="leiste" aria-label="Gestaltung" inert>'],
    [/<section class="buehne[^>]*>/.exec(html)[0], `${/<section class="buehne[^>]*>/.exec(html)[0]}\n    <p class="laedt" id="laedt" role="status">Wird geladen …</p>`],
    ['aria-label="Auftrag abgeschickt"', 'aria-label="Im Warenkorb"'],
    ['    </div>\n\n    <div class="leiste-inhalt" id="pruefen" hidden>', `      ${RECHT}\n    </div>\n\n    <div class="leiste-inhalt" id="pruefen" hidden>`],
    ['    </div>\n    <div class="leiste-fuss">', `      ${RECHT}\n    </div>\n    <div class="leiste-fuss">`],
    ...paare,
  ], `kunde/${name}.html`).replace(/__SHOP__/g, SHOP.name).replace(/__KVERSION__/g, version).replace(/__VERSION__/g, version);

  // Für beide Karten: Leaflet, Schriften, Rechenkern
  const S = (...p) => q('stadtkarte', ...p);
  const leaflet = lies('node_modules/leaflet/dist/leaflet.css').replace(/url\((images\/[^)]+)\)/g, (m, p) => { const f = q('node_modules/leaflet/dist', p); return fs.existsSync(f) ? `url(data:image/png;base64,${b64(f)})` : m; });
  const meta = JSON.parse(fs.readFileSync(S('src/fonts/fonts.json'), 'utf8')), kern = JSON.parse(fs.readFileSync(S('src/fonts/kern.json'), 'utf8'));
  const fonts = JSON.stringify({ fonts: meta.map((f) => ({ id: f.id, label: f.label, b64: b64(S(`src/fonts/${f.id}.ttf`)) })), kern }).replace(/<\//g, '<\\/');
  const kernel = b64(q('node_modules/manifold-3d-stadt/manifold.wasm'));

  // ---------------------------------------------------------------- Stadtkarte
  {
    const worker = await text({ ...basis, entryPoints: [S('src/worker/worker.js')], plugins: [listeKunde] });
    if (/Neuschwanstein|Heinrich-Hertz|EU-Marke/.test(worker)) throw new Error('geschützte Namen in der Shopseite');
    const main = await text({ ...basis, entryPoints: [q('kunde/stadtkarte.js')], plugins: [eingriff] });
    const draco = q('node_modules/three/examples/jsm/libs/draco/gltf');
    const html = gemeinsam(lies('kunde/stadtkarte.html'), 'stadtkarte', 'Stadtkarte gestalten', 'Ausschnitt, Form, Größe und Text Ihrer 3D-Stadtkarte wählen, in 3D ansehen und in den Warenkorb legen.', [
      ['Dort sehen Sie Ihre Karte als 3D-Modell und schicken den Auftrag ab.', 'Dort sehen Sie Ihre Karte als 3D-Modell und legen sie in den Warenkorb.'],
      ['Passt alles, schicken Sie den Auftrag ab.', 'Passt alles, legen Sie die Karte in den Warenkorb.'],
      ['Unten <small>(optional)</small>', 'Unten <small>(freiwillig)</small>'], ['Markierung<small>optional</small>', 'Markierung<small>freiwillig</small>'], ['Ihre Wünsche<small>optional</small>', 'Ihre Wünsche<small>freiwillig</small>'],
      [' Testbetrieb: Aufträge werden noch nicht übertragen, sondern als Datei gespeichert.', ''],
      // Was mehr oder weniger kostet, steht gleich am Knopf; den Aufpreis für Füße oder Ständer setzt seite.js je nach Form ein
      ['Weiß<small>mit roter Markierung</small>', `Weiß<small>mit roter Markierung</small><small>${euro(-GESTALTEN.SK.aufpreis.weiss)} günstiger</small>`],
      ['<small>zum Hinstellen</small>', '<small>zum Hinstellen<span id="halt-preis"></span></small>'],
      ['/*LEAFLET_CSS*/', leaflet], ['/*WASM_B64*/', kernel], ['/*DRACO_B64*/', b64(path.join(draco, 'draco_decoder.wasm'))],
      ['/*DRACO_JS*/', safeJs(fs.readFileSync(path.join(draco, 'draco_wasm_wrapper.js'), 'utf8'))], ['/*FONTS_JSON*/', fonts], ['/*ZEICHEN_JSON*/', JSON.stringify(zeichen)], ['/*WORKER_JS*/', safeJs(worker)],
      ['<script>/*MAIN_JS*/</script>', `${vorneweg}<script>${safeJs(main)}</script>`],
    ]);
    fs.mkdirSync(path.join(ZIEL, 'gestalten'), { recursive: true });
    fs.writeFileSync(path.join(ZIEL, 'gestalten/stadtkarte.html'), html);
    console.log(`gestalten/stadtkarte.html ${(html.length / 1048576).toFixed(1)} MB (Generator ${version})`);
  }

  // ---------------------------------------------------------------- Reliefkarte
  if (SELBST.includes('TO')) {
    const worker = await text({ ...basis, entryPoints: [q('topografie/src/worker/worker.js')] });
    const main = await text({ ...basis, entryPoints: [q('kunde/topografie.js')], plugins: [eingriff] });
    const html = gemeinsam(lies('kunde/topografie.html'), 'reliefkarte', 'Reliefkarte gestalten', 'Gebiet, Form, Größe und Text Ihrer 3D-Reliefkarte wählen, in 3D ansehen und in den Warenkorb legen.', [
      ['Dort sehen Sie Ihre Karte als 3D-Modell und schicken den Auftrag ab.', 'Dort sehen Sie Ihre Karte als 3D-Modell und legen sie in den Warenkorb.'],
      ['Passt alles, schicken Sie den Auftrag ab.', 'Passt alles, legen Sie die Karte in den Warenkorb.'],
      ['Unten <small>(optional)</small>', 'Unten <small>(freiwillig)</small>'], ['Markierung<small>optional</small>', 'Markierung<small>freiwillig</small>'], ['Ihre Wünsche<small>optional</small>', 'Ihre Wünsche<small>freiwillig</small>'],
      ['Eigene Strecke<small>optional</small>', `Eigene Strecke<small>freiwillig, +\u00a0${euro(GESTALTEN.TO.aufpreis.strecke)}</small>`],
      [' Testbetrieb: Aufträge werden noch nicht übertragen, sondern als Datei gespeichert.', ''],
      ['/*LEAFLET_CSS*/', leaflet], ['/*WASM_B64*/', kernel], ['/*FONTS_JSON*/', fonts], ['/*ZEICHEN_JSON*/', JSON.stringify(zeichen)], ['/*WORKER_JS*/', safeJs(worker)],
      ['<script>/*MAIN_JS*/</script>', `${vorneweg}<script>${safeJs(main)}</script>`],
    ]);
    fs.writeFileSync(path.join(ZIEL, 'gestalten/reliefkarte.html'), html);
    console.log(`gestalten/reliefkarte.html ${(html.length / 1048576).toFixed(1)} MB`);
  }

  // ---------------------------------------------------------------- Leuchtbild
  {
    const vendor = await text({ entryPoints: [q('lithophanie/src/vendor.js')], bundle: true, format: 'iife', globalName: 'VENDOR', platform: 'browser', minify: true, write: false, legalComments: 'eof', target: 'es2020', external: ['node:module'], define: { 'import.meta.url': '"file:///manifold.js"' }, logLevel: 'warning', absWorkingDir: Q });
    const shim = { name: 'vendor-shim', setup(b) { b.onResolve({ filter: /^(three|three\/addons\/controls\/OrbitControls\.js|manifold-3d)$/ }, (a) => ({ path: a.path, namespace: 'vendor' })); b.onLoad({ filter: /.*/, namespace: 'vendor' }, (a) => ({ loader: 'js', contents: a.path === 'three' ? 'module.exports = window.VENDOR.THREE;' : a.path === 'manifold-3d' ? 'module.exports = window.VENDOR.ManifoldModule;' : 'module.exports = { OrbitControls: window.VENDOR.OrbitControls };' })); } };
    const app = await text({ entryPoints: [q('kunde/lithophanie.js')], bundle: true, format: 'iife', platform: 'browser', minify: true, write: false, charset: 'utf8', target: 'es2020', plugins: [eingriff, shim], logLevel: 'warning', absWorkingDir: Q });
    const html = gemeinsam(lies('kunde/lithophanie.html'), 'leuchtbild', 'Leuchtbild gestalten', 'Foto laden, Form, Größe und Halterung wählen, im Licht ansehen und in den Warenkorb legen.', [
      ['<h1>Ihre Lithophanie</h1>', '<h1>Ihr Leuchtbild</h1>'],
      ['Ein Foto als Leuchtbild: Wo das Bild hell ist', 'Eine Lithophanie aus Ihrem Foto: Wo das Bild hell ist'],
      ['Dort sehen Sie Ihre Lithophanie im Licht und schicken den Auftrag ab. Beim Gestalten bleibt Ihr Foto in Ihrem Browser; erst mit dem Auftrag erhalten wir es zum Drucken.', 'Dort sehen Sie Ihr Bild im Licht und legen es in den Warenkorb. Ihr Foto bleibt in Ihrem Browser, bis Sie bestellen.'],
      ['So leuchtet Ihre Lithophanie mit Licht von hinten.', 'So leuchtet Ihr Bild mit Licht von hinten.'],
      ['<h1>Ihre Lithophanie in 3D</h1>', '<h1>Ihr Leuchtbild im Überblick</h1>'],
      ['Wenn alles passt: „Weiter zur 3D-Ansicht“.', 'Wenn alles passt: „Weiter zur Übersicht“.'], ['>Weiter zur 3D-Ansicht</button>', '>Foto auswählen</button>'],
      ['Ihre Wünsche<small>optional</small>', 'Ihre Wünsche<small>freiwillig</small>'],
      ['So wird Ihre Lithophanie gedruckt.', 'So wird Ihr Leuchtbild gedruckt.'],
      ['<div class="sublabel">Anzahl der Teelichter</div>', '<div class="sublabel">Plätze für LED-Teelichter</div>'], ['aria-label="Anzahl der Teelichter"', 'aria-label="Plätze für LED-Teelichter"'],
      ['Passt alles, schicken Sie den Auftrag ab.', 'Passt alles, legen Sie es in den Warenkorb.'],
      [' Testbetrieb: Aufträge werden noch nicht übertragen, sondern als Datei gespeichert.', ''],
      ['/*__WASM__*/', b64(q('node_modules/manifold-3d/manifold.wasm'))], ['/*__VENDOR__*/', safeJs(vendor)],
      ['<script>/*__APP__*/</script>', `${vorneweg}<script>${safeJs(app)}</script>`],
    ]);
    fs.writeFileSync(path.join(ZIEL, 'gestalten/leuchtbild.html'), html);
    console.log(`gestalten/leuchtbild.html ${(html.length / 1048576).toFixed(1)} MB`);
  }

  // ---------------------------------------------------------------- Figuren und Zubehör
  if (SELBST.includes('FI')) {
    const F = (...p) => q('figuren/src/ui', ...p), bilder = Object.fromEntries(fs.readdirSync(F('bilder')).filter((f) => f.endsWith('.webp')).sort().map((f) => [f.slice(0, -5), `data:image/webp;base64,${b64(F('bilder', f))}`]));
    const worker = await text({ ...basis, entryPoints: [q('figuren/src/worker/worker.js')] });
    const main = await text({ ...basis, entryPoints: [q('kunde/figuren.js')], plugins: [eingriff] });
    const html = gemeinsam(lies('kunde/figuren.html'), 'figuren', 'Tabletop-Figuren gestalten', 'Eigene Fantasy-Figuren und Zubehör für den Spieltisch: Volk, Ausrüstung, Farben und Größe wählen, in 3D ansehen und in den Warenkorb legen.', [
      ['Dort sehen Sie noch einmal alles zusammen und schicken den Auftrag ab.', 'Dort sehen Sie noch einmal alles zusammen und legen es in den Warenkorb.'],
      ['Passt alles, schicken Sie den Auftrag ab.', 'Passt alles, legen Sie es in den Warenkorb.'],
      ['Anpassen<small>optional</small>', 'Anpassen<small>freiwillig</small>'], ['Name auf der Base <small>(optional)</small>', 'Name auf der Base <small>(freiwillig)</small>'], ['<span id="zb-text-label"></span> <small>(optional)</small>', '<span id="zb-text-label"></span> <small>(freiwillig)</small>'], ['Ihre Wünsche<small>optional</small>', 'Ihre Wünsche<small>freiwillig</small>'],
      [' Testbetrieb: Aufträge werden noch nicht übertragen, sondern als Datei gespeichert.', ''],
      ['/*FIGUREN_CSS*/', lies('figuren/src/ui/kacheln.css')], ['/*BILDER_JSON*/', JSON.stringify(bilder)], ['/*WASM_B64*/', kernel],
      ['/*FONTS_JSON*/', JSON.stringify({ fonts: JSON.parse(fonts).fonts.filter((f) => f.id === 'fira-xb') }).replace(/<\//g, '<\\/')], ['/*ZEICHEN_JSON*/', JSON.stringify({ 'fira-xb': zeichen['fira-xb'] })], ['/*WORKER_JS*/', safeJs(worker)],
      ['<script>/*MAIN_JS*/</script>', `${vorneweg}<script>${safeJs(main)}</script>`],
    ]);
    fs.writeFileSync(path.join(ZIEL, 'gestalten/figuren.html'), html);
    console.log(`gestalten/figuren.html ${(html.length / 1048576).toFixed(1)} MB`);
  }

  // Lizenztexte der Bibliotheken (Tabelle und Texte aus der LIZENZEN.txt des Generators) samt Schriften des Shops
  const lic = path.join(Q, '..', 'LIZENZEN.txt');
  if (fs.existsSync(lic)) {
    const t = fs.readFileSync(lic, 'utf8'), i = t.indexOf('  Bibliothek / Schrift');
    if (i < 0) throw new Error('LIZENZEN.txt: Tabelle nicht gefunden');
    fs.writeFileSync(path.join(ZIEL, 'dokumente/LIZENZEN.txt'), `${SHOP.name}: Lizenzen der eingebetteten Bibliotheken und Schriften\n${'='.repeat(78)}\n\nDie Gestaltungsseiten (gestalten/*.html) enthalten, verkleinert, die Bibliotheken und Schriften der folgenden Tabelle.\nDer Shop selbst nutzt dazu: qrcode-generator (MIT, Kazuhiko Arase; Vorschau des WLAN-Aufstellers) und die Schriften Archivo,\nFira Sans, Pacifico und für die Namen auf den Lesezeichen „Lesezeichen Rund, Klassisch, Hand, Schreib und Comic“, veränderte\nFassungen von M PLUS Rounded 1c, Aleo, Sriracha, Leckerli One und Bangers (alle SIL Open Font License 1.1, Texte im Ordner\nschriften/). „QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED.\n${DEMO && DEMO.druckdateien ? 'In der Demo kommt die Software dazu, die Projektdateien zum Drucken rechnet. Ihre Lizenzen stehen in druck/LIZENZEN.txt.\n' : ''}\n${t.slice(i)}\n\n${'-'.repeat(78)}\nqrcode-generator\n${'-'.repeat(78)}\n${fs.existsSync(path.join(HIER, 'node_modules/qrcode-generator/LICENSE')) ? fs.readFileSync(path.join(HIER, 'node_modules/qrcode-generator/LICENSE'), 'utf8') : MIT_QR}\n`);
  } else console.log(`LIZENZEN.txt nicht erneuert: ${lic} fehlt`);
}
const MIT_QR = `MIT License

Copyright (c) 2009 Kazuhiko Arase

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;
