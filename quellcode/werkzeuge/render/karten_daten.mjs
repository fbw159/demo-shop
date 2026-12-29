// Liest Höhen und Gewässer der fertigen Karten in die Formate des Generators ein, für relief.mjs. Der Lesecode ist derselbe wie im Programm der
// fertigen Karten (OneDrive, src/daten.mjs). Den ausgepackten Ordner daten.zip nennt die Umgebungsvariable KARTENDATEN.
import fs from 'node:fs';
import zlib from 'node:zlib';
const DATEN = process.env.KARTENDATEN || 'kartendaten';
const raw = (b) => zlib.inflateRawSync(Buffer.from(b, 'base64'));
export function readDem(d) {
  const { nx, ny, q } = d, L = raw(d.data), N = nx * ny, V = new Int32Array(N), out = new Float32Array(N);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const i = y * nx + x, z = L[i] | (L[N + i] << 8), r = (z >>> 1) ^ -(z & 1);
    const a = x ? V[i - 1] : 0, u = y ? V[i - nx] : 0, e = x && y ? V[i - nx - 1] : 0;
    V[i] = r + (x && y ? a + u - e : x ? a : u); out[i] = V[i] * q;
  }
  if (d.mask) { const M = raw(d.mask); for (let i = 0; i < N; i++) if (M[i >> 3] & (1 << (i & 7))) out[i] = NaN; }
  return { kind: 'grid', epsg: 4326, x0: d.x0, y1: d.y1, dx: d.dx, dy: d.dy, nx, ny, data: out, source: d.source, label: d.label, credits: d.credits, bbox: [d.y1 - ny * d.dy, d.x0, d.y1, d.x0 + nx * d.dx], layersInfo: d.layers };
}
const NO_POND = ['wastewater', 'basin', 'pond', 'reflecting_pool', 'swimming_pool', 'fountain'], RIVERISH = ['river', 'canal', 'stream', 'oxbow'];
const key = (p) => p[0].toFixed(6) + ',' + p[1].toFixed(6);
function rings(segs) {
  const out = [], open = [];
  for (const s of segs) { if (s.length < 2) continue; if (key(s[0]) === key(s[s.length - 1])) { if (s.length >= 4) out.push(s.slice(0, -1)); } else open.push(s.slice()); }
  while (open.length) {
    let cur = open.shift(), go = true;
    while (go && key(cur[0]) !== key(cur[cur.length - 1])) {
      go = false; const e = key(cur[cur.length - 1]), a = key(cur[0]);
      for (let i = 0; i < open.length; i++) {
        const o = open[i], s0 = key(o[0]), s1 = key(o[o.length - 1]);
        if (s0 === e) cur = cur.concat(o.slice(1)); else if (s1 === e) cur = cur.concat(o.slice(0, -1).reverse()); else if (s1 === a) cur = o.concat(cur.slice(1)); else if (s0 === a) cur = o.slice().reverse().concat(cur.slice(1)); else continue;
        open.splice(i, 1); go = true; break;
      }
    }
    if (key(cur[0]) === key(cur[cur.length - 1]) && cur.length >= 4) out.push(cur.slice(0, -1));
  }
  return out;
}
export function readWater(o) {
  const { Q, names, F } = JSON.parse(raw(o.data).toString('utf8'));
  const dec = (g) => { const p = []; let x = 0, y = 0; for (let i = 0; i < g.length; i += 2) { x += g[i]; y += g[i + 1]; p.push([x / Q, y / Q]); } return p; };
  const water = { source: 'osm', bbox: o.bbox, sea: { coast: [] }, lakes: [], rivers: [] };
  for (const f of F) {
    const cls = names[f[0]];
    if (f[1] === 0) continue;
    if (f[1] === 1) {
      const p = dec(f[3]), closed = p.length >= 4 && key(p[0]) === key(p[p.length - 1]);
      if (cls === 'coast') water.sea.coast.push({ nodes: f[2], pts: p.length < 2 ? [p[0], p[0]] : p });
      else if (cls === 'water') { if (!closed) continue; const t = f[5], nm = f[2]; if (NO_POND.includes(t) && !nm) continue; water.lakes.push({ rings: [p.slice(0, -1)], river: RIVERISH.includes(t), name: nm || '' }); }
      else if (['river', 'canal'].includes(cls)) { if (f[4] === 2) continue; water.rivers.push({ pts: p, w: cls === 'river' ? 1 : 0.8, name: '' }); }
      continue;
    }
    if (cls !== 'water') continue;
    const ro = rings(f[3].map(dec)), ri = rings(f[4].map(dec));
    if (ro.length) water.lakes.push({ rings: [...ro, ...ri], river: RIVERISH.includes(f[5]), name: f[2] || '' });
  }
  if (!water.sea.coast.length) water.sea = null;
  return water;
}
export function lade(id) { const j = JSON.parse(fs.readFileSync(`${DATEN}/${id}.json`, 'utf8')); return { dem: readDem(j.dem), water: j.osm ? readWater(j.osm) : null }; }
