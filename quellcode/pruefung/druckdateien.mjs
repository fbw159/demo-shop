// Demo: fertige Projektdateien. Knopf neben „In den Warenkorb“, im Warenkorb und in der Bestellung.
// Rechnen lässt sich nur mit dem Werkstatt-Code, er steht nicht im Repository: WERKSTATT_CODE=<Code> node pruefung/alles.mjs druckdateien   (ohne ihn werden nur Knöpfe und Meldungen geprüft)
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { DEMO } from '../vorlage.mjs';

const CODE = process.env.WERKSTATT_CODE || '';
// Seite, Eingaben, erwartete Dateien; Artikel mit Vorgaben brauchen keine Eingabe
export const PROBEN = [
  ['wlan-aufsteller', { ssid: 'Strandkorb-Gast', passwort: 'Moin-Ostsee-2027', titel: 'GÄSTE-WLAN' }, ['WLAN_QR_Aufsteller_Strandkorb-Gast.3mf']],
  ['schreibtisch-organizer', { text: 'Jörn' }, ['Schreibtisch_Organizer_Welle_Joern.3mf']],
  ['namensschild-tisch', { name: 'Jörg Müller', zeile: 'Werkstattleitung' }, ['Tisch_Namensschild_Joerg_Mueller.3mf']],
  ['tuerschild-bullauge', { name: 'Müller-Lüdenscheidt', oben: 'Familie' }, ['Tuerschild_Bullauge_Mueller-Luedenscheidt.3mf']],
  ['herzschale-initialen', { text: 'J & L' }, ['Herzschale_Initialen_J_L.3mf']],
  ['lesezeichen-set', { n0: 'Frieda', n3: 'Jörg' }, ['Lesezeichen_Set_Frieda.3mf']],
  ['spielkartenbox', {}, ['Spielkartenbox_Skat_zwei_Decks.3mf']],
  ['schraubdose-eigener-deckel', { oben: 'Lotta & Ben', unten: '14.02.2027' }, ['Schraubdose_LOTTA_BEN.3mf'], (p) => p.check('input[value="M24M"]', { force: true })],
  ['untersetzer-disketten-eigener-text', { o1: 'Jörn', u1: 'seit 1986', o3: 'Rügen' }, ['Disketten_JOERN.3mf', 'Disketten_JOERN_Halter.3mf']],
  ['untersetzer-trikots-eigene-namen', { t1: 'Kalle', t2: 'Jörg' }, ['Trikots_KALLE.3mf', 'Trikots_KALLE_Halter.3mf']],
  ['untersetzer-schallplatten-eigene-titel', { o1: 'Opa', u1: 'wird 70', o2: 'Käse', u2: 'Brot' }, ['Schallplatten_OPA.3mf', 'Schallplatten_OPA_Halter.3mf']],
  ['untersetzer-eigene-auswahl', {}, ['Eigene_Auswahl.3mf', 'Eigene_Auswahl_Halter.3mf'], async (p) => { for (let i = 0; i < 4; i++) { await p.locator('.motiv, [data-motiv]').nth(i * 3).click(); await p.waitForTimeout(120); } }],
];
/** Projektdatei von Bambu Studio: Teile, Platten, Einstellungen vorhanden. */
export function lies3mf(b) {
  const z = unzipSync(new Uint8Array(b)), n = Object.keys(z), cfg = strFromU8(z['Metadata/model_settings.config'] || new Uint8Array());
  return { gut: n.includes('3D/3dmodel.model') && n.includes('Metadata/project_settings.config') && /BambuStudio-/.test(strFromU8(z['3D/3dmodel.model'].slice(0, 2000))), platten: (cfg.match(/<plate>/g) || []).length, teile: (cfg.match(/<part /g) || []).length };
}

/** Gestaltungsseiten: Knopf unter „In den Warenkorb“, auch im Fenster „Im Warenkorb“ und in der Bestellung (Aufruf aus stadtkarte, reliefkarte, leuchtbild und fotolampe). */
export async function projektdatei(p, ok, n, name) {
  if (!(DEMO && DEMO.druckdateien)) { ok(n('Projektdatei ausgeschaltet'), await p.locator('.druck').count(), 0); return; }
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 180000 }), p.click('.leiste-fuss .druck button')]), x = lies3mf(fs.readFileSync(await d.path()));
  ok(n('Projektdatei: Name, Teile und Platten'), [name.test(d.suggestedFilename()), x.gut, x.teile > 0, x.platten > 0], [true, true, true, true]);
}

/** Bestellen, was im Warenkorb liegt: Die Projektdatei von der Gestaltungsseite ist im ZIP, ohne dass jemand nach dem Werkstatt-Code fragt. */
export async function bestellung(p, ok, n, name) {
  if (!(DEMO && DEMO.druckdateien)) return;
  await p.geh('kasse.html', 500); for (const [k, t] of Object.entries({ name: 'Lena Probe', strasse: 'Beispielweg 1', plz: '18055', ort: 'Rostock', email: 'lena@example.org' })) await p.fill(`#${k}`, t);
  await p.click('#adressform button[type=submit]'); await p.waitForTimeout(400); for (const x of await p.$$('#haken-liste input')) await x.check({ force: true });
  await p.click('#bestellen'); await p.waitForSelector('#schritt-fertig .druck');
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#schritt-fertig .druck button')]), z = unzipSync(new Uint8Array(fs.readFileSync(await d.path()))), l = Object.keys(z).filter((k) => k.startsWith('Druckdateien/'));
  ok(n('Bestellung: Projektdatei liegt fertig dabei'), [l.length, name.test(l[0] || ''), Boolean(l[0]) && lies3mf(z[l[0]]).gut, /Fertig zum Drucken: Druckdateien\\Artikel_1_/.test(strFromU8(z['arbeitszettel.txt'] || new Uint8Array()))], [1, true, true, true]);
}

export default async function pruefe({ ok, seite }) {
  if (!(DEMO && DEMO.druckdateien)) { const p = await seite(); await p.geh('produkt/namensschild-tisch.html', 500); ok('ausgeschaltet: kein Knopf, kein Ordner druck', [await p.locator('.druck').count(), await p.evaluate(() => window.HS.druck)], [0, null]); await p.fertig(); return; }
  const stand = (p) => p.textContent('.druck-stand'), fehler = (p) => p.$$eval('.fehler', (l) => l.map((x) => x.textContent));
  const fertig = async (p, wo = '.druck') => { await p.waitForFunction((w) => /fertig und|sind fertig|geklappt|Bitte ansehen|einmal den Werkstatt-Code|Code stimmt/.test(document.querySelector(`${w} .druck-stand`).textContent), wo, { timeout: 240000 }); return p.textContent(`${wo} .druck-stand`); };

  // ---------------------------------------------------------------- Knöpfe, Meldungen, Code
  const p = await seite(1366, 900);
  await p.geh('produkt/leuchtturm-hafenlicht.html', 400); ok('fertige Artikel: kein Knopf', await p.locator('.druck').count(), 0);
  await p.geh('produkt/namensschild-tisch.html', 500); ok('mit Wunschtext: Knopf unter „In den Warenkorb“', await p.textContent('.kaufreihe + .druck button'), 'Projektdatei zum Drucken laden');
  await p.click('.druck button'); ok('fehlt eine Angabe, steht die Meldung am Feld', [await fehler(p), /^Nur in der Demo/.test(await stand(p))], [['Bitte tragen Sie einen Namen ein.'], true]);
  await p.fill('[data-feld=name]', 'Jörg Müller'); await p.click('.druck button'); ok('ohne gemerkten Code wird einmal gefragt', [await fertig(p), await p.locator('.druck-code input').count()], ['Dafür braucht dieser Browser einmal den Werkstatt-Code. Er merkt ihn sich.', 1]);
  await p.fill('.druck-code input', 'ganz-falsch'); await p.click('.druck-code button'); await p.waitForFunction(() => /stimmt nicht/.test(document.querySelector('.druck-stand').textContent)); ok('falscher Code', [await stand(p), await p.locator('.druck-code').count()], ['Der Werkstatt-Code stimmt nicht.', 1]);
  await p.bild('code'); await p.fertig();
  const meldung = (s) => s.waitForFunction(() => /gemerkt|stimmt nicht|nicht prüfen/.test((document.querySelector('main').previousElementSibling || {}).textContent || ''), null, { timeout: 60000 }).then(() => s.evaluate(() => document.querySelector('main').previousElementSibling.textContent));
  { const s = await seite(390, 844); await s.geh('index.html#werkstatt=ganz-falsch', 300); ok('Link mit falschem Werkstatt-Code: Hinweis, nichts gemerkt, Code aus der Adresse', [await meldung(s), await s.evaluate(() => [localStorage.getItem('shop.werkstatt.v1'), location.hash])], ['Der Werkstatt-Code in diesem Link stimmt nicht.', [null, '']]); await s.fertig(); }
  const m = await seite(390, 844); await m.geh('produkt/herzschale-initialen.html', 500); ok('Handy: nichts läuft über den Rand', await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true); await m.locator('.druck').scrollIntoViewIfNeeded(); await m.bild('handy'); await m.fertig();
  if (!CODE) { console.log('  Hinweis: ohne WERKSTATT_CODE wurde nicht gerechnet'); return; }

  // ---------------------------------------------------------------- alle Artikel rechnen
  const q = await seite(1366, 900); await q.geh(`index.html#werkstatt=${CODE}`, 300); ok('Link mit Werkstatt-Code: gemerkt, aus der Adresse verschwunden', [/^Werkstatt-Code gemerkt\./.test(await meldung(q)), await q.evaluate(() => [localStorage.getItem('shop.werkstatt.v1') !== null, location.hash])], [true, [true, '']]); await q.bild('werkstatt');
  const geladen = []; q.on('download', async (d) => { geladen.push([d.suggestedFilename(), await d.path()]); });
  for (const [slug, felder, soll, vorher] of PROBEN.filter((x) => !process.env.NUR || process.env.NUR.split(',').some((n) => x[0].includes(n)))) {
    await q.geh(`produkt/${slug}.html`, 700); geladen.length = 0;
    if (vorher) await vorher(q);
    for (const [k, t] of Object.entries(felder)) await q.fill(`[data-feld=${k}]`, t);
    await q.waitForTimeout(400); const t0 = Date.now(); await q.click('.kaufreihe + .druck button'); await q.waitForTimeout(300); const f = await fehler(q); if (f.filter(Boolean).length) { ok(`${slug}: Eingaben gelten`, f, []); continue; }
    const s = await fertig(q); await q.waitForTimeout(soll.length * 900);
    ok(`${slug}: ${s}`, geladen.map((x) => x[0]), soll);
    const l = geladen.map((x) => lies3mf(fs.readFileSync(x[1]))); ok(`${slug}: Projektdateien vollständig`, l.every((x) => x.gut && x.platten && x.teile), true);
    console.log(`  ${slug}: ${Math.round((Date.now() - t0) / 1000)} s, ${l.map((x) => `${x.platten} Platten, ${x.teile} Teile`).join('; ')}`);
    if (slug === 'untersetzer-trikots-eigene-namen') { await q.bild('trikots'); await q.fill('[data-feld=t1]', 'Kai'); await q.waitForTimeout(200); ok('nach einer Änderung verschwindet die alte Datei', [await q.isVisible('.druck-dateien'), /^Nur in der Demo/.test(await stand(q))], [false, true]); await q.fill('[data-feld=t1]', 'Kalle'); }
    if (slug === 'spielkartenbox') ok('Spielkartenbox: Hinweis, solange der Deckel nicht hält', /noch nicht drucken/.test(s), true);
    if (['namensschild-tisch', 'spielkartenbox', 'untersetzer-trikots-eigene-namen'].includes(slug)) { await q.click('#kaufform button[type=submit]'); await q.waitForTimeout(300); ok('Schublade: auch dort', await q.locator('dialog[open] .druck').count(), 1); await q.keyboard.press('Escape'); }
  }

  // ---------------------------------------------------------------- Warenkorb und Bestellung
  await q.geh('produkt/leuchtturm-hafenlicht.html', 400); await q.click('#kaufform button[type=submit]'); await q.waitForTimeout(300); await q.geh('warenkorb.html', 600);
  ok('Warenkorb: Knopf bei allem mit eigenen Angaben', await q.$$eval('#posten > li', (l) => l.map((x) => x.querySelectorAll('.druck').length)), [1, 1, 1, 0]); await q.bild('warenkorb', { fullPage: true });
  geladen.length = 0; await q.click('#posten .druck button'); await fertig(q, '#posten .druck'); await q.waitForTimeout(600); ok('Warenkorb: Datei liegt schon bereit', geladen.map((x) => x[0]), ['Tisch_Namensschild_Joerg_Mueller.3mf']);
  await q.geh('kasse.html', 500); for (const [k, t] of Object.entries({ name: 'Lena Probe', strasse: 'Beispielweg 1', plz: '18055', ort: 'Rostock', email: 'lena@example.org' })) await q.fill(`#${k}`, t);
  await q.click('#adressform button[type=submit]'); await q.waitForTimeout(400); for (const x of await q.$$('#haken-liste input')) await x.check({ force: true });
  await q.click('#bestellen'); await q.waitForSelector('#schritt-fertig .druck'); geladen.length = 0; await q.click('#schritt-fertig .druck button'); await fertig(q, '#schritt-fertig .druck'); await q.waitForTimeout(800); await q.bild('bestellt');
  const z = unzipSync(new Uint8Array(fs.readFileSync(geladen[0][1]))), namen = Object.keys(z).sort();
  ok('Bestellung: fertige Projektdateien im ZIP', namen.filter((n) => n.startsWith('Druckdateien/')), ['Druckdateien/Artikel_1_Tisch_Namensschild_Joerg_Mueller.3mf', 'Druckdateien/Artikel_2_Spielkartenbox_Skat_zwei_Decks.3mf', 'Druckdateien/Artikel_3_Trikots_KALLE.3mf', 'Druckdateien/Artikel_3_Trikots_KALLE_Halter.3mf', 'Druckdateien/VOR_DEM_DRUCK_ANSEHEN.txt']);
  ok('Hinweis aus dem Druckprogramm liegt dabei', strFromU8(z['Druckdateien/VOR_DEM_DRUCK_ANSEHEN.txt']), 'Artikel 2, Spielkartenbox für zwei Skatspiele: Diese Box noch nicht drucken, der Schiebedeckel hält noch nicht fest. Zuerst kommt die neue Passprobe.\r\n');
  ok('und heil', namen.filter((n) => n.endsWith('.3mf')).every((n) => lies3mf(z[n]).gut), true);
  const zettel = strFromU8(z['arbeitszettel.txt']); ok('Arbeitszettel sagt, wo alles liegt', [/Artikel 1: Namensschild[^\n]*\r\n {2}Fertig zum Drucken: Druckdateien\\Artikel_1_/.test(zettel), /Fertig zum Drucken: B_Modelle\\01_Leuchtturm_Hafenlicht\\Leuchtturm_Hafenlicht\.3mf/.test(zettel)], [true, true]);
  await q.fertig();
}
