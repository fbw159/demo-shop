// Schrift für die Modellprogramme im Browser: Gegenstück zu ersatz/matplotlib und ersatz/fontTools.
// Setzt mit HarfBuzz (wie matplotlib) und liefert dieselben Umrisse: erst wie FreeType auf 1/64 bei 100 Pixeln gerundet, dann die Bögen geteilt wie in Agg.
const GROSS = 2000, FEIN = 6400, K = GROSS / FEIN;          // Schriftgröße in geo.py; Einheiten je Geviert bei FreeType
const rund = (v) => Math.sign(v) * Math.floor(Math.abs(v) + 0.5);
/** Bogen mit einem Stützpunkt in Strecken teilen (Agg, curve3_div mit Toleranz 0,5), ohne den Anfang. */
function teile(x1, y1, x2, y2, x3, y3, aus) {
  const weiter = (x1, y1, x2, y2, x3, y3, t) => {
    if (t > 32) return;
    const x12 = (x1 + x2) / 2, y12 = (y1 + y2) / 2, x23 = (x2 + x3) / 2, y23 = (y2 + y3) / 2, x = (x12 + x23) / 2, y = (y12 + y23) / 2, dx = x3 - x1, dy = y3 - y1;
    let d = Math.abs((x2 - x3) * dy - (y2 - y3) * dx);
    if (d > 1e-30) { if (d * d <= 0.25 * (dx * dx + dy * dy)) { aus.push(x, y); return; } } else {
      const da = dx * dx + dy * dy, q = (a, b, c, e) => (c - a) ** 2 + (e - b) ** 2;
      if (da === 0) d = q(x1, y1, x2, y2); else { d = ((x2 - x1) * dx + (y2 - y1) * dy) / da; if (d > 0 && d < 1) return; d = d <= 0 ? q(x2, y2, x1, y1) : q(x2, y2, x3, y3); }
      if (d < 0.25) { aus.push(x2, y2); return; }
    }
    weiter(x1, y1, x12, y12, x, y, t + 1); weiter(x, y, x23, y23, x3, y3, t + 1);
  };
  weiter(x1, y1, x2, y2, x3, y3, 0); aus.push(x3, y3);
}
export function schriftModul(hb) {
  const da = new Map();
  /** Umriss eines Glyphen: {ringe: [[x, y, x, y, …]], kasten} in der Größe 2000. */
  function umriss(s, gid) {
    if (s.umrisse.has(gid)) return s.umrisse.get(gid);
    const z = s.roh.glyphToPath(gid).match(/[MLQCZ]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], f = FEIN / s.upem, ringe = [], k = [Infinity, Infinity, -Infinity, -Infinity];
    const dazu = (x, y) => { k[0] = Math.min(k[0], x); k[1] = Math.min(k[1], y); k[2] = Math.max(k[2], x); k[3] = Math.max(k[3], y); };
    let r = null, i = 0, bef = '', x = 0, y = 0, letzte = null;                   // letzte: Stützpunkt des vorigen Bogens
    const zahl = () => Number(z[i++]);
    while (i < z.length) {
      if (/[A-Z]/.test(z[i])) bef = z[i++];
      if (bef === 'Z') { const n = r.length; if (n > 2 && r[0] === r[n - 2] && r[1] === r[n - 1]) r.length = n - 2; continue; }
      if (bef === 'M' || bef === 'L') { x = rund(zahl() * f); y = rund(zahl() * f); if (bef === 'M') ringe.push(r = []); if (bef === 'M' || r[r.length - 2] !== x * K || r[r.length - 1] !== y * K) r.push(x * K, y * K); dazu(x * K, y * K); continue; }
      if (bef !== 'Q') throw new Error('Diese Schrift hat Bögen dritten Grades');
      const cx = zahl(), cy = zahl(), ex = zahl(), ey = zahl(), a = [rund(cx * f), rund(cy * f)];
      // Punkte, die nur zwischen zwei Stützpunkten liegen, stehen nicht in der Schrift: FreeType rechnet sie aus den gerundeten Stützpunkten
      let e = [rund(ex * f), rund(ey * f)];
      if (z[i] === 'Q' || !/[A-Z]/.test(z[i] || 'Z')) { const j = z[i] === 'Q' ? i + 1 : i, nx = Number(z[j]), ny = Number(z[j + 1]); if (Math.abs((cx + nx) / 2 - ex) < 0.51 && Math.abs((cy + ny) / 2 - ey) < 0.51 && (ex !== Math.round(ex) || ey !== Math.round(ey) || ((cx + nx) / 2 === ex && (cy + ny) / 2 === ey))) e = [Math.trunc((a[0] + rund(nx * f)) / 2), Math.trunc((a[1] + rund(ny * f)) / 2)]; }
      teile(x * K, y * K, a[0] * K, a[1] * K, e[0] * K, e[1] * K, r);
      for (const [p, q, v, w] of [[x, a[0], e[0], 0], [y, a[1], e[1], 1]]) { const n = p - 2 * q + v, t = n ? (p - q) / n : -1; if (t > 0 && t < 1) { const m = ((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * v) * K; k[w] = Math.min(k[w], m); k[w + 2] = Math.max(k[w + 2], m); } }
      [x, y] = e; dazu(x * K, y * K); letzte = a;
    }
    const u = { ringe: ringe.filter((q) => q.length > 4), kasten: k }; s.umrisse.set(gid, u); return u;
  }
  function setzen(s, text) {
    const b = new hb.Buffer(); b.addText(text); b.guessSegmentProperties(); hb.shape(s.font, b);
    const p = b.getGlyphPositions(), aus = []; let x = 0;
    b.getGlyphInfos().forEach((g, i) => { if (g.codepoint === 0) throw new Error(`Zeichen fehlt in der Schrift: ${text}`); aus.push([g.codepoint, x + p[i].xOffset, p[i].yOffset]); x += p[i].xAdvance; });
    return aus;
  }
  return {
    laden(name, bytes) {
      if (da.has(name)) return;
      const b = bytes.getBuffer ? (() => { const g = bytes.getBuffer('u8'), d = g.data.slice(); g.release(); return d; })() : bytes;
      const face = new hb.Face(new hb.Blob(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))), font = new hb.Font(face), roh = new hb.Font(face); font.setScale(FEIN, FEIN);
      da.set(name, { font, roh, upem: face.upem, umrisse: new Map(), einzeln: new Map() });
    },
    da: (name) => da.has(name),
    /** Umrisse einer Zeile: {punkte, laengen} */
    ringe(name, text) {
      const s = da.get(name), alle = [];
      for (const [gid, x, y] of setzen(s, text)) for (const r of umriss(s, gid).ringe) alle.push([r, x * K, y * K]);
      let n = 0; for (const [r] of alle) n += r.length;
      const punkte = new Float64Array(n), laengen = new Int32Array(alle.length); let k = 0;
      alle.forEach(([r, x, y], i) => { laengen[i] = r.length / 2; for (let j = 0; j < r.length; j += 2) { punkte[k++] = r[j] + x; punkte[k++] = r[j + 1] + y; } });
      return { punkte, laengen };
    },
    kasten(name, text) {
      const s = da.get(name), k = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [gid, x, y] of setzen(s, text)) { const u = umriss(s, gid).kasten; if (u[0] > u[2]) continue; k[0] = Math.min(k[0], u[0] + x * K); k[1] = Math.min(k[1], u[1] + y * K); k[2] = Math.max(k[2], u[2] + x * K); k[3] = Math.max(k[3], u[3] + y * K); }
      return k;
    },
    /** Vorschub in Einheiten der Schrift, −1: Zeichen fehlt. */
    vorschub(name, ch) {
      const s = da.get(name); if (s.einzeln.has(ch)) return s.einzeln.get(ch);
      const g = s.roh.nominalGlyph(ch.codePointAt(0)), v = g ? s.roh.glyphHAdvance(g) : -1; s.einzeln.set(ch, v); return v;
    },
  };
}
