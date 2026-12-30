// Runde Lampe: eigener Artikel, entsteht aber auf der Gestaltungsseite des Leuchtbilds. Vorwahl, Preise, Warenkorb, ändern, Wechsel zum flachen Bild und zurück
import path from 'node:path';
import { DATEIEN } from './browser.mjs';
import { projektdatei } from './druckdateien.mjs';

export default async function pruefe({ ok, seite }) {
  const foto = path.join(DATEIEN, 'foto.jpg');
  for (const [b, h] of [[1360, 850], [390, 844]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`; p.setDefaultTimeout(180000);
    const bereit = async () => { await p.waitForFunction(() => window.__kunde && window.__kunde.S.model); await p.waitForTimeout(1500); }, betrag = async () => (await p.textContent('#preis')).match(/[\d,]+\s€/)[0].replace(/\s/, ' '), form = () => p.evaluate(() => [window.__kunde.S.p.shape, location.search]);
    const tabelle = () => p.evaluate(() => [...document.querySelectorAll('.groessen tbody tr')].map((z) => z.querySelector('td:last-child').textContent.replace(/\s/, ' ')));
    await p.geh('fotolampe.html'); await p.bild('0_seite'); const preise = await tabelle();
    await p.click('text=Lampe jetzt gestalten'); await bereit(); ok(n('Knopf führt zur Lampe, „Größen und Preise“ zurück zu ihr'), [await form(), await p.getAttribute('.kopf nav a', 'href')], [['zylinder', ''], '../fotolampe.html']); await p.bild('1_gestalten');
    ok(n('Sockel mit Platz für LED-Teelichter, sie sind nicht dabei'), /nicht dabei/.test(await p.textContent('#halter .opt[data-v="lampensockel"]')));
    const liste = []; for (const g of ['S', 'M', 'L']) { await p.click(`#groessen .opt[data-v="${g}"]`); await p.waitForTimeout(700); liste.push(await betrag()); } ok(n('Preise wie auf der Produktseite'), [liste, liste.length], [preise, 3]);
    await p.setInputFiles('#datei', foto); await p.waitForTimeout(3500); await p.click('#groessen .opt[data-v="M"]'); await p.waitForTimeout(2500);
    await p.click('#btn-weiter'); await p.waitForTimeout(3000); await p.bild('2_ansehen'); await projektdatei(p, ok, n, /^Lithophanie\.3mf$/); ok(n('Übersicht nennt Lampe, Sockel, Deckel und was fehlt'), await p.evaluate(() => { const t = document.querySelector('#zusammenfassung').textContent; return [/FormLampe/.test(t), /Lampensockel in Schwarz, Deckel in Weiß/.test(t), /Nicht dabeiLED-Teelichter/.test(t)]; }), [true, true, true]);
    await p.check('#rechte'); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.waitForTimeout(400); await p.bild('3_fertig'); await p.click('text=Zum Warenkorb'); await p.waitForTimeout(700); await p.bild('4_korb');
    const posten = () => p.evaluate(() => window.HS.korb.liste().map((x) => { const i = window.HS.info(x); return [x.id, i.titel, i.cent, i.versand, i.dabei, i.material, i.fehlt.replace(/\u00a0/g, ' ')]; }));
    const lampe = ['LI-L', 'Runde Lampe aus Ihrem Foto', 3990, 'P', 'Bildzylinder, Lampensockel, weißer Deckel', 'PLA Basic in Jadeweiß, Lampensockel aus PLA Matte in Schwarz', 'LED-Teelichter (bis Ø 40 mm)'];
    ok(n('Warenkorb: eigener Artikel mit Lieferumfang und Paketversand'), await posten(), [lampe]);
    await p.click('text=Ändern'); await p.waitForFunction(() => window.__kunde && window.__kunde.S.srcPhoto); await p.waitForTimeout(2500); ok(n('Ändern: wieder die Lampe, mit Foto und Größe'), await p.evaluate(() => [window.__kunde.S.p.shape, window.__kunde.S.size, window.__kunde.S.srcName]), ['zylinder', 'M', 'foto.jpg']); ok(n('Preis bleibt'), await betrag(), '39,90 €');
    // Aus der Lampe wird beim Ändern ein flaches Bild: anderer Artikel, dasselbe Stück
    await p.click('#formen .opt[data-v="flach"]'); await p.waitForTimeout(2500); ok(n('flach: Preis und Verweis des Leuchtbilds'), [await betrag(), await p.getAttribute('.kopf nav a', 'href')], ['27,90 €', '../leuchtbild.html']); await p.click('#btn-weiter'); await p.waitForTimeout(2500); if (!(await p.isChecked('#rechte'))) await p.check('#rechte'); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); ok(n('Änderung ersetzt das Stück, jetzt ein Leuchtbild'), [await p.textContent('#fertig h2'), (await posten()).map((x) => x.slice(0, 4))], ['Änderung übernommen', [['LI', 'Leuchtbild aus Ihrem Foto', 2790, 'M']]]);
    // Vorwahl je nach Seite, auch wenn sich der Browser die andere Form gemerkt hat
    await p.geh('fotolampe.html'); await p.click('text=Lampe jetzt gestalten'); await bereit(); ok(n('Vorwahl Lampe trotz gemerktem flachem Bild'), await form(), ['zylinder', '']);
    await p.geh('leuchtbild.html'); await p.click('text=Leuchtbild jetzt gestalten'); await bereit(); ok(n('Vorwahl flach trotz gemerkter Lampe'), await form(), ['flach', '']);
    await p.fertig();
  }
}
