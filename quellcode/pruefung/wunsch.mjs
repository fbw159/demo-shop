// Artikel mit eigenem Text aus dem Programm: Untersetzer „Disketten“ (Set 17) und Schraubdose mit eigenem Deckel (24)
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

export default async function pruefe({ ok, seite }) {
  const D = 'produkt/untersetzer-disketten-eigener-text.html', S = 'produkt/schraubdose-eigener-deckel.html';
  const klick = (p, id, wert) => p.click(`[data-feld="${id}"][value="${wert}"]`, { force: true }), fehler = (p) => p.$$eval('.fehler', (l) => l.map((x) => x.textContent)), zeilen = (p) => p.$$eval('dialog dl div', (l) => l.map((x) => `${x.firstChild.textContent}: ${x.lastChild.textContent}`.replace(/\u00a0/g, ' ')));
  const kaufen = async (p) => { await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(300); const n = await p.locator('dialog[open]').count(), z = n ? await zeilen(p) : []; if (n) await p.keyboard.press('Escape'); return z; };

  // ---------------------------------------------------------------- rechnet wie das Druckskript (Schrifthöhen in mm aus u17_disketten_wunschtext.py und m24_schraubdose_wunsch.py)
  const p = await seite(1366, 900); await p.geh(S, 600);
  const ist = await p.evaluate(async () => {
    await window.HS.vorschau.laden();
    const { zeile, gross } = window.HS.wunsch, dose = window.HS.vorschau.modell.schraubdose, F = { dose: 'Nachtblau', motivfarbe: 'Weiß', akzent: 'Rot' };
    const d = (variante, f) => { const v = dose({ ...F, ...f }, { variante }); return Object.keys(v.fehler).length ? 0 : [v.hoehen.oben, v.hoehen.unten]; };
    return {
      zeile: [['Geburtstag', 10], ['Jörn', 10], ['Ayşegül', 10], ['Hiddensee', 10], ['Weihnachten', 10], ['Mia wird 40', 7.5], ['Schlüssel 4&5', 7.5]].map(([t, c]) => zeile(gross(t), c, 67, 0.6).cap || 0),
      bogen: [['M24M', 'Herz', 'Lotta & Ben', '14.02.2027'], ['M24G', 'Segelboot', 'Käpt’n Jörn', 'Müritz 2026'], ['M24G', 'Kompassrose', 'Jonas geht auf Reisen', 'Abi 2027'], ['M24M', 'Anker', 'Ayşegül', 'Çiğdem'], ['M24M', 'Steuerrad', 'Rostock', ''], ['M24M', 'Anker', 'Rostocker Hafenrundfahrt', 'Weiße Flotte 2026']].map(([v, motiv, oben, unten]) => (d(v, { motiv, oben, unten }) || [0])[0]),
      mitte: [['M24K', 'L & B', '', 'block'], ['M24K', 'Lotta', '2027', 'block'], ['M24G', 'Omas', 'Nähzeug', 'schreib'], ['M24M', 'Jörg', '', 'schreib'], ['M24M', 'Nähzeug', 'Oma Änne', 'block'], ['M24K', 'Donaudampfschiff', '', 'block'], ['M24K', 'Christopher', '', 'schreib']].map(([v, oben, unten, schrift]) => (d(v, { motiv: 'text', oben, unten, schrift }) || [0])[0]),
    };
  });
  ok('Etikett: Schrift so hoch wie im Druckskript', ist.zeile, [7.5, 10, 10, 9.2, 0, 7.5, 0]);
  ok('Deckel, Text ringsum: so hoch wie im Druckskript, höchstens eine Stufe kleiner', ist.bogen.map((x, i) => [0, 0.25].includes([9.5, 8, 7.75, 8.75, 10.5, 0][i] - x)), [true, true, true, true, true, true]);
  ok('Deckel, Text in der Mitte: so hoch wie im Druckskript', ist.mitte.map((x, i) => Math.abs(x - [11.5, 8.5, 21.5, 25, 9, 0, 0][i]) <= 0.5), [true, true, true, true, true, true, true]);

  // ---------------------------------------------------------------- Schraubdose
  const da = () => p.$$eval('.personal .feld, .personal .wahl, .personal .farbwahl', (l) => l.filter((e) => !e.hidden).map((e) => e.querySelector('[data-feld]').dataset.feld));
  ok('kleine Dose: Motiv und Farben, kein Text', await da(), ['motiv', 'dose', 'deckel', 'motivfarbe', 'akzent']);
  await klick(p, 'motiv', 'text'); await p.waitForTimeout(150); ok('nur Text: Schrift statt Akzent', await da(), ['motiv', 'oben', 'unten', 'schrift', 'dose', 'deckel', 'motivfarbe']);
  ok('nur Text ohne Text', [await kaufen(p), await fehler(p)], [[], ['Bitte tragen Sie einen Text ein, oder wählen Sie ein Motiv.']]);
  await klick(p, 'motiv', 'Herz'); await p.waitForTimeout(200); ok('mit Motiv ist die Meldung weg', await fehler(p), []);
  await p.check('input[value=M24M]', { force: true }); await p.fill('[data-feld=oben]', 'Rostocker Hafenrundfahrt'); await p.fill('[data-feld=unten]', 'Weiße Flotte 2026'); await p.waitForTimeout(250);
  ok('zu langer Text wird beim Tippen gemeldet, bestellen geht nicht', [(await fehler(p)).map((t) => t.slice(0, 43)), (await kaufen(p)).length], [['Der Text passt nicht rings um das Motiv. Bi'], 0]);
  await p.fill('[data-feld=oben]', 'Lotta ♥ Ben'); await p.fill('[data-feld=unten]', '14.02.2027'); await p.waitForTimeout(200); ok('fremdes Zeichen', await fehler(p), ['Dieses Zeichen gibt es in unserer Schrift nicht: ♥']);
  await p.fill('[data-feld=oben]', 'Lotta & Ben'); await klick(p, 'dose', 'Rot'); await klick(p, 'motivfarbe', 'Rot'); await p.waitForTimeout(250); ok('Rot auf Rot geht nicht', [await fehler(p), (await kaufen(p)).length], [['Rot auf Rot ist kaum zu sehen. Bitte wählen Sie eine andere Farbe.'], 0]);
  await klick(p, 'motivfarbe', 'Weiß'); await klick(p, 'akzent', 'Rot'); await p.waitForTimeout(200); ok('Akzent in der Farbe des Deckels', await fehler(p), ['Der Akzent hat dieselbe Farbe wie der Deckel und wäre nicht zu sehen. Bitte wählen Sie eine andere.']);
  await klick(p, 'akzent', 'Weiß'); await p.waitForTimeout(200); ok('mit Text: längere Lieferzeit, kein Widerruf, eigener Preis', [await p.textContent('[data-zeit]'), await p.isVisible('[data-nur-mit-namen]'), (await p.textContent('[data-preis]')).replace(/\u00a0/g, ' ')], ['7 bis 12 Werktage', true, '15,90 €']);
  ok('Vorschau steht im großen Bild, in den gewählten Farben', await p.evaluate(() => { const v = document.querySelector('.live .vorschau'); return [Boolean(v.closest('.galerie')) && !v.closest('.aus'), v.querySelector('.schattiert img').naturalWidth > 0, v.querySelector('path').getAttribute('fill')]; }), [true, true, '#C12E1F']); await p.bild('dose');
  ok('so steht es im Warenkorb', await kaufen(p), ['Größe: Mittel, Ø 78 mm, 208 ml', 'Motiv: Herz', 'Text oben: LOTTA & BEN', 'Text unten: 14.02.2027', 'Farben: Dose Rot, Deckel wie die Dose, Motiv und Text Weiß, Akzent Weiß']);
  await p.check('input[value=M24K]', { force: true }); await p.waitForTimeout(200); ok('auf der kleinen Dose fällt der Text weg', await kaufen(p), ['Größe: Klein, Ø 58 mm, 73 ml', 'Motiv: Herz', 'Farben: Dose Rot, Deckel wie die Dose, Motiv und Text Weiß, Akzent Weiß']);
  ok('ohne Text wie ein fertiger Artikel', [await p.textContent('[data-zeit]'), await p.isVisible('[data-nur-mit-namen]')], ['5 bis 8 Werktage', false]);

  // ---------------------------------------------------------------- Disketten
  await p.geh(D, 600); ok('Preis mit Text', (await p.textContent('[data-preis]')).replace(/\u00a0/g, ' '), '24,90 €');
  ok('ohne Text keine Bestellung', [(await kaufen(p)).length, await fehler(p)], [0, ['Bitte beschriften Sie mindestens eine Zeile, oder wählen Sie oben „Leer“.']]);
  await p.fill('[data-feld=o1]', 'Straße'); await p.fill('[data-feld=u1]', 'Oma & Opa'); await p.fill('[data-feld=u3]', 'nur unten'); await p.fill('[data-feld=o4]', 'Weihnachtsfeier'); await p.waitForTimeout(250);
  ok('zu lang: Meldung am Etikett, die Beispiele sind weg', [await fehler(p), await p.getAttribute('[data-feld=o2]', 'placeholder')], [['Zu lang. Bitte um rund 5 Zeichen kürzen.'], '']);
  await p.fill('[data-feld=o4]', 'Feier'); await p.waitForTimeout(200); await p.bild('disketten');
  ok('so steht es im Warenkorb', await kaufen(p), ['Etiketten: Mit Ihrem Text, bis zu zwölf Zeilen', 'Diskette 1: STRASSE / OMA & OPA', 'Diskette 2: leeres Etikett', 'Diskette 3: – / NUR UNTEN', 'Diskette 4: FEIER / –', 'Diskette 5: leeres Etikett', 'Diskette 6: leeres Etikett']);
  await p.check('input[value=U17L]', { force: true }); await p.waitForTimeout(200); ok('leer: keine Felder, kürzere Lieferzeit, Widerruf möglich, eigener Preis', [await p.isVisible('.personal'), await p.textContent('[data-zeit]'), await p.isVisible('[data-nur-mit-namen]'), (await p.textContent('[data-preis]')).replace(/\u00a0/g, ' ')], [false, '5 bis 8 Werktage', false, '19,90 €']);
  ok('leeres Set im Warenkorb', await kaufen(p), ['Etiketten: Leer, zum Selbstbeschriften']);

  // ---------------------------------------------------------------- Warenkorb, Ändern, Bestellung
  await p.geh('warenkorb.html', 900); ok('Bilder: drei Vorschauen, ein Produktbild', await p.$$eval('#posten > li', (l) => l.map((x) => (x.querySelector('.vorschau svg path') ? 'Vorschau' : 'Bild'))), ['Vorschau', 'Vorschau', 'Vorschau', 'Bild']); await p.bild('korb', { fullPage: true });
  await p.locator('#posten > li').first().locator('text=Ändern').click(); await p.waitForTimeout(700); ok('Ändern füllt alles wieder aus', await p.evaluate(() => { const w = (id) => document.querySelector(`[data-feld=${id}]:checked`).value; return [w('motiv'), w('dose'), w('deckel'), w('motivfarbe'), document.querySelector('[data-feld=oben]').value, document.querySelector('input[name=variante]:checked').value]; }), ['Herz', 'Rot', '', 'Weiß', 'LOTTA & BEN', 'M24M']);
  await p.geh('kasse.html', 500); for (const [k, v] of Object.entries({ name: 'Anna Beispiel', strasse: 'Musterweg 1', plz: '18055', ort: 'Rostock', email: 'anna@example.org' })) await p.fill(`#${k}`, v);
  await p.click('#adressform button[type=submit]'); await p.waitForTimeout(500); ok('Gesamtpreis: 15,90 + 12,90 + 24,90 + 19,90 + Versand 5,90', (await p.textContent('#ueb-inhalt .gesamt td')).replace(/\u00a0/g, ' '), '79,50 €');
  for (const e of await p.locator('#haken-liste input[data-pflicht]').all()) await e.check();
  await p.click('#bestellen'); await p.waitForTimeout(700); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Bestellung als ZIP speichern')]), z = unzipSync(new Uint8Array(fs.readFileSync(await dl.path())));
  const o = JSON.parse(strFromU8(z['bestellung.json'])), zettel = strFromU8(z['arbeitszettel.txt']).replace(/\r/g, '');
  ok('Bestellung: Artikel, Preise, nach Kundenangaben', o.posten.map((x) => [x.modell, x.einzelpreis, x.nachKundenangaben, Boolean(x.werkstatt)]), [['M24M', 15.9, true, true], ['M24K', 12.9, false, true], ['U17T', 24.9, true, true], ['U17L', 19.9, false, false]]);
  const block = (n) => zettel.split(/\nArtikel /).find((t) => t.startsWith(`${n}:`)).split('\n').slice(1).map((t) => t.trim().replace(/:\s+/, ': ')).filter(Boolean);
  ok('Arbeitszettel: Dose mit Text', block(1).filter((t) => !/^(Auftragsnummer|Nachname)/.test(t)), ['B_Modelle\\24_Schraubdose_Wunschdeckel\\Schraubdose erstellen.exe', 'Größe: mittel, Ø 78 mm', 'Motiv auf dem Deckel: Herz', 'Text oben: LOTTA & BEN', 'Text unten: 14.02.2027', 'Farbe der Dose: Rot', 'Farbe des Deckels: wie die Dose', 'Farbe des Motivs: Weiß', 'Akzentfarbe: Weiß']);
  ok('Arbeitszettel: Dose ohne Text steht auch darauf', block(2).filter((t) => /exe$|Größe|Motiv auf|Text oben/.test(t)), ['B_Modelle\\24_Schraubdose_Wunschdeckel\\Schraubdose erstellen.exe', 'Größe: klein, Ø 58 mm', 'Motiv auf dem Deckel: Herz', 'Text oben: (leer lassen)']);
  ok('Arbeitszettel: Disketten', block(3).filter((t) => !/^(Auftragsnummer|Nachname)/.test(t)).slice(0, 6), ['B_Modelle\\Untersetzer\\17_Disketten_Wunschtext\\Disketten erstellen.exe', 'Diskette 1: STRASSE', 'Diskette 1, darunter: OMA & OPA', 'Diskette 2: (leer lassen)', 'Diskette 2, darunter: (leer lassen)', 'Diskette 3: (leer lassen)']);
  await p.fertig();

  // ---------------------------------------------------------------- Handy: Vorschau der Dose bleibt beim Scrollen stehen, Etiketten passen nebeneinander
  const h = await seite(390, 844); await h.geh(S, 500); await h.check('input[value=M24G]', { force: true }); await h.locator('[data-feld=akzent]').first().scrollIntoViewIfNeeded(); await h.waitForTimeout(300);
  ok('Vorschau bleibt am Handy im Bild', await h.evaluate(() => { const r = document.querySelector('.live .vorschau-flaeche').getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight / 2 && r.width > 100; })); await h.bild('dose_handy');
  await h.geh(D, 500); await h.fill('[data-feld=o6]', 'Mia'); await h.waitForTimeout(200); ok('zwei Etiketten nebeneinander, Schrift passt hinein', await h.evaluate(() => { const l = [...document.querySelectorAll('.diskette')].map((e) => e.getBoundingClientRect()), e = document.querySelector('[data-feld=o6]'); return [Math.round(l[0].top) === Math.round(l[1].top), l[2].top > l[0].bottom, e.scrollWidth <= e.clientWidth, getComputedStyle(e).textTransform]; }), [true, true, true, 'uppercase']); await h.bild('disketten_handy');
  await h.fertig();
}
