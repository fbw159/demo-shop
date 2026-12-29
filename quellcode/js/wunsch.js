/* Text und Motive nach Wunsch: Disketten (Untersetzer 17) und Schraubdose mit eigenem Deckel (24); die Schallplatten (U19) stehen in platten.js, das selbst zusammengestellte Set (U20) in auswahl.js.
   Rechnet wie die Programme „Disketten erstellen.exe“ und „Schraubdose erstellen.exe“ – Gegenstücke sind lib/wunschtext.py, u17_disketten_wunschtext.py
   und m24_schraubdose_wunsch.py (B_Modelle/…/_generator). Was das Programm ablehnt, nimmt auch der Shop nicht an. Schriftumrisse, Motive und Maße stehen
   in daten/wunsch.json und kommen aus denselben Skripten (werkzeuge/wunsch_daten.py). Alle Längen in mm, y nach oben. */
import { abstand, grenzen, kreis, lege, pfad, weitester, zahl } from './umrisse.js';
import { D, KLEINSTE, LUFT, bogen, breite, gross, setzen, zeile } from './satz.js';
import './platten.js';
import './auswahl.js';

const H = window.HS, { modell, umriss, mass } = H.vorschau;

// ------------------------------------------------------------------ Disketten (u17_disketten_wunschtext.py)
const U = D.diskette, REIHE = [98, 102];                       // REIHE: Abstand der sechs Disketten im Bild (szenen2.py, leer_u17)
/** Schreiblinien; wo Schrift zu nah käme (Haken unter Ç und Ş), bleibt die Linie dort weg. */
function linien(rr) {
  let d = '';
  for (const y of U.linien) {
    const h = D.linie / 2, weg = [];
    for (const r of rr) { let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < r.length; i += 2) if (Math.abs(r[i + 1] - y) < h + LUFT) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); } if (x1 > x0) weg.push([x0 - LUFT, x1 + LUFT]); }
    let a = -U.xt;
    for (const [von, bis] of [...weg.sort((p, q) => p[0] - q[0]), [U.xt, U.xt]]) { const b = Math.min(von, U.xt); if (b - a >= 3) d += `M${zahl(a + h)} ${zahl(-y - h)}H${zahl(b - h)}a${h} ${h} 0 0 1 0 ${2 * h}H${zahl(a + h)}a${h} ${h} 0 0 1 0 ${-2 * h}Z`; a = Math.max(a, bis); }
  }
  return d;
}
modell.disketten = (f, o) => {
  const fehler = {}, hoehen = {}, stuecke = [];
  for (let i = 0; i < 6; i++) {
    const teile = [], dx = ((i % 3) - 1) * REIHE[0], dy = (0.5 - Math.floor(i / 3)) * REIHE[1];
    if (o.variante !== 'U17L') for (const [n, id] of [`o${i + 1}`, `u${i + 1}`].entries()) {
      const t = gross(f[id]);
      if (!t) continue;
      const z = zeile(t, U.cap[n], U.breite, U.sperren);
      if (z.zuviel) { fehler[id] = `Zu lang. Bitte um ${z.zuviel === 1 ? 'etwa ein' : `rund ${z.zuviel}`} Zeichen kürzen.`; hoehen[id] = KLEINSTE; continue; }
      hoehen[id] = z.cap;
      teile.push(...lege(z.ringe, 1, 0, -U.xt, U.y[n]));
    }
    stuecke.push({ d: pfad(teile) + linien(teile), dx, dy });
  }
  return { zeilen: [], pfade: stuecke.map((s) => [s.d, '#1a1b1d', s.dx, s.dy]), leer: 'u17', fehler, hoehen, text: Object.keys(hoehen).map((id) => gross(f[id])).join(', ') };
};

// ------------------------------------------------------------------ Schraubdose (m24_schraubdose_wunsch.py)
const S = D.dose, GR = { M24K: 'klein', M24M: 'mittel', M24G: 'gross' }, STUFEN = ['klein', 'mittel', 'gross'], motivringe = {};
/** Motiv als Umrisse, für den Abstand der Schrift. */
function motivumriss(name, stufe) {
  const k = name + stufe;
  return (motivringe[k] ||= S.motive[name][stufe][0].split('M').slice(1).map((t) => { const [a, rest] = t.split('l'), [x0, y0] = a.trim().split(' ').map(Number), z = (rest.match(/-?\d+/g) || []).map(Number), q = [x0 / 20, -y0 / 20]; let x = x0, y = y0; for (let i = 0; i < z.length; i += 2) { x += z[i]; y += z[i + 1]; q.push(x / 20, -y / 20); } return Float64Array.from(q); }));
}
/** Die größte Schrift, für die versuch(cap) etwas liefert; halbiert den Bereich wie das Programm. */
function groesste(l, versuch) { let a = 0, b = l.length, bester = null; while (a < b) { const m = (a + b) >> 1, e = versuch(l[m]); if (e) { b = m; bester = { ...e, cap: l[m] }; } else a = m + 1; } return bester; }
function bogenzeile(text, cap, sperren, innen, aussen, unten, motiv) {
  const g = grenzen(setzen(text, cap)), h = g.y1, t = Math.max(0, -g.y0);
  let r = unten ? aussen - t : aussen - h, z = null;
  for (let i = 0; i < 3; i++) { z = bogen(text, cap, r, unten, sperren); const zuviel = weitester(z.ringe) - aussen; if (zuviel <= 0.005) break; r -= zuviel + 0.005; }
  const knapp = cap > KLEINSTE ? 0 : 0.03;
  if ((unten ? r - h : r - t) >= innen + knapp) return z;
  return motiv && (unten ? r - cap : r) >= innen + knapp && abstand(z.ringe, motiv) >= LUFT + 0.04 ? z : null;
}
/** Text rings um das Motiv, beide Zeilen gleich groß; Punkte links und rechts, wenn es zwei sind. */
function bogentext(oben, unten, innen, aussen, motiv) {
  const zeilen = [[oben, false], [unten, true]].filter((z) => z[0]), l = [];
  for (let c = S.capBogen; c >= KLEINSTE - 0.001; c -= 0.25) l.push(c);
  const versuch = (weit, frei) => (cap) => {
    const satz = [], enger = cap > KLEINSTE ? 0 : 0.5;
    for (const [t, u] of zeilen) { const s = bogenzeile(t, cap, weit * cap, innen, aussen, u, frei); if (!s || s.winkel > S.winkelZeile - enger) return null; satz.push(s); }
    return satz.reduce((a, s) => a + s.winkel, 0) <= S.winkelSumme - enger ? { satz } : null;
  };
  const b = groesste(l, versuch(0.09)) || groesste(l, versuch(0)) || groesste(l, versuch(0, motiv));
  if (!b) return null;
  let d = pfad(b.satz.flatMap((s) => s.ringe));
  if (b.satz.length === 2) { const w = ((90 - (b.satz[0].winkel / 2 + 180 - b.satz[1].winkel / 2) / 2) * Math.PI) / 180, r = (innen + aussen) / 2; for (const s of [-1, 1]) d += kreis(S.punkt, s * r * Math.cos(w), r * Math.sin(w)); }
  return { d, cap: b.cap };
}
/** Eine oder zwei Zeilen in der Mitte, so groß wie möglich; die obere auf Wunsch in Schreibschrift. */
function mitteltext(z1, z2, frei, schreib) {
  const l = [];
  for (let c = Math.floor(S.capMitte * frei * 2) / 2; c >= (schreib ? S.capSchreib : KLEINSTE) - 0.001; c -= 0.5) l.push(c);
  const b20 = schreib ? mass(z1, 'schreib', 20) : null, spalten = schreib ? umriss(z1, b20) : null;
  return groesste(l, (cap) => {
    const k = cap / 20, cap2 = z2 ? Math.max(KLEINSTE, Math.floor((schreib ? 0.5 : S.zeile2) * cap * 2) / 2) : 0;
    // obere Zeile: waagerecht mittig, Grundlinie bei 0; für die Schreibschrift reichen höchster und tiefster Punkt je Spalte
    let a = schreib ? [Float64Array.from(spalten.flatMap(([x, o, u]) => [x * k, (o + (b20.y0 + b20.y1) / 2) * k, x * k, (u + (b20.y0 + b20.y1) / 2) * k]))] : setzen(z1, cap, 0.06 * cap);
    if (!schreib) a = lege(a, 1, 0, -breite(a) / 2, 0);
    let g = grenzen(a), dy = schreib ? -(g.y0 + g.y1) / 2 : -cap / 2, z = [];
    if (z2) {
      z = setzen(z2, cap2, 0.06 * cap2);
      z = lege(z, 1, 0, -breite(z) / 2, g.y0 - Math.max(1.8, 0.28 * cap) - grenzen(z).y1);
      g = grenzen([...a, ...z]); dy = -(g.y0 + g.y1) / 2;
    }
    const alle = lege([...a, ...z], 1, 0, 0, dy);
    if (weitester(alle) > frei - (cap > l.at(-1) ? 0 : schreib ? 0.3 : 0.05)) return null;
    return { cap2, d: pfad(schreib ? lege(z, 1, 0, 0, dy) : alle), schreib: schreib ? { t: z1, art: 'schreib', cap, sperren: 0, x: -((b20.x0 + b20.x1) / 2) * k, y: dy, b: b20 } : null };
  });
}
const hell = (hex) => { const f = (i) => { const x = parseInt(hex.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5); };
const kontrast = (a, b) => { const x = hell(a), y = hell(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const anzeige = (hex) => ({ '#FFFFFF': '#F6F7F5', '#000000': '#1D1E20' })[hex.toUpperCase()] || hex;          // reines Weiß und Schwarz gibt es bei Kunststoff nicht
modell.schraubdose = (f, o) => {
  const fehler = {}, name = GR[o.variante] || 'mittel', g = S.groessen[name], stufe = STUFEN.indexOf(name), nur = f.motiv === 'text', schreib = nur && f.schrift === 'schreib';
  let t1 = schreib ? String(f.oben || '').trim() : gross(f.oben), t2 = gross(f.unten), hinweis = '';
  if (nur && !t1) { t1 = schreib ? String(f.unten || '').trim() : t2; t2 = ''; }
  if (!nur && !stufe) t1 = t2 = '';                            // auf die kleine Dose passt nur Motiv oder Text
  const mit = !nur && Boolean(t1 || t2), aussen = mit ? g.r - S.ringText : g.ring, innen = aussen - g.linie;
  const ring = kreis(aussen) + kreis(innen), pfade = [], zeilen = [], wo = t1 && gross(t1).length >= t2.length ? 'oben' : 'unten';
  const passtAuf = (pr) => { for (let i = stufe + 1; i < 3; i++) if (pr(S.groessen[STUFEN[i]], i)) return ` Auf die ${i === 1 ? 'mittlere' : 'große'} Dose passt er.`; return ''; };
  let text = null, akzent = '';
  if (nur) {
    const frei = (q) => q.ring - q.linie - S.mitteLuft;
    if (t1) { text = mitteltext(t1, t2, frei(g), schreib); if (!text) fehler[wo] = `Der Text ist zu lang für diese Dose. Bitte kürzen${!t2 && t1.includes(' ') ? ' oder auf zwei Zeilen verteilen' : ''}.${passtAuf((q) => mitteltext(t1, t2, frei(q), schreib))}`; }
  } else {
    const st = 'SML'[mit ? stufe - 1 : stufe], satz = S.motive[f.motiv] || S.motive[Object.keys(S.motive)[0]], [m, a] = satz[mit && satz[`${st}o`] ? `${st}o` : st];
    if (mit) {
      const versuch = (q, i) => { const s = 'SML'[i - 1]; return bogentext(t1, t2, S.radius[s] + LUFT, q.r - S.ringText - q.linie - LUFT, motivumriss(f.motiv, satz[`${s}o`] ? `${s}o` : s)); };
      text = versuch(g, stufe);
      if (!text) fehler[wo] = `Der Text passt nicht rings um das Motiv. Bitte kürzen${!t1 || !t2 ? ' oder auf oben und unten verteilen' : ''}.${passtAuf(versuch)}`;
    }
    pfade.push([m, 'motiv', 0, 0, 0.05]); akzent = a;
  }
  const farbe = { dose: D.farben[f.dose] || D.farben.Kobaltblau, motiv: D.farben[f.motivfarbe] || D.farben.Weiß, akzent: D.farben[f.akzent] || D.farben['Sonnenblumen-Gelb'] };
  farbe.deckel = D.farben[f.deckel] || farbe.dose;
  const nameVon = (hex) => Object.keys(D.farben).find((k) => D.farben[k] === hex), k = kontrast(farbe.motiv, farbe.deckel);
  if (k < 1.8) fehler.motivfarbe = `${nameVon(farbe.motiv)} auf ${nameVon(farbe.deckel)} ist kaum zu sehen. Bitte wählen Sie eine andere Farbe.`;
  else if (k < 2.8) hinweis = `${nameVon(farbe.motiv)} auf ${nameVon(farbe.deckel)} hat wenig Kontrast. ${hell(farbe.deckel) > 0.25 ? 'Auf hellen Farben besser Schwarz oder Nachtblau.' : 'Auf dunklen Farben besser Weiß oder Sonnenblumen-Gelb.'}`;
  if (akzent && kontrast(farbe.akzent, farbe.deckel) < 1.05) fehler.akzent = 'Der Akzent hat dieselbe Farbe wie der Deckel und wäre nicht zu sehen. Bitte wählen Sie eine andere.';
  pfade.push([ring + (text ? text.d : ''), 'motiv']);
  if (akzent) pfade.push([akzent, 'akzent', 0, 0, 0.05]);
  if (text && text.schreib) zeilen.push({ ...text.schreib, farbe: anzeige(farbe.motiv) });
  return {
    zeilen, pfade: pfade.map(([d, c, ...rest]) => [d, anzeige(farbe[c]), ...rest]), flaechen: [[g.umriss[0], anzeige(farbe.dose)], [g.umriss[1], anzeige(farbe.deckel)]], leer: `m24${name[0]}`, schattiert: true,
    fehler, hinweis, text: [nur ? '' : f.motiv, t1, t2].filter(Boolean).join(', '), hoehen: text ? { oben: text.cap, unten: text.cap2 || text.cap } : {},
  };
};
H.wunsch = { gross, setzen, breite, zeile, bogentext, mitteltext, kontrast, D };
