/* Kasse: Adresse und Zahlung, Übersicht mit Bestellknopf, Bestätigung. Reihenfolge und Wortlaut nach § 312j BGB, siehe
   A_Allgemein/Rechtliches/1_Shop/06_Texte_fuer_Produktseite_und_Kasse. */
import { summenTabelle } from './korb-summe.js';
import { auftrag as trikotAuftrag } from './trikot-text.js';
import { auftrag as plattenAuftrag } from './platten-text.js';
import { auftrag as auswahlAuftrag } from './auswahl-text.js';

const { $, $$, h, W, S, K, euro, korb, info, summe, tab, postenBild, angabenListe, titelZeile, mitFehlt, dateien, druck, zip, herunterladen, nummer, pruefen, mailOk, fuelle } = window.HS;
const MERK = 'shop.kasse.v1', FERTIG = 'shop.fertig.v1', schritte = ['adresse', 'pruefen', 'fertig'];
const LESEN = ['name', 'zusatz', 'strasse', 'plz', 'ort', 'email', 'telefon', 'r_name', 'r_strasse', 'r_plz', 'r_ort', 'r_land'];
const form = $('#adressform');
let bestellt = null;

// ------------------------------------------------------------------ Adresse
const daten = () => { const o = {}; for (const id of LESEN) o[id] = $(`#${id}`).value.trim(); o.lieferart = $('input[name=lieferart]:checked').value; o.andere = $('#andere').checked; o.nachricht = $('#nachricht').value.trim(); o.zahlung = $('input[name=zahlung]:checked').value; return o; };
const merken = () => tab.schreiben(MERK, daten());
{
  const m = tab.lesen(MERK);
  if (m) { for (const id of LESEN) if (m[id]) $(`#${id}`).value = m[id]; $('#andere').checked = Boolean(m.andere); $('#nachricht').value = m.nachricht || ''; const r = $(`input[name=lieferart][value="${m.lieferart}"]`); if (r) r.checked = true; }
}
const abholen = () => daten().lieferart === 'abholung';
const gueltig = (d) => Boolean(d.name && /\d/.test(d.strasse) && /^\d{5}$/.test(d.plz) && d.ort && mailOk(d.email)) && (!d.andere || d.lieferart === 'abholung' || Boolean(d.r_name && d.r_strasse && d.r_plz && d.r_ort && d.r_land));
function zeigeAdresse() {
  const s = summe(korb.liste(), abholen());
  $('[data-versandtext]').textContent = `${summe().versandName}, ${euro(summe().versand)}`;
  $('#rechnung').hidden = !$('#andere').checked || abholen();
  $('#andere').closest('.haken').hidden = abholen();
  $('#abhol-text').hidden = !abholen();
  $('#adresse-t').textContent = abholen() ? 'Ihre Rechnungsadresse' : 'Ihre Lieferadresse';
  fuelle($('[data-summe]'), 
    h('ul', { style: 'list-style:none;padding:0;margin:0 0 12px' }, korb.liste().map((p) => { const i = info(p); return h('li', { style: 'display:flex;justify-content:space-between;gap:14px;padding:5px 0' }, h('span', null, `${p.n > 1 ? `${p.n} × ` : ''}${i.ganz}`), h('span.posten-preis', { style: 'font-weight:400' }, euro(i.cent * p.n))); })),
    summenTabelle(s, abholen()));
}
form.addEventListener('input', merken);
form.addEventListener('change', () => { merken(); zeigeAdresse(); });
function regeln() {
  const d = daten(), f = (id) => $(`#${id}`), voll = (id, t) => [f(id), d[id] ? null : t];
  const r = [voll('name', 'Bitte tragen Sie Ihren Namen ein.'), voll('strasse', 'Bitte tragen Sie Straße und Hausnummer ein.'), [f('plz'), /^\d{5}$/.test(d.plz) ? null : 'Die Postleitzahl hat fünf Ziffern.'], voll('ort', 'Bitte tragen Sie den Ort ein.'), [f('email'), mailOk(d.email) ? null : 'Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@beispiel.de.']];
  if (d.andere && !abholen()) r.push(voll('r_name', 'Bitte tragen Sie Name oder Firma ein.'), voll('r_strasse', 'Bitte tragen Sie Straße und Hausnummer ein.'), voll('r_plz', 'Bitte tragen Sie die Postleitzahl ein.'), voll('r_ort', 'Bitte tragen Sie den Ort ein.'), voll('r_land', 'Bitte tragen Sie das Land ein.'));
  for (const id of ['strasse']) if (d[id] && !/\d/.test(d[id])) r.find((x) => x[0] === f(id))[1] = 'Hier fehlt die Hausnummer.';
  return r;
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!pruefen(regeln)) return;
  merken();
  gehe('pruefen');
});

// ------------------------------------------------------------------ Übersicht
const anschrift = (d) => [d.name, d.zusatz, d.strasse, `${d.plz} ${d.ort}`].filter(Boolean);
const rechnung = (d) => (d.andere && d.lieferart !== 'abholung' ? [d.r_name, d.r_strasse, `${d.r_plz} ${d.r_ort}`, d.r_land === 'Deutschland' ? '' : d.r_land].filter(Boolean) : null);
const zeilen = (l) => l.flatMap((x, i) => (i ? [h('br'), x] : [x]));
/** Einschränkungen, die zu den Artikeln im Korb gehören, jede genau einmal. */
function hakenTexte() {
  const m = new Map();
  for (const p of korb.liste()) for (const x of K[p.id].haken || []) if (!m.has(x)) m.set(x, S.haken[x]);
  return [...m];
}
let gezeigt = '';
const stand = () => JSON.stringify([korb.liste().map(({ k, id, v, n, f, s }) => [k, id, v, n, f, s && s.auftrag]), daten()]);
function zeigePruefen() {
  gezeigt = stand();
  const d = daten(), l = korb.liste(), s = summe(l, abholen());
  const kasten = $('#haken-liste'), dhl = !abholen() && s.klasse !== 'W';
  const an = new Set($$('input:checked', kasten).map((e) => e.name));
  fuelle(kasten, 
    ...hakenTexte().map(([k, t]) => h('label.haken', null, h('input', { type: 'checkbox', name: `h_${k}`, 'data-pflicht': true, checked: an.has(`h_${k}`) }), h('span', null, t))),
    ...(dhl ? [h('label.haken', null, h('input', { type: 'checkbox', name: 'dhl', checked: an.has('dhl') }), h('span', null, h('span.leise', null, 'Freiwillig: '), S.dhlText.split(/(E-Mail(?:-Adresse)?)/).map((x, i) => (i % 2 ? h('span.nu', null, x) : x))))] : []));
  kasten.hidden = !kasten.children.length;
  fuelle($('#ueb-inhalt'), 
    h('ul.posten', null, l.map((p) => {
      const i = info(p);
      return h('li', null, postenBild(p), h('div', null,
        h('h3', null, titelZeile(i)),
        angabenListe(mitFehlt([...i.zeilen, ['Modell', i.nummer], ['Maße', i.masse], ['Material', i.material], ['Dabei', i.dabei]].filter((x) => x[1]), i)),
        i.persoenlich ? h('p.ohne-widerruf', null, h('strong', null, 'Kein Widerrufsrecht, weil nach Ihren Angaben gefertigt')) : null,
        h('div.posten-ende', null, h('span', null, p.n > 1 ? `${p.n} Stück zu je ${euro(i.cent)}` : '1 Stück', '\u2002', h('a.textknopf', { href: i.aenderbar ? i.link : `${W}warenkorb.html`, 'aria-label': `${i.ganz} ändern` }, 'Ändern')), h('span.posten-preis', null, euro(i.cent * p.n)))));
    })),
    h('div.anschrift', null,
      h('div', null, h('h3', null, abholen() ? 'Abholung' : 'Lieferadresse'), h('p', null, ...(abholen() ? ['In Rostock, Ort und Uhrzeit nach Absprache'] : zeilen(anschrift(d)))), abholen() ? [h('h3', { style: 'margin-top:14px' }, 'Rechnungsadresse'), h('p', null, ...zeilen(anschrift(d)))] : null, h('p', { style: 'margin-top:6px' }, d.email, d.telefon ? [h('br'), d.telefon] : null), h('a.textknopf', { href: '#adresse' }, 'Ändern')),
      h('div', null, h('h3', null, 'Zahlung'), h('p', null, d.zahlung), rechnung(d) ? [h('h3', { style: 'margin-top:14px' }, 'Rechnungsadresse'), h('p', null, ...zeilen(rechnung(d)))] : null, h('h3', { style: 'margin-top:14px' }, 'Lieferzeit'), h('p', null, `${s.zeit}, gerechnet ab dem Tag nach unserer Auftragsbestätigung`), d.nachricht ? [h('h3', { style: 'margin-top:14px' }, 'Ihre Nachricht'), h('p', { style: 'white-space:pre-line' }, d.nachricht)] : null)),
    h('div.summe', null, summenTabelle(s, abholen())));
}

// ------------------------------------------------------------------ Bestellen
/** Womit die Druckdatei für ein Stück mit Namen entsteht: das Windows-Programm im Modellordner und was dort einzutragen ist (README, „Neuer Auftrag“). */
const PROGRAMME = {
  wlan: ['10_WLAN_QR_Aufsteller', 'WLAN-Aufsteller', (f) => ({ 'Netzname (SSID)': f.ssid, 'WLAN-Passwort': f.passwort, Titel: f.titel })],
  organizer: ['11_Schreibtisch_Organizer_Welle', 'Organizer', (f) => ({ Name: f.text })],
  namensschild: ['12_Tisch_Namensschild', 'Namensschild', (f) => ({ Name: f.name, 'Zweite Zeile': f.zeile })],
  tuerschild: ['13_Tuerschild_Bullauge', 'Türschild', (f) => ({ 'Name oder Hausnummer': f.name, 'Kleine Zeile darüber': f.oben, Schraublöcher: f.loecher === 'ohne' ? 'Haken wegnehmen' : 'Haken gesetzt lassen' })],
  herzschale: ['17_Herzschale_Initialen', 'Herzschale', (f) => ({ 'Initialen oder Name': f.text })],
  lesezeichen: ['18_Lesezeichen_Set', 'Lesezeichen', (f) => ({ Anker: f.n0, Segelboot: f.n1, Kompass: f.n2, Steuerrad: f.n3, Welle: f.n4, Schrift: gewaehlt('M18', 'schrift', f) })],
  kartenbox: ['21_Spielkartenbox_Skat', 'Spielkartenbox', (f, v) => ({ Name: f.text || 'SKAT', 'Zweite Zeile': f.zeile, 'Kleine Box für ein Deck': v === 'M21E' ? 'Haken setzen' : 'kein Haken' })],
  disketten: ['Untersetzer\\17_Disketten_Wunschtext', 'Disketten', (f) => Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((i) => [[`Diskette ${i}`, f[`o${i}`]], [`Diskette ${i}, darunter`, f[`u${i}`]]]))],
  schraubdose: ['24_Schraubdose_Wunschdeckel', 'Schraubdose', (f, v) => ({ Größe: { M24K: 'klein, Ø 58 mm', M24M: 'mittel, Ø 78 mm', M24G: 'groß, Ø 98 mm' }[v], 'Motiv auf dem Deckel': f.motiv === 'text' ? 'nur Text' : f.motiv, 'Text oben': f.oben, 'Text unten': f.unten,
    ...(f.motiv === 'text' ? { Schrift: f.schrift === 'schreib' ? 'Schreibschrift' : 'Blockschrift' } : {}), 'Farbe der Dose': f.dose, 'Farbe des Deckels': f.deckel || 'wie die Dose', 'Farbe des Motivs': f.motivfarbe, ...(f.motiv === 'text' ? {} : { Akzentfarbe: f.akzent }) })],
};
/** So, wie die Wahl im Shop heißt: „Schreibschrift“ statt „schreib“. */
const gewaehlt = (id, feld, f) => { const { wahl } = K[id].felder.find((x) => x.id === feld); return (wahl.find((w) => w[0] === f[feld]) || wahl[0])[1]; };
/** Trikots, Schallplatten und selbst zusammengestellte Sets gehen mit einem Auftragstext an die Skripte des Generators: Die Datei liegt der Bestellung bei. */
const QUELLCODE = 'F_Modelle zur Prüfung\\Untersetzer\\Quellcode', AUFTRAEGE = { trikots: ['trikots.py', 'Trikots', trikotAuftrag], schallplatten: ['platten.py', 'Platten', plattenAuftrag], auswahl: ['auswahl.py', 'Auswahl', auswahlAuftrag] };
function werkstatt(p, nr, kunde, n) {
  const a = AUFTRAEGE[K[p.id].vorschau];
  if (a) return { programm: `${QUELLCODE}\\${a[0]}`, skript: a[0], datei: `${nr}_Artikel_${n}_${a[1]}.txt`, auftrag: a[2](p.f || {}, p.v, `${nr}, Artikel ${n}, ${p.n} Stück`, K[p.id].motive) };
  const [ordner, name, felder] = PROGRAMME[K[p.id].vorschau];
  const e = { Auftragsnummer: nr, Nachname: kunde.split(/\s+/).pop(), ...felder(p.f || {}, p.v) };
  return { programm: `B_Modelle\\${ordner}\\${name} erstellen.exe`, eintragen: Object.fromEntries(Object.entries(e).map(([k, x]) => [k, x || ''])) };
}
/** Wo die fertige Projektdatei eines festen Artikels liegt (daten/ablage.mjs). */
const ablage = (i) => (i.a.ablage || {})[i.nummer];
/** Arbeitszettel: wo die Druckdatei liegt, für jedes Stück mit Namen und jede Schraubdose mit eigenem Deckel dazu das Programm und die Eingaben. */
const arbeitszettel = (b) => `Arbeitszettel für ${b.nummer}
Schreibweise vor dem Druck mit diesem Zettel vergleichen, Buchstabe für Buchstabe.
${b.posten.some((p) => p.druckdateien) ? 'Was im Ordner „Druckdateien“ liegt, ist fertig für Bambu Studio: öffnen, slicen, drucken.\n' : ''}${b.posten.filter((p) => p.werkstatt || p.druckdateien || p.ablage).map((p) => `
Artikel ${p.nr}: ${p.titel}, ${p.menge} Stück${p.druckdateien ? `\n  Fertig zum Drucken: Druckdateien\\${p.druckdateien}…` : ''}${p.ablage ? p.ablage.map((d) => `\n  Fertig zum Drucken: ${d}`).join('') : ''}${p.werkstatt ? `
${p.druckdateien ? 'Selbst bauen geht so: ' : ''}${p.werkstatt.programm}
${p.werkstatt.auftrag ? `  Auftrag: ${p.werkstatt.datei} (liegt bei)\n  Aufruf:  python ${p.werkstatt.skript} ${p.werkstatt.datei}\n\n${p.werkstatt.auftrag.trim().split('\n').map((t) => `  ${t}`).join('\n')}`
    : Object.entries(p.werkstatt.eintragen).map(([k, x]) => `  ${`${k}:`.padEnd(26)}${x || '(leer lassen)'}`).join('\n')}` : ''}
`).join('')}`;
function bestellung() {
  const d = daten(), l = korb.liste(), s = summe(l, abholen()), nr = nummer(S.kuerzel);
  return {
    nummer: nr, zeit: new Date().toISOString(),
    kunde: { name: d.name, zusatz: d.zusatz, strasse: d.strasse, plz: d.plz, ort: d.ort, land: 'Deutschland', email: d.email, telefon: d.telefon },
    rechnungsadresse: rechnung(d) ? { name: d.r_name, strasse: d.r_strasse, plz: d.r_plz, ort: d.r_ort, land: d.r_land } : null,
    lieferart: d.lieferart, zahlung: d.zahlung, nachricht: d.nachricht,
    posten: l.map((p, n) => { const i = info(p); return { nr: n + 1, modell: i.nummer, titel: i.ganz, menge: p.n, einzelpreis: i.cent / 100, summe: (i.cent * p.n) / 100, angaben: Object.fromEntries(i.zeilen), nichtDabei: i.fehlt || undefined, nachKundenangaben: i.persoenlich, auftrag: p.s ? p.s.auftrag : undefined, datei: p.s && p.s.datei ? `${p.s.auftrag}.zip` : undefined, werkstatt: (i.persoenlich || i.a.programm) && !p.s ? werkstatt(p, nr, d.name, n + 1) : undefined, druckdateien: druck && druck.kann(p) ? `Artikel_${n + 1}_` : undefined, ablage: !p.s && !(i.persoenlich || i.a.programm) ? ablage(i) : undefined }; }),
    versand: { art: abholen() ? 'Abholung in Rostock' : s.versandName, preis: s.versand / 100 }, gesamt: s.gesamt / 100, steuer: S.steuer, lieferzeit: s.zeit,
    vereinbart: hakenTexte().map((x) => x[1]), dhlDarfAnkuendigen: Boolean(($('input[name=dhl]') || {}).checked),
  };
}
/** Eingangsbestätigung nach 07_E-Mail-Vorlagen, Vorlage 1. Passwörter stehen dort absichtlich nicht drin. */
function brief(b) {
  const e = (x) => euro(Math.round(x * 100)), zeile = (...x) => x.filter(Boolean).join(', '), k = b.kunde, r = b.rechnungsadresse, eigene = zeile(k.name, k.zusatz, k.strasse, `${k.plz} ${k.ort}`);
  return `Betreff: Wir haben Ihre Bestellung ${b.nummer} erhalten

Guten Tag ${b.kunde.name},

vielen Dank für Ihre Bestellung. Sie ist bei uns angekommen. Wir prüfen sie und schicken Ihnen innerhalb von drei Werktagen eine Auftragsbestätigung. Erst damit ist der Vertrag geschlossen.

${b.posten.map((p) => `${p.menge} × ${p.titel} (Modell ${p.modell}): ${p.menge > 1 ? `je ${e(p.einzelpreis)}, zusammen ` : ''}${e(p.summe)}${Object.entries(p.angaben).map(([k, v]) => `\n    ${k}: ${/passwort/i.test(k) && !/^keins/.test(v) ? 'wie angegeben' : v}`).join('')}${p.nichtDabei ? `\n    Nicht dabei: ${p.nichtDabei}` : ''}${p.nachKundenangaben ? '\n    Nach Ihren Angaben gefertigt, kein Widerrufsrecht' : ''}`).join('\n')}
${b.versand.art}: ${b.versand.preis ? e(b.versand.preis) : 'kostenlos'}
Gesamtpreis: ${e(b.gesamt)} (${b.steuer})
Lieferzeit: ${b.lieferzeit}, gerechnet ab dem Tag nach unserer Auftragsbestätigung

${b.lieferart === 'abholung' ? `Abholung in Rostock, Ort und Uhrzeit nach Absprache\nRechnungsadresse: ${eigene}` : `Lieferadresse: ${eigene}${r ? `\nRechnungsadresse: ${zeile(r.name, r.strasse, `${r.plz} ${r.ort}`, r.land === 'Deutschland' ? '' : r.land)}` : ''}`}
${k.telefon ? `Telefon: ${k.telefon}\n` : ''}Zahlung: ${b.zahlung}
${b.nachricht ? `Ihre Nachricht: ${b.nachricht}\n` : ''}${b.vereinbart.length ? `\nDas haben Sie bestätigt:\n${b.vereinbart.map((t) => `- ${t}`).join('\n')}\n` : ''}${b.dhlDarfAnkuendigen ? '\nDHL darf Ihnen den Liefertermin per E-Mail ankündigen. Das können Sie jederzeit widerrufen.\n' : ''}
Stimmt etwas nicht? Dann antworten Sie bitte gleich auf diese E-Mail.

${S.anbieter}
`.replace(/\u00a0/g, ' ');
}
/** Hier geht die Bestellung später an den Server und zu PayPal. Im Entwurf bleibt sie im Browser. */
async function absenden(b) {
  const auftraege = [];
  for (const p of korb.liste()) if (p.s && p.s.datei) { const d = await dateien.holen(p.s.datei); if (d) auftraege.push([`${p.s.auftrag}.zip`, new Uint8Array(d instanceof Blob ? await d.arrayBuffer() : d)]); }
  return { b, auftraege };
}
/** Alles, was im ZIP der Bestellung liegt. Ohne den Ordner „Druckdateien“ steht er auch nicht auf dem Arbeitszettel. */
function teile({ b, auftraege }, mitDruck = false) {
  if (!mitDruck) b = { ...b, posten: b.posten.map(({ druckdateien, ...p }) => p) };
  const l = [['bestellung.json', JSON.stringify(b, null, 1).replace(/\u00a0/g, ' ')], ['eingangsbestaetigung.txt', brief(b).replace(/\n/g, '\r\n')]];
  if (b.posten.some((p) => p.werkstatt || p.druckdateien || p.ablage)) l.push(['arbeitszettel.txt', arbeitszettel(b).replace(/\n/g, '\r\n')]);
  for (const p of b.posten) if (p.werkstatt && p.werkstatt.auftrag) l.push([p.werkstatt.datei, p.werkstatt.auftrag.replace(/\n/g, '\r\n')]);
  return [...l, ...auftraege];
}
/** Meldung über der Übersicht. Zwischen Übersicht und Knopf darf nichts stehen, deshalb steht sie ganz oben. */
function hinweis(...t) {
  const o = $('#kassen-meldung');
  fuelle(o, t.length ? h('div.meldung.schlecht', null, h('p', null, ...t)) : null);
  if (t.length) o.scrollIntoView({ block: 'center' });
}
const GEAENDERT = [h('strong', null, 'Ihre Bestellung hat sich geändert. '), 'Der Shop ist vielleicht noch in einem zweiten Tab offen. Bitte prüfen Sie die Übersicht noch einmal.'];
let laeuft = false;
$('#bestellform').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (laeuft) return;
  if (!korb.liste().length) { zeige(); return; }
  if (stand() !== gezeigt) { zeige(); hinweis(...GEAENDERT); return; }        // bestellt wird nur, was in der Übersicht steht
  if (!pruefen(() => $$('input[data-pflicht]', $('#haken-liste')).map((x) => [x, x.checked ? null : 'Bitte bestätigen Sie diesen Punkt, dann können Sie bestellen.']))) return;
  const k = $('#bestellen'); laeuft = true; k.disabled = true;
  try {
    for (const p of korb.liste()) if (p.s && p.s.datei && !(await dateien.holen(p.s.datei))) {
      const i = info(p); hinweis(h('strong', null, `Zu „${i.titel}“ fehlen die Druckdaten. `), 'Ihr Browser hat sie gelöscht. Bitte ', h('a', { href: i.link }, 'öffnen Sie das Stück noch einmal'), ' und legen Sie es neu in den Warenkorb.'); return;
    }
    const b = bestellung(), inhalt = await absenden(b);
    bestellt = { nummer: b.nummer, cent: Math.round(b.gesamt * 100), email: b.kunde.email, brief: brief(b), inhalt, posten: druck ? korb.liste() : [] };
    tab.schreiben(FERTIG, { ...bestellt, inhalt: null, posten: [] });                   // damit Neuladen die Bestellnummer nicht verschluckt
    korb.leeren(); tab.weg(MERK);
    gehe('fertig');
  } catch (f) {
    console.error(f);
    hinweis(h('strong', null, 'Das hat nicht geklappt, es wurde nichts bestellt. '), 'Bitte versuchen Sie es noch einmal oder schreiben Sie uns eine E-Mail.');
  } finally { laeuft = false; k.disabled = false; }
});

/** Die ganze Bestellung als ZIP. In der Demo kommen die fertigen Projektdateien hinein, was noch fehlt, wird dabei gerechnet. */
async function paket(sag) {
  const drin = teile(bestellt.inhalt, true), l = (bestellt.posten || []).map((p, n) => [p, n + 1]).filter(([p]) => druck && druck.kann(p)), offen = [], ansehen = [];
  for (const [i, [p, nr]] of l.entries()) {
    const vor = l.length > 1 ? `Datei ${i + 1} von ${l.length}: ` : '';
    sag(`${vor}${info(p).titel}`);
    try {
      const fertig = await druck.hole(p, (t) => sag(vor + t));
      for (const { name, blob } of fertig) drin.push([`Druckdateien/Artikel_${nr}_${name}`, new Uint8Array(await blob.arrayBuffer())]);
      for (const t of fertig.hinweise || []) ansehen.push(`Artikel ${nr}, ${info(p).titel}: ${t}`);
    } catch (e) { console.error(e); offen.push(`Artikel ${nr}, ${info(p).titel}: ${e.message}`); }
  }
  if (offen.length) drin.push(['Druckdateien/FEHLT.txt', `Zu diesen Artikeln ließ sich keine Projektdatei rechnen. Was zu tun ist, steht in arbeitszettel.txt.\r\n\r\n${offen.join('\r\n')}\r\n`]);
  if (ansehen.length) drin.push(['Druckdateien/VOR_DEM_DRUCK_ANSEHEN.txt', `${ansehen.join('\r\n')}\r\n`]);
  const aus = [{ name: `${bestellt.nummer}.zip`, blob: zip(drin) }];
  if (offen.length || ansehen.length) aus.hinweise = [...offen, ...ansehen];
  return aus;
}
function zeigeFertig() {
  const ort = $('#schritt-fertig'), da = bestellt.inhalt, speichern = () => herunterladen(zip(teile(da)), `${bestellt.nummer}.zip`);
  fuelle(ort, 
    S.entwurf ? h('div.meldung.warnung', null, h('p', null, h('strong', null, 'Das war ein Probelauf. '), 'Diese Seite ist noch ein Entwurf: Ihre Bestellung hat das Gerät nicht verlassen, und PayPal ist noch nicht angeschlossen.')) : null,
    h('p.vorspann', null, `Ihre Bestellung ${bestellt.nummer} über ${euro(bestellt.cent)} ist aufgenommen. Innerhalb von drei Werktagen bekommen Sie unsere Auftragsbestätigung an ${bestellt.email}. Erst damit ist der Vertrag geschlossen, und erst dann buchen wir den Betrag ab.`),
    S.entwurf ? [
      h('p', null, `So sähe die Bestellung bei uns aus: die Angaben, die Eingangsbestätigung für den Kunden, dazu die Druckaufträge der Karten${K.FI ? ', Figuren' : ''} und Leuchtbilder und ein Arbeitszettel für alles mit Namen.${druck ? ' Im Ordner „Druckdateien“ liegt alles Selbstgestaltete fertig für Bambu Studio.' : ''}`),
      da && druck ? h('div', { style: 'margin-bottom:28px' }, druck.kasten(paket, { knopf: 'Bestellung als ZIP speichern', voll: true, hinweis: bestellt.posten.some(druck.kann) ? 'Mit den fertigen Projektdateien für Bambu Studio. Das Rechnen dauert je Artikel bis zu einer Minute.' : '' }),
        bestellt.posten.some(druck.kann) ? h('button.textknopf', { type: 'button', onclick: speichern }, 'Ohne Druckdateien speichern') : null) : null,
      h('div.knopfreihe', { style: 'margin-bottom:28px' }, da && !druck ? h('button.knopf.voll', { type: 'button', onclick: speichern }, 'Bestellung als ZIP speichern') : null, h('a.knopf.still', { href: `${W}index.html` }, 'Zur Startseite')),
      h('h2', null, 'Diese E-Mail ginge sofort an den Kunden'),
      h('pre.brief', { tabindex: 0 }, bestellt.brief),
    ] : h('div.knopfreihe', null, h('button.knopf', { type: 'button', onclick: () => window.print() }, 'Drucken'), h('a.knopf.still', { href: `${W}index.html` }, 'Zur Startseite')));
}

// ------------------------------------------------------------------ Schritte
function zeige() {
  let s = location.hash.slice(1) || 'adresse';
  if (!schritte.includes(s)) s = 'adresse';
  const leer = !korb.liste().length;
  // Nach der Bestellung ist der Korb leer: auch über „Zurück“ bleibt die Bestätigung stehen, bis wieder etwas im Korb liegt
  if (bestellt && leer) s = 'fertig';
  if (s === 'fertig' && !bestellt) s = 'adresse';
  if (s !== 'fertig' && bestellt) { bestellt = null; tab.weg(FERTIG); }
  const d = daten();
  if (s === 'pruefen' && !gueltig(d)) s = 'adresse';
  for (const x of schritte) $(`#schritt-${x}`).hidden = x !== s || (leer && s !== 'fertig');
  $('#kasse-leer').hidden = !leer || s === 'fertig';
  $('#weg').hidden = leer && s !== 'fertig';
  for (const li of $$('#weg li')) (li.dataset.s === s ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'));
  $('#kassentitel').textContent = { adresse: 'Kasse', pruefen: 'Prüfen und bestellen', fertig: 'Vielen Dank für Ihre Bestellung' }[s];
  if (s === 'fertig') zeigeFertig(); else if (!leer) { if (s === 'pruefen') zeigePruefen(); else zeigeAdresse(); }
  return s;
}
bestellt = tab.lesen(FERTIG);                  // Seite nach der Bestellung neu geladen oder über „Zurück“ geöffnet
let zuletzt = zeige();
/** Nach jedem Wechsel oben anfangen. Passt die Adresse nicht zum gezeigten Schritt (etwa ein altes Lesezeichen auf #pruefen), wird sie berichtigt. */
function wechsel() {
  const s = zeige();
  if (location.hash.slice(1) && location.hash.slice(1) !== s) history.replaceState(null, '', `#${s}`);
  if (s === zuletzt) return;
  zuletzt = s; hinweis(); window.scrollTo(0, 0); $('#kassentitel').focus({ preventScroll: true });
}
function gehe(s) { if (location.hash === `#${s}`) wechsel(); else location.hash = s; }
window.addEventListener('hashchange', wechsel);
wechsel();
window.addEventListener('pageshow', () => { zuletzt = zeige(); });          // der Browser füllt Felder nach dem Zurückgehen erst jetzt wieder aus
window.addEventListener('korb-fremd', () => { if (bestellt) return; const vorher = gezeigt; zuletzt = zeige(); if (zuletzt === 'pruefen' && gezeigt !== vorher) hinweis(...GEAENDERT); });

// EU-Hinweis groß ansehen
$('#eu-gross').addEventListener('click', () => {
  const b = $('#eu-gross img'), dlg = h('dialog.gross-bild', { 'aria-label': 'Hinweis zur gesetzlichen Gewährleistung' }, h('button.knopf.klein.still', { type: 'button', onclick: () => dlg.close() }, 'Schließen'), h('img', { src: b.src, alt: b.alt, width: 1654, height: 2339 }));
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.body.append(dlg); dlg.showModal();
});
window.HS.bereit();
