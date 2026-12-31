// Gestaltungsseite Stadtkarte: Ort suchen, gestalten, Preise, bunt und weiß, 3D-Ansicht, Warenkorb, ändern. Die Kartendienste sind hier nachgebildet, damit die Prüfung ohne Netz läuft.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { unzipSync, strFromU8 } from 'fflate';
import { DATEIEN, paket, mitZugang } from './browser.mjs';
import { projektdatei } from './druckdateien.mjs';

const ort = (name, lat, lon, mehr = {}) => ({ lat, lon, display_name: `${name}, Deutschland`, name, type: 'city', address: { city: name }, ...mehr });
const ROSTOCK = {
  karte: () => gunzipSync(fs.readFileSync(path.join(DATEIEN, 'karte.json.gz'))),
  orte: { berlin: ort('Berlin', '52.5200', '13.4050'), rostock: ort('Rostock', '54.0887', '12.1405') },
  hoehe: (lat, lon) => { const E = (lon - 12.1405) * 65500, N = (lat - 54.0887) * 111200; return 5 + 30 * Math.exp(-((E + 200) ** 2 + (N - 150) ** 2) / (2 * 350 ** 2)) + (8 * N) / 1000; },
};
/** Bildet die Kartendienste nach, auch für reliefkarte.mjs: Suche, Hintergrundkarte, Kartendaten (karte), Höhen in Metern (hoehe). Der letzte der Orte ist der, den die Suche sonst liefert. */
export async function dienste(ctx, U, { karte, orte, hoehe } = ROSTOCK) {
  const sharp = paket('sharp'), daten = karte(), zahl = { karte: 0, suche: 0, kacheln: 0, gelaende: 0, andere: [] };
  const png = (f) => { const d = Buffer.alloc(256 * 256 * 3); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) d.set(f(x, y), (y * 256 + x) * 3); return sharp(d, { raw: { width: 256, height: 256, channels: 3 } }).png().toBuffer(); };
  const kachel = await png((x, y) => (y >= 180 ? [170, 211, 223] : (y >= 100 && y < 112) || (x >= 140 && x < 150) ? [255, 255, 255] : [236, 234, 226]));
  const gelaende = (z, x, y) => { const n = 2 ** z; return png((i, j) => { const lon = ((x * 256 + i + 0.5) / (256 * n)) * 360 - 180, lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y * 256 + j + 0.5)) / (256 * n)))) * 180) / Math.PI, v = hoehe(lat, lon) + 32768, r = Math.floor(v / 256), g = Math.floor(v) - r * 256; return [r, g, Math.floor((v - Math.floor(v)) * 256)]; }); };
  const cors = { 'Access-Control-Allow-Origin': '*' };
  const treffer = (u) => { const q = new URL(u).searchParams, namen = Object.keys(orte), k = namen.find((o) => (q.get('q') || '').toLowerCase().includes(o)) || namen.find((o) => Math.abs(orte[o].lat - q.get('lat')) < 0.6 && Math.abs(orte[o].lon - q.get('lon')) < 0.6) || namen.at(-1); return JSON.stringify(/reverse/.test(u) ? orte[k] : [orte[k]]); };
  await ctx.route('**/*', async (r) => {
    const u = r.request().url(), gib = (body, typ) => r.fulfill({ status: 200, body, headers: { ...cors, 'Content-Type': typ } }), m = /terrarium\/(\d+)\/(\d+)\/(\d+)\.png/.exec(u);
    if (u.startsWith(U) || /^(blob|data|file):/.test(u)) return r.continue();
    if (/overpass|interpreter/.test(u)) { zahl.karte++; return gib(daten, 'application/json'); }
    if (u.includes('nominatim')) { zahl.suche++; return gib(treffer(u), 'application/json'); }
    if (u.includes('gdz_basemapde_3d')) return r.fulfill({ status: 404, body: '', headers: cors });
    if (m) { zahl.gelaende++; return gib(await gelaende(+m[1], +m[2], +m[3]), 'image/png'); }
    if (/mapterhorn\.com|wcs|source\.coop/.test(u)) return r.fulfill({ status: 404, body: '', headers: cors });
    if (/tile\.openstreetmap|geodatenzentrum/.test(u)) { zahl.kacheln++; return gib(kachel, 'image/png'); }
    zahl.andere.push(u); return r.abort();
  });
  return zahl;
}
export default async function pruefe({ U, browser, ok, seite }) {
  for (const [b, h] of [[1360, 850], [390, 844]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`, zahl = await dienste(p.context(), U); p.setDefaultTimeout(240000);
    await p.geh('gestalten/stadtkarte.html'); await p.waitForFunction(() => window.__kunde); await p.waitForTimeout(1500);
    const suche = async (t) => { await p.fill('#q', t); await p.click('#btn-suche'); await p.waitForSelector('#treffer li[data-i]'); await p.locator('#treffer li[data-i]').first().click(); await p.waitForTimeout(1200); };
    const mitte = () => p.evaluate(() => { const c = window.__kunde.S.params.center, s = window.__kunde.sucher().sectionCenter(); return [c.lat.toFixed(3), c.lon.toFixed(3), s.lat.toFixed(3), s.lon.toFixed(3)]; });
    // Berlin liegt südlicher: In Fassung 3.13 des Generators sprang die Karte danach zum alten Ort zurück
    await suche('Berlin'); ok(n('Karte bleibt nach der Suche am gewählten Ort'), await mitte(), ['52.520', '13.405', '52.520', '13.405']);
    await p.setViewportSize({ width: b, height: h - 110 }); await p.waitForTimeout(500); await p.setViewportSize({ width: b, height: h }); await p.waitForTimeout(500); ok(n('Ausschnitt bleibt, wenn sich das Fenster ändert'), await mitte(), ['52.520', '13.405', '52.520', '13.405']);
    await suche('Rostock');
    await p.fill('#t-oben', 'Anna ♥ Tom'); await p.waitForTimeout(200); ok(n('Zeichen, die es in der Schrift nicht gibt, werden gemeldet'), /können wir nicht drucken: ♥\. .*Markierung/.test(await p.textContent('#t-warnung')));
    await p.click('#btn-weiter'); await p.waitForTimeout(400); ok(n('mit solchen Zeichen geht es nicht weiter'), await p.evaluate(() => [window.__kunde.S.phase, window.__kunde.S.busy, document.activeElement.id]), ['gestalten', false, 't-oben']);
    await p.fill('#t-oben', 'Anna & Tom'); await p.waitForTimeout(200); ok(n('Meldung verschwindet wieder'), await p.isHidden('#t-warnung'));
    if (b < 700) {
      const stoert = []; for (const f of ['rect', 'circle', 'hex', 'heart', 'square']) { await p.click(`#formen .opt[data-v="${f}"]`); await p.waitForTimeout(250); if (await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), s = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; return s(r('#hinweis'), r('.leaflet-control-attribution')) || s(r('.leaflet-control-zoom'), r('.sucher .band')) || s(r('#hinweis'), r('.sucher .band')); })) stoert.push(f); }
      ok(n('Knöpfe, Hinweis und Quellenangabe liegen nicht aufeinander'), stoert, []);
    }
    // Preis: Größe und Farbe wie in der Tabelle auf der Produktseite, dazu Standfüße oder Ständer
    const betrag = async () => Number((((await p.textContent('#preis')).match(/([\d,]+)\s€/) || [])[1] || '0').replace(',', '.')), waehle = async (w) => { for (const [r, v] of Object.entries(w)) await p.click(`#${r} .opt[data-v="${v}"]`); await p.waitForTimeout(80); };
    const tabelle = await p.evaluate(async () => [...new DOMParser().parseFromString(await (await fetch('../stadtkarte.html')).text(), 'text/html').querySelectorAll('.groessen tbody tr')].map((z) => [...z.querySelectorAll('td')].map((t) => parseFloat(t.textContent.replace(',', '.'))))), liste = [];
    for (const g of ['S', 'M', 'L']) { await waehle({ formen: 'square', halt: 'wand', farben: 'bunt', groessen: g }); const bunt = await betrag(); await waehle({ farben: 'weiss' }); liste.push([bunt, await betrag()]); }
    ok(n('Preise wie in der Tabelle auf der Produktseite, zwei je Größe'), [liste, liste.length], [tabelle, 3]); ok(n('Weiß ist günstiger als bunt'), liste.every(([x, w]) => w > 0 && w < x));
    const dazu = []; for (const f of ['square', 'rect', 'hex', 'circle', 'heart']) { await waehle({ formen: f, halt: 'wand' }); const ohne = await betrag(); await waehle({ halt: 'stehen' }); dazu.push([f, Math.round(await betrag() - ohne), parseFloat((await p.textContent('#halt-preis')).match(/\d+,\d\d/)[0].replace(',', '.'))]); }
    ok(n('Standfüße 2 €, Ständer 3 €, und so steht es am Knopf'), dazu, [['square', 2, 2], ['rect', 2, 2], ['hex', 2, 2], ['circle', 3, 3], ['heart', 3, 3]]); await waehle({ formen: 'square', halt: 'wand', farben: 'bunt', groessen: 'M' });
    await p.evaluate(() => { window.schritte = new Set(); new MutationObserver(() => window.schritte.add(document.querySelector('#busy-text').textContent)).observe(document.querySelector('#busy'), { subtree: true, childList: true, characterData: true }); });
    await p.click('#formen .opt[data-v="circle"]'); await p.click('#groessen .opt[data-v="S"]'); await p.click('#halt .opt[data-v="stehen"]'); await p.waitForTimeout(400); await p.bild('1_gestalten'); const buntPreis = await betrag(); ok(n('Preis steht da'), buntPreis > 0);
    await p.click('#btn-weiter'); await p.waitForFunction(() => window.__kunde.S.phase === 'ansehen' && !window.__kunde.S.busy); await p.waitForTimeout(1500); await p.bild('2_ansehen');
    await projektdatei(p, ok, n, /^Stadtkarte_.*\.3mf$/);
    ok(n('Fortschritt in Alltagswörtern'), await p.evaluate(() => [window.schritte.size > 5, [...window.schritte].filter((x) => /Rechenkern|Körper|Platten|Netze/.test(x))]), [true, []]);
    // In der 3D-Ansicht auf Weiß umschalten: Preis und Übersicht folgen, das Modell wird nicht neu gebaut
    const netz = () => p.evaluate(() => window.__kunde.S.built.meshes.reduce(([n, summe], m) => [n + m.indices.length, summe + m.positions.reduce((a, x) => a + x, 0)], [0, 0])), vorDemTausch = await netz(); await p.click('#farben-3d [data-v="weiss"]'); await p.waitForTimeout(300); const weissPreis = await betrag(); ok(n('Weiß in der 3D-Ansicht: gleich der kleinere Preis'), Math.round((buntPreis - weissPreis) * 100), Math.round((tabelle[0][0] - tabelle[0][1]) * 100));
    await p.waitForFunction(() => !window.__kunde.S.painting && !window.__kunde.S.busy); await p.bild('2_weiss'); ok(n('Übersicht nennt die Farben'), /Weiß mit schwarzer Schrift/.test(await p.textContent('#zusammenfassung'))); ok(n('Modell bleibt dasselbe'), await netz(), vorDemTausch); const preis = ((await p.textContent('#preis')).match(/[\d,]+\s€/) || [''])[0];
    await p.goBack(); await p.waitForTimeout(400); ok(n('Zurück-Taste führt aus der 3D-Ansicht ins Gestalten'), await p.evaluate(() => [window.__kunde.S.phase, location.pathname.split('/').pop()]), ['gestalten', 'stadtkarte.html']);
    await p.click('#btn-weiter'); await p.waitForFunction(() => window.__kunde.S.phase === 'ansehen' && !window.__kunde.S.busy); await p.waitForTimeout(500); await p.fill('#wunsch', 'Bitte bis Mai');
    const vorher = await p.evaluate(() => JSON.stringify(window.__kunde.S.params.center));
    await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.waitForTimeout(400); await p.bild('3_fertig');
    ok(n('Zum Warenkorb ist ohne Rollen zu sehen'), await p.evaluate(() => { const r = document.querySelector('#fertig .btn.primary').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
    ok(n('Wunsch ist fürs nächste Stück leer'), await p.inputValue('#wunsch'), '');
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(800); await p.bild('4_korb');
    ok(n('Preis im Warenkorb'), (await p.textContent('.posten-preis')).trim(), preis); const korbText = await p.textContent('#posten'); ok(n('Farben und Ständer im Warenkorb'), [/FarbenWeiß mit schwarzer Schrift/, /mit Ständer/].map((x) => x.test(korbText)), [true, true]);
    ok(n('Material passt zur weißen Karte'), await p.evaluate(() => window.HS.info(window.HS.korb.liste()[0]).material), 'PLA Matte in Weiß und Schwarz, Ständer in Weiß');
    await p.click('text=Ändern'); await p.waitForFunction(() => window.__kunde); await p.waitForTimeout(1200); ok(n('Ändern holt Größe, Form, Farbe, Text und Wunsch zurück'), await p.evaluate(() => [window.__kunde.S.size, window.__kunde.S.params.shape, document.querySelector('#farben [aria-pressed="true"]').dataset.v, window.__kunde.S.params.text.top, document.querySelector('#wunsch').value]), ['S', 'circle', 'weiss', 'Anna & Tom', 'Bitte bis Mai']); ok(n('Preis nach dem Ändern derselbe'), await betrag(), weissPreis); ok(n('Ändern verschiebt den Ausschnitt nicht'), await p.evaluate(() => JSON.stringify(window.__kunde.S.params.center)), vorher);
    if (b > 700) {
      const texte = () => p.evaluate(() => { const t = window.__kunde.S.params.text; return [t.top, t.bottom]; });
      const inDenKorb = async () => { await p.click('#btn-weiter'); await p.waitForFunction(() => window.__kunde.S.phase === 'ansehen' && !window.__kunde.S.busy); await p.waitForTimeout(800); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.waitForTimeout(300); return p.textContent('#fertig h2'); };
      await p.fill('#t-oben', ''); await p.click('#btn-koord'); await p.click('#formen .opt[data-v="hex"]'); await p.click('#halt .opt[data-v="stehen"]'); await p.waitForTimeout(300);
      const schrift = async () => [await p.textContent('#t-warnung'), await p.locator('#t-unten[aria-invalid="true"]').count()], [klein, rot] = await schrift(); ok(n('unlesbar kleine Schrift hält auf'), [/Text unten würde nur etwa 1,\d mm hoch\. So klein ist er im Druck nicht zu lesen/.test(klein), rot], [true, 1]); await p.bild('5_schrift');
      await p.focus('#groessen .opt[data-v="M"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); ok(n('Tastaturfokus bleibt auf dem gewählten Knopf'), await p.evaluate(() => [document.activeElement.parentElement.id, document.activeElement.dataset.v]), ['groessen', 'M']);
      { const [t, r] = await schrift(); ok(n('eine Größe mehr reicht, mit Rat'), [/Text unten wird nur etwa 2,\d mm hoch\. Kürzer oder/.test(t), r], [true, 0]); }
      const alt = await texte(); await suche('Berlin'); const neu = await texte(); ok(n('Koordinaten wandern mit, gelöschte Überschrift bleibt weg'), [neu[0], neu[1] !== alt[1], /^52°31'/.test(neu[1])], ['', true, true]);
      ok(n('Änderung ersetzt das Stück'), await inDenKorb(), 'Änderung übernommen'); await p.click('#fertig-ok'); await p.waitForTimeout(500); await p.reload(); await p.waitForFunction(() => window.__kunde); await p.waitForTimeout(1200);
      ok(n('auch nach dem Neuladen keine Überschrift'), (await texte())[0], ''); ok(n('danach entsteht ein zweites Stück'), [await inDenKorb(), await p.evaluate(() => JSON.parse(localStorage.getItem('shop.korb.v1')).length)], ['Im Warenkorb', 2]);
      const zip = await p.evaluate(async () => [...new Uint8Array(await (await window.HS.dateien.holen(JSON.parse(localStorage.getItem('shop.korb.v1'))[1].s.datei)).arrayBuffer())]); ok(n('auf dem Arbeitszettel steht die kleine Schrift'), /Vor dem Druck beachten:[^]*sehr klein/.test(strFromU8(unzipSync(new Uint8Array(zip))['LIESMICH.txt'])));
    }
    ok(n('Karte, Suche und Gelände wurden geladen'), [zahl.karte > 0, zahl.suche > 0, zahl.kacheln > 0, zahl.gelaende > 0], [true, true, true, true]); ok(n('keine Verbindung zu anderen Servern'), zahl.andere, []);
    await p.fertig();
  }
  // Browser ohne 3D: statt des Bilds ein Hinweis, in den Warenkorb geht es trotzdem
  {
    const c = await browser.newContext({ viewport: { width: 1360, height: 850 }, locale: 'de-DE' }); await mitZugang(c); const p = await c.newPage(); await dienste(c, U); p.setDefaultTimeout(240000);
    await p.addInitScript(() => { const alt = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (art, ...r) { return /webgl/.test(art) ? null : alt.call(this, art, ...r); }; });
    await p.goto(`${U}gestalten/stadtkarte.html`); await p.waitForFunction(() => window.__kunde); await p.waitForTimeout(1000);
    ok('ohne 3D: Hinweis bei der Suche steht genau einmal da', await p.locator('text=keine Namen von Personen').count(), 1);
    await p.click('#btn-weiter'); await p.waitForFunction(() => window.__kunde.S.phase === 'ansehen' && !window.__kunde.S.busy); await p.waitForTimeout(500);
    ok('ohne 3D: Hinweis auf der Bühne', /kein 3D-Bild zeigen/.test(await p.innerText('.kein-3d')));
    await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); ok('ohne 3D: kommt trotzdem in den Warenkorb, nur ohne Vorschaubild', [await p.textContent('#fertig h2'), await p.locator('#fertig .bild').count()], ['Im Warenkorb', 0]);
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(800); ok('ohne 3D: im Warenkorb steht das Bild des Artikels', /sk_1/.test(await p.getAttribute('#posten img', 'src')));
    await c.close();
  }
}
