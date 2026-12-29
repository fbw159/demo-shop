// Baut die Reliefkarten für die Produktbilder to_1 bis to_5 mit dem Rechenkern des Generators und schreibt sie nach karten/<name>.json und .bin.
// Danach rechnet szenen5.py die Bilder.
//   KARTENDATEN=<ordner> node relief.mjs zugspitze ruegen waben tour [--generator=<Pfad zu Generator_3D-Shop/quellcode>]
// Am Ende stehen die Pflichtangaben zu den Daten. Sie gehören auf quellen-lizenzen.html (seiten/texte.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url)), arg = process.argv.find((a) => a.startsWith('--generator='));
const Q = path.resolve(arg ? arg.split('=')[1] : path.join(HIER, '../../../../Generator_3D-Shop/quellcode'));

const QU = pathToFileURL(Q).href;
const Module = (await import(pathToFileURL(`${Q}/node_modules/manifold-3d-stadt/manifold.js`))).default;
const { initGeo, freeAll } = await import(`${QU}/stadtkarte/src/core/geo.js`);
const { registerFont } = await import(`${QU}/stadtkarte/src/core/text.js`);
const { standPose } = await import(`${QU}/stadtkarte/src/core/shapes.js`);
const { buildModel } = await import(`${QU}/topografie/src/core/model.js`);
const { RELIEF } = await import(`${QU}/topografie/src/core/relief.js`);
const { LOOK_WAVES } = await import(`${QU}/topografie/src/core/wellen.js`);
const { reportOf } = await import(`${QU}/topografie/src/core/export.js`);
const { lade } = await import('./karten_daten.mjs');
await initGeo(Module, fs.readFileSync(`${Q}/node_modules/manifold-3d-stadt/manifold.wasm`));
const kern = JSON.parse(fs.readFileSync(`${Q}/stadtkarte/src/fonts/kern.json`, 'utf8'));
for (const f of JSON.parse(fs.readFileSync(`${Q}/stadtkarte/src/fonts/fonts.json`, 'utf8'))) { const b = fs.readFileSync(`${Q}/stadtkarte/src/fonts/${f.id}.ttf`); registerFont(f.id, f.label, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), kern[f.id]); }
const REGELN = { flat: RELIEF.K_BARE, low: RELIEF.G_LOW, fine: true, below: true, lava: true, look: LOOK_WAVES };

/** Weg des geringsten Aufwands über das Gelände, als Beispieltour (keine echte Route). */
function tour(dem, von, nach, name) {
  const { nx, ny, dx, dy, x0, y1, data } = dem, kx = 111320 * Math.cos((von[0] * Math.PI) / 180), ky = 110540, s = 2, X = Math.floor(nx / s), Y = Math.floor(ny / s);
  const zelle = ([la, lo]) => [Math.round((lo - x0) / dx / s), Math.round((y1 - la) / dy / s)], h = (x, y) => data[y * s * nx + x * s];
  const [ax, ay] = zelle(von), [bx, by] = zelle(nach), D = new Float64Array(X * Y).fill(Infinity), V = new Int32Array(X * Y).fill(-1), heap = [[0, ay * X + ax]]; D[ay * X + ax] = 0;
  const rein = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const raus = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  while (heap.length) {
    const [d, k] = raus(); if (d > D[k]) continue; if (k === by * X + bx) break;
    const x = k % X, y = (k / X) | 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (!i && !j) continue; const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= X || v >= Y) continue;
      const l = Math.hypot(i * dx * s * kx, j * dy * s * ky), st = Math.abs(h(u, v) - h(x, y)) / l, w = d + l * (1 + 14 * st * st + 3 * st);
      if (w < D[v * X + u]) { D[v * X + u] = w; V[v * X + u] = k; rein([w, v * X + u]); }
    }
  }
  const p = []; for (let k = by * X + bx; k >= 0; k = V[k]) p.push([x0 + (k % X) * s * dx, y1 - ((k / X) | 0) * s * dy, null, null]);
  p.reverse(); const g = p.map((_, i) => { const a = p.slice(Math.max(0, i - 2), i + 3); return [a.reduce((q, r) => q + r[0], 0) / a.length, a.reduce((q, r) => q + r[1], 0) / a.length, null, null]; });
  return { name, segments: [g], points: g.length, hasEle: false, hasTime: false, start: null };
}
const karten = {
  zugspitze: () => { const d = lade('zugspitze'); return { p: { name: 'Zugspitze', center: { lat: 47.452, lon: 11.03 }, groundWidth: 16000, shape: 'square', width: 180, height: 180, mount: { feet: true }, text: { top: 'ZUGSPITZE', bottom: '2.962 m' } }, ...d }; },
  ruegen: () => { const d = lade('ruegen'); return { p: { name: 'Rügen', center: { lat: 54.4529, lon: 13.4136 }, groundWidth: 56000, shape: 'rect', width: 230, height: 184, mount: { keyholes: true }, text: { top: 'RÜGEN', bottom: '' }, mark: { enabled: true, shape: 'heart', size: 10, lat: 54.4184, lon: 13.4327 } }, ...d }; },
  waben: () => { const d = lade('koenigssee'); return { p: { name: 'Königssee', center: { lat: 47.5665, lon: 12.9335 }, groundWidth: 7400, shape: 'hex', width: 180, height: 156, frame: { enabled: false }, mount: { hanger: true }, fields: { list: [[0, 0], [1, 0], [1, -1]], clips: true } }, ...d }; },
  tour: () => { const d = lade('zugspitze'); return { p: { name: 'Zugspitze', center: { lat: 47.4485, lon: 11.035 }, groundWidth: 13500, shape: 'square', width: 210, height: 210, mount: { keyholes: true }, frame: { width: 12 }, text: { top: 'UNSERE TOUR', bottom: '12. JULI 2026' }, gpx: { enabled: true, style: 'insert', name: 'Unsere Tour' } }, ...d, track: tour(d.dem, [47.4835, 11.1165], [47.4212, 10.9863], 'Unsere Tour') }; },
};
fs.mkdirSync(path.join(HIER, 'karten'), { recursive: true });
for (const name of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
  const t0 = Date.now(), { p, dem, water, track } = karten[name]();
  const r = buildModel(p, { ...dem, ...REGELN }, water, () => {}, track || null), m = r.meta, rep = reportOf(r);
  const teile = [], bufs = []; let off = 0;
  const weg = (a, art, pos) => { const { positions, indices } = a.arrays, o = a.offset || [0, 0, 0], P = new Float32Array(positions.length); for (let i = 0; i < P.length; i += 3) { P[i] = positions[i] + o[0]; P[i + 1] = positions[i + 1] + o[1]; P[i + 2] = positions[i + 2] + o[2]; }
    const I = new Uint32Array(indices), f = r.params.filaments[a.slot - 1]; teile.push({ art, key: a.key, farbe: f.color, kind: f.kind, z: 0, nv: P.length / 3, ni: I.length, op: off, oi: off + P.byteLength, pose: pos || null }); bufs.push(Buffer.from(P.buffer), Buffer.from(I.buffer)); off += P.byteLength + I.byteLength; };
  for (const a of r.assembled) weg(a, 'karte');
  const pose = { map: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], feet: [] };
  if (m.stand) { const objs = r.plates.flatMap((q) => q.objects).filter((o) => o.parts.length === 1 && o.parts[0].key === 'foot'); const q = standPose({ shape: r.params.shape, outerW: m.dims.outerW, outerH: m.dims.outerH, corner: 2, frameT: m.heights.frame, tilt: r.params.mount.tilt || 12, footWidth: objs[0].bbox[5] - objs[0].bbox[2] }); pose.map = q.map; objs.slice(0, q.feet.length).forEach((o, i) => { weg(o.parts[0], 'fuss', q.feet[i]); pose.feet.push(q.feet[i]); }); }
  fs.writeFileSync(path.join(HIER, 'karten', `${name}.bin`), Buffer.concat(bufs)); fs.writeFileSync(path.join(HIER, 'karten', `${name}.json`), JSON.stringify({ teile, pose, dims: m.dims }));
  console.log(name, 'Markierung', JSON.stringify(m.mark), `${Date.now() - t0} ms · Relief ${m.reliefMM.toFixed(1)} mm, ${m.exaggeration}-fach · Fels ${m.zones.rock ? m.zones.rock.m : '–'} Schnee ${m.zones.snow ? m.zones.snow.m : '–'} · Seen ${m.lakes} Flüsse ${m.rivers} Meer ${m.sea} · ${rep.issues.length} Fehler · ${teile.length} Teile, ${(off / 1048576).toFixed(0)} MB · ${JSON.stringify(m.dims).slice(0, 120)}${m.gpx ? ' · Tour ' + m.gpx.distKm.toFixed(1) + ' km' : ''}`);
  for (const w of r.warnings) console.log('  ', w.slice(0, 160));
  console.log('  ', [...new Set(m.credits || [])].join(' | '));
  freeAll();
}
