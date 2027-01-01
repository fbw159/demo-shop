// Gestaltungsseite Reliefkarte: Gebiet suchen, Preise, mehrere Karten, eigene Strecke, 3D-Ansicht, Warenkorb, ändern, dazu Meeresboden und Rahmen als eigenes Teil an einem großen See. Höhen, Gewässer und Suche sind nachgebildet (stadtkarte.mjs, dienste).
import { strFromU8, unzipSync } from 'fflate';
import { dienste } from './stadtkarte.mjs';
import { projektdatei, bestellung } from './druckdateien.mjs';

const weg = (id, tags, pts) => ({ type: 'way', id, tags, nodes: pts.map((_, i) => id * 100 + i), geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const see = Array.from({ length: 25 }, (_, i) => [47.458 + 0.006 * Math.sin((i % 24) * (Math.PI / 12)), 10.972 + 0.012 * Math.cos((i % 24) * (Math.PI / 12))]);
export const ZUGSPITZE = {
  karte: () => JSON.stringify({ version: 0.6, osm3s: { timestamp_osm_base: '2026-12-20T00:00:00Z' }, elements: [weg(1, { natural: 'water', name: 'See' }, [...see.slice(0, 24), see[0]]), weg(2, { waterway: 'river', name: 'Fluss' }, [[47.5, 10.9], [47.49, 11.0], [47.495, 11.08], [47.5, 11.2]])] }),
  orte: { zugspitze: { lat: '47.4211', lon: '10.9853', display_name: 'Zugspitze, Bayern, Deutschland', name: 'Zugspitze', type: 'peak', address: { state: 'Bayern' }, boundingbox: ['47.4210', '47.4212', '10.9852', '10.9854'] } },
  hoehe: (lat, lon) => { const E = (lon - 10.9853) * 75300, N = (lat - 47.4211) * 111200; return 780 + 2150 * Math.exp(-(E * E + N * N) / (2 * 2600 ** 2)) + 260 * Math.sin(E / 2100) * Math.cos(N / 1700); },
};
// Ein See auf einem Zehntel der Karte: Sein Grund wird nachgebildet, dafür braucht es keine Tiefendaten
const ufer = Array.from({ length: 48 }, (_, i) => [47.45 + 0.0165 * Math.sin((i * Math.PI) / 24), 11.05 + 0.03 * Math.cos((i * Math.PI) / 24)]);
export const SEE = {
  karte: () => JSON.stringify({ version: 0.6, osm3s: { timestamp_osm_base: '2026-12-20T00:00:00Z' }, elements: [weg(1, { natural: 'water', name: 'Tiefsee' }, [...ufer, ufer[0]])] }),
  orte: { tiefsee: { lat: '47.4500', lon: '11.0500', display_name: 'Tiefsee, Bayern, Deutschland', name: 'Tiefsee', type: 'water', address: { state: 'Bayern' }, boundingbox: ['47.4335', '47.4665', '11.0200', '11.0800'] } },
  hoehe: (lat, lon) => { const E = (lon - 11.05) * 75300, N = (lat - 47.45) * 111200, r = Math.hypot(E / 2260, N / 1835); return r < 1 ? 600 : 602 + 420 * (1 - Math.exp(-(r - 1) * 1.6)) + 40 * Math.sin(E / 900) * Math.cos(N / 800) * Math.min(1, r - 1); },
};
const GPX = `<?xml version="1.0"?><gpx version="1.1" creator="Test" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Unsere Tour</name><trkseg>${Array.from({ length: 60 }, (_, i) => `<trkpt lat="${(47.4211 + 0.0007 * i).toFixed(5)}" lon="${(10.9853 + 0.0011 * i + 0.002 * Math.sin(i / 5)).toFixed(5)}"><ele>${2900 - 30 * i}</ele></trkpt>`).join('')}</trkseg></trk></gpx>`;

export default async function pruefe({ U, ok, seite }) {
  for (const [b, h] of [[1360, 850], [390, 844]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`, zahl = await dienste(p.context(), U, ZUGSPITZE); p.setDefaultTimeout(240000);
    await p.geh('reliefkarte.html'); await p.bild('0_seite'); const tabelle = await p.evaluate(() => [...document.querySelectorAll('.groessen tbody tr')].map((z) => parseFloat(z.querySelector('td:last-child').textContent.replace(',', '.'))));
    await p.click('text=Reliefkarte jetzt gestalten'); await p.waitForFunction(() => window.__kunde); await p.waitForTimeout(1200);
    const betrag = async () => Number((((await p.textContent('#preis')).match(/([\d,]+)\s€/) || [])[1] || '0').replace(',', '.')), waehle = async (w) => { for (const [r, v] of Object.entries(w)) await p.click(`#${r} .opt[data-v="${v}"]`); await p.waitForTimeout(120); };
    await p.fill('#q', 'Zugspitze'); await p.click('#btn-suche'); await p.waitForSelector('#treffer li[data-i]'); await p.locator('#treffer li[data-i]').first().click(); await p.waitForTimeout(1200);
    ok(n('Karte liegt am gesuchten Gipfel, der Name steht oben'), await p.evaluate(() => { const s = window.__kunde.S.params; return [s.center.lat.toFixed(3), s.center.lon.toFixed(3), s.text.top]; }), ['47.421', '10.985', 'ZUGSPITZE']);
    // Preise wie auf der Produktseite, Zuschläge wie am Knopf
    const preise = []; for (const g of ['S', 'M', 'L']) { await waehle({ formen: 'square', halt: 'wand', groessen: g }); preise.push(await betrag()); } ok(n('Preise wie in der Tabelle auf der Produktseite'), [preise, preise.length], [tabelle, 3]);
    await waehle({ groessen: 'S' }); const grund = await betrag(); await waehle({ halt: 'stehen' }); ok(n('Standfüße 2 € mehr, und so steht es am Knopf'), [Math.round((await betrag() - grund) * 100), (await p.textContent('#stehen-klein')).replace(/\u00a0/g, ' ')], [200, 'zum Hinstellen, + 2,00 €']);
    await waehle({ formen: 'circle' }); ok(n('Kreis nur zum Aufhängen, ohne Aufpreis'), [await p.isDisabled('#halt .opt[data-v="stehen"]'), await betrag()], [true, grund]);
    // Mehrere Karten: jede kostet gleich viel
    await waehle({ formen: 'hex', halt: 'frei' }); ok(n('ohne Rahmen derselbe Preis'), await betrag(), grund);
    await p.click('#btn-mehr'); await p.waitForTimeout(400); for (let i = 0; i < 2; i++) { await p.locator('.platz-plus').first().click(); await p.waitForTimeout(500); } await p.bild('1_mehrere'); await p.locator('.platz-fertig').click(); await p.waitForTimeout(300);
    ok(n('drei Karten kosten dreimal so viel'), [Math.round(await betrag() * 100), /3 Karten.*jede Karte kostet gleich viel/.test(await p.textContent('#mehr-info'))], [Math.round(grund * 300), true]);
    await p.click('#btn-eine'); await waehle({ formen: 'square', halt: 'stehen' });
    await p.fill('#t-unten', '2.962 m'); await p.click('#markierung .opt[data-v="star"]');
    const ohneStrecke = await betrag(); await p.setInputFiles('#gpx-datei', { name: 'tour.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX) }); await p.waitForFunction(() => window.__kunde.S.track); await p.waitForTimeout(600); await p.bild('2_strecke');
    ok(n('eigene Strecke 5 € mehr, und so steht es an der Überschrift'), [Math.round((await betrag() - ohneStrecke) * 100), /\+.5,00.€/.test(await p.textContent('#s-strecke h2'))], [500, true]); const preis = await betrag();
    if (b < 700) ok(n('Knöpfe und Quellenangabe liegen nicht aufeinander'), await p.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), s = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; return s(r('.leaflet-control-zoom'), r('.leaflet-control-attribution')); }), false);
    await p.click('#btn-weiter'); await p.waitForFunction(() => window.__kunde.S.phase === 'ansehen' && !window.__kunde.S.busy); await p.waitForTimeout(1500); await p.bild('3_ansehen');
    await projektdatei(p, ok, n, /^Topografie_.*\.3mf$/);
    const blick = await p.evaluate(() => ({ knopf: document.querySelector('#btn-weiter').textContent, text: document.querySelector('#zusammenfassung').textContent, test: document.body.innerText.includes('Testbetrieb') || document.body.innerText.includes('abschicken'), regler: ['#s-relief', '#s-fels', '#s-wasser'].map((q) => !document.querySelector(q).hidden) }));
    ok(n('Übersicht: Strecke, Fels, Regler, kein Testbetrieb'), [blick.knopf, /Strecke.*Unsere Tour/.test(blick.text), /Grau \(Fels/.test(blick.text), blick.test, blick.regler], ['In den Warenkorb', true, true, false, [true, true, true]]);
    await p.fill('#wunsch', 'Bitte bis Mai'); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.waitForTimeout(400); await p.bild('4_fertig'); ok(n('liegt im Warenkorb'), await p.textContent('#fertig h2'), 'Im Warenkorb');
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(800); await p.bild('5_korb'); const text = await p.textContent('#posten');
    ok(n('Preis im Warenkorb'), Number((await p.textContent('.posten-preis')).match(/[\d,]+/)[0].replace(',', '.')), preis); ok(n('Warenkorb nennt Gebiet, Halterung und Strecke, aber keine Koordinaten und Farben'), [/GebietZugspitze|GebietUnsere Tour/.test(text), /Standfüßen/.test(text), /StreckeUnsere Tour/.test(text), /47,4|47\.4|Marineblau/.test(text)], [true, true, true, false]);
    const teil = await p.evaluate(() => { const i = window.HS.info(window.HS.korb.liste()[0]); return [i.dabei, i.material, i.versand, i.persoenlich]; }); ok(n('Lieferumfang, Material und Versand'), teil, ['Karte, zwei Standfüße', 'PLA Matte in Weiß, Marineblau, Grün und Grau, Strecke aus PLA Basic in Rot', 'P', true]);
    const zip = await p.evaluate(async () => [...new Uint8Array(await (await window.HS.dateien.holen(window.HS.korb.liste()[0].s.datei)).arrayBuffer())]), d = JSON.parse(strFromU8(unzipSync(new Uint8Array(zip))['auftrag.json']));
    ok(n('Auftragsdatei für den Generator: Einstellungen, Höhen, Gewässer, Strecke, Nummer'), [d.params.shape, Boolean(d.dem), Boolean(d.water), d.track.points, /^TO-/.test(d.auftrag.nummer), d.auftrag.kommentar], ['square', true, true, 60, true, 'Bitte bis Mai']);
    const vorher = JSON.stringify(d.params.center);
    await p.click('text=Ändern'); await p.waitForFunction(() => window.__kunde && window.__kunde.S.track); await p.waitForTimeout(1000);
    ok(n('Ändern holt alles zurück, auch die Strecke'), await p.evaluate(() => { const k = window.__kunde.S; return [k.size, k.params.shape, k.params.mount.feet, k.params.mark.shape, k.params.text.bottom, k.params.gpx.enabled, k.track.points, document.querySelector('#strecke-name').textContent, document.querySelector('#wunsch').value]; }), ['S', 'square', true, 'star', '2.962 m', true, 60, 'Unsere Tour', 'Bitte bis Mai']);
    ok(n('Ausschnitt und Preis bleiben'), [await p.evaluate(() => JSON.stringify(window.__kunde.S.params.center)), await betrag()], [vorher, preis]);
    await p.click('#btn-gpx-weg'); await waehle({ halt: 'wand' }); await p.click('#btn-weiter'); await p.waitForFunction(() => window.__kunde.S.phase === 'ansehen' && !window.__kunde.S.busy); await p.waitForTimeout(600); await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]');
    ok(n('Änderung ersetzt das Stück'), [await p.textContent('#fertig h2'), await p.evaluate(() => window.HS.korb.liste().map((x) => [x.id, window.HS.info(x).cent, window.HS.info(x).dabei]))], ['Änderung übernommen', [['TO', Math.round(grund * 100), 'Karte']]]);
    ok(n('Karte, Suche und Höhen wurden geladen'), [zahl.karte > 0, zahl.suche > 0, zahl.kacheln > 0, zahl.gelaende > 0], [true, true, true, true]); ok(n('keine Verbindung zu anderen Servern'), zahl.andere, []);
    await bestellung(p, ok, n, /^Druckdateien\/Artikel_1_TO-\d{6}-\w{4}_Topografie_.*\.3mf$/); await p.fertig();
  }
  await meeresboden({ U, ok, seite });
}

/** Wellen oder Seegrund, gewählt schon beim Gestalten oder in der 3D-Ansicht; Rahmen in einem Stück oder als eigenes Teil. Kostet alles gleich viel. */
async function meeresboden({ U, ok, seite }) {
  const p = await seite(390, 844), n = (t) => `Seegrund: ${t}`, zahl = await dienste(p.context(), U, SEE); p.setDefaultTimeout(240000);
  const ruhig = async () => { await p.waitForFunction(() => window.__kunde.S.phase === 'ansehen' && !window.__kunde.S.busy); await p.waitForTimeout(500); }, betrag = async () => ((await p.textContent('#preis')).match(/[\d,]+\s€/) || [''])[0];
  const lage = () => p.evaluate(() => { const m = window.__kunde.S.built.meta, f = m.floor; return [f ? f.kind : 'off', Boolean(m.ownFrame), m.waves > 0]; }), text = (q) => p.textContent(q);
  await p.geh('gestalten/reliefkarte.html'); await p.waitForFunction(() => window.__kunde); await p.waitForTimeout(1000);
  await p.fill('#q', 'Tiefsee'); await p.click('#btn-suche'); await p.waitForSelector('#treffer li[data-i]'); await p.locator('#treffer li[data-i]').first().click(); await p.waitForTimeout(1200);
  await p.evaluate(() => { const k = window.__kunde; k.S.params.groundWidth = 12000; k.fieldsChanged(); }); await p.waitForTimeout(500);
  const gewaehlt = (q) => p.evaluate((id) => [...document.querySelectorAll(`${id} .opt`)].map((b) => [b.dataset.v, b.getAttribute('aria-pressed'), b.offsetHeight >= 44]), q);
  await p.click('#halt .opt[data-v="wand"]'); ok(n('beim Gestalten: zuerst Wellen und Rahmen in einem Stück'), [await gewaehlt('#boden-wahl'), await gewaehlt('#rahmen-wahl')], [[['off', 'true', true], ['one', 'false', true]], [['0', 'true', true], ['1', 'false', true]]]); const vorab = await betrag();
  await p.click('#boden-wahl .opt[data-v="one"]'); await p.waitForTimeout(200); await p.locator('#s-wahl').scrollIntoViewIfNeeded(); await p.bild('6_boden_wahl');
  ok(n('Meeresboden gewählt, der Rahmen wird ein eigenes Teil, der Preis bleibt'), [(await gewaehlt('#boden-wahl'))[1][1], (await gewaehlt('#rahmen-wahl'))[1][1], await betrag()], ['true', 'true', vorab]);
  await p.click('#btn-weiter'); await ruhig(); const preis = await betrag(); await p.locator('#s-boden').scrollIntoViewIfNeeded(); await p.bild('7_boden');
  ok(n('die erste 3D-Ansicht zeigt schon den Grund'), [await lage(), await gewaehlt('#boden')], [['one', true, false], [['off', 'false', true], ['one', 'true', true]]]); ok(n('Hinweis: nachgebildet'), /nachgebildet/.test(await text('#boden-info')), true);
  await p.click('#rahmen .opt[data-v="0"]'); await ruhig(); ok(n('Rahmen in einem Stück'), await lage(), ['one', false, false]);
  await p.click('#boden .opt[data-v="off"]'); await ruhig(); ok(n('zurück zu Wellen'), await lage(), ['off', false, true]);
  await p.click('#boden .opt[data-v="one"]'); await ruhig(); await p.click('#rahmen .opt[data-v="1"]'); await ruhig(); ok(n('wieder der Grund, Rahmen als eigenes Teil'), await lage(), ['one', true, false]); ok(n('kostet gleich viel'), await betrag(), preis);
  const blick = await text('#zusammenfassung'); ok(n('Übersicht'), [/Seegrund statt Wellen \(nachgebildet\)/, /Rahmen als eigenes Teil/, /Eisblau/].map((x) => x.test(blick)), [true, true, false]);
  await projektdatei(p, ok, n, /^Topografie_.*\.3mf$/);
  await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.click('text=Zum Warenkorb'); await p.waitForTimeout(800); await p.bild('8_boden_korb');
  const korb = await text('#posten'), teil = await p.evaluate(() => { const i = window.HS.info(window.HS.korb.liste()[0]); return [i.dabei, i.material]; }); ok(n('Warenkorb nennt den Seegrund'), /Seegrund statt Wellen/.test(korb), true);
  ok(n('Lieferumfang und Material'), teil, ['Karte', 'PLA Matte in Weiß, Marineblau und Grün']);
  await p.click('text=Ändern'); await p.waitForFunction(() => window.__kunde); await p.waitForTimeout(1000); await p.click('#btn-weiter'); await ruhig(); ok(n('Ändern holt die Wahl zurück'), await lage(), ['one', true, false]);
  ok(n('keine Verbindung zu anderen Servern'), zahl.andere, []); await p.fertig();
}
