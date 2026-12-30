// Lesezeichen mit Schriftwahl: Auswahl, Vorschau, Größe wie im Druckskript, Meldungen, Warenkorb, Arbeitszettel und Projektdatei
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { DEMO } from '../vorlage.mjs';
import { lies3mf } from './druckdateien.mjs';

const SCHRIFTEN = [['block', 'Blockschrift'], ['rund', 'Rund'], ['klassisch', 'Klassisch'], ['hand', 'Handschrift'], ['schreib', 'Schreibschrift'], ['comic', 'Comic']];
/** Versalhöhen aus m18_lesezeichen.py (namenszug): So groß wird der Name gedruckt, die Vorschau darf ihn nicht anders zeigen. Die Blockschrift fehlt, sie setzt das Skript mit etwas mehr Luft. */
const DRUCK = {
  rund: { Emma: 9.2, Maximilian: 8.9, 'Jörg': 9.2, 'Lisa & Tom': 8.78, Wilhelmine: 8.57 },
  klassisch: { Emma: 9.6, Charlotte: 9.12, 'Jörg': 9.6, Maximilian: 7.43, 'Käthe': 9.6 },
  hand: { Emma: 8.4, Maximilian: 8.4, 'Jörg': 8.4, 'Lisa & Tom': 8.4, 'Çağla': 8.4 },
  schreib: { Emma: 9.4, Charlotte: 9.4, 'Jörg': 8.44, Friederike: 9.4, Yvonne: 9.14, 'Lisa & Tom': 8.35 },
  comic: { Emma: 11, Maximilian: 9.28, 'Jörg': 9.09, 'Weiß': 11, 'Änne-Marie': 8.8 },
};

export default async function pruefe({ ok, seite }) {
  const korb = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('shop.korb.v1') || '[]').map((x) => [x.id, x.n, x.f || {}])), hinein = async (p) => { await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); };
  const waehle = async (p, s) => { await p.check(`[data-feld=schrift][value=${s}]`, { force: true }); await p.waitForTimeout(500); }, fehler = (p) => p.$$eval('.fehler', (l) => l.map((x) => x.textContent));
  const zeilen = (p, wo = '.live') => p.$$eval(`${wo} .vorschau text`, (l) => l.map((t) => [t.textContent, t.getAttribute('font-family')]));

  for (const [b, h] of [[1366, 850], [390, 844], [320, 640]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`;
    await p.geh('produkt/lesezeichen-set.html', 700);
    ok(n('sechs Schriften, die Blockschrift ist gewählt'), await p.$$eval('[data-feld=schrift]', (l) => l.map((x) => [x.value, x.closest('label').textContent.trim(), x.checked])), SCHRIFTEN.map(([k, t], i) => [k, t, !i]));
    ok(n('jeder Name steht in seiner Schrift'), await p.evaluate(async () => { await document.fonts.ready; return [...document.querySelectorAll('[class^=schrift-]')].map((e) => { const s = getComputedStyle(e); return document.fonts.check(`${s.fontWeight} 20px ${s.fontFamily.split(',')[0]}`) && [s.fontFamily.split(',')[0].replace(/"/g, ''), e.scrollWidth <= e.clientWidth + 1]; }); }), [['Fira Schild', true], ...SCHRIFTEN.slice(1).map(([k]) => [`Lesezeichen ${k}`, true])]);
    ok(n('nichts läuft über den Rand'), await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    for (const [k, t] of Object.entries({ n0: 'Jörg', n2: 'Charlotte', n4: 'Käthe' })) await p.fill(`[data-feld=${k}]`, t);
    for (const [s] of SCHRIFTEN) {
      await waehle(p, s); const gross = s === 'block' || s === 'comic', art = s === 'block' ? '"Fira Schild"' : `"Lesezeichen ${s}"`;
      ok(n(`Vorschau in „${s}“`), await zeilen(p), ['Jörg', 'Charlotte', 'Käthe'].map((t) => [gross ? t.toUpperCase() : t, art]));
      await p.locator(b > 759 ? '#galerie' : '.personal').scrollIntoViewIfNeeded(); await p.bild(`${s}_${b}`);
    }
    ok(n('keine Meldung'), await fehler(p), []);
    await p.fertig();
  }

  const p = await seite(1366, 850);
  // ---------------------------------------------------------------- Größe wie im Druck
  await p.geh('produkt/lesezeichen-set.html', 500);
  const ist = await p.evaluate(async ([arten, namen]) => { const v = window.HS.vorschau; await v.laden(); const aus = {}; for (const s of arten) { if (s !== 'block') await v.ladeNoch(`lese-${s}`); aus[s] = Object.fromEntries(namen[s].map((t) => [t, v.modell.lesezeichen({ n0: t, schrift: s }).zeilen[0].cap])); } return aus; }, [Object.keys(DRUCK), Object.fromEntries(Object.entries(DRUCK).map(([s, l]) => [s, Object.keys(l)]))]);
  for (const [s, l] of Object.entries(DRUCK)) ok(`„${s}“ so groß wie im Druckskript`, Object.entries(l).filter(([t, c]) => Math.abs(ist[s][t] / c - 1) > 0.012).map(([t, c]) => `${t}: ${ist[s][t].toFixed(2)} statt ${c}`), []);

  // ---------------------------------------------------------------- Meldungen
  await p.fill('[data-feld=n0]', 'Łukasz'); await waehle(p, 'schreib'); ok('Zeichen fehlt nur in dieser Schrift: Meldung sofort', await fehler(p), ['Dieses Zeichen gibt es in unserer Schrift nicht: Ł']);
  await waehle(p, 'rund'); ok('andere Schrift: Meldung weg', await fehler(p), []);
  await p.fill('[data-feld=n0]', 'WWWWWWWWWWWW'); await waehle(p, 'klassisch'); ok('zu lang für die Schrift', await fehler(p), ['Dieser Name ist zu lang für die Schrift. Bitte kürzen Sie ihn, oder wählen Sie eine andere.']);
  await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(300); ok('und kommt so nicht in den Warenkorb', await korb(p), []);
  await p.fill('[data-feld=n0]', 'Maximilian'); await p.waitForTimeout(400); ok('langer Name: Hinweis statt Fehler', [await fehler(p), await p.textContent('.vorschau-hinweis')], [[], '„Maximilian“ wird recht klein. Kürzer oder in einer anderen Schrift ist der Name besser zu lesen.']);
  await waehle(p, 'rund'); ok('in einer schmaleren Schrift ohne Hinweis', await p.isVisible('.vorschau-hinweis'), false);

  // ---------------------------------------------------------------- Warenkorb
  await p.fill('[data-feld=n0]', ''); await waehle(p, 'comic'); ok('Schrift ohne Namen: keine Einzelanfertigung', [(await p.textContent('[data-zeit]')).trim(), await p.isVisible('[data-nur-mit-namen]')], ['5 bis 8 Werktage', false]);
  await hinein(p); await waehle(p, 'block'); await hinein(p); ok('und es bleibt derselbe Artikel', await korb(p), [['M18', 2, {}]]);
  await p.fill('[data-feld=n1]', 'Frieda'); await waehle(p, 'schreib'); await hinein(p); await waehle(p, 'rund'); await hinein(p);
  ok('mit Namen zählt die Schrift', (await korb(p)).slice(1), [['M18', 1, { n1: 'Frieda', schrift: 'schreib' }], ['M18', 1, { n1: 'Frieda', schrift: 'rund' }]]);
  // so lag ein Set mit Namen vor der Schriftwahl im Warenkorb
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('shop.korb.v1')); l.push({ k: 'altesset', id: 'M18', n: 1, t: Date.now(), f: { n0: 'Ole' } }); localStorage.setItem('shop.korb.v1', JSON.stringify(l)); });
  await p.geh('warenkorb.html', 700); ok('Warenkorb nennt Namen und Schrift', await p.$$eval('#posten dl', (l) => l.map((x) => x.textContent)), ['Namenkeine', 'SegelbootFriedaSchriftSchreibschrift', 'SegelbootFriedaSchriftRund', 'AnkerOleSchriftBlockschrift']);
  ok('kleine Bilder im Warenkorb in der gewählten Schrift', await zeilen(p, '#posten'), [['Frieda', '"Lesezeichen schreib"'], ['Frieda', '"Lesezeichen rund"'], ['OLE', '"Fira Schild"']]); await p.bild('korb', { fullPage: true });
  const aendern = await p.$$eval('#posten a', (l) => l.map((x) => x.getAttribute('href')).filter((x) => /lesezeichen-set\.html\?pos=/.test(x))); await p.geh(aendern.find((x, i, a) => a.indexOf(x) === i && i >= 1 && x !== a[0]) || aendern[0], 700);
  ok('„Ändern“ bringt Name und Schrift zurück', [await p.inputValue('[data-feld=n1]'), await p.$eval('[data-feld=schrift]:checked', (x) => x.value)], ['Frieda', 'schreib']);
  await waehle(p, 'hand'); await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(500); ok('und die neue Schrift wird übernommen', (await korb(p)).map((x) => x[2].schrift), [undefined, 'hand', 'rund', undefined]);

  // ---------------------------------------------------------------- Bestellung
  await p.geh('kasse.html', 500); for (const [k, t] of Object.entries({ name: 'Lena Probe', strasse: 'Beispielweg 1', plz: '18055', ort: 'Rostock', email: 'lena@example.org' })) await p.fill(`#${k}`, t);
  await p.click('#adressform button[type=submit]'); await p.waitForTimeout(500); for (const x of await p.$$('#haken-liste input[data-pflicht]')) await x.check({ force: true }); await p.click('#bestellen'); await p.waitForTimeout(700);
  const z = unzipSync(new Uint8Array(fs.readFileSync(await p.bestellZip()))), o = JSON.parse(strFromU8(z['bestellung.json'])), zettel = strFromU8(z['arbeitszettel.txt']), brief = strFromU8(z['eingangsbestaetigung.txt']);
  ok('Bestellung: Schrift bei den Angaben und für das Programm', o.posten.map((x) => [x.angaben.Schrift, x.werkstatt && x.werkstatt.eintragen.Schrift]), [[undefined, undefined], ['Handschrift', 'Handschrift'], ['Rund', 'Rund'], ['Blockschrift', 'Blockschrift']]);
  ok('Arbeitszettel und Bestätigung nennen sie auch', [(zettel.match(/Schrift: +(Handschrift|Rund|Blockschrift)/g) || []).length, /Handschrift/.test(brief)], [3, true]);
  await p.fertig();

  // ---------------------------------------------------------------- Projektdatei zum Drucken, eine je Schrift
  if (DEMO && DEMO.druckdateien) {
    const q = await seite(1366, 850), teile = {};
    for (const [s] of SCHRIFTEN) {
      await q.geh('produkt/lesezeichen-set.html', 500); await q.fill('[data-feld=n0]', 'Käthe'); await q.fill('[data-feld=n3]', 'Jonas'); await waehle(q, s);
      const [d] = await Promise.all([q.waitForEvent('download', { timeout: 240000 }), q.click('.kaufreihe + .druck button')]), x = lies3mf(fs.readFileSync(await d.path()));
      teile[s] = [d.suggestedFilename(), x.gut, x.platten, x.teile, /^Bitte ansehen/.test(await q.textContent('.druck-stand'))];
    }
    ok('Projektdatei in jeder Schrift, ohne Beanstandung', teile, Object.fromEntries(SCHRIFTEN.map(([s]) => [s, ['Lesezeichen_Set_Kaethe.3mf', true, 1, 15, false]])));
    await q.fertig();
  }
}
