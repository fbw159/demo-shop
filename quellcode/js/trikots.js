/* Untersetzer „Trikots“ (Set 18): Vorschau und Auswahl von Muster, Farben, Nummern und Namen.
   Rechnet wie trikots.py und kabine.py (Generator der Untersetzer): Was das Skript ablehnt, nimmt auch der Shop nicht an. Umrisse, Muster, Ziffern und
   Buchstaben stehen in daten/trikots.json und kommen aus denselben Skripten (werkzeuge/trikot_daten.py). Alle Längen in mm, y nach oben;
   die fertigen Pfade in den Daten haben das Raster 1/20 mm und zeigen nach unten. */
/* global TRIKOTS */
import { abstand, entpacke, grenzen, lege, pfad, zahl } from './umrisse.js';
import { licht } from './licht.js';
import { HOECHSTENS, anzahl, eigenes, mannschaft, trikots, zusammen } from './trikot-text.js';

const D = TRIKOTS, H = window.HS, { h, $, $$ } = H, KNAPP = 0.15;                  // KNAPP: So viel strenger ist der Shop als das Skript
const WEISS = 'Weiß', FREI = 3;                                                    // neben Weiß passen drei Farben in den Farbwechsler
const NAME_Y = 25.2, NUMMER_Y = -9, OHNE_Y = -2.5, KONTUR = 2;

// ------------------------------------------------------------------ Farben
const hell = (hex) => { const f = (i) => { const x = parseInt(hex.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5); };
const kontrast = (a, b) => { const x = hell(D.farben[a] || '#FFFFFF'), y = hell(D.farben[b] || '#FFFFFF'); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const anzeige = (name) => ({ '#FFFFFF': '#F6F7F5', '#000000': '#1D1E20' })[(D.farben[name] || '#FFFFFF').toUpperCase()] || D.farben[name];          // reines Weiß und Schwarz gibt es bei Kunststoff nicht
/** Farbe der Kontur um Nummer und Name: das Trikot, auf gemusterten Trikots die zweite Farbe, wenn die Nummer darauf besser zu lesen ist (trikots.lesen). */
const rand = (t) => (D.muster[t.muster].unruhig && (kontrast(t.c, t.a) < D.lesbar || kontrast(t.c, t.b) > 1.6 * kontrast(t.c, t.a)) ? t.b : t.a);
const lesbar = (t) => kontrast(t.c, rand(t)) >= D.lesbar;
/** Farben eines Trikots außer Weiß. */
const farbenVon = (t) => [t.a, t.b, t.c].filter((x) => x !== WEISS);

// ------------------------------------------------------------------ Schrift
const gross = (t) => String(t || '').normalize('NFC').replace(/[ßẞ]/g, 'SS').replace(/ı/g, 'I').toUpperCase().split(/\s+/).filter(Boolean).join(' ');
const umrisse = {};
const zeichen = (ch) => (umrisse[ch] ||= D.schrift[ch] ? { vor: D.schrift[ch][0], ringe: entpacke(D.schrift[ch][1]) } : { vor: 0, ringe: [] });
/** Zeile, waagerecht und auf halber Versalhöhe mittig: {ringe, breite, oben, unten}. Kommen sich zwei Buchstaben näher als 1,06 mm, rückt der zweite weiter. */
function zeile(text, hoch) {
  const k = hoch / D.klein, alle = [];
  let x = 0, davor = null;
  for (const ch of text) {
    if (ch === ' ') { x += 0.24 * hoch; continue; }
    const z = zeichen(ch);
    if (!z.ringe.length) continue;
    let g = lege(z.ringe, k, 0, x, 0);
    for (let i = 0; i < 12 && davor; i++) { const d = abstand(g, davor, D.luecke); if (d >= D.luecke) break; x += D.luecke - d + 0.02; g = lege(z.ringe, k, 0, x, 0); }
    alle.push(...g); davor = g;
    x += z.vor * k + 0.05 * hoch;
  }
  if (!alle.length) return { ringe: [], breite: 0, oben: 0, unten: 0 };
  const b = grenzen(alle), ringe = lege(alle, 1, 0, -(b.x0 + b.x1) / 2, -hoch / 2);
  return { ringe, breite: b.x1 - b.x0, oben: b.y1 - hoch / 2, unten: b.y0 - hoch / 2 };
}
const zuviel = (text, platz, breite) => Math.max(1, Math.ceil([...text].length * (1 - platz / breite) - 0.15));
const kuerzen = (n) => `Zu lang. Bitte um ${n === 1 ? 'etwa ein' : `rund ${n}`} Zeichen kürzen.`;
const merken = new Map();
const gemerkt = (k, f) => { if (!merken.has(k)) { if (merken.size > 300) merken.clear(); merken.set(k, f()); } return merken.get(k); };
/** Name so groß wie möglich, 10 bis 8,5 mm hoch: {d, breite, oben, hoch} oder {zuviel}. */
const namenszug = (text) => gemerkt(`n${text}`, () => {
  for (let hoch = D.gross; ;) {
    const z = zeile(text, hoch), letzte = hoch <= D.klein + 1e-6;
    if (z.breite <= D.breit - (letzte ? KNAPP : 0)) return { d: pfad(z.ringe), breite: z.breite, oben: z.oben, hoch };
    if (letzte) return { zuviel: zuviel(text, D.breit, z.breite) };
    hoch = Math.round(Math.max(D.klein, Math.min(hoch - 0.1, (hoch * D.breit) / z.breite + 0.05)) * 100) / 100;
  }
});
/** Aufschrift der Kabine: 9,4 bis 8,5 mm hoch, mit Akzenten etwas kleiner. */
const aufschrift = (text) => gemerkt(`s${text}`, () => {
  const K = D.kabine;
  for (let hoch = K.gross; ; hoch = Math.round((hoch - 0.1) * 10) / 10) {
    const z = zeile(text, hoch), letzte = hoch < K.klein + 0.05;
    if ((z.breite <= K.platz - (letzte ? KNAPP : 0) && z.oben - z.unten <= K.luft) || letzte) return z.breite > K.platz - (letzte ? KNAPP : 0) ? { zuviel: zuviel(text, K.platz, z.breite) } : { d: pfad(z.ringe), hoch, mitte: (z.oben + z.unten) / 2 };
  }
});

// ------------------------------------------------------------------ Ein Trikot zeichnen (trikots.Trikot.bild)
const p = (d, farbe, mehr = '') => (d ? `<path d="${d}" fill="${farbe}"${mehr}/>` : '');
/** Ziffern nebeneinander, Mitte bei 0/0: [{d, x, huelle}] in der Größe der Daten, dazu der Maßstab k. */
function nummer(nr, hoch) {
  let x = 0;
  const l = [...nr].map((z) => { const [b, d, huelle] = D.ziffern[z], s = { d, x, huelle }; x += b + 0.085 * D.hoch; return s; }), w = x - 0.085 * D.hoch, k = hoch / D.hoch;
  return { k, l: l.map((s) => ({ ...s, x: s.x - w / 2 })) };
}
/** Abstand eines Punkts zur Fläche hinter einer Ziffer (Vieleck), innen 0. */
function neben(q, x, y) {
  let drin = false, m = Infinity;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [ax, ay] = q[j], [bx, by] = q[i];
    if ((by > y) !== (ay > y) && x < ((ax - bx) * (y - by)) / (ay - by) + bx) drin = !drin;
    const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
    m = Math.min(m, (x - ax - t * ex) ** 2 + (y - ay - t * ey) ** 2);
  }
  return drin ? 0 : Math.sqrt(m);
}
/** Ränder der Fläche, in der w > 0 ist (Marching Squares): Listen von Rasterpunkten [x, y], zwischen den Punkten geteilt. */
function rundum(w, B, T) {
  const weiter = new Map(), ort = (k) => { const i = k >> 1, x = i % B, y = (i - x) / B, j = k & 1 ? i + B : i + 1, t = w[i] / (w[i] - w[j]); return k & 1 ? [x, y + t] : [x + t, y]; };
  for (let y = 0; y < T - 1; y++) for (let x = 0; x < B - 1; x++) {
    const i = y * B + x, a = w[i] > 0, b = w[i + 1] > 0, c = w[i + B + 1] > 0, e = w[i + B] > 0; if (a === b && b === c && c === e) continue;
    // Kanten der Zelle: unten, rechts, oben, links; die Fläche liegt links vom Weg
    const kante = [2 * i, 2 * (i + 1) + 1, 2 * (i + B), 2 * i + 1], ein = [], aus = [], eck = [a, b, c, e];
    for (let k = 0; k < 4; k++) if (eck[k] && !eck[(k + 1) % 4]) ein.push(k); else if (!eck[k] && eck[(k + 1) % 4]) aus.push(k);
    for (const k of ein) { const z = aus.length > 1 ? aus.find((q) => q === (k + 3) % 4) ?? aus[0] : aus[0]; weiter.set(kante[k], kante[z]); }
  }
  const wege = [];
  while (weiter.size) { const [s] = weiter.keys(), r = []; let k = s; while (weiter.has(k)) { r.push(ort(k)); const n = weiter.get(k); weiter.delete(k); k = n; } if (r.length > 3) wege.push(r); }
  return wege;
}
/** Abstand jedes Rasterpunkts zum nächsten Punkt, für den an[i] gilt, im Quadrat (Felzenszwalb und Huttenlocher). */
function abstaende(an, B, T) {
  const f = new Float64Array(B * T), n = Math.max(B, T), v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n), e = new Float64Array(n);
  for (let i = 0; i < f.length; i++) f[i] = an[i] ? 0 : 1e9;
  const eins = (l) => {
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < l; q++) { let s; do { const w = v[k]; s = (d[q] + q * q - d[w] - w * w) / (2 * q - 2 * w); } while (s <= z[k] && --k > -1); v[++k] = q; z[k] = s; z[k + 1] = Infinity; }
    for (let q = 0, i = 0; q < l; q++) { while (z[i + 1] < q) i++; e[q] = (q - v[i]) ** 2 + d[v[i]]; }
  };
  for (let x = 0; x < B; x++) { for (let y = 0; y < T; y++) d[y] = f[y * B + x]; eins(T); for (let y = 0; y < T; y++) f[y * B + x] = e[y]; }
  for (let y = 0; y < T; y++) { for (let x = 0; x < B; x++) d[x] = f[y * B + x]; eins(B); for (let x = 0; x < B; x++) f[y * B + x] = e[x]; }
  return f;
}
const S = 0.5, FX = 48, FU = -42, FO = 42;                      // Raster für das Feld hinter Nummer und Name: Schritt, halbe Breite, unten, oben
/** Feld hinter Nummer und Name: 2 mm um jede Ziffer, dazu der Kasten hinter dem Namen. Kerben, in die kein Kreis mit 4 mm Radius passt, sind geschlossen,
    Löcher auch (malen.fuellen, mindest.ohne_kleine_loecher). Liefert {drin(x, y), d}: d füllt nur die geschlossenen Stellen. */
const feld = (nr, hoch, y0, kasten) => gemerkt(`f${nr}|${hoch}|${y0}|${kasten ? [kasten.b, kasten.y0, kasten.y1].map(zahl) : ''}`, () => {
  const n = nummer(nr, hoch), q = n.l.map((s) => s.huelle.map(([a, b]) => [(a + s.x) * n.k, (b - D.hoch / 2) * n.k + y0])), B = (2 * FX) / S + 1, T = (FO - FU) / S + 1, weit = new Uint8Array(B * T), nah = new Float32Array(B * T);
  for (let j = 0; j < T; j++) for (let i = 0; i < B; i++) {
    const x = i * S - FX, y = j * S + FU;
    let a = Math.min(99, ...q.map((l) => neben(l, x, y) - KONTUR));
    if (kasten) { const u = Math.abs(x) - kasten.b / 2 + 2, w = Math.max(kasten.y0 + 2 - y, y - kasten.y1 + 2); a = Math.min(a, Math.hypot(Math.max(u, 0), Math.max(w, 0)) - 2 + Math.min(0, Math.max(u, w))); }
    weit[j * B + i] = a > 4 ? 1 : 0; nah[j * B + i] = -a;
  }
  const zu = abstaende(weit, B, T), voll = new Uint8Array(B * T);
  for (let i = 0; i < voll.length; i++) { const tief = Math.sqrt(zu[i]) * S - 4.15; voll[i] = nah[i] >= 0 || tief >= 0 ? 1 : 0; nah[i] = Math.max(nah[i], tief - 0.2); }
  // was von außen nicht zu erreichen ist, sind Löcher
  const aussen = new Uint8Array(B * T), stapel = [0]; aussen[0] = 1;
  while (stapel.length) { const i = stapel.pop(), x = i % B; for (const [k, geht] of [[i - 1, x > 0], [i + 1, x < B - 1], [i - B, i >= B], [i + B, i < B * (T - 1)]]) if (geht && !aussen[k] && !voll[k]) { aussen[k] = 1; stapel.push(k); } }
  // Rand der geschlossenen Fläche, 0,15 mm innen: Wo Ziffer oder Kasten selbst den Rand bilden, liegt er darunter
  const wert = new Float64Array(B * T), oben = kasten ? Math.round((kasten.y0 - FU) / S) + 1 : T;
  for (let i = 0; i < wert.length; i++) wert[i] = i >= oben * B ? -1 : aussen[i] ? Math.min(-1e-3, Math.sqrt(zu[i]) * S - 4.15) : Math.max(1e-3, Math.min(4, Math.sqrt(zu[i]) * S - 4.15));
  const d = rundum(wert, B, T).map((r) => `M${r.map(([x, y]) => `${zahl(x * S - FX)} ${zahl(-y * S - FU)}`).join('L')}Z`).join('');
  // Liegt der Punkt im Feld? Zwischen den Rasterpunkten geteilt, damit ein Streifen, der das Feld nur berührt, stehen bleibt
  const drin = (x, y) => {
    const u = (x + FX) / S, v = (y - FU) / S, i = Math.floor(u), j = Math.floor(v), k = j * B + i, s = u - i, t = v - j; if (i < 0 || i >= B - 1 || j < 0 || j >= T - 1) return false;
    return !aussen[k] && !aussen[k + 1] && !aussen[k + B] && !aussen[k + B + 1] || (nah[k] * (1 - s) + nah[k + 1] * s) * (1 - t) + (nah[k + B] * (1 - s) + nah[k + B + 1] * s) * t > 0;
  };
  return { d, drin };
});
/** Der Teil des Trikots mit |x| < b und y > unten als Pfad (Sutherland und Hodgman). */
function ausschnitt(b, unten) {
  let q = D.punkte;
  for (const f of [([x]) => b - x, ([x]) => x + b, ([, y]) => y - unten]) q = q.flatMap((v, i) => { const u = q[(i + q.length - 1) % q.length], a = f(u), e = f(v), o = []; if ((a >= 0) !== (e >= 0)) { const t = a / (a - e); o.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]); } if (e >= 0) o.push(v); return o; });
  return q.length ? `M${q.map(([x, y]) => `${zahl(x)} ${zahl(-y)}`).join('L')}Z` : '';
}
/** Nadelstreifen: Was das Feld anschneidet, fällt ganz weg, kurze Reste auch. */
function nadeln(M, drin, farbe) {
  const HALB = 0.7, KANTE = 0.62, Q = 0.25;
  let aus = '';
  for (const [x, von, bis] of M.striche) for (let y = von, a = von; y <= bis + Q; y += Q) {
    if (!(y > bis || drin(x - KANTE, y) || drin(x, y) || drin(x + KANTE, y))) continue;
    const e = Math.min(y - Q, bis); if (e - a > 5.7) aus += `<rect x="${zahl(x - HALB)}" y="${zahl(-e)}" width="1.4" height="${zahl(e - a)}" fill="${farbe}"/>`;
    a = y + Q;
  }
  return aus;
}
const FEIN = ' transform="scale(.05)"';
/** Das Trikot als SVG, Mitte bei 0/0, in mm. t = {nr, name, muster, a, b, c} */
function malen(t) {
  const M = D.muster[t.muster] || D.muster.Uni, [a, b, c] = [t.a, t.b, t.c].map(anzeige), r = anzeige(rand(t)), W = anzeige(WEISS);
  const nr = /^\d{1,2}$/.test(t.nr) ? t.nr : '', text = gross(t.name), name = text ? namenszug(text) : null, da = name && name.d;
  // Ohne Namen wird die Nummer größer; zweistellig bleibt sie zwischen den Seitenstreifen
  const hoch = da ? 46 : nr.length === 2 ? (M.art === 'seiten' ? 46 : 50) : 54, y = da ? NUMMER_Y : OHNE_Y, n = nummer(nr, hoch);
  const um = M.unruhig || (M.grenze && kontrast(t.c, t.b) < 4);
  let kasten = null, grund = '', F = null;
  if (um && da && M.unruhig) {                                   // hinter dem Namen ein ruhiges Feld, das unten an die Kontur der Nummer anschließt
    const oben = NAME_Y + name.oben, breit = name.breite + 5;
    kasten = { y1: M.art === 'streifen' ? 50 : oben < 32 ? oben + 2.2 : 39.4, y0: M.art !== 'ringe' ? 16 : rand(t) === t.b ? 12 : 14.6, b: M.art === 'streifen' && breit > 57 ? 90 : breit };
  }
  if (um) {
    F = feld(nr, hoch, y, kasten);
    grund = p(F.d, r, ' stroke="none"');
    for (const s of n.l) grund += `<path d="M${s.huelle.map(([u, v]) => `${zahl(u)} ${zahl(-v)}`).join('L')}Z" transform="translate(0 ${-y}) scale(${zahl(n.k)}) translate(${zahl(s.x)} ${D.hoch / 2})" stroke-width="${zahl((2 * KONTUR) / n.k)}"/>`;
    if (kasten && kasten.y1 > 40) grund += p(ausschnitt(kasten.b / 2, kasten.y0), r, ' stroke="none"');          // bis über die Schultern, am Umriss abgeschnitten
    else if (kasten) grund += `<rect x="${zahl(-kasten.b / 2)}" y="${zahl(-kasten.y1)}" width="${zahl(kasten.b)}" height="${zahl(kasten.y1 - kasten.y0)}" rx="2" stroke="none"/>`;
    else if (da) grund += `<path d="${name.d}" transform="translate(0 ${-NAME_Y})" stroke-width="${2 * KONTUR}"/>`;
    grund = `<g fill="${r}" stroke="${r}" stroke-linejoin="round">${grund}</g><g${FEIN}>${p(D.teile.aermel, a)}${p(M.aermel, b)}</g>`;          // die Ärmel liegen über dem Feld
  }
  return `<g${FEIN}>${p(D.umriss, a)}${p(M.flaeche, b)}</g>${M.striche ? nadeln(M, F.drin, b) : ''}${grund}<g${FEIN}>${p(D.teile.naht, t.a === WEISS ? b : W)}${p(D.teile.kragen, b)}${p(D.teile.buendchen, b)}</g>`
    + n.l.map((s) => p(s.d, c, ` transform="translate(0 ${-y}) scale(${zahl(n.k)}) translate(${zahl(s.x)} ${D.hoch / 2}) scale(.05)"`)).join('')
    + (da ? p(name.d, c, ` transform="translate(0 ${-NAME_Y})"`) : '') + `<g${FEIN}>${p(D.rand, W, ' fill-rule="evenodd"')}</g>`;
}
/** Die Kabine von vorn: Pfosten und Schild in der dunkelsten Farbe des Sets, davor Bank, Haken und Schrift in Weiß. Mitte bei 0/0. */
function kabine(text, farbe) {
  const K = D.kabine, W = anzeige(WEISS), s = aufschrift(text), oben = K.hoehe / 2;
  return `<g transform="translate(0 ${zahl(oben)})"><g${FEIN}>${p(K.dunkel, anzeige(farbe))}${p(K.hell, W)}</g>${s.d ? `<g transform="translate(0 ${zahl(-(K.schild - s.mitte))})">${p(s.d, '#000', ' transform="translate(.35 .5)" opacity=".28"')}${p(s.d, W)}</g>` : ''}</g>`;
}
const dunkelste = (l) => l.flatMap(farbenVon).reduce((m, x) => (kontrast(x, WEISS) > kontrast(m, WEISS) ? x : m), l.flatMap(farbenVon)[0] || 'Schwarz');

// ------------------------------------------------------------------ Das ganze Set
/** Plätze: die Kabine in der Mitte, die Trikots darum herum; im breiten Bild (Handy) steht sie links. Liefert {b, h, kabine:[x, y], plaetze:[[x, y] …]} */
function aufstellung(n, breit) {
  const B = 121, T = 100, K = 118, HK = 135;
  if (breit) { const s = n / 2, b = K + s * B; return { b, h: 2 * T, kabine: [K / 2 - b / 2, 0], plaetze: Array.from({ length: n }, (_, i) => [K + (i % s + 0.5) * B - b / 2, (i < s ? -0.5 : 0.5) * T]) }; }
  const x = (K + B) / 2, l = [-x, x];
  if (n === 4) return { b: K + 2 * B, h: 2 * T, kabine: [0, 0], plaetze: [-0.5, 0.5].flatMap((y) => l.map((q) => [q, y * T])) };
  if (n === 6) return { b: K + 2 * B, h: 3 * T, kabine: [0, 0], plaetze: [-1, 0, 1].flatMap((y) => l.map((q) => [q, y * T])) };
  const y = (HK + T) / 2; return { b: K + 2 * B, h: HK + 2 * T, kabine: [0, 0], plaetze: [[-x, -y], [0, -y], [x, -y], [-x, 0], [x, 0], [-x, y], [0, y], [x, y]] };
}
H.vorschau.modell.trikots = (f, o) => {
  const l = trikots(f, o.variante), fehler = {}, schild = gross(f.schild) || 'KABINE', farben = new Set();
  for (const t of l) {
    const wo = t.eigen ? `e${t.i}` : null, name = gross(t.name);
    if (!/^\d{1,2}$/.test(t.nr)) fehler[`z${t.i}`] = 'Bitte eine Zahl von 0 bis 99.'; else if (t.nr === '88') fehler[`z${t.i}`] = 'Die 88 drucken wir nicht.';
    if (name) { const z = namenszug(name); if (z.zuviel) fehler[`t${t.i}`] = kuerzen(z.zuviel); }
    if (!lesbar(t)) fehler[wo || 'c'] = `${t.c} auf ${rand(t)} ist kaum zu lesen. Bitte wählen Sie für Nummer und Name eine andere Farbe.`;
    else if (D.muster[t.muster].art !== 'uni' && t.a === t.b) fehler[wo || 'b'] = 'Beide Farben sind gleich, das Muster wäre nicht zu sehen. Bitte wählen Sie eine andere.';
    const neu = farbenVon(t).filter((x) => !farben.has(x)); neu.forEach((x) => farben.add(x));
    if (neu.length && farben.size > FREI) fehler[wo || 'a'] = `Neben Weiß passen nur drei Farben in ein Set, das wären ${farben.size}.`;
  }
  { const z = aufschrift(schild); if (z.zuviel) fehler.schild = kuerzen(z.zuviel); }
  return { zeilen: [], fehler, farben: [...farben], text: `${l.map((t) => `${t.nr} ${gross(t.name)}`.trim()).join(', ')}, Kabine: ${schild}`, zeichne: (e, alt) => zeichne(e, l, schild, o, alt) };
};
/** Ein einzelnes Trikot für die Namensprobe der Startseite, in den Farben, mit denen die Auswahl beginnt. Zu lange Namen werden gekürzt. */
H.vorschau.modell.trikot = (f, o) => {
  let name = gross(f.name); while (name && namenszug(name).zuviel) name = H.passend(name, [...name].length - 1).trim();
  const p = Object.fromEntries(H.K.U18.felder.filter((x) => x.wahl).map((x) => [x.id, x.vor || x.wahl[0][0]])), t = { i: 1, nr: String(H.K.U18.felder.find((x) => x.id === 'z1').wert), name, muster: p.muster, a: p.a, b: p.b, c: p.c };
  return { zeilen: [], fehler: {}, text: `Trikot mit der Nummer ${t.nr}${name ? ` und dem Namen ${name}` : ''}`, zeichne: (e, alt) => {
    const svg = e.lastChild, b = X1 - X0 + 8, h = Y1 - Y0 + 8; e.firstChild.hidden = true; e.classList.add('team'); e.style.setProperty('--r', (b / h).toFixed(4));
    svg.setAttribute('viewBox', `${zahl(X0 - 4)} ${zahl(-Y1 - 4)} ${zahl(b)} ${zahl(h)}`); svg.removeAttribute('aria-hidden'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', alt);
    svg.innerHTML = malen(t) + (licht('u18t', o.klein) || '');
  } };
};
function zeichne(e, l, schild, o, alt) {
  const A = aufstellung(l.length, o.breit), bilder = !o.klein || e.clientWidth > 90, svg = e.lastChild;
  e.firstChild.hidden = true; e.classList.add('team'); e.style.setProperty('--r', (A.b / A.h).toFixed(4));
  svg.setAttribute('viewBox', `${zahl(-A.b / 2)} ${zahl(-A.h / 2)} ${zahl(A.b)} ${zahl(A.h)}`);
  svg.removeAttribute('aria-hidden'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', alt);
  svg.innerHTML = `<g transform="translate(${A.kabine.map(zahl).join(' ')})">${kabine(schild, dunkelste(l))}${bilder ? licht('u18k', o.klein) || '' : ''}</g>`
    + l.map((t, n) => `<g transform="translate(${A.plaetze[n].map(zahl).join(' ')})" data-trikot="${t.i}">${malen(t)}${bilder ? licht('u18t', o.klein) || '' : ''}${o.aktiv === t.i ? `<path d="${D.umriss}"${FEIN} fill="none" stroke="#0a2989" stroke-width="28" stroke-linejoin="round"/>` : ''}</g>`).join('');
}

// ------------------------------------------------------------------ Auswahl auf der Produktseite
const tupfer = (x) => (x === WEISS ? '#FFFFFF' : anzeige(x));          // Farbfelder wie in daten/produkte.mjs
const [X0, Y0, X1, Y1] = D.kasten;
/** Kleines Bild eines Trikots, zum Beispiel neben Nummer und Name. */
const mini = (t) => `<svg viewBox="${X0 - 1.5} ${-Y1 - 1.5} ${X1 - X0 + 3} ${Y1 - Y0 + 3}" aria-hidden="true">${malen(t)}</svg>`;
const setze = (e, html) => { if (e && e.stand !== html) { e.stand = html; e.innerHTML = html; } };

function auswahl(form, ruf) {
  const feld = (id) => $(`[data-feld="${id}"]`, form), ort = (i) => $(`li[data-trikot="${i}"]`, form), stand = $('[data-farbstand]', form);
  const MUSTER = $$('[data-feld="muster"]', form).map((e) => e.value), FARBEN = $$('[data-feld="a"]', form).map((e) => e.value);          // zur Wahl steht, was in daten/produkte.mjs steht
  let F = {}, V = '', offen = 0;
  const alle = () => trikots(F, V);
  /** Farben, die ohne dieses Trikot (oder ohne die gemeinsame Auswahl, i = 0) schon im Set sind. */
  const andere = (i) => new Set(alle().filter((t) => (i ? t.i !== i : t.eigen)).flatMap(farbenVon));
  /** Sperrt Farben, mit denen es mehr als drei neben Weiß würden. w = [Muster, a, b, c], stelle = 1, 2 oder 3 */
  function sperren(knoepfe, w, stelle, da) {
    let zu = 0;
    for (const e of knoepfe) { const q = w.slice(); q[stelle] = e.value; const s = new Set([...da, ...q.slice(1).filter((x) => x !== WEISS)]), sperr = !e.checked && s.size > FREI; e.disabled = sperr; e.parentElement.title = sperr ? `${e.value}: Im Set sind schon drei Farben` : e.value; zu += sperr; }
    return zu;
  }
  const muster = (name, wert, t) => h('div.muster-reihe', null, MUSTER.map((m) => { const s = h('span'), k = h('span', { html: mini({ ...t, muster: m, nr: '', name: '' }) }); s.append(k, h('small', { html: silben(m) })); return h('label', null, h('input', { type: 'radio', name, value: m, checked: m === wert }), s); }));
  const farbe = (name, titel, wert) => h('fieldset.farbwahl', null, h('legend', null, `${titel}: `, h('span', { 'data-gewaehlt': true }, wert)), h(`div.farben${FARBEN.length > 10 ? '.zwoelf' : FARBEN.length > 8 ? '.neun' : ''}`, null, FARBEN.map((x) => h('label', { title: x }, h('input', { type: 'radio', name, value: x, 'aria-label': x, checked: x === wert }), h('span', { style: `--c:${tupfer(x)}` })))));
  /** Eigenes Muster und eigene Farben für ein Trikot: klappt unter seiner Zeile auf. */
  function klappe(i, auf) {
    const o = ort(i), k = $('.eigen', o), knopf = $('[data-anders]', o);
    if (!auf) { k.hidden = true; k.replaceChildren(); knopf.setAttribute('aria-expanded', 'false'); if (offen === i) offen = 0; return; }
    if (offen && offen !== i) klappe(offen, false);
    offen = i;
    const w = eigenes(F, i) || mannschaft(F), n = `eigen-${i}`, t = { a: w[1], b: w[2], c: w[3] };
    k.replaceChildren(muster(`${n}-0`, w[0], t), farbe(`${n}-1`, 'Trikot', w[1]), farbe(`${n}-2`, 'Zweite Farbe', w[2]), farbe(`${n}-3`, 'Nummer und Name', w[3]), h('p.leise.eigen-hinweis', { hidden: true }, 'Blasse Farben gehen nicht: Neben Weiß passen drei Farben in ein Set.'),
      h('div.knopfreihe', null, h('button.knopf.klein.still', { type: 'button', onclick: () => { feld(`e${i}`).value = ''; klappe(i, false); melde(i); knopf.focus(); } }, 'Wieder wie alle'), h('button.knopf.klein', { type: 'button', onclick: () => { klappe(i, false); knopf.focus(); } }, 'Fertig')));
    k.hidden = false; knopf.setAttribute('aria-expanded', 'true');
    k.onchange = (e) => { if (e.target.type !== 'radio') return; feld(`e${i}`).value = zusammen([0, 1, 2, 3].map((q) => $(`[name="${n}-${q}"]:checked`, k).value)); melde(i); };
    pflege(i);
  }
  const melde = (i) => feld(`e${i}`).dispatchEvent(new Event('input', { bubbles: true }));
  /** Aufgeklappte Auswahl an den Stand anpassen: Muster in den gewählten Farben, Namen der Farben, gesperrte Farben. */
  function pflege(i) {
    const k = $('.eigen', ort(i)), n = `eigen-${i}`, w = [0, 1, 2, 3].map((q) => $(`[name="${n}-${q}"]:checked`, k).value), da = andere(i);
    let zu = 0;
    for (const e of $$(`[name="${n}-0"]`, k)) setze($('span > span', e.parentElement), mini({ muster: e.value, a: w[1], b: w[2], c: w[3], nr: '', name: '' }));
    for (const q of [1, 2, 3]) { const l = $$(`[name="${n}-${q}"]`, k); $('[data-gewaehlt]', l[0].closest('fieldset')).textContent = w[q]; zu += sperren(l, w, q, da); }
    $('.eigen-hinweis', k).hidden = !zu;
  }
  for (let i = 1; i <= HOECHSTENS; i++) {
    const o = ort(i);
    $('[data-anders]', o).addEventListener('click', () => klappe(i, $('.eigen', o).hidden));
    $('.trikot-bild', o).addEventListener('click', () => klappe(i, $('.eigen', o).hidden));
    // aus „10.“ oder „Nr. 7“ wird die Zahl
    feld(`z${i}`).addEventListener('input', (e) => { const t = e.target.value.replace(/\D/g, '').slice(0, 2); if (t !== e.target.value) e.target.value = t; }, true);
  }
  // Ein Trikot im großen Bild anklicken: zu seiner Zeile
  document.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('.live g[data-trikot]'); if (g) { const t = feld(`t${g.dataset.trikot}`); t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
  form.addEventListener('focusin', (e) => { const o = e.target.closest('.trikot'); ruf.aktiv = o ? Number(o.dataset.trikot) : 0; ruf(); });
  return {
    /** Nach jeder Eingabe: kleine Bilder, Stand der Farben, Sperren. */
    zeige(f, v) {
      F = f; V = v;
      const w = mannschaft(f), t = { a: w[1], b: w[2], c: w[3], nr: '', name: '' }, l = alle();
      for (const e of $$('[data-feld="muster"]', form)) setze($('span > span', e.parentElement), mini({ ...t, muster: e.value }));
      ['a', 'b', 'c'].forEach((id, n) => sperren($$(`[data-feld="${id}"]`, form), w, n + 1, andere(0)));
      for (const x of l) { const o = ort(x.i); setze($('.trikot-bild', o), mini(x)); o.classList.toggle('anders', x.eigen); $('[data-anders]', o).textContent = x.eigen ? 'Eigene Farben ändern' : 'Eigene Farben'; }
      if (offen > l.length) klappe(offen, false); else if (offen) pflege(offen);
      const farben = [...new Set(l.flatMap(farbenVon))], frei = FREI - farben.length;
      setze(stand, `Farben im Set: ${[WEISS, ...farben].map((x) => `<span class="nu"><i style="--c:${tupfer(x)}"></i>${x}</span>`).join(', ')}. ${['Mehr passen nicht hinein.', 'Eine weitere ist möglich.', 'Zwei weitere sind möglich.', 'Dazu kommen bis zu drei.'][frei] || ''}${blass(l)}`);
    },
    offen: () => offen,
  };
}
/** Muster, die man kaum sieht: Dunkelblau auf Schwarz. Andere Farben unterscheiden sich im Ton, auch wenn sie ähnlich hell sind. */
function blass(l) { const t = l.find((x) => D.muster[x.muster].art !== 'uni' && x.a !== x.b && kontrast(x.a, x.b) < 1.6 && Math.max(hell(D.farben[x.a]), hell(D.farben[x.b])) < 0.1); return t ? ` <strong>${t.b} hebt sich von ${t.a} kaum ab.</strong>` : ''; }
const silben = (m) => ({ Nadelstreifen: 'Nadel&shy;streifen', Brustring: 'Brust&shy;ring' })[m] || m;

H.wunsch = { ...H.wunsch, gross };
H.trikots = { auswahl, mini, malen, zeile, namenszug, aufschrift, kontrast, rand, D };
