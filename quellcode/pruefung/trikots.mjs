// Untersetzer „Trikots“ mit eigenen Namen (Set 18): rechnet wie trikots.py, Anzahl, Muster und Farben, Meldungen, Warenkorb, Bestellung
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

export default async function pruefe({ ok, seite }) {
  const T = 'produkt/untersetzer-trikots-eigene-namen.html', glatt = (t) => t.replace(/\u00a0/g, ' ');
  const klick = (p, id, wert) => p.click(`[data-feld="${id}"][value="${wert}"]`, { force: true }), fehler = (p) => p.$$eval('.fehler', (l) => l.map((x) => x.textContent)), zeilen = (p) => p.$$eval('dialog dl div', (l) => l.map((x) => `${x.firstChild.textContent}: ${x.lastChild.textContent}`.replace(/\u00a0/g, ' ')));
  const kaufen = async (p) => { await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(400); const n = await p.locator('dialog[open]').count(), z = n ? await zeilen(p) : []; if (n) await p.keyboard.press('Escape'); return z; };
  const anzahl = async (p, n) => { await p.check(`input[value="U18-${n}"]`, { force: true }); await p.waitForTimeout(250); };
  const da = (p) => p.$$eval('.trikot', (l) => l.filter((e) => !e.hidden).map((e) => e.querySelector('[data-feld^=z]').value));

  // ---------------------------------------------------------------- rechnet wie das Druckskript (Breiten in mm und Farbe hinter der Nummer aus trikots.py)
  const p = await seite(1366, 900); await p.geh(T, 700);
  const ist = await p.evaluate(async () => {
    await window.HS.vorschau.laden(); const { namenszug, rand } = window.HS.trikots, { gross } = window.HS.wunsch;
    return {
      breite: ['Kalle', 'Mehmet', 'Ayşegül', 'Christopher', 'O’Brien', 'Jörg', 'Wuppertaler', 'Weißwurst', 'Bernhardine'].map((n) => { const z = namenszug(gross(n)); return z.zuviel ? 0 : z.breite; }),
      lang: ['Donaudampfschiff', 'Schweinchenbande'].map((n) => namenszug(gross(n)).zuviel > 0),
      rand: [['Streifen', 'Bambusgrün', 'Weiß', 'Schwarz'], ['Ringe', 'Rot', 'Weiß', 'Kobaltblau'], ['Nadelstreifen', 'Weiß', 'Türkis', 'Weiß'], ['Streifen', 'Kobaltblau', 'Weiß', 'Sonnenblumen-Gelb'], ['Hälften', 'Rot', 'Weiß', 'Schwarz']].map(([muster, a, b, c]) => rand({ muster, a, b, c })),
    };
  });
  ok('Namen so breit wie im Druckskript', ist.breite.map((x, i) => Math.abs(x - [27.48, 41.7, 41.45, 60.7, 37.55, 22.62, 60.74, 60.66, 60.68][i]) < 0.5), Array(9).fill(true));
  ok('zu lange Namen lehnt auch das Druckskript ab', ist.lang, [true, true]);
  ok('Farbe hinter Nummer und Name wie im Druckskript', ist.rand, ['Weiß', 'Weiß', 'Türkis', 'Kobaltblau', 'Rot']);

  // ---------------------------------------------------------------- Anzahl und Preis
  ok('beginnt mit vier Trikots', [await da(p), glatt(await p.textContent('[data-preis]'))], [['10', '7', '1', '11'], '19,90 €']);
  await anzahl(p, 6); ok('sechs', [await da(p), glatt(await p.textContent('[data-preis]')), (await p.textContent('[data-dabei]'))], [['10', '7', '1', '11', '5', '17'], '24,90 €', '6 Untersetzer, Halter „Kabine“']);
  await anzahl(p, 8); ok('acht, im großen Bild auch', [(await da(p)).length, glatt(await p.textContent('[data-preis]')), await p.locator('.live svg g[data-trikot]').count()], [8, '29,90 €', 8]);
  ok('großes Bild: Vorschau, mit Licht und Schatten', await p.evaluate(() => { const v = document.querySelector('.live .vorschau'); return [Boolean(v.closest('.galerie')) && !v.closest('.aus'), v.querySelectorAll('svg image').length]; }), [true, 9]);
  await anzahl(p, 4);

  // ---------------------------------------------------------------- ohne Namen: normale Ware
  ok('ohne Namen: kürzere Lieferzeit, Widerruf möglich', [await p.textContent('[data-zeit]'), await p.isVisible('[data-nur-mit-namen]')], ['5 bis 8 Werktage', false]);
  ok('ohne Namen bestellbar', await kaufen(p), ['Anzahl: 4 Trikots', 'Muster: Streifen', 'Farben: Trikot Bambusgrün, zweite Farbe Weiß, Nummer und Name Schwarz', 'Trikots: 10, 7, 1, 11', 'Aufschrift der Kabine: KABINE']);

  // ---------------------------------------------------------------- Meldungen
  await p.fill('[data-feld=t1]', 'Kalle'); await p.fill('[data-feld=z2]', '88'); await p.fill('[data-feld=t3]', 'Donaudampfschiff'); await p.fill('[data-feld=t4]', 'Jule ♥'); await p.waitForTimeout(300);
  ok('88, zu lang, fremdes Zeichen', [await fehler(p), (await kaufen(p)).length], [['Die 88 drucken wir nicht.', 'Zu lang. Bitte um rund 5 Zeichen kürzen.', 'Dieses Zeichen gibt es in unserer Schrift nicht: ♥'], 0]);
  await p.fill('[data-feld=z2]', 'Nr. 7'); ok('aus „Nr. 7“ wird 7', await p.inputValue('[data-feld=z2]'), '7');
  await p.fill('[data-feld=z2]', ''); await p.fill('[data-feld=t3]', 'Jörg'); await p.fill('[data-feld=t4]', 'Oma Änne'); await p.waitForTimeout(250); await kaufen(p); ok('ohne Nummer geht es nicht', await fehler(p), ['Bitte eine Zahl von 0 bis 99.']);
  await p.fill('[data-feld=z2]', '7'); await p.waitForTimeout(250); ok('mit Namen: längere Lieferzeit, kein Widerruf', [await fehler(p), await p.textContent('[data-zeit]'), await p.isVisible('[data-nur-mit-namen]')], [[], '7 bis 12 Werktage', true]);
  await klick(p, 'b', 'Bambusgrün'); await p.waitForTimeout(250); ok('zweimal dieselbe Farbe', (await fehler(p)).map((t) => t.slice(0, 29)), ['Beide Farben sind gleich, das']);
  await klick(p, 'b', 'Eisblau'); await klick(p, 'c', 'Weiß'); await p.waitForTimeout(250); ok('Weiß auf Eisblau und Grün: kaum zu lesen', [(await fehler(p)).length <= 1, true], [true, true]);
  await klick(p, 'b', 'Weiß'); await klick(p, 'c', 'Weiß'); await klick(p, 'a', 'Sonnenblumen-Gelb'); await p.waitForTimeout(250); ok('Weiß auf Gelb und Weiß geht nicht', [(await fehler(p)).map((t) => t.replace(/ auf .*? ist/, ' … ist').slice(0, 26)), (await kaufen(p)).length], [['Weiß … ist kaum zu lesen. '], 0]);
  await klick(p, 'a', 'Bambusgrün'); await klick(p, 'c', 'Schwarz'); await p.waitForTimeout(250); ok('danach ist die Meldung weg', await fehler(p), []);

  // ---------------------------------------------------------------- eigene Farben für einen, höchstens drei neben Weiß
  const stand = async () => glatt(await p.textContent('[data-farbstand]')).replace(/\s+/g, ' ');
  ok('Farben im Set', await stand(), 'Farben im Set: Weiß, Bambusgrün, Schwarz. Eine weitere ist möglich.');
  await p.click('[data-trikot="3"] [data-anders]'); await p.waitForTimeout(200); await p.click('[data-trikot="3"] .eigen input[value="Ärmel"]', { force: true });
  const eigen = (q, wert) => p.click(`input[name="eigen-3-${q}"][value="${wert}"]`, { force: true });
  await eigen(1, 'Sonnenblumen-Gelb'); await eigen(2, 'Schwarz'); await p.waitForTimeout(300); await p.bild('eigene_farben');
  ok('Torwart in Gelb', [await stand(), await p.inputValue('[data-feld=e3]'), await p.evaluate(() => document.querySelector('.live g[data-trikot="3"] path').getAttribute('fill') !== document.querySelector('.live g[data-trikot="1"] path').getAttribute('fill'))], ['Farben im Set: Weiß, Bambusgrün, Schwarz, Sonnenblumen-Gelb. Mehr passen nicht hinein.', 'Ärmel|Sonnenblumen-Gelb|Schwarz|Schwarz', true]);
  ok('eine vierte Farbe ist gesperrt', await p.evaluate(() => [document.querySelector('[name="eigen-3-2"][value=Rot]').disabled, document.querySelector('[data-feld=c][value=Rot]').disabled, document.querySelector('[data-feld=c][value=Weiß]').disabled]), [true, true, false]);
  await p.click('[data-trikot="3"] .eigen >> text=Fertig'); await p.fill('[data-feld=schild]', 'Kreisliga B'); await p.waitForTimeout(250);
  const soll = ['Anzahl: 4 Trikots', 'Muster: Streifen', 'Farben: Trikot Bambusgrün, zweite Farbe Weiß, Nummer und Name Schwarz', 'Trikots: 10 KALLE, 7, 1 JÖRG (Ärmel in Sonnenblumen-Gelb und Schwarz, Nummer Schwarz), 11 OMA ÄNNE', 'Aufschrift der Kabine: KREISLIGA B'];
  ok('so steht es im Warenkorb', await kaufen(p), soll); await p.bild('gestaltet');
  await p.click('.live svg g[data-trikot="4"]', { force: true }); await p.waitForTimeout(700); ok('ein Klick auf ein Trikot im Bild führt zu seiner Zeile', await p.evaluate(() => document.activeElement.dataset.feld), 't4');

  // ---------------------------------------------------------------- Warenkorb, Ändern, Bestellung
  await p.geh('warenkorb.html', 900); ok('Warenkorb zeigt beide Sets als Vorschau', await p.$$eval('#posten > li', (l) => l.map((x) => x.querySelectorAll('.vorschau svg g[data-trikot]').length)), [4, 4]); await p.bild('korb', { fullPage: true });
  await p.locator('#posten > li').nth(1).locator('text=Ändern').click(); await p.waitForTimeout(900);
  ok('Ändern füllt alles wieder aus', await p.evaluate(() => { const w = (id) => document.querySelector(`[data-feld=${id}]:checked`).value, t = (id) => document.querySelector(`[data-feld=${id}]`).value; return [w('muster'), w('a'), w('b'), w('c'), t('z1'), t('t1'), t('e3'), t('t4'), t('schild'), document.querySelector('li[data-trikot="3"]').classList.contains('anders')]; }), ['Streifen', 'Bambusgrün', 'Weiß', 'Schwarz', '10', 'KALLE', 'Ärmel|Sonnenblumen-Gelb|Schwarz|Schwarz', 'OMA ÄNNE', 'KREISLIGA B', true]);
  await p.geh('kasse.html', 500); for (const [k, v] of Object.entries({ name: 'Anna Beispiel', strasse: 'Musterweg 1', plz: '18055', ort: 'Rostock', email: 'anna@example.org' })) await p.fill(`#${k}`, v);
  await p.click('#adressform button[type=submit]'); await p.waitForTimeout(500); ok('Gesamtpreis: zweimal 19,90 + Versand 4,90', glatt(await p.textContent('#ueb-inhalt .gesamt td')), '44,70 €');
  for (const e of await p.locator('#haken-liste input[data-pflicht]').all()) await e.check();
  await p.click('#bestellen'); await p.waitForTimeout(700); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Bestellung als ZIP speichern')]), z = unzipSync(new Uint8Array(fs.readFileSync(await dl.path())));
  const o = JSON.parse(strFromU8(z['bestellung.json'])), zettel = strFromU8(z['arbeitszettel.txt']).replace(/\r/g, ''), n = o.nummer;
  ok('Bestellung: Artikel, Preise, nach Kundenangaben', o.posten.map((x) => [x.modell, x.einzelpreis, x.nachKundenangaben, Boolean(x.werkstatt)]), [['U18-4', 19.9, false, true], ['U18-4', 19.9, true, true]]);
  const auftrag = strFromU8(z[Object.keys(z).find((k) => /_Artikel_2_Trikots\.txt$/.test(k))]).replace(/\r/g, '');
  ok('Auftrag für das Druckprogramm liegt im ZIP, ohne Kundennamen', [auftrag.split('\n').slice(1), /Anna|Beispiel/.test(auftrag), auftrag.startsWith(`# ${n}`)], [['Schild: KREISLIGA B', 'Alle: Streifen; Bambusgrün, Weiß, Schwarz', '10 KALLE', '7', '1 JÖRG; Ärmel; Sonnenblumen-Gelb, Schwarz, Schwarz', '11 OMA ÄNNE', ''], false, true]);
  ok('Arbeitszettel nennt Programm und Auftrag', [/F_Modelle zur Prüfung\\Untersetzer\\Quellcode\\trikots\.py/.test(zettel), /1 JÖRG; Ärmel; Sonnenblumen-Gelb, Schwarz, Schwarz/.test(zettel)], [true, true]);
  await p.fertig();

  // ---------------------------------------------------------------- von der Startseite, am Handy
  const s = await seite(1366, 900); await s.geh('index.html', 500); await s.evaluate(() => document.querySelector('#namensprobe').scrollIntoView()); await s.waitForSelector('[data-vorschau=trikot] svg path'); await s.fill('#probe-name', 'Wuppertaler Wölfe'); await s.waitForTimeout(400);
  ok('Startseite: gekürzter Name auf dem Trikot, sichtbar', await s.evaluate(() => { const v = document.querySelector('[data-vorschau=trikot] svg'), r = v.getBoundingClientRect(); return [v.getAttribute('aria-label'), r.width > 120 && r.height > 90]; }), ['Vorschau: Trikot mit der Nummer 10 und dem Namen WUPPERTALER', true]);
  await s.fill('#probe-name', 'Janne'); await s.waitForTimeout(200); await s.click('[data-namenslink=U18]'); await s.waitForTimeout(900); ok('der Name geht mit auf das erste Trikot', [await s.inputValue('[data-feld=t1]'), await s.inputValue('[data-feld=z1]')], ['Janne', '10']); await s.fertig();
  const h = await seite(390, 844); await h.geh(T, 600); await anzahl(h, 8); await h.locator('[data-feld=b]').nth(8).scrollIntoViewIfNeeded(); await h.waitForTimeout(400);
  ok('Handy: Vorschau bleibt bei Muster und Farben im Bild', await h.evaluate(() => { const r = document.querySelector('.live .vorschau-flaeche').getBoundingClientRect(); return [r.top >= 0 && r.bottom < innerHeight / 2 && r.width > 150, document.querySelectorAll('.live svg g[data-trikot]').length]; }), [true, 8]); await h.bild('handy_farben');
  await h.fill('[data-feld=t6]', 'Christopher'); await h.waitForTimeout(400);
  ok('Handy: neben dem Namen steht das kleine Trikot, nichts ragt heraus', await h.evaluate(() => { const r = document.querySelector('li[data-trikot="6"] .trikot-bild svg').getBoundingClientRect(); return [r.width > 60 && r.left >= 0, document.documentElement.scrollWidth <= innerWidth]; }), [true, true]); await h.bild('handy_namen');
  await h.fertig();
}
