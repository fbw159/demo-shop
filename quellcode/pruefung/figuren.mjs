// Tabletop-Figuren und Zubehör: zwei Artikel, eine Gestaltungsseite. Preise je Größe, Trupp und Teil, Warenkorb, Widerrufsrecht mit und ohne eigenen Text,
// ändern, Wechsel zwischen beiden, Bestellung mit Druckauftrag und Projektdatei. In der Auftragsdatei stehen nur Farben, die auf Vorrat sind.
import { unzipSync, strFromU8 } from 'fflate';
import { SELBST, SHOP } from '../vorlage.mjs';
import { GESTALTEN } from '../daten/produkte.mjs';
import { projektdatei, bestellung } from './druckdateien.mjs';

// Standardpalette in PLA ohne Jadeweiß (Wissensspeicher 08): so heißen sie im Generator (figuren/src/core/params.js)
const VORRAT = ['schwarz', 'grau', 'weiss', 'beige', 'braun', 'terrakotta', 'rot', 'rotbasic', 'magenta', 'rosa', 'gelb', 'gruen', 'bambusgruen', 'dunkelgruen', 'tuerkis', 'eisblau', 'marineblau', 'kobaltblau', 'nachtblau'];

export default async function pruefe({ ok, seite }) {
  if (!SELBST.includes('FI')) {          // in shop.json unter zeige ausgeschaltet: nirgends mehr zu finden
    const p = await seite(), wo = []; for (const s of ['index.html', 'sortiment.html', 'fragen.html', 'versand-zahlung.html', 'datenschutz.html']) { await p.geh(s); if (/tabletop|figuren\.html/i.test(await p.content())) wo.push(s); }
    ok('ausgeschaltet: keine Erwähnung, keine Seiten', [wo, await p.evaluate(async () => (await Promise.all(['gestalten/figuren.html', 'tabletop-figuren.html', 'tabletop-zubehoer.html'].map((s) => fetch(s)))).map((r) => r.status))], [[], [404, 404, 404]]); await p.fertig(); return;
  }
  const F = GESTALTEN.FI, Z = GESTALTEN['FI-Z'], eur = (c) => `${(c / 100).toFixed(2).replace('.', ',')} €`;
  for (const [b, h] of [[1360, 850], [390, 844]]) {
    const p = await seite(b, h), n = (t) => `${t} (${b} px)`; p.setDefaultTimeout(120000);
    const S = (f, a) => p.evaluate(f, a), glatt = (t) => t.replace(/\u00a0/g, ' ');
    const bereit = async () => { await p.waitForTimeout(60); await p.waitForFunction(() => { const S = window.__kunde && window.__kunde.S; return S && !S.takt.rechnet && (S.params.bereich === 'zubehoer' ? S.zerg && S.zerg.art === S.params.zubehoer.id : S.erg); }); await p.waitForTimeout(80); };
    const betrag = async () => glatt((await p.textContent('#preis')).match(/[\d.,]+\s€/)[0]), quer = () => S(() => document.documentElement.scrollWidth <= window.innerWidth);
    const posten = () => S(() => window.HS.korb.liste().map((x) => { const i = window.HS.info(x); return [x.id, i.titel, i.cent, i.versand, i.dabei, i.persoenlich]; }));
    const weiter = async () => { await p.click('#btn-weiter'); await p.waitForFunction(() => document.body.classList.contains('phase-pruefen')); await p.waitForTimeout(1300); };
    const legen = async () => { await p.click('#btn-weiter'); await p.waitForSelector('#fertig[open]'); await p.waitForTimeout(300); };

    // ---------------------------------------------------------------- Figuren
    await p.geh('tabletop-figuren.html'); await p.bild('0_seite'); ok(n('Seite der Figuren: nichts läuft über den Rand'), [await quer(), await S(() => { const t = document.querySelector('.beispiele.groessen'), r = t.getBoundingClientRect(); return r.right <= window.innerWidth && t.querySelectorAll('tbody td').length; })], [true, 9]);
    ok(n('Rechenbeispiel stimmt'), (await p.textContent('.dazu')).includes(eur(F.groessen[0][2] + F.weitere[0] + 4 * F.gleiche[0]).replace(' ', '\u00a0')));
    ok(n('Widerruf: nur mit eigenem Text ausgeschlossen, Sicherheitshinweis'), [/Ohne eigenen Text können Sie den Kauf innerhalb von 14 Tagen widerrufen/.test(glatt(await p.textContent('.kaufen'))), /Kein Spielzeug\. Von Kindern unter 3 Jahren fernhalten\./.test(await p.textContent('.sicherheit'))], [true, true]);
    await p.click('text=Figur jetzt gestalten'); await bereit(); await p.bild('1_gestalten');
    ok(n('Farben: genau unser Vorrat'), await S(() => { document.querySelector('#faecher .fach').click(); const l = [...document.querySelectorAll('#palette button')].map((x) => x.dataset.id); document.querySelector('#faecher .fach').click(); return l.sort().join(); }), [...VORRAT].sort().join());
    const liste = []; for (const g of ['S', 'M', 'L']) { await p.click(`#groessen .opt[data-v="${g}"]`); await bereit(); liste.push(await betrag()); } ok(n('Preise je Größe'), liste, F.groessen.map((x) => eur(x[2])));
    await p.click('#groessen .opt[data-v="S"]'); await p.click('#vorlagen .opt[data-v="ork"]'); await bereit();
    await p.click('#btn-neu'); await bereit(); await p.click('#vorlagen .opt[data-v="goblin"]'); await bereit(); for (let i = 0; i < 4; i++) await p.click('#liste .mann:nth-child(2) [data-d="1"]'); await bereit();
    const trupp = F.groessen[0][2] + F.weitere[0] + 4 * F.gleiche[0]; ok(n('Ork und fünf Goblins: Preis und Satz dazu'), [await betrag(), glatt(await p.textContent('#alle-info'))], [eur(trupp), `Jede weitere gleiche Figur kostet ${eur(F.gleiche[0])}, jede andere ${eur(F.weitere[0])}.`]);
    ok(n('Gestaltungsseite: nichts läuft über den Rand'), await quer());
    await weiter(); await p.bild('2_ansehen'); await projektdatei(p, ok, n, /^Figuren_6_Stueck\.3mf$/); await legen(); await p.bild('3_fertig');
    ok(n('Bestätigung nennt Figuren und Preis'), [/FigurenOrk-Krieger, 5 × Goblin/.test(await p.textContent('#fertig')), glatt(await p.textContent('#fertig')).includes(eur(trupp))], [true, true]);
    ok(n('Warenkorb: Katalogware, Päckchen S'), await posten(), [['FI', F.titel, trupp, 'S', '6 Figuren mit je einer Base', false]]);
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(600); await p.bild('4_korb'); ok(n('Warenkorb: mit Vorschaubild, Widerrufsrecht bleibt, Lieferzeit wie Katalogware'), [await p.locator('#posten img[src^="data:"]').count(), await p.locator('.ohne-widerruf').count(), (await p.textContent('#summe')).includes(SHOP.lieferzeit.katalog.replace(/ /g, '\u00a0')) || glatt(await p.textContent('#summe')).includes(SHOP.lieferzeit.katalog)], [1, 0, true]);
    // Ändern: alles noch da; ein Name macht eine Einzelanfertigung daraus
    await p.click('text=Ändern'); await bereit(); ok(n('Ändern: Trupp, Größe und Preis wieder da'), [await S(() => window.__kunde.S.params.figuren.map((q) => `${q.anzahl} ${q.name}`).join()), await betrag()], ['1 Ork-Krieger,5 Goblin', eur(trupp)]);
    await p.click('#liste .mann:nth-child(1)'); await bereit(); await p.fill('#t-name', 'Go\u200brak'); await p.waitForTimeout(500); await bereit(); await weiter(); await legen();
    ok(n('Änderung ersetzt das Stück, mit Namen kein Widerrufsrecht'), [await p.textContent('#fertig h2'), await posten(), await S(() => window.__kunde.S.params.figuren[0].base.text)], ['Änderung übernommen', [['FI', F.titel, trupp, 'S', '6 Figuren mit je einer Base', true]], 'Gorak']);

    // ---------------------------------------------------------------- Zubehör
    await p.geh('tabletop-zubehoer.html'); await p.bild('5_zubehoer'); ok(n('Seite des Zubehörs: 16 Teile mit Preis, nichts läuft über den Rand'), [await p.locator('.groessen tbody tr').count(), await quer()], [16, true]);
    await p.click('.groessen a:text-is("Würfelkerker")'); await bereit(); ok(n('Name in der Liste führt zum Teil, „Größen und Preise“ zurück'), [await S(() => [window.__kunde.S.params.zubehoer.id, location.search]), await p.getAttribute('.kopf nav a', 'href'), await betrag()], [['kerker', ''], '../tabletop-zubehoer.html', eur(1490)]);
    const preise = []; for (const [, , c, t] of Z.groessen) { await p.click(`#zb-liste [data-v="${t.id}"]`); await p.waitForTimeout(40); preise.push([await betrag() === eur(c), glatt(await p.textContent(`#zb-liste [data-v="${t.id}"] small`)) === eur(c)]); } ok(n('Preis jedes Teils an der Kachel und unten'), preise.flat().every(Boolean) && preise.length === 16);
    await p.click('#zb-liste [data-v="kerker"]'); await bereit(); await weiter(); await legen(); ok(n('Kerker mit unserem Schild ist Katalogware'), (await posten())[1], ['FI-Z', 'Würfelkerker', 1490, 'M', 'Würfelkerker', false]);
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(500); await p.locator('#posten li:nth-child(2) >> text=Ändern').click(); await bereit(); await p.fill('#zb-text', 'EINZELHAFT'); await p.waitForTimeout(500); await bereit(); await weiter(); await p.bild('6_kerker'); await legen();
    ok(n('mit eigenem Schild ohne Widerrufsrecht'), (await posten())[1], ['FI-Z', 'Würfelkerker', 1490, 'M', 'Würfelkerker', true]);
    // Aus dem Zubehör wird beim Ändern eine Figur: anderer Artikel, dasselbe Stück
    await p.click('text=Zum Warenkorb'); await p.waitForTimeout(500); await p.locator('#posten li:nth-child(2) >> text=Ändern').click(); await bereit(); await p.click('#bereich [data-v="figuren"]'); await bereit(); await p.click('#zurueck-oben').catch(() => {});
    ok(n('Wechsel zu den Figuren: Preis und Verweis'), [await p.getAttribute('.kopf nav a', 'href'), (await betrag()) !== eur(1490)], ['../tabletop-figuren.html', true]);
    await S(() => window.HS.korb.weg(window.HS.korb.liste()[1].k));

    // ---------------------------------------------------------------- Bestellen: Auftrag und Projektdatei liegen bei, Farben stimmen
    if (b < 600) { await p.fertig(); continue; }
    const auftrag = await S(async () => { const x = window.HS.korb.liste()[0].s, d = await window.HS.dateien.holen(x.datei); return [...new Uint8Array(await d.arrayBuffer())]; }), z = unzipSync(new Uint8Array(auftrag)), j = JSON.parse(strFromU8(z['auftrag.json']));
    ok(n('Auftragsdatei für den Generator: Name des Shops, nur Farben auf Vorrat'), [j.app, j.params.hersteller, j.params.figuren.every((q) => q.farben.fil.every((x) => VORRAT.includes(x))), j.auftrag.nummer.startsWith('FI-'), Object.keys(z).sort().join()], ['Figurengenerator', SHOP.name, true, true, 'LIESMICH.txt,auftrag.json,vorschau.png']);
    await bestellung(p, ok, n, /^Druckdateien\/Artikel_1_FI-\d{6}-[A-Z2-9]{4}_Figuren_6_Stueck\.3mf$/); await p.bild('7_bestellt');
    // Vorwahl je nach Seite, auch wenn sich der Browser das andere gemerkt hat
    await p.geh('tabletop-zubehoer.html'); await p.click('text=Zubehör jetzt gestalten'); await bereit(); const a = await S(() => window.__kunde.S.params.bereich); await p.geh('tabletop-figuren.html'); await p.click('text=Figur jetzt gestalten'); await bereit(); ok(n('Vorwahl Zubehör und Figuren'), [a, await S(() => window.__kunde.S.params.bereich)], ['zubehoer', 'figuren']);
    await p.fertig();
  }
}
