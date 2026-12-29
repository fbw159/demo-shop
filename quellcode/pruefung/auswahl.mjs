// Untersetzer selbst zusammenstellen (U20): Motive aussuchen, Anzahl, Schale, Warenkorb, Bestellung
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { PRODUKTE } from '../daten/produkte.mjs';
import { WEBSITE } from './browser.mjs';

export default async function pruefe({ ok, seite }) {
  const T = 'produkt/untersetzer-eigene-auswahl.html', glatt = (t) => t.replace(/\u00a0/g, ' ');
  const A = JSON.parse(fs.readFileSync(new URL('../daten/auslage.json', import.meta.url), 'utf8')).auswahl;
  const fehler = (p) => p.$$eval('.fehler', (l) => l.map((x) => x.textContent)), zeilen = (p) => p.$$eval('dialog dl div', (l) => l.map((x) => `${x.firstChild.textContent}: ${x.lastChild.textContent}`.replace(/\u00a0/g, ' ')));
  const kaufen = async (p) => { await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(400); const n = await p.locator('dialog[open]').count(), z = n ? await zeilen(p) : []; if (n) await p.keyboard.press('Escape'); return z; };
  const anzahl = async (p, n) => { await p.check(`input[value="U20-${n}"]`, { force: true }); await p.waitForTimeout(250); };
  const motiv = async (p, k) => { const [t] = k.split('-'); await p.click(`[data-thema="${t}"]`); await p.click(`[data-motive-von="${t}"] [data-motiv="${k}"]`); await p.waitForTimeout(120); };
  const stand = (p) => p.textContent('[data-stand]'), gewaehlt = (p) => p.inputValue('[data-feld=motive]');

  // ---------------------------------------------------------------- Daten: jedes Motiv hat Bilder und heißt wie im fertigen Set
  ok('jedes Motiv hat zwei Bilder', Object.keys(A.namen).filter((k) => !['', '-klein'].every((x) => fs.existsSync(`${WEBSITE}/bilder/motive/${k}${x}.webp`))), []);
  ok('die Motive heißen wie im fertigen Set', A.sets.filter((s) => { const p = PRODUKTE.find((q) => q.id === `U${s.nr.slice(0, 2)}`), farbe = s.nr.length > 2 ? ' in Schwarz' : ''; return !p || JSON.stringify(s.motive.map((k) => A.namen[k])) !== JSON.stringify(p.motive.map((m) => m + farbe)); }).map((s) => s.nr), []);
  ok('C, He, Er und S liegen nicht nebeneinander', A.sets.find((s) => s.nr === '07').motive.map((k) => A.namen[k]).slice(0, 4), ['Bismut', 'Erbium', 'Cobalt', 'Lanthan']);

  const p = await seite(1366, 900), M = A.sets.flatMap((s) => s.motive.slice(0, 2)), N = (k) => A.namen[k]; await p.geh(T, 900);
  ok('beginnt leer mit vier Plätzen', [await p.locator('[data-plaetze] .leer').count(), await stand(p), glatt(await p.textContent('[data-preis]'))], [4, 'Suchen Sie 4 Motive aus. Dasselbe geht auch mehrmals.', '16,90 €']);
  ok('zeigt ein Thema auf einmal', await p.evaluate(() => [...document.querySelectorAll('[data-motive-von]')].filter((e) => !e.hidden).map((e) => e.dataset.motiveVon)), ['quer']);
  await motiv(p, M[0]); await motiv(p, M[0]); await motiv(p, M[2]);
  ok('drei ausgesucht, eins davon doppelt', [await gewaehlt(p), await stand(p), await p.getAttribute(`[data-motive-von="${M[0].split('-')[0]}"] [data-motiv="${M[0]}"]`, 'data-mal')], [[M[0], M[0], M[2]].join(','), '3 von 4 ausgesucht, noch 1 Platz frei.', '2']);
  ok('das große Bild zeigt sie mit einem freien Platz und der Schale', await p.evaluate(() => { const v = document.querySelector('.live .vorschau'); return [!v.closest('.aus'), v.querySelectorAll('svg image[href*="/motive/"]').length, v.querySelectorAll('svg rect[stroke-dasharray]').length, v.querySelectorAll('svg image[href*="u20k"]').length]; }), [true, 3, 1, 1]);
  await kaufen(p); ok('unvollständig geht es nicht', await fehler(p), ['Bitte suchen Sie noch ein Motiv aus.']);
  await motiv(p, M[4]); ok('voll: Meldung weg', [await fehler(p), (await stand(p)).slice(0, 23)], [[], 'Ihr Set ist komplett. Z']);
  await motiv(p, M[5]); ok('ein fünftes passt nicht', [await gewaehlt(p), (await stand(p)).slice(0, 48)], [[M[0], M[0], M[2], M[4]].join(','), 'Ihr Set ist voll. Nehmen Sie erst eins heraus, o']);
  await p.click('[data-weg="1"]'); await motiv(p, M[5]); ok('getauscht', await gewaehlt(p), [M[0], M[2], M[4], M[5]].join(',')); await p.bild('vier');
  ok('ohne Aufschrift normale Ware', [await kaufen(p), await p.isVisible('[data-nur-mit-namen]')], [['Anzahl: 4 Stück', `Motive: ${[M[0], M[2], M[4], M[5]].map(N).join(', ')}`, 'Schale: Schwarz'], false]);

  await anzahl(p, 8); ok('acht Plätze, das Gewählte bleibt', [await p.locator('[data-plaetze] button').count(), await p.locator('[data-plaetze] .leer').count(), glatt(await p.textContent('[data-preis]')), await p.textContent('[data-dabei]')], [4, 4, '26,90 €', '8 Untersetzer, Schale']);
  await p.click('[data-zufall]'); await p.waitForTimeout(250); const l = (await gewaehlt(p)).split(','); ok('der Rest zufällig, nichts doppelt', [l.length, new Set(l).size, l.slice(0, 4)], [8, 8, [M[0], M[2], M[4], M[5]]]);
  await anzahl(p, 6); ok('bei sechs zählen die ersten sechs', [await p.locator('[data-plaetze] button').count(), await p.locator('.live svg image[href*="/motive/"]').count()], [6, 6]);
  await p.click('[data-feld=k][value=Rot]', { force: true }); await p.fill('[data-feld=schild]', 'Donaudampfschiffahrt'); await p.waitForTimeout(250); ok('Aufschrift zu lang', (await fehler(p)).map((t) => t.replace(/\d+/, 'n')), ['Zu lang. Bitte um rund n Zeichen kürzen.']);
  await p.fill('[data-feld=schild]', 'WG Küche'); await p.waitForTimeout(250); await p.bild('sechs');
  ok('mit Aufschrift: Einzelanfertigung', [await fehler(p), await p.isVisible('[data-nur-mit-namen]'), await p.textContent('[data-zeit]')], [[], true, '7 bis 12 Werktage']);
  ok('so steht es im Warenkorb', await kaufen(p), ['Anzahl: 6 Stück', `Motive: ${l.slice(0, 6).map(N).join(', ')}`, 'Schale: Rot', 'Aufschrift der Schale: WG KÜCHE']);

  await p.geh('warenkorb.html', 1200); ok('Warenkorb zeigt beide Sets', await p.$$eval('#posten > li', (x) => x.map((e) => e.querySelectorAll('.vorschau svg image[href*="/motive/"]').length)), [4, 6]); await p.bild('korb', { fullPage: true });
  await p.locator('#posten > li').nth(1).locator('text=Ändern').click(); await p.waitForTimeout(900);
  ok('Ändern füllt alles wieder aus', [await gewaehlt(p), await p.locator('[data-plaetze] button').count(), await p.inputValue('[data-feld=schild]'), await p.isChecked('[data-feld=k][value=Rot]')], [l.slice(0, 6).join(','), 6, 'WG KÜCHE', true]);
  await p.geh('kasse.html', 500); for (const [k, v] of Object.entries({ name: 'Anna Beispiel', strasse: 'Musterweg 1', plz: '18055', ort: 'Rostock', email: 'anna@example.org' })) await p.fill(`#${k}`, v);
  await p.click('#adressform button[type=submit]'); await p.waitForTimeout(500); ok('Gesamtpreis: 16,90 + 22,90 + Versand 4,90', glatt(await p.textContent('#ueb-inhalt .gesamt td')), '44,70 €');
  for (const e of await p.locator('#haken-liste input[data-pflicht]').all()) await e.check();
  await p.click('#bestellen'); await p.waitForTimeout(700); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Bestellung als ZIP speichern')]), z = unzipSync(new Uint8Array(fs.readFileSync(await dl.path())));
  const o = JSON.parse(strFromU8(z['bestellung.json'])), auftrag = strFromU8(z[Object.keys(z).find((k) => /_Artikel_2_Auswahl\.txt$/.test(k))]).replace(/\r/g, '');
  ok('Bestellung: ohne Aufschrift widerrufbar, mit nicht', o.posten.map((x) => [x.modell, x.einzelpreis, x.nachKundenangaben, Boolean(x.werkstatt)]), [['U20-4', 16.9, false, true], ['U20-6', 22.9, true, true]]);
  ok('Auftrag für auswahl.py liegt im ZIP', auftrag.split('\n').slice(1), ['Schale | WG KÜCHE | Rot', ...l.slice(0, 6).map((k) => `${k} | ${N(k)}`), '']);
  await p.fertig();

  const h = await seite(390, 844); await h.geh(T, 700); const erste = h.locator('[data-motive-von="quer"] [data-motiv]'); await erste.nth(0).scrollIntoViewIfNeeded(); await erste.nth(0).click(); await erste.nth(1).click(); await h.waitForTimeout(400);
  ok('Handy: Vorschau bleibt beim Aussuchen im Bild, nichts ragt heraus', await h.evaluate(() => { const r = document.querySelector('.live .vorschau-flaeche').getBoundingClientRect(); return [r.top >= 0 && r.bottom < innerHeight / 2 && r.width > 100, document.documentElement.scrollWidth <= innerWidth]; }), [true, true]); await h.bild('handy');
  await h.fertig();
}
