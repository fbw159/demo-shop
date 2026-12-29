// Vorschau mit Namen: am Rechner im großen Bild, am Handy über den Feldern; Texte, Schriftgrößen und QR-Inhalt
const F = {
  'tuerschild-bullauge': [{ name: 'Brandenburg', oben: 'Familie' }, ['Brandenburg', 'FAMILIE']], 'namensschild-tisch': [{ name: 'Jörg Müller', zeile: 'Werkstatt' }, ['WERKSTATT', 'Jörg Müller']], 'herzschale-initialen': [{ text: 'L & F' }, ['L & F']],
  'lesezeichen-set': [{ n0: 'Emma', n2: 'Charlotte', n4: 'Opa' }, ['EMMA', 'CHARLOTTE', 'OPA']], 'schreibtisch-organizer': [{ text: 'Mathilda' }, ['MATHILDA', 'MATHILDA']], spielkartenbox: [{ text: 'Opas Runde', zeile: 'Rostock 2027' }, ['Opas Runde', 'Rostock 2027']],
  'wlan-aufsteller': [{ ssid: 'Müllers Gäste;Netz', passwort: 'ge:hei"m\\123', titel: 'GÄSTE-WLAN' }, ['GÄSTE-WLAN', 'Scannen & verbinden']],
};
export default async function pruefe({ ok, seite }) {
  for (const [b, h] of [[1366, 700], [390, 844]]) {
    const p = await seite(b, h);
    for (const [s, [felder, soll]] of Object.entries(F)) {
      await p.geh(`produkt/${s}.html`, 350); for (const [k, v] of Object.entries(felder)) await p.fill(`[data-feld="${k}"]`, v); await p.waitForTimeout(350);
      const ist = await p.evaluate(() => { const v = document.querySelector('.live .vorschau'), r = v.getBoundingClientRect(), i = v.querySelector('img'); return { ort: v.closest('.galerie') ? 'im großen Bild' : 'über den Feldern', sichtbar: r.width > 150 && r.height > 60 && i.complete && i.naturalWidth > 0 && !v.closest('.aus'), texte: [...v.querySelectorAll('text')].map((t) => t.textContent) }; });
      ok(`${s} bei ${b} px`, ist, { ort: b > 959 ? 'im großen Bild' : 'über den Feldern', sichtbar: true, texte: s === 'namensschild-tisch' ? ['WERKSTATT', 'Jörg Müller', ...soll] : soll });
      await p.bild(s);
    }
    await p.fertig();
  }
  // Fenster schmaler ziehen: Die Vorschau zieht zu den Feldern um und zurück
  const p = await seite(1366, 700); await p.geh('produkt/herzschale-initialen.html', 400); await p.fill('[data-feld=text]', 'Ida'); const wo = () => p.evaluate(() => Boolean(document.querySelector('.live').closest('.galerie')));
  await p.setViewportSize({ width: 700, height: 900 }); await p.waitForTimeout(250); const schmal = await wo(); await p.setViewportSize({ width: 1366, height: 700 }); await p.waitForTimeout(250); ok('Vorschau zieht beim Verkleinern um', [schmal, await wo()], [false, true]);
  // Versalhöhen, wie sie m17_herzschale.py für dieselben Wörter ausrechnet: Die Vorschau darf die Schrift nicht größer zeigen, als sie gedruckt wird
  const druck = { 'A & M': 18.33, Jansen: 20, Hochzeit: 16.03, Familie: 18.82, Charlotte: 15.47, 'Für Dich': 15.59, Schmuck: 16.06, Willkommen: 11.98 };
  ok('Herzschale: Schrift so groß wie im Druckskript', await p.evaluate(async (w) => { await window.HS.vorschau.laden(); return Object.entries(w).filter(([t, c]) => Math.abs(window.HS.vorschau.modell.herzschale({ text: t }).zeilen[0].cap / c - 1) > 0.015).map((x) => x[0]); }, druck), []);
  await p.geh('produkt/wlan-aufsteller.html', 500);
  ok('Inhalt des QR-Codes mit Sonderzeichen', await p.evaluate(async () => { await window.HS.vorschau.laden(); return window.HS.vorschau.modell.wlan({ ssid: 'Müllers Gäste;Netz', passwort: 'ge:hei"m\\123' }).inhalt; }), 'WIFI:T:WPA;S:Müllers Gäste\\;Netz;P:ge\\:hei\\"m\\\\123;;');
  ok('Inhalt des QR-Codes ohne Passwort', await p.evaluate(() => window.HS.vorschau.modell.wlan({ ssid: 'Offen' }).inhalt), 'WIFI:T:nopass;S:Offen;;');
  await p.fertig();
}
