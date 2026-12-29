// Eigene Datei drucken lassen: Dateiarten, Maße, Richtpreis, Anfrage
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { DATEIEN } from './browser.mjs';

const D = (n) => path.join(DATEIEN, n);
export default async function pruefe({ ok, seite }) {
  for (const [b, h] of [[1360, 850], [390, 844]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`;
    await p.geh('druckauftrag.html', 400); await p.click('#beispiel'); await p.waitForTimeout(800); ok(n('Beispielteil hat einen Preis'), /\d+,\d\d\s€/.test(await p.textContent('#rp-inhalt')));
    const letzte = () => p.locator('.datei').last(), masse = async (f) => { await p.setInputFiles('#wahl', D(f)); await p.waitForTimeout(800); return (await letzte().locator('dl').count()) ? (await letzte().locator('dl').textContent()).replace(/\u00a0/g, ' ') : ''; };
    const stl = await masse('halter.stl'), ascii = await masse('halter_ascii.stl'), obj = await masse('halter.obj'), kern = (t) => (t.match(/[\d,]+ × [\d,]+ × [\d,]+/) || [''])[0];
    ok(n('STL, STL als Text und OBJ geben dieselben Maße'), [kern(stl) !== '', kern(ascii), kern(obj)], [true, kern(stl), kern(stl)]);
    ok(n('Preis steht gleich nach der Datei'), await p.evaluate(() => { const f = (s) => document.querySelector(s).getBoundingClientRect(); return innerWidth < 960 ? f('#richtpreis').top >= f('#b-datei').bottom - 1 && f('#richtpreis').bottom <= f('#b-angaben').top : f('#richtpreis').left > f('#b-datei').right; }));
    ok(n('3MF wird gelesen'), kern(await masse('zwei.3mf')) !== ''); await masse('teil.step'); ok(n('STEP geht ohne Vorschau mit'), await p.locator('.datei').count(), 6);
    await p.setInputFiles('#wahl', [D('kaputt.stl')]); await p.waitForTimeout(500); ok(n('kaputte Datei wird gemeldet'), (await p.textContent('#datei-meldung')).length > 20); await p.bild('1_dateien', { fullPage: true });
    // ein Würfel von 0,02 mm: Datei war in Metern gespeichert
    const klein = Buffer.from('solid w\n' + [[0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 0, 0, 0, 1, 1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0]].map((d) => `facet normal 0 0 0\nouter loop\n${[0, 3, 6].map((i) => `vertex ${d.slice(i, i + 3).map((x) => x * 0.02).join(' ')}`).join('\n')}\nendloop\nendfacet`).join('\n') + '\nendsolid w');
    await p.setInputFiles('#wahl', { name: 'meter.stl', mimeType: 'model/stl', buffer: klein }); await p.waitForTimeout(500); await letzte().getByRole('button', { name: 'Meter', exact: true }).click(); ok(n('Datei in Metern mit einem Klick richtig groß'), kern((await letzte().locator('dl').textContent()).replace(/\u00a0/g, ' ')), '20 × 20 × 20'); await letzte().locator('text=Entfernen').click();
    await p.click('#anfrage button[type=submit]'); await p.waitForTimeout(250); ok(n('Pflichtfelder'), (await p.locator('.fehler').count()) >= 3);
    await p.fill('#zweck', 'Knopf für ein Radio'); await p.fill('#name', 'Anna Beispiel'); await p.fill('#email', 'anna@example.org'); await p.check('#rechte'); ok(n('danach steht keine Meldung mehr da'), await p.locator('.fehler').count(), 0); await p.click('#anfrage button[type=submit]'); await p.waitForTimeout(700); await p.bild('2_gesendet');
    ok(n('danach: neue Überschrift, alte Einleitung weg, mehrere Dateien genannt'), [await p.textContent('h1'), await p.isVisible('#vorspann'), /Ihre \d Dateien/.test(await p.textContent('#gesendet'))], ['Danke, Ihre Anfrage ist da', false, true]);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Anfrage als ZIP speichern')]), z = unzipSync(new Uint8Array(fs.readFileSync(await dl.path())));
    ok(n('Zettel nennt die Datei, die im Richtpreis fehlt'), [/Richtpreis: .*, noch ohne teil\.step/.test(strFromU8(z['anfrage.txt'])), JSON.parse(strFromU8(z['anfrage.json'])).richtpreis_ohne], [true, ['teil.step']]);
    ok(n('Dateien sind in der Anfrage'), Object.keys(z).filter((x) => /halter|zwei|teil/.test(x)).length >= 5); ok(n('Angaben sind in der Anfrage'), Object.entries(z).some(([k, v]) => /\.json$/.test(k) && strFromU8(v).includes('Knopf für ein Radio')));
    await p.fertig();
  }
  // Zwölf Dateien auf einmal, zwei davon gleichnamig: eine gemeinsame 3D-Fläche (Android hält höchstens acht), jede Datei hat ein Bild, Namen im ZIP wie in den Angaben
  const p = await seite(1360, 850); await p.addInitScript(() => { window.flaechen = 0; const alt = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function g(a, ...r) { if (/webgl/.test(a)) window.flaechen++; return alt.call(this, a, ...r); }; });
  await p.geh('druckauftrag.html', 400); const stl = fs.readFileSync(D('halter.stl')); await p.setInputFiles('#wahl', Array.from({ length: 12 }, (_, i) => ({ name: i < 2 ? 'halter (neu).stl' : `teil ${i}.stl`, mimeType: 'model/stl', buffer: stl }))); await p.waitForFunction(() => document.querySelectorAll('.datei').length === 12); await p.waitForTimeout(900);
  const leer = await p.evaluate(() => [...document.querySelectorAll('.datei canvas')].filter((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let z = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) z++; return z < 500; }).length); ok('zwölf Dateien: jede hat ein Bild, nur eine 3D-Fläche', [leer, await p.evaluate(() => window.flaechen)], [0, 1]);
  await p.fill('#zweck', 'Probe'); await p.fill('#name', 'Anna Beispiel'); await p.fill('#email', 'anna@example.org'); await p.check('#rechte'); await p.click('#anfrage button[type=submit]'); await p.waitForTimeout(900);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Anfrage als ZIP speichern')]), z = unzipSync(new Uint8Array(fs.readFileSync(await dl.path()))), a = JSON.parse(strFromU8(z['anfrage.json']));
  ok('gleichnamige Dateien heißen im ZIP und in den Angaben gleich', [a.teile.map((t) => `dateien/${t.datei}`).every((x) => z[x]), new Set(a.teile.map((t) => t.datei)).size], [true, 12]); await p.fertig();
}
