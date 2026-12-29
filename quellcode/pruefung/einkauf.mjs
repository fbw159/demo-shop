// Ein Kauf von der Produktseite bis zur Bestätigung, am Rechner und am Handy. Prüft auch die Datei, die am Ende herauskommt.
import fs from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

export default async function pruefe({ ok, seite }) {
  for (const [b, h] of [[1360, 850], [390, 844]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`;
    await p.geh('produkt/tuerschild-bullauge.html', 500);
    await p.fill('[data-feld=name]', 'Schmidt-Rottluff'); await p.fill('[data-feld=oben]', 'Bei uns'); await p.check('input[value=ohne]', { force: true }); await p.waitForTimeout(400); await p.bild('1_name');
    await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(400); ok(n('Schublade geht auf'), await p.isVisible('dialog.schublade[open]')); await p.bild('2_schublade'); await p.click('.schublade .knopf.still');
    await p.geh('produkt/lesezeichen-set.html', 400); await p.fill('[data-feld=n0]', 'Emma'); await p.fill('[data-feld=n4]', '"; $x `y`'); await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
    await p.geh('produkt/untersetzer-kueste.html'); await p.click('[data-menge="1"]'); await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
    await p.geh('produkt/schraubdose-kompassrose.html'); await p.check('input[value=M08K]', { force: true }); await p.waitForTimeout(200); const preis = await p.textContent('[data-preis]'); await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
    ok(n('kleine Dose kostet ihren eigenen Preis'), preis.replace(/\u00a0/g, ' '), '9,90 €');
    await p.geh('warenkorb.html', 600); ok(n('Zahl am Warenkorb'), await p.textContent('.korbzahl'), '5'); await p.bild('3_korb', { fullPage: true });
    await p.click('text=Zur Kasse'); await p.waitForTimeout(400); await p.click('#adressform button[type=submit]'); await p.waitForTimeout(250); ok(n('leere Adresse wird gemeldet'), await p.locator('.fehler').count(), 5);
    for (const [k, v] of Object.entries({ name: 'Anna Beispiel', strasse: 'Musterweg 1', plz: '18055', ort: 'Rostock', email: 'anna@example.org' })) await p.fill(`#${k}`, v);
    ok(n('danach steht keine Meldung mehr da'), await p.locator('.fehler').count(), 0);
    await p.fill('#telefon', '0381 123'); await p.fill('#nachricht', 'Bitte bis Freitag'); await p.check('#andere'); for (const [k, v] of Object.entries({ r_name: 'Beispiel GmbH', r_strasse: 'Hafen 1', r_plz: '1010', r_ort: 'Wien', r_land: 'Österreich' })) await p.fill(`#${k}`, v);
    await p.bild('4_kasse', { fullPage: true }); await p.click('#adressform button[type=submit]'); await p.waitForTimeout(500); await p.bild('5_pruefen', { fullPage: true });
    const summe = (await p.textContent('#ueb-inhalt .gesamt td')).replace(/\u00a0/g, ' '); ok(n('Gesamtpreis: 16,90 + 12,90 + 2 × 14,90 + 9,90 + Versand 4,90'), summe, '74,40 €');
    await p.click('#bestellen'); await p.waitForTimeout(250); ok(n('ohne Häkchen keine Bestellung'), await p.locator('.fehler').count(), 2);
    for (const e of await p.locator('#haken-liste input[data-pflicht]').all()) await e.check();
    ok(n('mit Häkchen ist die Meldung weg'), await p.locator('.fehler, .haken.falsch').count(), 0);
    await p.click('#bestellen'); await p.waitForTimeout(600); ok(n('Bestätigung'), await p.textContent('#kassentitel'), 'Vielen Dank für Ihre Bestellung'); await p.bild('6_fertig', { fullPage: true });
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Bestellung als ZIP speichern')]), z = unzipSync(new Uint8Array(fs.readFileSync(await dl.path())));
    ok(n('Dateien im ZIP'), Object.keys(z), ['bestellung.json', 'eingangsbestaetigung.txt', 'arbeitszettel.txt']);
    const o = JSON.parse(strFromU8(z['bestellung.json'])), zettel = strFromU8(z['arbeitszettel.txt']), brief = strFromU8(z['eingangsbestaetigung.txt']);
    ok(n('Bestellung: Artikel und Preise'), o.posten.map((x) => [x.modell, x.menge, x.einzelpreis, x.nachKundenangaben]), [['M13', 1, 16.9, true], ['M18', 1, 12.9, true], ['U16', 2, 14.9, false], ['M08K', 1, 9.9, false]]);
    ok(n('Bestellung: Summe und Versand'), [o.gesamt, o.versand.preis], [74.4, 4.9]);
    ok(n('Arbeitszettel nennt Programm und Eingaben'), ['13_Tuerschild_Bullauge\\Türschild erstellen.exe', 'Schmidt-Rottluff', 'Haken wegnehmen', '18_Lesezeichen_Set\\Lesezeichen erstellen.exe', '"; $x `y`', '(leer lassen)'].filter((x) => !zettel.includes(x)), []);
    ok(n('Eingangsbestätigung: Preis, Widerruf, Adressen, Nachricht, was fehlt'), ['Gesamtpreis: 74,40 €', 'kein Widerrufsrecht', 'Lieferadresse: Anna Beispiel, Musterweg 1, 18055 Rostock', 'Rechnungsadresse: Beispiel GmbH, Hafen 1, 1010 Wien, Österreich', 'Ihre Nachricht: Bitte bis Freitag', 'Telefon: 0381 123', 'Lesezeichen mit Namen, Set mit 5 Stück', 'Nicht dabei: Schrauben oder Klebepads', o.nummer].filter((x) => !brief.includes(x)), []);
    ok(n('Speicher danach leer bis auf die Bestätigung'), await p.evaluate(() => [localStorage.getItem('shop.korb.v1'), Object.keys(sessionStorage)]), [null, ['shop.fertig.v1']]);
    await p.reload(); await p.waitForTimeout(400); ok(n('Neuladen behält die Bestellnummer'), (await p.textContent('#schritt-fertig')).includes(o.nummer)); await p.goBack(); await p.waitForTimeout(400); ok(n('über „Zurück“ steht die Bestätigung noch da'), (await p.textContent('#schritt-fertig')).includes(o.nummer)); await p.geh('produkt/leuchtturm-hafenlicht.html'); await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(200); await p.geh('kasse.html'); ok(n('mit dem nächsten Einkauf ist sie weg'), await p.evaluate(() => sessionStorage.getItem('shop.fertig.v1')), null);
    await p.fertig();
  }
}
