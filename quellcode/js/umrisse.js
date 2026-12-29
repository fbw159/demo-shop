/* Rechnen mit Umrissen, für die Schrift auf Disketten, Deckeln und Trikots (js/wunsch.js, js/trikots.js).
   Ein Umriss ist eine Liste von Ringen, ein Ring eine flache Liste [x0, y0, x1, y1, …]. Alle Längen in mm, y nach oben. */

/** Ringe aus den Daten (Hundertstelmillimeter: erster Punkt, danach die Schritte von Punkt zu Punkt). */
export const entpacke = (rr) => rr.map((r) => { const q = new Float64Array(r.length); let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; q[i] = x / 100; q[i + 1] = y / 100; } return q; });
/** Umrisse verkleinern, drehen (Bogenmaß) und verschieben. */
export function lege(rr, k, w, dx, dy) {
  const c = Math.cos(w) * k, s = Math.sin(w) * k;
  return rr.map((r) => { const q = new Float64Array(r.length); for (let i = 0; i < r.length; i += 2) { q[i] = r[i] * c - r[i + 1] * s + dx; q[i + 1] = r[i] * s + r[i + 1] * c + dy; } return q; });
}
export function grenzen(rr) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rr) for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
  return { x0, y0, x1, y1 };
}
export const weitester = (rr) => { let m = 0; for (const r of rr) for (let i = 0; i < r.length; i += 2) m = Math.max(m, r[i] * r[i] + r[i + 1] * r[i + 1]); return Math.sqrt(m); };
/** Kleinster Abstand zweier Umrisse; 0, wenn sie sich schneiden. Weiter als `bis` wird nicht genau gerechnet. */
export function abstand(a, b, bis = Infinity) {
  const A = grenzen(a), B = grenzen(b), luecke = Math.hypot(Math.max(0, A.x0 - B.x1, B.x0 - A.x1), Math.max(0, A.y0 - B.y1, B.y0 - A.y1));
  if (luecke >= bis) return luecke;
  let m = Infinity;
  const eins = (p, q) => {
    for (const r of p) for (let i = 0; i < r.length; i += 2) {
      const x = r[i], y = r[i + 1];
      for (const s of q) for (let j = 0, v = s.length - 2; j < s.length; v = j, j += 2) {
        const ex = s[j] - s[v], ey = s[j + 1] - s[v + 1], vx = x - s[v], vy = y - s[v + 1], t = Math.max(0, Math.min(1, (vx * ex + vy * ey) / Math.max(1e-18, ex * ex + ey * ey)));
        const u = vx - t * ex, w = vy - t * ey, d = u * u + w * w; if (d < m) m = d;
      }
    }
  };
  eins(a, b); eins(b, a);
  return m > 0 && schneidet(a, b) ? 0 : Math.sqrt(m);
}
export function schneidet(a, b) {
  const kreuz = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  for (const r of a) for (let i = 0, u = r.length - 2; i < r.length; u = i, i += 2) for (const s of b) for (let j = 0, v = s.length - 2; j < s.length; v = j, j += 2) {
    if (kreuz(r[u], r[u + 1], r[i], r[i + 1], s[v], s[v + 1]) * kreuz(r[u], r[u + 1], r[i], r[i + 1], s[j], s[j + 1]) < 0 && kreuz(s[v], s[v + 1], s[j], s[j + 1], r[u], r[u + 1]) * kreuz(s[v], s[v + 1], s[j], s[j + 1], r[i], r[i + 1]) < 0) return true;
  }
  return false;
}
export const zahl = (v) => String(Math.round(v * 100) / 100);
export const pfad = (rr) => rr.map((r) => { let d = ''; for (let i = 0; i < r.length; i += 2) d += `${i ? 'L' : 'M'}${zahl(r[i])} ${zahl(-r[i + 1])}`; return `${d}Z`; }).join('');
export const kreis = (r, x = 0, y = 0) => `M${zahl(x - r)} ${zahl(-y)}a${zahl(r)} ${zahl(r)} 0 1 0 ${zahl(2 * r)} 0a${zahl(r)} ${zahl(r)} 0 1 0 ${zahl(-2 * r)} 0Z`;
