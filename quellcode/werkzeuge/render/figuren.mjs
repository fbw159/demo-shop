// Baut Tabletop-Figuren und Zubehör für die Produktbilder fi_* und fz_* mit dem Rechenkern des Generators und schreibt sie nach
// figuren/<name>.json und .bin: jedes Teil in Drucklage, dazu die Lage, in der es steht. Danach rechnet szenen6.py die Bilder.
//   node figuren.mjs [name …] [--generator=<Pfad zu Generator_3D-Shop/quellcode>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url)), arg = process.argv.find((a) => a.startsWith('--generator='));
const Q = path.resolve(arg ? arg.split('=')[1] : path.join(HIER, '../../../../Generator_3D-Shop/quellcode')), QU = pathToFileURL(Q).href;
const Module = (await import(pathToFileURL(`${Q}/node_modules/manifold-3d-stadt/manifold.js`))).default;
const { initGeo, freeAll } = await import(`${QU}/stadtkarte/src/core/geo.js`);
const { registerFont } = await import(`${QU}/stadtkarte/src/core/text.js`);
const { buildModel } = await import(`${QU}/figuren/src/core/model.js`);
const { ausVorlage, normalize, farbeVon } = await import(`${QU}/figuren/src/core/params.js`);
const { ZUBEHOER, zbWerte } = await import(`${QU}/figuren/src/core/zubehoer/katalog.js`);
const { baueForm, aufstellung, untenVon } = await import(`${QU}/figuren/src/core/zubehoer/bauen.js`);
await initGeo(Module, fs.readFileSync(`${Q}/node_modules/manifold-3d-stadt/manifold.wasm`));
{ const b = fs.readFileSync(`${Q}/stadtkarte/src/fonts/fira-xb.ttf`); registerFont('fira-xb', 'fira-xb', b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }

const FIG = (id, o = {}) => () => { const q = ausVorlage(id); if (o.text) q.base.text = o.text; Object.assign(q.sp, o.sp || {}); if (o.fil) q.farben = { ...q.farben, fil: o.fil }; return { massstab: o.mm || 32, q }; };
const FIGUREN = {
  ritterin: FIG('ritter'), ork: FIG('ork'), elf: FIG('elf'), zwerg: FIG('zwerg'), magier: FIG('magier'), skelett: FIG('skelett'), troll: FIG('troll'), pferderitter: FIG('pferderitter'), wolfsreiter: FIG('wolfsreiter'), wolf: FIG('tier_wolf'), baer: FIG('tier_baer'),
  ritterin54: FIG('ritter', { mm: 54 }), ritterin75: FIG('ritter', { mm: 75 }),
  ...Object.fromEntries(['Schnapp', 'Motz', 'Grix', 'Zuck', 'Rotz'].map((t, i) => [`goblin${i + 1}`, FIG('goblin', { text: t, sp: [{}, { waffe: 'axt', neben: 'keine', haltung: 'bereit' }, { gespiegelt: true }, { waffe: 'speer', neben: 'keine' }, { waffe: 'keule', neben: 'rundschild', haltung: 'bereit' }][i] })])),
};
const TEILE = { wachturm: {}, drache: {}, taverne: {}, wappenbox: { text: 'Lotta', zeichen: 'krone' }, fass: {}, arena: {}, kerker: {}, mauern: {}, baeume: {}, lager: {}, ruinen: {}, huegel: {}, flaechen: {}, ringe: {}, marschblock: { reihen: 2, laenge: 126 }, klingen: {} };
const EINHEIT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], unten = untenVon(normalize({ hersteller: 'WeseBro 3D', charge: '20261230-P1S' }));

const ZIEL = path.join(HIER, 'figuren');
fs.mkdirSync(ZIEL, { recursive: true });
/** Körper und Lagen ablegen: teile = [{ name, lagen: [Matrix …], koerper: [{ farbe, positions, indices }] }]. */
function schreibe(name, teile, mehr = {}) {
  const bufs = []; let off = 0;
  const liste = teile.map((t) => ({ name: t.name, lagen: t.lagen, koerper: t.koerper.map((k) => { const P = Float32Array.from(k.positions), I = Uint32Array.from(k.indices), o = { farbe: k.farbe, nv: P.length / 3, ni: I.length, op: off, oi: off + P.byteLength }; bufs.push(Buffer.from(P.buffer), Buffer.from(I.buffer)); off += P.byteLength + I.byteLength; return o; }) }));
  fs.writeFileSync(path.join(ZIEL, `${name}.bin`), Buffer.concat(bufs)); fs.writeFileSync(path.join(ZIEL, `${name}.json`), JSON.stringify({ teile: liste, ...mehr }));
  console.log(name, teile.length, 'Teile', Math.round(off / 1024), 'kB', JSON.stringify(mehr));
}
const wahl = process.argv.slice(2).filter((a) => !a.startsWith('--')), dran = (n) => !wahl.length || wahl.includes(n);
for (const [name, f] of Object.entries(FIGUREN)) {
  if (!dran(name)) continue;
  const { massstab, q } = f(), r = buildModel({ massstab, hersteller: 'WeseBro 3D', charge: '20261230-P1S', figuren: [q] }), g = r.figuren[0], T = r.T;
  if (r.warnungen.length) console.log('  ', r.warnungen.join(' '));
  const farbe = (slot) => farbeVon(g.f.farben.fil[slot - 1]).id, K = (l) => l.map((t) => ({ farbe: farbe(t.slot), positions: t.arrays.positions, indices: t.arrays.indices }));
  // liegend gedruckt (Gesicht nach unten), im Schlitz stehend: x gespiegelt, y wird Höhe, die Dicke zeigt nach hinten
  schreibe(name, [{ name: 'figur', lagen: [[-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, -T / 2, g.oben, 1]], koerper: K(g.figur) }, { name: 'base', lagen: [EINHEIT], koerper: K(g.sockel[0].teile) }], { D: g.meta.D, hoehe: g.meta.hoehe + g.oben, T });
  freeAll();
}
for (const [id, w0] of Object.entries(TEILE)) {
  if (!dran(id)) continue;
  const w = zbWerte(id, w0), F = baueForm(id, w, unten), A = aufstellung(F, w);
  if (F.probleme.length || F.hinweise.length) console.log('  ', [...F.probleme, ...F.hinweise].join(' '));
  schreibe(id, F.teile.map((t) => ({ name: t.name, lagen: A.teile.filter(([nr]) => nr === t.nr).map(([, m]) => Array.from(m)), koerper: t.K.map((k) => ({ farbe: w.farben[k.rolle], positions: k.a.positions, indices: k.a.indices })) })), { kasten: A.kasten.map((v) => Math.round(v * 10) / 10), titel: ZUBEHOER[id].label });
  freeAll();
}
