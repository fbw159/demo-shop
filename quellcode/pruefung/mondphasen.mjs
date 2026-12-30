// Mondphasen in zwei Farben (U03, U03S): Farbwahl, Bild, Nummer, Warenkorb, Ändern
export default async function pruefe({ ok, seite }) {
  const T = 'produkt/untersetzer-mondphasen.html', glatt = (t) => t.replace(/\u00a0/g, ' ');
  const p = await seite(1366, 900); await p.geh('sortiment.html', 500);
  ok('gleicher Preis, also kein „ab“', glatt(await p.textContent('.ware:has(a[href*="mondphasen"]) .preis')), '22,90 €');
  const stand = async () => [await p.textContent('[data-variante]'), await p.textContent('[data-nummer]'), glatt(await p.textContent('[data-preis]')), await p.evaluate(() => document.querySelector('.galerie-bild .tafel-bild:not(.aus)').dataset.datei)];
  await p.geh(T, 700); ok('beginnt in Dunkelblau', await stand(), ['Dunkelblau', 'U03', '22,90 €', 'u03_1']);
  await p.click('input[value=U03S]', { force: true }); await p.waitForTimeout(400); ok('Schwarz: Bild, Name und Nummer wechseln mit', await stand(), ['Schwarz', 'U03S', '22,90 €', 'u03_3']); await p.bild('schwarz');
  await p.click('#kaufform button[type=submit]'); await p.waitForTimeout(500);
  ok('im Warenkorb steht die Farbe', await p.$$eval('dialog dl div', (l) => l.map((x) => `${x.firstChild.textContent}: ${x.lastChild.textContent}`.replace(/\u00a0/g, ' '))), ['Farbe: Schwarz']);
  await p.geh('warenkorb.html', 900); ok('Warenkorb zeigt das schwarze Set', await p.$$eval('#posten img', (l) => l.map((x) => /u03_3/.test(x.currentSrc || x.src))), [true]);
  await p.locator('#posten > li').first().locator('text=Ändern').click(); await p.waitForTimeout(700); ok('Ändern beginnt mit Schwarz', await stand(), ['Schwarz', 'U03S', '22,90 €', 'u03_3']);
  await p.geh(`${T}?v=U03S`, 600); ok('Link direkt auf Schwarz', (await stand())[1], 'U03S');
  await p.fertig();
  const h = await seite(390, 844); await h.geh(T, 600); await h.locator('input[value=U03S]').click({ force: true }); await h.waitForTimeout(300);
  ok('Handy: Farbfelder groß genug, nichts ragt heraus', await h.evaluate(() => [[...document.querySelectorAll('input[name=variante]')].every((e) => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44; }), document.documentElement.scrollWidth <= innerWidth]), [true, true]); await h.bild('handy');
  await h.fertig();
}
