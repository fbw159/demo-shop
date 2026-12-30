// Gestaltungsseite Leuchtbild: Foto laden, Größe wählen, in den Warenkorb, ändern
import path from 'node:path';
import { DATEIEN, paket, mitZugang } from './browser.mjs';
import { projektdatei, bestellung } from './druckdateien.mjs';

export default async function pruefe({ U, browser, ok, seite }) {
  const sharp = paket('sharp'), foto = path.join(DATEIEN, 'foto.jpg'), als = async (b, h, name) => ({ name, mimeType: 'image/jpeg', buffer: await sharp(foto).resize(b, h, { fit: 'cover' }).jpeg().toBuffer() });
  const hoch = await als(1080, 2340, 'hoch.jpg'), winzig = await als(30, 20, 'winzig.jpg');
  for (const [b, h] of [[1360, 850], [390, 844]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`; p.setDefaultTimeout(180000);
    await p.geh('gestalten/leuchtbild.html'); await p.waitForFunction(() => window.__kunde && window.__kunde.S.model); await p.waitForTimeout(1000);
    ok(n('Preis der voreingestellten Größe'), /\d+,\d\d\s€/.test(await p.textContent('#preis')));
    // Ohne eigenes Foto öffnet der Hauptknopf die Fotoauswahl
    { const wahl = p.waitForEvent('filechooser', { timeout: 5000 }).then(() => true, () => false); ok(n('ohne Foto: Hauptknopf heißt „Foto auswählen“'), await p.textContent('#btn-weiter'), 'Foto auswählen'); await p.click('#btn-weiter'); ok(n('und öffnet die Fotoauswahl'), await wahl); }
    if (b < 700) ok(n('Feld für das Foto ohne Scrollen zu sehen'), await p.evaluate(() => document.querySelector('#btn-foto').getBoundingClientRect().bottom < document.querySelector('.leiste-fuss').getBoundingClientRect().top));
    const groessen = () => p.evaluate(() => [...document.querySelectorAll('#groessen .opt')].map((x) => x.childNodes[0].textContent)), gleich = () => p.evaluate(() => { const t = [...document.querySelectorAll('#groessen small')].map((x) => x.textContent); return new Set(t).size === t.length; });
    // Ein sehr hohes Foto passt nur in einer Größe auf den Drucker: dieselbe Größe nie zu zwei Preisen
    await p.click('#groessen .opt[data-v="L"]'); await p.waitForTimeout(800); await p.setInputFiles('#datei', hoch); await p.waitForTimeout(2500); await p.click('#formen .opt[data-v="bogen"]'); await p.waitForTimeout(2000);
    ok(n('sehr hohes Foto: nur eine Größe'), [await groessen(), await gleich()], [['Klein'], true]); ok(n('dafür der kleine Preis'), (await p.textContent('#preis')).match(/[\d,]+\s€/)[0].replace(/\s/, ' '), '22,90 €'); await p.bild('0_hoch');
    await p.setInputFiles('#datei', winzig); await p.waitForTimeout(2000); ok(n('winziges Foto: Hinweis'), /30 × 20 Bildpunkte/.test(await p.textContent('#hell-info'))); ok(n('danach wieder die gewählte Größe'), await p.evaluate(() => window.__kunde.S.size), 'L');
    await p.click('#formen .opt[data-v="flach"]'); await p.waitForTimeout(1200);
    await p.setInputFiles('#datei', foto); await p.waitForTimeout(3500); await p.click('#groessen .opt[data-v="L"]'); await p.waitForTimeout(2500); const gross = (await p.textContent('#preis')).match(/[\d,]+\s€/)[0];
    ok(n('gewöhnliches Foto: drei Größen, keine doppelt'), [(await groessen()).length, await gleich()], [3, true]); ok(n('mit Foto: weiter zur Übersicht'), await p.textContent('#btn-weiter'), 'Weiter zur Übersicht');
    await p.click('#halter .opt[data-v="leuchtsockel"]'); await p.waitForTimeout(1200); ok(n('beim Leuchtsockel steht, dass die Teelichter fehlen'), /nicht dabei/.test(await p.textContent('#halter .opt[data-v="leuchtsockel"]'))); await p.click('#halter .opt[data-v="standfuss"]'); await p.waitForTimeout(1200);
    await p.click('#btn-weiter'); await p.waitForTimeout(2500); ok(n('und in der Übersicht'), /Nicht dabei\s*LED-Teelichter/.test(await p.textContent('#zusammenfassung'))); await p.goBack(); await p.waitForTimeout(500); ok(n('Zurück-Taste: wieder beim Gestalten, Foto noch da'), await p.evaluate(() => [window.__kunde.S.phase, window.__kunde.S.srcName]), ['gestalten', 'foto.jpg']);
    await p.click('#btn-weiter'); await p.waitForTimeout(2500); await p.bild('1_ansehen'); await projektdatei(p, ok, n, /^Lithophanie\.3mf$/); await p.click('#btn-weiter'); await p.waitForTimeout(400); ok(n('ohne Rechte am Foto geht es nicht weiter'), await p.locator('#fertig[open]').count(), 0);
    await p.check('#rechte'); await p.fill('#wunsch', 'Bitte etwas heller'); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.waitForTimeout(400); await p.bild('2_fertig');
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(700); await p.bild('3_korb'); ok(n('und im Warenkorb'), /Nicht dabei\s*LED-Teelichter/.test(await p.textContent('#posten'))); ok(n('Preis im Warenkorb'), (await p.textContent('.posten-preis')).trim(), gross);
    await p.click('text=Ändern'); await p.waitForFunction(() => window.__kunde && window.__kunde.S.srcPhoto); await p.waitForTimeout(2500);
    ok(n('Ändern holt Foto, Größe und Wunsch zurück'), await p.evaluate(() => [window.__kunde.S.size, window.__kunde.S.srcName, document.querySelector('#wunsch').value]), ['L', 'foto.jpg', 'Bitte etwas heller']);
    await p.click('#groessen .opt[data-v="S"]'); await p.waitForTimeout(1500); await p.click('#btn-weiter'); await p.waitForTimeout(1200); if (!(await p.isChecked('#rechte'))) await p.check('#rechte'); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.click('text=Zum Warenkorb'); await p.waitForTimeout(600);
    ok(n('Übersicht nennt die gewählte Halterung'), await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('shop.korb.v1'))[0].s, i = window.HS.info(JSON.parse(localStorage.getItem('shop.korb.v1'))[0]); return [i.dabei, i.material, s.zeilen.find((z) => z[0] === 'Halterung')[1].split(',')[0]]; }), ['Bildplatte, Standfuß', 'PLA Basic in Jadeweiß, Standfuß aus PLA Matte in Schwarz', 'Standfuß in Schwarz']);
    ok(n('ersetzt, nicht verdoppelt'), await p.textContent('.korbzahl'), '1');
    ok(n('genau eine Auftragsdatei im Browser, in der Demo eine Projektdatei dazu'), await p.evaluate(() => new Promise((ja) => { const r = indexedDB.open('shop', 1); r.onsuccess = () => { const q = r.result.transaction('dateien').objectStore('dateien').getAllKeys(); q.onsuccess = () => ja([['auftrag', 'druck'].map((a) => q.result.filter((k) => k.startsWith(`${a}:`)).length), Boolean(window.HS.druck)]); }; })).then(([l, d]) => l[0] === 1 && l[1] === (d ? 1 : 0)), true);
    await bestellung(p, ok, n, /^Druckdateien\/Artikel_1_LI-\d{6}-\w{4}_Lithophanie\.3mf$/); await p.fertig();
  }
  // Browser ohne 3D: gestalten und in den Warenkorb legen geht trotzdem
  {
    const c = await browser.newContext({ viewport: { width: 1360, height: 850 }, locale: 'de-DE' }); await mitZugang(c); const p = await c.newPage(); p.setDefaultTimeout(180000);
    await p.addInitScript(() => { const alt = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (art, ...r) { return /webgl/.test(art) ? null : alt.call(this, art, ...r); }; });
    await p.goto(`${U}gestalten/leuchtbild.html`); await p.waitForFunction(() => window.__kunde && window.__kunde.S.model); await p.setInputFiles('#datei', foto); await p.waitForTimeout(3500);
    ok('ohne 3D: Hinweis auf der Bühne', /zeigt keine 3D-Vorschau/.test(await p.innerText('#hinweis')));
    await p.click('#btn-weiter'); await p.waitForTimeout(1500); await p.check('#rechte'); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]');
    ok('ohne 3D: kommt trotzdem in den Warenkorb, nur ohne Vorschaubild', [await p.textContent('#fertig h2'), await p.locator('#fertig .bild').count()], ['Im Warenkorb', 0]);
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(800); ok('ohne 3D: im Warenkorb steht das Bild des Artikels', /li_1/.test(await p.getAttribute('#posten img', 'src')));
    await c.close();
  }
}
