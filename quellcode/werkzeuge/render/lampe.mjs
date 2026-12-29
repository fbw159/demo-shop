// Baut die runde Lampe für die Produktbilder li_4 und li_5 mit dem Rechenkern des Generators und schreibt sie samt Leuchtfarbe je Punkt nach
// litho/<name>.json und .bin. Danach rechnet szenen5.py die Bilder.
//   node lampe.mjs <foto> lampe 100 [--generator=<Pfad zu Generator_3D-Shop/quellcode>]     100: Durchmesser in mm
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url)), arg = process.argv.find((a) => a.startsWith('--generator='));
const Q = pathToFileURL(path.resolve(arg ? arg.split('=')[1] : path.join(HIER, '../../../../Generator_3D-Shop/quellcode'))).href;
const Module = (await import(`${Q}/node_modules/manifold-3d/manifold.js`)).default;
const { normalize, forNewPhoto, buildModel } = await import(`${Q}/lithophanie/src/core/model.js`);
const { rgbaToGray, downscale } = await import(`${Q}/lithophanie/src/core/image.js`);
const { transformMesh, bbox } = await import(`${Q}/lithophanie/src/core/meshutil.js`);
const { transmissionImage, lidGlow } = await import(`${Q}/lithophanie/src/ui/transmission.js`);
const { sizeForRatio } = await import(`${Q}/lithophanie/src/ui/werkzeug.js`);
const { photoOf } = await import(`${Q}/lithophanie/src/core/model.js`);
const sharp = createRequire(import.meta.url)('sharp');
const [foto, name, d] = process.argv.slice(2).filter((a) => !a.startsWith('--')), MF = await Module(); MF.setup();
const { data, info: { width: w, height: h } } = await sharp(foto).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const gray0 = downscale(rgbaToGray(data, w, h));
let p = normalize({ ...forNewPhoto(normalize({ shape: 'zylinder', holder: 'lampensockel', diameter: Number(d) })), holderColor: '#000000' });
p = normalize({ ...p, ...sizeForRatio(p, w / h) });
const m = buildModel(p, photoOf(gray0, p), MF, { res: 0.25, maxCells: 3000000 });
const bild = transmissionImage(m, { source: 'tealight', color: 'warm', exposure: 1, maxPx: 2400 }), { R, W } = m.layout.geo, H = m.layout.totalH;
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const teile = [], bufs = []; let off = 0;
for (const q of m.parts) {
  const M = transformMesh(q.mesh, q.assembly), V = Float32Array.from(M.pos), F = Uint32Array.from(M.idx), t = { key: q.key, nv: V.length / 3, ni: F.length, op: off, oi: off + V.byteLength };
  bufs.push(Buffer.from(V.buffer), Buffer.from(F.buffer)); off += V.byteLength + F.byteLength;
  if (q.key === 'litho') {
    const P = q.mesh.pos, C = new Float32Array(t.nv * 4);
    for (let i = 0; i < t.nv; i++) {
      const x = P[3 * i], y = P[3 * i + 1], v = P[3 * i + 2]; let u = (Math.atan2(x, -y) - Math.PI) * R; u = ((u % W) + W) % W;
      const a = Math.min(bild.w - 1, Math.floor((u / W) * bild.w)), b = Math.min(bild.h - 1, Math.max(0, Math.floor((v / H) * bild.h))), o = (b * bild.w + a) * 4;
      for (let c = 0; c < 3; c++) C[4 * i + c] = lin(bild.data[o + c]); C[4 * i + 3] = 1;
    }
    t.oc = off; bufs.push(Buffer.from(C.buffer)); off += C.byteLength;
  }
  teile.push(t); console.log(q.key, q.name, t.nv, bbox(M.pos).map((x) => Math.round(x * 10) / 10).join(' '));
}
fs.mkdirSync(path.join(HIER, 'litho'), { recursive: true }); fs.writeFileSync(path.join(HIER, 'litho', `${name}.bin`), Buffer.concat(bufs));
fs.writeFileSync(path.join(HIER, 'litho', `${name}.json`), JSON.stringify({ teile, lights: m.lights, deckel: lidGlow(m, { source: 'tealight', color: 'warm', exposure: 1 }), d: p.diameter, h: p.height, holderColor: '#000000' }));
console.log(`Ø ${p.diameter} × ${p.height}, ${p.repeats}-mal, Teelichter ${m.lights.length}, Deckel ${lidGlow(m, { source: 'tealight', color: 'warm' }).map((x) => x.toFixed(2))}`, m.warnings);
