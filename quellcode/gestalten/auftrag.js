// Ersetzt auf den Gestaltungsseiten des Shops den letzten Schritt aus kunde/auftrag.js: Der Auftrag wird nicht heruntergeladen,
// sondern in den Warenkorb gelegt. Die Auftragsdatei bleibt dieselbe (im Generator 3D-Shop mit „Auftrag öffnen“ laden).
export * from 'generator-auftrag';
import { orderInfo as infoAlt, esc } from 'generator-auftrag';
import { zipSync, strToU8 } from 'fflate';

const H = window.HS, ID = document.body.dataset.artikel;
export const SHOP = H.S.name;
let paket = null, projekt = null, pos = new URLSearchParams(location.search).get('pos') || '';

export function orderInfo(nummer, produkt, kommentar, rows) {
  const i = infoAlt(nummer, produkt, kommentar, rows);
  return { ...i, quelle: i.quelle.replace(' (Testbetrieb)', ', Shop') };
}

/** Auftragsdatei ohne 3MF: Die Druckdatei entsteht bei uns im Generator aus denselben Daten. In der Demo rechnet sie die Seite gleich mit aus, sie liegt dann daneben (showDone). */
export function packOrder(info, { mf, mfName, json, png, credits, hinweise }) {
  projekt = mf && H.druck ? { name: mfName, blob: new Blob([mf], { type: 'model/3mf' }) } : null;
  const z = [`Auftrag ${info.nummer}: ${info.produkt}`, `Aus dem Shop ${SHOP}, ${new Date(info.eingang).toLocaleString('de-DE')}`, '', ...info.zusammenfassung.map(([k, v]) => `${k}: ${v}`), '', `Wunsch: ${info.kommentar || 'keiner'}`, '',
    'Zum Drucken diese ZIP-Datei im Generator 3D-Shop mit „Auftrag öffnen“ laden, dort ansehen und die Projektdatei speichern.',
    ...(hinweise && hinweise.length ? ['', 'Vor dem Druck beachten:', ...hinweise.map((h) => `- ${h}`)] : []),
    ...(credits && credits.length ? ['', 'Quellen (gehören auf den Beileger):', ...credits.map((c) => `- ${c}`)] : [])].join('\r\n');
  const teile = { 'auftrag.json': strToU8(json), 'LIESMICH.txt': strToU8(z) };
  if (png) teile['vorschau.png'] = [png, { level: 0 }];
  paket = zipSync(teile, { level: 6 });
  return { bytes: paket, name: `Auftrag_${info.nummer}.zip` };
}
export function download() { /* nichts herunterladen, die Datei kommt mit der Bestellung */ }

/** Vorschaubild klein genug für den Speicher des Browsers, dazu die Farben seines linken Randes als Hintergrund. */
async function klein(png) {
  const b = await createImageBitmap(new Blob([png], { type: 'image/png' })), c = document.createElement('canvas');
  c.width = 560; c.height = Math.round((560 * b.height) / b.width);
  const g = c.getContext('2d'); g.drawImage(b, 0, 0, c.width, c.height);
  const rand = [0, 0.25, 0.5, 0.75, 1].map((y) => { const f = g.getImageData(1, Math.min(c.height - 1, Math.round(y * c.height)), 1, 1).data; return `rgb(${f[0]},${f[1]},${f[2]})`; });
  const w = c.toDataURL('image/webp', 0.82);
  return { bild: w.startsWith('data:image/webp') ? w : c.toDataURL('image/jpeg', 0.84), rand: `linear-gradient(${rand.join(',')})` };
}

/** Reliefkarte: was dabei ist und woraus es besteht, aus der Zusammenfassung des Generators und den Einstellungen p. */
function relief(zeilen, p) {
  const wert = (k) => (zeilen.find((z) => z[0] === k) || ['', ''])[1], n = H.karten(), rot = /Rot \(Strecke/.test(wert('Farben')), frei = !p.frame.enabled, klammern = n > 1 && p.fields.clips !== false;
  // Mit Meeresboden in zwei Blautönen kommt Eisblau dazu, und ohne Rahmen ist dann nichts mehr weiß (Zeile „Farben“ aus dem Generator)
  const farben = ['Weiß', 'Marineblau', 'Eisblau', 'Grün', 'Grau'].filter((f) => wert('Farben').includes(`${f} (`)).join(', ').replace(/, (?=[^,]*$)/, ' und ');
  const dabei = [n > 1 ? `${n} Karten` : 'Karte', p.frame.enabled && p.mount.feet && 'zwei Standfüße', klammern && 'Klammern', frei && 'Aufhänger'].filter(Boolean).join(', ');
  return { dabei, material: `PLA Matte in ${farben}${rot ? ', Strecke aus PLA Basic in Rot' : ''}${frei ? `, ${klammern ? 'Klammern und Aufhänger' : 'Aufhänger'} aus PLA Basic in Jadeweiß` : ''}` };
}

/** Figuren und Zubehör: was dabei ist, woraus es besteht, Zahl der Figuren oder Kennung des Teils, und ob eigener Text darauf steht (dann ohne Widerrufsrecht). */
function tabletop(art, S) {
  const material = window.__kunde.material();
  if (art === 'FI-Z') { const Z = H.K['FI-Z'].groessen[H.stufe()]; return { teil: Z.id, text: window.__kunde.eigenerText(), dabei: Z.name, material }; }
  const n = S.params.figuren.reduce((s, q) => s + q.anzahl, 0);
  return { trupp: H.trupp(), text: window.__kunde.eigenerText(), dabei: n > 1 ? `${n} Figuren mit je einer Base` : 'Figur, Base', material };
}

export async function showDone(info, png, zipName, onAgain, groesse) {
  const g = H.artikel() === 'FI-Z' ? H.stufe() : Math.max(0, ['S', 'M', 'L'].indexOf(groesse)), datei = `auftrag:${info.nummer}`;
  const OHNE = 'Ihr Browser speichert hier nichts, vielleicht ist es ein privates Fenster oder der Speicher ist voll';
  if (!(await H.dateien.legen(datei, new Blob([paket], { type: 'application/zip' })))) throw new Error(OHNE);
  // Stand dieser Seite, nicht der gemeinsame Speicher: In einem zweiten Tab kann inzwischen ein anderes Stück in Arbeit sein
  const { S } = window.__kunde, art = H.artikel(), stand = JSON.stringify(ID === 'LI' ? { shape: S.p.shape, contour: S.p.contour, holder: S.p.holder, holderColor: S.p.holderColor, lights: S.p.lights, size: S.size } : { params: S.params, size: S.size, wide: S.wide, aktiv: S.aktiv });
  const foto = ID === 'LI' ? { ratio: S.ratio, px: [S.srcW, S.srcH] } : {};
  const zeilen = info.zusammenfassung.filter(([k]) => k !== 'Produkt' && k !== 'Rechte am Foto');
  if (info.kommentar) zeilen.push(['Ihr Wunsch', info.kommentar]);
  // Was dabei ist, hängt an der gewählten Halterung; die Übersicht an der Kasse zeigt es genau
  const halter = (zeilen.find(([k]) => k === 'Halterung') || ['', ''])[1], hf = /^(.+?) in ([^,]+)/.exec(halter), hk = /^mit (Ständer|Standfüßen)/.exec(halter);
  // Die weiße Karte braucht Schwarz nur für die Schrift und Rot nur für die Markierung (Zeile „Farben“ aus dem Generator)
  const wahl = H.wahl(), farben = (zeilen.find(([k]) => k === 'Farben') || ['', ''])[1];
  const filament = !wahl.includes('weiss') ? 'Weiß, Marineblau, Grün und Schwarz' : ['Weiß', /Schrift/.test(farben) && 'Schwarz', /Markierung/.test(farben) && 'Rot'].filter(Boolean).join(', ').replace(/, (?=[^,]*$)/, ' und ');
  const teile = art === 'TO' ? relief(zeilen, S.params) : ID === 'FI' ? tabletop(art, S) : ID === 'LI' ? { dabei: `${art === 'LI-L' ? 'Bildzylinder' : 'Bildplatte'}${hf ? `, ${hf[1]}${art === 'LI-L' ? ', weißer Deckel' : ''}` : ''}`, material: `PLA Basic in Jadeweiß${hf ? `, ${hf[1]} aus PLA Matte in ${hf[2]}` : ''}` } : { dabei: hk ? `Karte, ${hk[1].replace('füßen', 'füße')}` : 'Karte', material: `PLA Matte in ${filament}${hk ? `, ${hk[1].replace('füßen', 'füße')} in ${/schwarz/.test(halter) ? 'Schwarz' : 'Weiß'}` : ''}` };
  // Zeigt der Browser kein 3D, gibt es kein Vorschaubild. Im Warenkorb steht dann das Bild des Artikels (js/app.js)
  const { bild, rand } = png ? await klein(png) : {}, s = { g, wahl, karten: H.karten(), ...teile, ...foto, auftrag: info.nummer, datei, druck: Boolean(projekt), zeilen, bild, stand, wunsch: info.kommentar || '' };
  if (projekt) await H.dateien.legen(`druck:${info.nummer}`, [projekt]);
  const da = H.korb.finde(pos), alt = H.vonHier(da) ? da : null;
  let p;
  if (alt) { if (alt.s && alt.s.datei) for (const d of [alt.s.datei, `druck:${alt.s.auftrag}`]) H.dateien.weg(d); p = H.korb.aendern(alt.k, { id: art, s }); } else p = H.korb.dazu({ id: art, s });
  if (!H.korb.haelt) { H.korb.weg(p.k); throw new Error(OHNE); }
  // „Weiter gestalten“ und noch einmal in den Korb legen soll ein zweites Stück ergeben, keine Änderung
  pos = ''; document.body.dataset.posFertig = '1';          // seite.js nimmt ?pos= auch aus dem Verlaufseintrag davor
  history.replaceState(history.state, '', location.pathname);
  const w = document.querySelector('#wunsch'); w.value = ''; w.dispatchEvent(new Event('input'));          // der Wunsch gehört zu diesem Stück
  const i = H.info(p), dlg = document.querySelector('#fertig');
  dlg.innerHTML = `<div class="inhalt"><h2 tabindex="-1" autofocus>${alt ? 'Änderung übernommen' : 'Im Warenkorb'}</h2></div>${s.bild ? `<div class="bild" style="background:${rand}"><img src="${s.bild}" alt="Vorschau"></div>` : ''}<div class="inhalt">
    <dl>${H.mitFehlt(zeilen, i).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}<dt>Preis</dt><dd><b>${H.euro(i.cent)}</b> zuzüglich Versand</dd></dl>
    <div class="knoepfe"><a class="btn primary" href="../warenkorb.html">Zum Warenkorb</a><button type="button" class="btn" id="fertig-ok">Weiter gestalten</button></div></div>`;
  dlg.querySelector('#fertig-ok').addEventListener('click', () => dlg.close());
  if (H.druck && projekt) dlg.querySelector('.knoepfe').append(H.druck.zu(p, { hinweis: '' }));
  dlg.addEventListener('close', () => { if (onAgain) onAgain(); }, { once: true });
  dlg.showModal();
}
