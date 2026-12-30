// Gegenstück zu ersatz/manifold3d: kleine Helfer, damit Python keine JavaScript-Objekte bauen muss.
export function modul(M) {
  const { CrossSection, Manifold, Mesh } = M;
  const lies = (p) => { if (!p || !p.getBuffer) return p; const b = p.getBuffer(), d = b.data.slice(); b.release(); p.destroy(); return d; };
  const ringeAus = (f, n) => { const out = []; let k = 0; for (const m of n) { const r = new Array(m); for (let i = 0; i < m; i++, k += 2) r[i] = [f[k], f[k + 1]]; out.push(r); } return out; };
  return {
    CrossSection, Manifold,
    liste: () => [],
    cs(f, n, art) { const r = ringeAus(lies(f), lies(n)); return art === 1 ? CrossSection.nonZero(r) : art === 2 ? CrossSection.evenOdd(r) : new CrossSection(r); },
    quadrat: (x, y, m) => CrossSection.square([x, y], m),
    viele2: (l, op) => CrossSection[op](l),
    huelle2: (l) => CrossSection.hull(l),
    skaliert2: (c, x, y) => c.scale([x, y]),
    gespiegelt2: (c, x, y) => c.mirror([x, y]),
    verformt2: (c, a, b, d, e, f, g) => c.transform([a, b, 0, d, e, 0, f, g, 1]),
    kasten2: (c) => { const b = c.bounds(); return [b.min[0], b.min[1], b.max[0], b.max[1]]; },
    ringe(c) { const p = c.toPolygons(); let m = 0; for (const r of p) m += r.length; const punkte = new Float64Array(2 * m), laengen = new Int32Array(p.length); let k = 0; p.forEach((r, i) => { laengen[i] = r.length; for (const q of r) { punkte[k++] = q[0]; punkte[k++] = q[1]; } }); return { punkte, laengen }; },
    leer: () => new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(0), triVerts: new Uint32Array(0) })),
    koerper: (v, t, n) => new Manifold(new Mesh({ numProp: n, vertProperties: lies(v), triVerts: lies(t) })),
    gezogen: (c, h, n, w, x, y) => Manifold.extrude(c, h, n, w, [x, y]),
    gedreht: (c, q, w) => Manifold.revolve(c, q, w),
    wuerfel: (x, y, z, m) => Manifold.cube([x, y, z], m),
    viele3: (l, op) => Manifold[op](l),
    huelle3: (l) => Manifold.hull(l),
    geteilt: (c, x, y, z, o) => c.splitByPlane([x, y, z], o),
    beschnitten: (c, x, y, z, o) => c.trimByPlane([x, y, z], o),
    skaliert3: (c, x, y, z) => c.scale([x, y, z]),
    gespiegelt3: (c, x, y, z) => c.mirror([x, y, z]),
    verformt3: (c, ...m) => c.transform([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, m[9], m[10], m[11], 1]),
    kasten3: (c) => { const b = c.boundingBox(); return [b.min[0], b.min[1], b.min[2], b.max[0], b.max[1], b.max[2]]; },
    netz: (c) => { const m = c.getMesh(); return { punkte: m.vertProperties, dreiecke: m.triVerts, breit: m.numProp }; },
  };
}
