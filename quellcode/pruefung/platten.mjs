// Untersetzer „Schallplatten“ mit eigenen Titeln (U19): rechnet wie platten.py, Farben, Meldungen, Warenkorb, Bestellung
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

export default async function pruefe({ ok, seite }) {
  const T = 'produkt/untersetzer-schallplatten-eigene-titel.html', glatt = (t) => t.replace(/\u00a0/g, ' ');
  const klick = (p, id, wert) => p.click(`[data-feld="${id}"][value="${wert}"]`, { force: true }), fehler = (p) => p.$$eval('.fehler', (l) => l.map((x) => x.textContent)), zeilen = (p) => p.$$eval('dialog dl div', (l) => l.map((x) => `${x.firstChild.textContent}: ${x.lastChild.textContent}`.replace(/\u00a0/g, ' ')));
  const kaufen = async (p) => { await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(400); const n = await p.locator('dialog[open]').count(), z = n ? await zeilen(p) : []; if (n) await p.keyboard.press('Escape'); return z; };
  const fuellen = async (p, o) => { for (const [k, t] of Object.entries(o)) await p.fill(`[data-feld=${k}]`, t); await p.waitForTimeout(300); };

  // ---------------------------------------------------------------- rechnet wie das Druckskript: Größe der Schrift in mm aus platten.py, 0 = passt nicht
  const p = await seite(1366, 900); await p.geh(T, 900);
  ok('Schrift so groß wie im Druckskript', await p.evaluate(() => { const { titel } = window.HS.platten, { gross } = window.HS.wunsch; return [['Geburtstag', 'Mia wird 40'], ['Feierabend', 'Blues'], ['Jörn', 'seit 1986'], ['Çağla', '& Łukasz'], ['Limo', 'Disco'], ['Weihnachten', '2026'], ['Best of', 'Hanne & Klaus'], ['DJ Opa', ''], ['', 'live'], ['Çağla & Łukasz', '2027'], ['Donaudampfschiff', 'Gesellschaft']].map(([o, u]) => (titel(gross(o), gross(u), 1) || { cap: 0 }).cap); }), [7.5, 7.75, 7.75, 7.75, 9, 8, 7.75, 9, 9, 0, 0]);
  ok('zu Beginn ein Beispiel, sechs Platten und die Kiste, mit Licht und Schatten', await p.evaluate(() => { const v = document.querySelector('.live .vorschau svg'); return [v.querySelectorAll('g[data-platte]').length, v.querySelectorAll('image').length, v.getAttribute('aria-label')]; }), [6, 7, 'Vorschau mit Beispieltext']);
  ok('Preis und Hinweis: nach Ihren Angaben gefertigt', [glatt(await p.textContent('[data-preis]')), await p.locator('.kaufen .meldung', { hasText: '§ 312g' }).count()], ['24,90 €', 1]);
  await kaufen(p); ok('ohne Titel geht es nicht', await fehler(p), ['Bitte schreiben Sie mindestens einen Titel.']);

  await fuellen(p, { o1: 'Jörn', u1: 'seit 1986', o2: 'Donaudampfsch', u2: 'fahrtsverein', o3: 'Mia ♥', schild: 'Donaudampfschiffahrt' });
  ok('Meldungen: zu lang, fremdes Zeichen, Kiste zu lang', [(await fehler(p)).map((t) => t.replace(/rund \d+/, 'rund n')), (await kaufen(p)).length], [['Der Titel passt nicht auf das Etikett. Bitte kürzen.', 'Dieses Zeichen gibt es in unserer Schrift nicht: ♥', 'Zu lang. Bitte um rund n Zeichen kürzen.'], 0]);
  await fuellen(p, { o2: 'Limo', u2: 'Straße', o3: 'Geburtstag', u3: 'Mia wird 40', schild: 'Jörns Platten' }); await klick(p, 'a', 'Sonnenblumen-Gelb'); await klick(p, 'k', 'Schwarz'); await p.waitForTimeout(300);
  ok('danach sind die Meldungen weg', await fehler(p), []);
  ok('Felder tragen die Farbe des Etiketts', await p.$$eval('.diskette', (l) => l.map((e) => e.style.getPropertyValue('--c'))), ['#FEC600', '#FFFFFF', '#00B1B7', '#FEC600', '#FFFFFF', '#00B1B7']); await p.bild('gestaltet');
  const soll = ['Platte 1: JÖRN / SEIT 1986', 'Platte 2: LIMO / STRASSE', 'Platte 3: GEBURTSTAG / MIA WIRD 40', 'Platte 4: ohne Titel', 'Platte 5: ohne Titel', 'Platte 6: ohne Titel', 'Etiketten: 1 und 4 Sonnenblumen-Gelb, 2 und 5 Weiß, 3 und 6 Türkis', 'Kiste: Schwarz', 'Aufschrift der Kiste: JÖRNS PLATTEN'];
  ok('so steht es im Warenkorb', await kaufen(p), soll);

  await p.geh('warenkorb.html', 1200); ok('Warenkorb zeigt die Vorschau', await p.locator('#posten .vorschau svg g[data-platte]').count(), 6);
  await p.locator('text=Ändern').first().click(); await p.waitForTimeout(900);
  ok('Ändern füllt alles wieder aus', await p.evaluate(() => { const w = (id) => document.querySelector(`[data-feld=${id}]:checked`).value, t = (id) => document.querySelector(`[data-feld=${id}]`).value; return [t('o1'), t('u2'), t('o4'), t('schild'), w('a'), w('b'), w('k')]; }), ['JÖRN', 'STRASSE', '', 'JÖRNS PLATTEN', 'Sonnenblumen-Gelb', 'Weiß', 'Schwarz']);
  await p.geh('kasse.html', 500); for (const [k, v] of Object.entries({ name: 'Anna Beispiel', strasse: 'Musterweg 1', plz: '18055', ort: 'Rostock', email: 'anna@example.org' })) await p.fill(`#${k}`, v);
  await p.click('#adressform button[type=submit]'); await p.waitForTimeout(500); for (const e of await p.locator('#haken-liste input[data-pflicht]').all()) await e.check();
  await p.click('#bestellen'); await p.waitForTimeout(700); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Bestellung als ZIP speichern')]), z = unzipSync(new Uint8Array(fs.readFileSync(await dl.path())));
  const auftrag = strFromU8(z[Object.keys(z).find((k) => /_Artikel_1_Platten\.txt$/.test(k))]).replace(/\r/g, ''), zettel = strFromU8(z['arbeitszettel.txt']);
  ok('Auftrag für platten.py liegt im ZIP, ohne Kundennamen', [auftrag.split('\n').slice(1), /Anna|Beispiel/.test(auftrag)], [['Kiste | JÖRNS PLATTEN | Schwarz', '1 | JÖRN | SEIT 1986 | Sonnenblumen-Gelb', '2 | LIMO | STRASSE | Weiß', '3 | GEBURTSTAG | MIA WIRD 40 | Türkis', '4 |  |  | Sonnenblumen-Gelb', '5 |  |  | Weiß', '6 |  |  | Türkis', ''], false]);
  ok('Arbeitszettel nennt das Skript', /Quellcode\\platten\.py[\s\S]*python platten\.py WB-/.test(zettel));
  await p.fertig();

  const h = await seite(390, 844); await h.geh(T, 700); await h.fill('[data-feld=o1]', 'Janne'); await h.waitForTimeout(400);
  ok('Handy: nichts ragt heraus', await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await h.bild('handy', { fullPage: true });
  await h.geh('produkt/untersetzer-schallplatten.html', 300); ok('das fertige Set verweist auf das eigene', await h.locator('.kaufen a[href*="schallplatten-eigene-titel"]').count(), 1);
  await h.fertig();
}
