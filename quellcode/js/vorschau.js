/* Vorschau der personalisierten Stücke: gerenderter Rohling, darüber der Text der Kundin oder des Kunden.
   Schriften, Größen und Lagen sind dieselben wie in den Skripten, die später die Druckdatei machen (B_Modelle/…/quellcode).
   Alle Längen in mm; gezeichnet wird in Zehntelmillimetern, damit keine Mindestschriftgröße des Browsers dazwischenfunkt. */
/* global LEER, ZEICHEN */
import qrcode from 'qrcode-generator';

const H = window.HS, NS = 'http://www.w3.org/2000/svg', SELBST = (document.currentScript || {}).src || '';
qrcode.stringToBytes = (t) => [...new TextEncoder().encode(t)];
const SCHRIFT = { schreib: '400 1000px Pacifico', block: '800 1000px "Fira Schild"' };
/** Schriften der Lesezeichen (m18_lesezeichen.py, SCHRIFTEN): größte Versalhöhe und die, ab der jeder Strich 1 mm breit ist, nur Großbuchstaben? Unter 0,8 davon lehnt das Druckprogramm ab; die Blockschrift setzt es mit etwas mehr Luft und dadurch bis 6 % kleiner als hier. */
const LESE = { block: [7.5, 7.5, true], rund: [9.2, 8.4], klassisch: [9.6, 8.7], hand: [8.4, 8.2], schreib: [9.4, 8.6], comic: [11, 9.3, true] };
const leseart = (f) => (f.schrift !== 'block' && LESE[f.schrift] ? `lese-${f.schrift}` : 'block');
for (const k of Object.keys(LESE)) if (k !== 'block') SCHRIFT[`lese-${k}`] = `400 250px "Lesezeichen ${k}"`;          // bis 256 Pixel misst Chrome genau, darüber nur auf 1/64 der Schriftgröße
const pixel = (art) => Number(SCHRIFT[art].match(/(\d+)px/)[1]);
const ctx = document.createElement('canvas').getContext('2d');
const versal = {}, geladen = {};
const messe = (k) => { ctx.font = SCHRIFT[k]; versal[k] = ctx.measureText('H').actualBoundingBoxAscent / pixel(k); };
let bereit = null;

function laden() {
  // Kommt eine Schrift nicht an, geht es mit der Ersatzschrift weiter: lieber eine grobe Vorschau als keine
  return (bereit ||= Promise.allSettled([document.fonts.load('400 40px Pacifico', 'Ag'), document.fonts.load('800 40px "Fira Schild"', 'Ag')]).then(() => { messe('schreib'); messe('block'); }));
}
/** Die Schriften der Lesezeichen kommen erst, wenn sie jemand auswählt. */
const ladeNoch = (k) => (geladen[k] ||= Promise.allSettled([document.fonts.load(SCHRIFT[k], 'Ag')]).then(() => messe(k)));

/** Umriss eines Textes mit Versalhöhe cap: Lage links/rechts/oben/unten zur Grundlinie (y nach oben), in mm. */
function mass(t, art, cap, sperren = 0) {
  ctx.font = SCHRIFT[art];
  const m = ctx.measureText(t), k = cap / versal[art] / pixel(art), n = Math.max(0, [...t].length - 1);
  return { x0: -m.actualBoundingBoxLeft * k, x1: m.actualBoundingBoxRight * k + n * sperren, y0: -m.actualBoundingBoxDescent * k, y1: m.actualBoundingBoxAscent * k };
}
const breite = (b) => b.x1 - b.x0, hoehe = (b) => b.y1 - b.y0;

/** Zeile so setzen, dass ihr Umriss auf (cx, cy) zentriert ist; k verkleinert. */
function zentriert(t, art, cap, sperren, k, cx, cy) {
  const b = mass(t, art, cap * k, sperren * k);
  return { t, art, cap: cap * k, sperren: sperren * k, x: cx - (b.x0 + b.x1) / 2, y: cy - (b.y0 + b.y1) / 2, b };
}
/** Zeile waagerecht zentriert, Mitte der Großbuchstaben auf y. */
function versalmitte(t, art, cap, sperren, k, cx, y) {
  const b = mass(t, art, cap * k, sperren * k);
  return { t, art, cap: cap * k, sperren: sperren * k, x: cx - (b.x0 + b.x1) / 2, y: y - (cap * k) / 2, b };
}
/** Blockschrift mit so viel Abstand, wie hineinpasst, höchstens s mm. */
function gesperrt(t, cap, platz, s) {
  const b = mass(t, 'block', cap), n = Math.max(1, [...t].length - 1);
  return Math.min(s, Math.max(0, (platz - breite(b)) / n));
}
const teilungen = (t) => { const o = []; for (let i = 1; i < t.length - 1; i++) if (t[i] === ' ' || t[i] === '-') o.push([t.slice(0, i + (t[i] === '-' ? 1 : 0)).trim(), t.slice(i + 1).trim()]); return o.filter((z) => z[0] && z[1]); };

// ------------------------------------------------------------------ Regeln je Modell. Rückgabe {zeilen, formen, leer, farbe}
const MODELL = {
  tuerschild(f) {
    const z = [], name = f.name || '', oben = (f.oben || '').toUpperCase();
    if (name) {
      const b = mass(name, 'schreib', 20), k = Math.min(1, 104 / breite(b), 36 / hoehe(b));
      const t = 20 * k < 12 ? teilungen(name) : [];
      if (t.length) {
        const w = (q) => breite(mass(q, 'schreib', 13.5));
        const beste = t.reduce((a, q) => (Math.max(...q.map(w)) < Math.max(...a.map(w)) ? q : a));
        const k2 = Math.min(1, 104 / Math.max(...beste.map(w)));
        z.push(versalmitte(beste[0], 'schreib', 13.5, 0, k2, 0, 17.2), versalmitte(beste[1], 'schreib', 13.5, 0, k2, 0, -5.2));
      } else z.push(zentriert(name, 'schreib', 20, 0, k, 0, 6));
    }
    if (oben) { const s = gesperrt(oben, 7.5, 88, 1.6), k = Math.min(1, 88 / breite(mass(oben, 'block', 7.5, s))); z.push(versalmitte(oben, 'block', 7.5, s, k, 0, 36)); }
    return { zeilen: z, leer: f.loecher === 'ohne' ? 'm13o' : 'm13', farbe: '#eef0ef' };
  },
  namensschild(f) {
    const UNTEN = -16.9, OBEN = 25, z = [], formen = [], name = f.name || '', zeile = (f.zeile || '').toUpperCase();
    let hz = 0, luft = 0, zz = null;
    if (zeile) {
      const s = gesperrt(zeile, 7.5, 110, 1.2), b = mass(zeile, 'block', 7.5, s), k = Math.min(1, 154 / breite(b));
      hz = k * hoehe(b); zz = { s, k, striche: breite(b) <= 110.05 };
    }
    if (name || zeile) {
      const b = name ? mass(name, 'schreib', 20) : null, hmax = Math.min(30, OBEN - UNTEN - hz - (zeile ? 1.5 : 0));
      const k = b ? Math.min(1, 154 / breite(b), hmax / hoehe(b)) : 1, hn = b ? k * hoehe(b) : 0;
      if (zeile) luft = Math.min(5.5, OBEN - UNTEN - hz - hn);
      const y = UNTEN + (OBEN - UNTEN - hz - luft - hn) / 2;
      if (zeile) {
        const q = zentriert(zeile, 'block', 7.5, zz.s, zz.k, 0, y + hz / 2), r = breite(q.b) / 2;
        z.push(q);
        if (zz.striche) for (const v of [-1, 1]) formen.push([v * (r + 14) - 8, q.y + q.cap / 2 - 0.7, 16, 1.4, 0.7]);
      }
      if (name) z.push(zentriert(name, 'schreib', 20, 0, k, 0, y + hz + luft + hn / 2));
    }
    return { zeilen: z, formen, leer: 'm12', farbe: '#f3f4f2', schatten: true };
  },
  herzschale(f) {
    const t = f.text || '';
    if (!t) return { zeilen: [], leer: 'm17' };
    const b = mass(t, 'schreib', 20);
    let k = Math.min(1, 72 / breite(b), 30 / hoehe(b));
    const u = umriss(t, b);
    for (let i = 0; i < 20 && !u.every(([x, oben, unten]) => imHerz(x * k, 4 + oben * k, 4 + unten * k)); i++) k *= 0.97;
    return { zeilen: [zentriert(t, 'schreib', 20, 0, k, 0, 4)], leer: 'm17', farbe: '#1a5cae' };
  },
  lesezeichen(f) {
    const z = [], fehler = {}, art = leseart(f), [cap, ab, gross] = LESE[art.replace('lese-', '')];
    for (let i = 0; i < 5; i++) {
      const t = gross ? (f[`n${i}`] || '').toUpperCase() : f[`n${i}`] || '';
      if (!t) continue;
      const b = mass(t, art, cap), unten = -50.5 + 8.2 - Math.sqrt(6.5 ** 2 - (Math.min(hoehe(b), 12.9) / 2) ** 2), platz = 14.5 - unten;
      const s = art === 'block' ? gesperrt(t, cap, platz, 0.8) : 0, q = mass(t, art, cap, s), k = Math.min(1, platz / breite(q), 12.9 / hoehe(q));
      z.push({ ...zentriert(t, art, cap, s, k, 0, 0), ort: i, mitte: (14.5 + unten) / 2 });
      if (cap * k < (art === 'block' ? 0.85 : 0.8) * ab) fehler[`n${i}`] = 'Dieser Name ist zu lang für die Schrift. Bitte kürzen Sie ihn, oder wählen Sie eine andere.';
    }
    const klein = z.filter((x) => x.cap < ab - 0.15 && !fehler[`n${x.ort}`]);
    return { zeilen: z, leer: 'm18', farbe: '#1a5cae', fehler, hinweis: klein.length ? `„${klein[0].t}“ wird recht klein. Kürzer oder in einer anderen Schrift ist der Name besser zu lesen.` : '' };
  },
  organizer(f) {
    const t = (f.text || '').toUpperCase();
    if (!t) return { zeilen: [], leer: 'm11' };
    const b = mass(t, 'block', 9, 1.2), k = Math.min(1, 77 / breite(b), 10 / hoehe(b));
    return { zeilen: [zentriert(t, 'block', 9, 1.2, k, 24.5, 0)], leer: 'm11', farbe: '#101113', praegung: true };
  },
  kartenbox(f, o) {
    const zwei = o.variante !== 'M21E', S = zwei ? { platz: 102, eine: [12, -13], zwei: [[11, -9.8], [9, -27]], dx: 1.65, dy: 0 } : { platz: 80, eine: [10.5, -8], zwei: [[9.5, -3.75], [8.5, -17.6]], dx: 0, dy: 5.35 };
    const text = f.text || 'SKAT', zeile = f.zeile || '', z = [];
    const setze = (t, cap, y, kmax = 1) => { const s = cap * (t.toUpperCase() === t && [...t].length < 9 ? 0.22 : 0.09), k = Math.min(kmax, S.platz / breite(mass(t, 'block', cap, s))); return versalmitte(t, 'block', cap, s, k, S.dx, y + S.dy); };
    if (zeile) z.push(setze(text, ...S.zwei[0]), setze(zeile, ...S.zwei[1]));
    else {
      const eine = setze(text, ...S.eine), kl = text.toUpperCase() === text ? 7.5 : 8.5, t = eine.cap < kl ? teilungen(text) : [];
      if (t.length) {
        const g = Math.min(S.zwei[0][0], S.zwei[1][0]), cap = (q) => Math.min(...q.map((x) => setze(x, g, 0).cap));
        const beste = t.reduce((a, q) => (cap(q) > cap(a) ? q : a)), c = cap(beste);
        beste.forEach((q, i) => z.push(setze(q, c, S.zwei[i][1])));
      } else z.push(eine);
    }
    return { zeilen: z, leer: zwei ? 'm21z' : 'm21e', farbe: '#1c1d1f' };
  },
  wlan(f) {
    const titel = (f.titel || 'WLAN').trim(), ssid = f.ssid || '', pw = f.passwort || '', oben = 65 - 18 - 10, z = [], formen = [];
    // Kopfbalken: WLAN-Zeichen und Überschrift, eingepasst in 82 × 20 mm
    const block = (zl) => {
      const r = zl.length === 1 ? 8 : 12, q = r / 8, b = zl.map((t) => mass(t, 'block', 10, 0.8)), x1 = 15.5 * q + Math.max(...b.map(breite)), x0 = 5.7 * q - r * 0.707;
      const ys = zl.map((_, i) => ((zl.length - 1) * 14.5) / 2 - i * 14.5), y1 = Math.max(0.6 * q + r * 0.55, ...b.map((m, i) => ys[i] - 5 + m.y1)), y0 = Math.min(0.6 * q - r * 0.45, ...b.map((m, i) => ys[i] - 5 + m.y0));
      return { r, q, b, x0, x1, y0, y1, ys, k: Math.min(1, 68 / (x1 - x0), (zl.length === 1 ? 13 : 15) / (y1 - y0)), zl };
    };
    let kb = block([titel]);
    if (kb.k < 0.6 && titel.includes(' ')) { const w = titel.split(/\s+/); for (let i = 1; i < w.length; i++) { const n = block([w.slice(0, i).join(' '), w.slice(i).join(' ')]); if (n.k > kb.k * 1.12) kb = n; } }
    const xm = (kb.x0 + kb.x1) / 2, ym = (kb.y0 + kb.y1) / 2;
    kb.zl.forEach((t, i) => z.push({ t, art: 'block', cap: 10 * kb.k, sperren: 0.8 * kb.k, x: (15.5 * kb.q - kb.b[i].x0 - xm) * kb.k, y: 47 + (kb.ys[i] - 5 - ym) * kb.k, farbe: '#f3f4f2' }));
    const bogen = [];
    for (const [j, v] of [1, 0.66, 0.33].entries()) { const ra = kb.r * v, ri = j < 2 ? ra - kb.r * 0.17 : 0, a = Math.SQRT1_2; bogen.push([ra * kb.k, ri * kb.k, a]); }
    const wx = (5.7 * kb.q - xm) * kb.k, wy = 47 + (0.6 * kb.q - kb.r * 0.45 - ym) * kb.k;
    const pfade = bogen.map(([ra, ri, a]) => (ri ? `M${wx - ra * a} ${-(wy + ra * a)}A${ra} ${ra} 0 0 1 ${wx + ra * a} ${-(wy + ra * a)}L${wx + ri * a} ${-(wy + ri * a)}A${ri} ${ri} 0 0 0 ${wx - ri * a} ${-(wy + ri * a)}Z` : `M${wx} ${-wy}L${wx - ra * a} ${-(wy + ra * a)}A${ra} ${ra} 0 0 1 ${wx + ra * a} ${-(wy + ra * a)}Z`));
    // Fußzeile und Code
    const fz = versalmitte('Scannen & verbinden', 'block', 5.6, 0.35, 1, 0, -44); z.push({ ...fz, farbe: '#1c1d1f' });
    const unten = fz.y + fz.b.y1, m = (t) => t.replace(/([\\;,:"])/g, '\\$1');
    const inhalt = pw ? `WIFI:T:WPA;S:${m(ssid)};P:${m(pw)};;` : `WIFI:T:nopass;S:${m(ssid)};;`;
    let code = null;
    for (const ecc of ['Q', 'M']) {
      const q = qrcode(0, ecc); q.addData(inhalt); q.make();
      const n = q.getModuleCount(), modul = Math.min(2, (oben - unten) / (n + 8), 92 / (n + 8));
      code = { q, n, modul, ecc };
      if (modul >= 1.5) break;
    }
    const x0 = (-code.n * code.modul) / 2, y0 = (oben + unten) / 2 + (code.n * code.modul) / 2;
    let d = '';
    for (let r = 0; r < code.n; r++) for (let c = 0; c < code.n; c++) if (code.q.isDark(r, c)) { let e = c; while (e < code.n && code.q.isDark(r, e)) e++; d += `M${(x0 + c * code.modul).toFixed(3)} ${(-(y0 - r * code.modul)).toFixed(3)}h${((e - c) * code.modul).toFixed(3)}v${(code.modul + 0.02).toFixed(3)}h${(-(e - c) * code.modul).toFixed(3)}z`; c = e; }
    return { zeilen: z, formen, pfade: [[pfade.join(''), '#f3f4f2'], [d, '#1c1d1f']], leer: 'm10', modul: code.modul, inhalt };
  },
};
/** Schriftfeld der Herzschale, 1 mm Abstand zur roten Linie: höchster und tiefster Punkt bei 0, 1, 2 … mm neben der Mitte (aus m17_herzschale.py, schriftfeld). */
const HERZ_OBEN = [19.4, 19.4, 19.6, 19.9, 20.2, 20.8, 21.6, 22.5, 23.9, 26.3, 30.8, 33.3, 35.1, 36.6, 38, 39.1, 40.1, 41, 41.8, 42.5, 43.1, 43.6, 44.1, 44.5, 44.8, 45.1, 45.3, 45.5, 45.6, 45.7, 45.7, 45.7, 45.6, 45.5, 45.3, 45.1, 44.8, 44.5, 44.1, 43.6, 43.1];
const HERZ_UNTEN = [-35.3, -34.1, -33, -31.8, -30.7, -29.7, -28.7, -27.6, -26.7, -25.7, -24.7, -23.8, -22.9, -22, -21.1, -20.2, -19.3, -18.4, -17.6, -16.7, -15.9, -15, -14.1, -13.3, -12.4, -11.6, -10.7, -9.9, -9, -8.1, -7.3, -6.4, -5.5, -4.6, -3.7, -2.7, -1.8, -0.8, 0.2, 1.2, 2.2];
function imHerz(x, oben, unten) {
  const a = Math.min(39.99, Math.abs(x)), i = Math.floor(a), wert = (l) => l[i] + (l[i + 1] - l[i]) * (a - i);
  return oben <= wert(HERZ_OBEN) && unten >= wert(HERZ_UNTEN);
}
/** Umriss eines Schreibschrift-Textes mit Versalhöhe 20: [x, höchster, tiefster Punkt] je Spalte in mm, von der Mitte des Umrisses aus. Dafür wird er einmal gezeichnet. */
function umriss(t, b) {
  const P = 6, w = Math.ceil((breite(b) + 2) * P), hh = Math.ceil((hoehe(b) + 2) * P), cv = document.createElement('canvas'), aus = [];
  cv.width = w; cv.height = hh;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.font = SCHRIFT.schreib.replace('1000px', `${((20 / versal.schreib) * P).toFixed(2)}px`);
  g.fillText(t, (1 - b.x0) * P, (b.y1 + 1) * P);
  const d = g.getImageData(0, 0, w, hh).data, mx = (breite(b) / 2 + 1) * P, my = (hoehe(b) / 2 + 1) * P;
  for (let x = 0; x < w; x++) {
    let o = 0, u = hh - 1;
    while (o < hh && d[(o * w + x) * 4 + 3] < 128) o++;
    if (o === hh) continue;
    while (d[(u * w + x) * 4 + 3] < 128) u--;
    aus.push([(x + 0.5 - mx) / P, (my - o) / P, (my - u - 1) / P]);
  }
  return aus;
}

/** Disketten, Schraubdose mit eigenem Deckel und Trikots: Schrift, Motive und Regeln stehen in wunsch.js und trikots.js. Produktseiten laden sie gleich mit, die übrigen erst hier. */
const SKRIPT = { disketten: 'wunsch', schraubdose: 'wunsch', schallplatten: 'wunsch', auswahl: 'wunsch', trikots: 'trikots', trikot: 'trikots' }, nach = {};
const nachladen = (art) => (nach[SKRIPT[art]] ||= new Promise((ja) => { const s = document.createElement('script'); s.src = SELBST.replace('vorschau.js', `${SKRIPT[art]}.js`); s.onload = s.onerror = ja; document.head.append(s); }));

const PUNKTE = { u17: ['null', 'x100', 100, 'y50', 50], m24k: ['null', 'x20', 20, 'y20', 20], m24m: ['null', 'x20', 20, 'y20', 20], m24g: ['null', 'x20', 20, 'y20', 20], m10: ['null', 'x48', 48, 'y65', 65], m11: ['null', 'x50', 50, 'y40', 40], m12: ['null', 'x90', 90, 'y28', 28], m13: ['null', 'x80', 80, 'y80', 80], m13o: ['null', 'x80', 80, 'y80', 80], m17: ['null', 'x60', 60, 'y50', 50], m21z: ['null', 'x40', 40, 'y30', 30], m21e: ['null', 'x40', 40, 'y30', 30] };
/** Matrix mm (y nach unten) -> Bildpunkte des Rohlings. */
function matrix(n, ort) {
  const q = LEER[n].px;
  if (n === 'm18') { const o = q[`m${ort}`], f = Math.hypot(q.y50[0] - q.m2[0], q.y50[1] - q.m2[1]) / 50; return [f, 0, 0, f, o[0], o[1]]; }
  const [o, x, dx, y, dy] = PUNKTE[n], p = q[o];
  return [(q[x][0] - p[0]) / dx, (q[x][1] - p[1]) / dx, -(q[y][0] - p[0]) / dy, -(q[y][1] - p[1]) / dy, p[0], p[1]];
}

const el = (n, a) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
function textElement(z, farbe) {
  const [, dicke, familie] = /^(\d+) \d+px (.+)$/.exec(SCHRIFT[z.art]);
  const t = el('text', { x: (z.x * 10).toFixed(2), y: (-z.y * 10).toFixed(2), fill: farbe, 'font-family': familie, 'font-weight': dicke, 'font-size': ((z.cap / versal[z.art]) * 10).toFixed(2) });
  if (z.sperren) t.style.letterSpacing = `${(z.sperren * 10).toFixed(2)}px`;
  t.style.whiteSpace = 'pre';
  t.textContent = z.t;
  return t;
}

/** Kleinste Schrift, die noch gut lesbar druckt. */
const GRENZE = { schreib: 12, block: 7.5 };
/** Vorschau in das Element zeichnen. Gibt {klein, zuKlein, modul} zurück, sobald die Schriften da sind. */
async function vorschau(e, art, werte, o = {}) {
  const f = {}; for (const [k, v] of Object.entries(werte || {})) { const t = String(v ?? '').trim(), z = (art === 'wlan' && k !== 'titel') || (art === 'trikots' && !/^(t\d|schild)$/.test(k)) || (art === 'auswahl' && k !== 'schild') ? [] : fremdeZeichen(t, artVon(art, k, werte)); f[k] = z.length ? [...t].filter((c) => !z.includes(c)).join('').trim() : t; }
  const nr = (e.vorschauNr = (e.vorschauNr || 0) + 1);
  let flaeche = e.querySelector('.vorschau-flaeche');
  if (!flaeche) { flaeche = document.createElement('div'); flaeche.className = 'vorschau-flaeche'; const i = document.createElement('img'); i.alt = ''; flaeche.append(i, el('svg', { 'aria-hidden': 'true' })); e.append(flaeche); }
  await laden();
  if (art === 'lesezeichen' && leseart(f) !== 'block') await ladeNoch(leseart(f));
  const avif = await H.avif;
  if (!MODELL[art]) await nachladen(art);
  if (nr !== e.vorschauNr || !MODELL[art]) return null;
  const v = MODELL[art](f, o);
  if (v.zeichne) { v.zeichne(flaeche, o.alt || `Vorschau: ${v.text}`); return { fehler: v.fehler, hinweis: v.hinweis || '', hoehen: v.hoehen || {}, toene: v.toene }; }          // zeichnet selbst, zum Beispiel ein ganzes Set Trikots
  const L = LEER[v.leer], img = flaeche.firstChild, svg = flaeche.lastChild;
  const src = `${H.W}bilder/leer/${v.leer}${o.klein || !avif ? '-halb' : ''}.${avif ? 'avif' : 'webp'}`;
  if (img.getAttribute('src') !== src) { img.width = L.breite; img.height = L.hoehe; img.setAttribute('src', src); flaeche.style.setProperty('--r', (L.breite / L.hoehe).toFixed(4)); }
  flaeche.classList.toggle('schattiert', Boolean(v.schattiert));                    // das Bild bringt nur Licht und Schatten und liegt über den Farben
  img.alt = o.alt || `Vorschau: ${v.text || v.zeilen.map((z) => z.t).join(', ') || 'ohne Text'}`;
  svg.setAttribute('viewBox', `0 0 ${L.breite} ${L.hoehe}`);
  const kinder = [];
  const gruppe = (m) => { const g = el('g', { transform: `matrix(${m.slice(0, 4).map((x) => (x / 10).toFixed(6)).join(' ')} ${m[4].toFixed(3)} ${m[5].toFixed(3)})` }); kinder.push(g); return g; };
  if (v.leer === 'm18') {
    for (const z of v.zeilen) { const g = gruppe(matrix('m18', z.ort)), q = el('g', { transform: `translate(0 ${(-z.mitte * 10).toFixed(2)}) rotate(-90)` }); q.append(textElement(z, v.farbe)); g.append(q); }
  } else {
    const m = matrix(v.leer), male = (g, l) => { for (const [d, farbe, dx = 0, dy = 0, k = 1] of l || []) if (d) { const q = el('g', { transform: `translate(${dx * 10} ${-dy * 10}) scale(${10 * k})` }); q.append(el('path', { d, fill: farbe, 'fill-rule': 'evenodd' })); g.append(q); } };
    if (v.flaechen) male(gruppe([m[0], 0, 0, m[0], m[4], m[5]]), v.flaechen.map(([d, farbe]) => [d, farbe, 0, 0, 0.05]));          // Körper: wie die Kamera sie sieht, nicht wie der Deckel liegt
    const g = gruppe(m);
    male(g, v.pfade);
    if (v.schatten || v.praegung) {
      // erhabene Schrift wirft einen feinen Schatten, vertiefte hat unten eine helle Kante
      const s = el('g', { transform: v.schatten ? 'translate(3.5 5)' : 'translate(0 4)', opacity: v.schatten ? '.42' : '.34' });
      for (const z of v.zeilen) s.append(textElement(z, v.schatten ? '#04243d' : '#9aa0a6'));
      for (const [x, y, b, hh, r] of v.formen || []) s.append(el('rect', { x: x * 10, y: -(y + hh) * 10, width: b * 10, height: hh * 10, rx: r * 10, fill: '#04243d' }));
      g.append(s);
    }
    for (const z of v.zeilen) g.append(textElement(z, z.farbe || v.farbe));
    for (const [x, y, b, hh, r] of v.formen || []) g.append(el('rect', { x: x * 10, y: -(y + hh) * 10, width: b * 10, height: hh * 10, rx: r * 10, fill: v.farbe }));
  }
  svg.replaceChildren(...kinder);
  const eng = v.zeilen.filter((z) => !(art === 'wlan'));
  return { klein: eng.some((z) => z.cap < GRENZE[z.art] - 0.15), zuKlein: art === 'kartenbox' && eng.some((z) => z.cap < 6), modul: v.modul, inhalt: v.inhalt, fehler: v.fehler || {}, hinweis: v.hinweis || '', hoehen: v.hoehen || {} };
}

/** Schreibschrift, Blockschrift oder die Schrift aus wunsch.js oder trikots.js? Danach richtet sich, welche Zeichen es gibt. */
const artVon = (art, id, f = {}) => {
  if (art === 'trikots' || art === 'trikot') return 'trikot';
  if (art === 'lesezeichen') return leseart(f);
  if (art === 'disketten' || art === 'schraubdose' || art === 'schallplatten' || art === 'auswahl') return id === 'oben' && f.motiv === 'text' && f.schrift === 'schreib' ? 'schreib' : 'wunsch';
  return ((art === 'tuerschild' || art === 'namensschild') && id === 'name') || art === 'herzschale' ? 'schreib' : 'block';
};
/** Zeichen, die in den Druckschriften fehlen (zum Beispiel Emojis). */
function fremdeZeichen(t, art) {
  const b = ZEICHEN[art], da = (c) => { const p = c.codePointAt(0); return b.some(([x, y]) => p >= x && p <= y); };
  return [...new Set([...t])].filter((c) => !(art === 'wunsch' || art === 'trikot' || art === 'lese-comic' ? [...c.replace('ẞ', 'SS').toUpperCase()].every(da) : da(c)));          // gedruckt werden Großbuchstaben
}
vorschau.mass = mass; vorschau.umriss = umriss;
vorschau.modell = MODELL; vorschau.laden = laden; vorschau.ladeNoch = ladeNoch;          // für die Prüfung gegen die Druckskripte (werkzeuge/pruefe_vorschau)
H.vorschau = vorschau;
/** Zu langer Name: das erste Wort, das hineinpasst, sonst so viele Zeichen wie möglich. */
H.passend = (t, n) => { if ([...t].length <= n) return t; const w = t.split(/[\s-]+/).filter((x) => x && [...x].length <= n); return w[0] || [...t].slice(0, n).join(''); };
H.fremdeZeichen = fremdeZeichen; H.artVon = artVon;
/** Satz dazu, für die Meldung am Feld. */
H.fremdText = (z) => `${z.length > 1 ? 'Diese Zeichen gibt' : 'Dieses Zeichen gibt'} es in unserer Schrift nicht: ${z.join(' ')}`;
