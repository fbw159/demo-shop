// Macht aus den gerenderten PNG-Dateien (durchsichtig, mit Schatten) die Bilder der Website: AVIF und WebP in zwei Größen,
// Druckfolge der Startseite, leere Rohlinge für die Vorschau mit Namen. Schreibt außerdem daten/bilder.json (Maßstäbe, Bildpunkte).
// Aufruf: node werkzeuge/bilder.mjs [--roh=<ordner>] [--probe=<ordner>] [--alles]
// Echte Fotos: als fotos/<bildname>.jpg (auch png, webp) ablegen, zum Beispiel fotos/m01_1.jpg, und dieses Skript laufen lassen. Das Foto
// ersetzt dann die Computeransicht, der Hinweis „kein Foto“ und die Maßskala verschwinden bei diesem Bild. Die Bildnamen stehen in daten/produkte.mjs.
// Bilder ohne Rohdatei bleiben, wie sie sind.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PRODUKTE, GESTALTEN } from '../daten/produkte.mjs';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, v) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${v}`).split('=').slice(1).join('=');
const ROH = arg('roh', path.join(HIER, 'render/out')), PROBE = arg('probe', ''), ALLES = process.argv.includes('--alles');
const ZIEL = path.join(HIER, '../../bilder');
let sharp;
try { sharp = createRequire(import.meta.url)('sharp'); } catch { sharp = createRequire('/opt/npm-tools/node_modules/')('sharp'); }
sharp.concurrency(1);

const TON = { n: '#dfe7eb', e: '#bfdce4', s: '#e9dec7', d: '#16233f' };
const quelle = (n) => { for (const o of [ROH, PROBE]) if (o && fs.existsSync(path.join(o, `${n}.png`))) return { png: path.join(o, `${n}.png`), json: path.join(o, `${n}.json`), fertig: o === ROH }; return null; };
const angaben = (q) => (q && fs.existsSync(q.json) ? JSON.parse(fs.readFileSync(q.json, 'utf8')) : {});
const neu = (q, ...aus) => ALLES || aus.some((a) => !fs.existsSync(a) || fs.statSync(a).mtimeMs < fs.statSync(q.png).mtimeMs);
const r1 = (v) => Math.round(v * 10) / 10;

/**
 * Bild laden und den Schatten zum Rand hin auslaufen lassen. Sonst zeichnet sich der Bildrand als Kasten ab, sobald das Bild
 * auf einer Fläche derselben Farbe steht. Dafür wird die Deckkraft, die der Schatten am Rand noch hat, über das ganze Bild
 * weich verteilt abgezogen (Coonssche Fläche aus den vier Rändern). Reste unter 1,5 % fallen ganz weg, aus ihnen macht AVIF
 * sonst sichtbare Kästchen. Schatten sind reines Schwarz mit Deckkraft, das Modell selbst bleibt unberührt.
 */
async function auslaufend(png, anteil = 0.2) {
  const { data: d, info: { width: b, height: h } } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const schatten = (o) => d[o + 3] < 250 && d[o] + d[o + 1] + d[o + 2] < 14, rand = Math.max(3, Math.round(Math.min(b, h) * 0.012));
  /** Mittlere Deckkraft des Schattens entlang eines Randes, geglättet; wo das Modell den Rand berührt, dazwischen ergänzt. */
  const profil = (n, ort) => {
    const v = new Float32Array(n).fill(NaN);
    for (let i = 0; i < n; i++) { let s = 0, z = 0; for (let r = 0; r < rand; r++) { const o = ort(i, r); if (schatten(o)) { s += d[o + 3]; z++; } } if (z) v[i] = s / z; }
    const da = [...v.keys()].filter((i) => !Number.isNaN(v[i])); if (!da.length) return v.fill(0);
    for (let i = 0, k = 0; i < n; i++) { while (k < da.length - 1 && da[k + 1] <= i) k++; const p = da[k], q = da[Math.min(k + 1, da.length - 1)]; if (Number.isNaN(v[i])) v[i] = i < p || p === q ? v[p] : v[p] + ((v[q] - v[p]) * (i - p)) / (q - p); }
    let a = v; const w = Math.max(3, Math.round(n * 0.05));
    for (let m = 0; m < 3; m++) { const c = new Float32Array(n), f = (i) => a[Math.max(0, Math.min(n - 1, i))]; let s = 0; for (let i = -w; i <= w; i++) s += f(i); for (let i = 0; i < n; i++) { c[i] = s / (2 * w + 1); s += f(i + w + 1) - f(i - w); } a = c; }
    return a;
  };
  const T = profil(b, (i, r) => (r * b + i) * 4), B = profil(b, (i, r) => ((h - 1 - r) * b + i) * 4), L = profil(h, (i, r) => (i * b + r) * 4), R = profil(h, (i, r) => (i * b + b - 1 - r) * 4);
  const e00 = (T[0] + L[0]) / 2, e10 = (T[b - 1] + R[0]) / 2, e01 = (B[0] + L[h - 1]) / 2, e11 = (B[b - 1] + R[h - 1]) / 2;
  const w = Math.round(Math.min(b, h) * anteil), weich = (x) => { const t = Math.min(1, Math.max(0, x / w)); return t * t * (3 - 2 * t); };
  for (let j = 0; j < h; j++) {
    const y = j / (h - 1), fy = weich(Math.min(j, h - 1 - j));
    for (let i = 0; i < b; i++) {
      const o = (j * b + i) * 4;
      if (!schatten(o)) continue;
      const x = i / (b - 1), g = Math.max(0, Math.min(200, (1 - y) * T[i] + y * B[i] + (1 - x) * L[j] + x * R[j] - ((1 - x) * (1 - y) * e00 + x * (1 - y) * e10 + (1 - x) * y * e01 + x * y * e11)));
      const a = (Math.max(0, d[o + 3] - g) / (1 - g / 255)) * fy * weich(Math.min(i, b - 1 - i)), t = Math.min(1, Math.max(0, (a - 3) / 13));
      d[o + 3] = Math.round(a * t * (2 - t));
    }
  }
  return sharp(d, { raw: { width: b, height: h, channels: 4 } });
}

/**
 * Weiße Dose, weißes Trikot -> nur Licht und Schatten: schwarz, umso deckender, je dunkler die Stelle ist. Darunter legt die Seite die
 * gewählten Farben (js/wunsch.js, js/trikots.js), so gibt es jede Farbe aus einem Bild. Weiß ist, was die Mitte des Deckels im Mittel zeigt;
 * bei Trikot und Kabine, was die meisten Stellen zeigen.
 */
async function schattierung(png, px) {
  const { data: d, info: { width: b, height: h } } = await (await auslaufend(png, 0.08)).raw().toBuffer({ resolveWithObject: true });
  let weiss;
  if (px.x20) {
    const [mx, my] = px.null, r = Math.abs(px.x20[0] - mx) * 0.8; let s = 0, n = 0;
    for (let j = Math.round(my - r / 2); j < my + r / 2; j++) for (let i = Math.round(mx - r); i < mx + r; i++) { const o = (j * b + i) * 4; s += (d[o] + d[o + 1] + d[o + 2]) / 3; n++; }
    weiss = s / n;
  } else { const l = []; for (let o = 0; o < b * h * 4; o += 4) if (d[o + 3] > 250) l.push((d[o] + d[o + 1] + d[o + 2]) / 3); l.sort((a, c) => a - c); weiss = l[Math.round(l.length * 0.6)]; }
  for (let o = 0; o < b * h * 4; o += 4) { const hell = Math.min(1, (d[o] + d[o + 1] + d[o + 2]) / 3 / weiss); d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = Math.round(d[o + 3] * (1 - hell)); }
  return sharp(d, { raw: { width: b, height: h, channels: 4 } });
}

/** Quadratisches Bild in zwei Größen als AVIF und WebP ablegen. */
async function speichern(basis, n) {
  for (const g of [1080, 540]) {
    const s = g === 1080 ? sharp(basis) : sharp(basis).resize(g, g, { kernel: 'lanczos3' }).sharpen({ sigma: 0.5, m1: 0.4, m2: 0.4 });
    const b = await s.png({ compressionLevel: 1 }).toBuffer();
    await sharp(b).avif({ quality: g === 1080 ? 60 : 62, effort: 4, chromaSubsampling: '4:4:4' }).toFile(path.join(ZIEL, 'produkte', `${n}-${g}.avif`));
    await sharp(b).webp({ quality: g === 1080 ? 82 : 84, effort: 5, smartSubsample: true }).toFile(path.join(ZIEL, 'produkte', `${n}-${g}.webp`));
  }
  gemacht++;
}

// Weiche Schatten brauchen viele Deckkraftstufen. AVIF schafft das mit einem Viertel der Größe von WebP; WebP bleibt klein als Ersatz für Safari vor 16.4.
const durchsichtig = (quality) => ({ quality, effort: 5, chromaSubsampling: '4:4:4' });

const liste = new Map();
for (const p of [...PRODUKTE, ...Object.values(GESTALTEN)]) for (const b of p.bilder) liste.set(b.datei, b);
liste.set('sk_1_e', { datei: 'sk_1_e', von: 'sk_1', ton: 'e' });      // Kachel der Startseite auf Eisblau
fs.mkdirSync(path.join(ZIEL, 'produkte'), { recursive: true });
for (const o of ['druck/gross', 'druck/klein', 'leer']) fs.mkdirSync(path.join(ZIEL, o), { recursive: true });

const ALT = path.join(HIER, '../daten/bilder.json'), daten = { produkte: {}, leer: {}, folge: {}, ...(fs.existsSync(ALT) ? JSON.parse(fs.readFileSync(ALT, 'utf8')) : {}) }, fehlt = [], probe = [];
const foto = (n) => ['jpg', 'jpeg', 'png', 'webp'].map((e) => path.join(HIER, '../fotos', `${n}.${e}`)).find((f) => fs.existsSync(f));
let gemacht = 0;
const offen = [];
const tun = (f) => offen.push(f);

for (const [n, b] of liste) {
  const aus = [1080, 540].flatMap((g) => ['avif', 'webp'].map((e) => path.join(ZIEL, 'produkte', `${n}-${g}.${e}`)));
  const f = foto(n), warFoto = (daten.produkte[n] || {}).foto;
  if (f) {
    daten.produkte[n] = { foto: true };
    if (warFoto && !neu({ png: f }, ...aus)) continue;
    tun(async () => {
      const basis = await sharp(f).rotate().resize(1080, 1080, { fit: 'cover', position: 'centre', kernel: 'lanczos3' }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer();
      await speichern(basis, n);
    });
    continue;
  }
  const q = quelle(b.von || n);
  if (!q) { fehlt.push(n); continue; }
  if (!q.fertig) probe.push(n);
  const j = angaben(q);
  delete daten.produkte[n];
  if (j.skala) { const m = 1080 / j.breite; daten.produkte[n] = { hoehe: j.hoehe, skala: j.skala.map(([z, x, y]) => [z, r1(x * m), r1(y * m)]) }; }
  if (!warFoto && !neu(q, ...aus)) continue;
  tun(async () => {
    const basis = await sharp(await (await auslaufend(q.png)).png({ compressionLevel: 1 }).toBuffer()).resize(1080, 1080, { kernel: 'lanczos3' }).flatten({ background: TON[b.ton] }).png({ compressionLevel: 1 }).toBuffer();
    await speichern(basis, n);
  });
}

// Rohlinge für die Vorschau: durchsichtig, auf den Inhalt zugeschnitten
for (const n of ['m10', 'm11', 'm12', 'm13', 'm13o', 'm17', 'm18', 'm21z', 'm21e', 'u17', 'm24k', 'm24m', 'm24g', 'u18t', 'u18k', 'u19p', 'u19k', 'u20k']) {
  const q = quelle(`leer_${n}`);
  if (!q) { fehlt.push(`leer_${n}`); continue; }
  if (!q.fertig) probe.push(`leer_${n}`);
  const j = angaben(q), aus = path.join(ZIEL, 'leer', `${n}.avif`), aus2 = path.join(ZIEL, 'leer', `${n}-halb.avif`), aus3 = path.join(ZIEL, 'leer', `${n}-halb.webp`);
  const licht = /^(m24|u1[89]|u20)/.test(n);
  daten.leer[n] = { breite: j.breite, hoehe: j.hoehe_px, px: j.px.x50 ? { null: j.px.null, mm: (j.px.x50[0] - j.px.null[0]) / 50 } : j.px };
  if (neu(q, aus, aus2, aus3)) tun(async () => { const g = await (await (licht ? schattierung(q.png, j.px) : auslaufend(q.png, 0.08))).png({ compressionLevel: 1 }).toBuffer(), halb = await sharp(g).resize(Math.round(j.breite / 2)).png({ compressionLevel: 1 }).toBuffer(); await sharp(g).avif(durchsichtig(n === 'm18' ? 68 : 78)).toFile(aus); await sharp(halb).avif(durchsichtig(n === 'm18' ? 68 : 80)).toFile(aus2); await sharp(halb).webp({ quality: 85, alphaQuality: 90, effort: 6, smartSubsample: true }).toFile(aus3); gemacht++; });
}

// Motive für das selbst zusammengestellte Set: durchsichtig, groß für die Vorschau und klein für die Auswahl
{ const o = [ROH, PROBE].map((x) => x && path.join(x, 'motive')).find((x) => x && fs.existsSync(x));
  fs.mkdirSync(path.join(ZIEL, 'motive'), { recursive: true });
  for (const d of o ? fs.readdirSync(o).filter((x) => x.endsWith('.png')) : []) {
    const png = path.join(o, d), k = d.slice(0, -4), aus = path.join(ZIEL, 'motive', `${k}.webp`), aus2 = path.join(ZIEL, 'motive', `${k}-klein.webp`);
    if (neu({ png }, aus, aus2)) tun(async () => { const g = await (await auslaufend(png, 0.06)).png({ compressionLevel: 1 }).toBuffer(); await sharp(g).resize(400).webp({ quality: 82, alphaQuality: 80, effort: 6, smartSubsample: true }).toFile(aus); await sharp(g).resize(168, 168, { kernel: 'lanczos3' }).sharpen({ sigma: 0.5, m1: 0.4, m2: 0.4 }).webp({ quality: 80, alphaQuality: 75, effort: 6, smartSubsample: true }).toFile(aus2); gemacht++; });
  } }

// Druckfolge
const folge = [];
for (let i = 0; i <= 50; i++) { const n = `folge_${String(i).padStart(2, '0')}`, q = quelle(n); if (q) folge.push([n, q]); else fehlt.push(n); }
for (const [n, q] of folge) {
  if (!q.fertig) probe.push(n);
  const g = path.join(ZIEL, 'druck/gross', `${n.slice(6)}.avif`), k = path.join(ZIEL, 'druck/klein', `${n.slice(6)}.avif`), alt = path.join(ZIEL, 'druck/klein', `${n.slice(6)}.webp`);
  if (neu(q, g, k, alt)) tun(async () => {
    const b = await (await auslaufend(q.png, 0.14)).resize(900, 1180).png({ compressionLevel: 1 }).toBuffer();
    const b2 = await sharp(b).resize(540, 708).png({ compressionLevel: 1 }).toBuffer();
    await sharp(b).avif(durchsichtig(60)).toFile(g);
    await sharp(b2).avif(durchsichtig(58)).toFile(k);
    await sharp(b2).webp({ quality: 76, alphaQuality: 75, effort: 6, smartSubsample: true }).toFile(alt);
    gemacht++;
  });
}
if (folge.length) {
  const j = angaben(folge.at(-1)[1]), f = 900 / (j.breite || 900);
  daten.folge = { anzahl: 51, druck: 45, erst: '14', vorhanden: folge.map(([n]) => n.slice(6)), skala: (j.skala || []).map(([z, x, y]) => [z, r1(x * f), r1(y * f)]) };
}
{ const q = quelle('folge_nacht'), aus = path.join(ZIEL, 'druck/nacht.avif'), alt = path.join(ZIEL, 'druck/nacht.webp');
  if (!q) fehlt.push('folge_nacht'); else { if (!q.fertig) probe.push('folge_nacht'); if (neu(q, aus, alt)) tun(async () => { const b = await (await auslaufend(q.png, 0.14)).resize(900, 1180).png({ compressionLevel: 1 }).toBuffer(); await sharp(b).avif(durchsichtig(66)).toFile(aus); await sharp(b).resize(540, 708).webp({ quality: 82, alphaQuality: 85, effort: 6, smartSubsample: true }).toFile(alt); gemacht++; }); } }
{ const q = quelle('makro_1');
  if (!q) fehlt.push('makro_1'); else { if (!q.fertig) probe.push('makro_1'); for (const b of [900, 1800]) { const aus = path.join(ZIEL, `makro-${b}.webp`); if (neu(q, aus)) tun(async () => { await sharp(q.png).resize(b).flatten({ background: TON.s }).webp({ quality: 82, effort: 5, smartSubsample: true }).toFile(aus); gemacht++; }); } } }
{ const q = quelle('gruppe');
  if (!q) fehlt.push('gruppe'); else { if (!q.fertig) probe.push('gruppe'); for (const b of [1000, 2000]) { const aus = path.join(ZIEL, `gruppe-${b}.webp`); if (neu(q, aus)) tun(async () => { await sharp(await (await auslaufend(q.png, 0.08)).png({ compressionLevel: 1 }).toBuffer()).resize(b).flatten({ background: TON.e }).webp({ quality: 84, effort: 5, smartSubsample: true }).toFile(aus); gemacht++; }); }
    const aus = path.join(ZIEL, 'teilen.jpg'); if (neu(q, aus)) tun(async () => { const g = await sharp(q.png).resize({ width: 1200 }).flatten({ background: TON.e }).png().toBuffer(); await sharp({ create: { width: 1200, height: 630, channels: 3, background: TON.e } }).composite([{ input: g, top: 86, left: 0 }]).jpeg({ quality: 86, mozjpeg: true }).toFile(aus); gemacht++; }); } }

// Zeichen als PNG (Lesezeichen, Startbildschirm)
tun(async () => {
  const { LOGO } = await import('../vorlage.mjs'), svg = LOGO().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="840" height="1020" ');
  for (const [g, rand] of [[32, 0], [180, 26]]) {
    const z = await sharp(Buffer.from(svg)).resize(g - 2 * rand, g - 2 * rand, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer();
    await sharp({ create: { width: g, height: g, channels: 4, background: rand ? '#ffffff' : { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: z, top: rand, left: rand }]).png().toFile(path.join(ZIEL, `zeichen-${g}.png`));
  }
});

await Promise.all([0, 1].map(async () => { while (offen.length) await offen.shift()(); }));
fs.writeFileSync(path.join(HIER, '../daten/bilder.json'), JSON.stringify(daten));
console.log(`${gemacht} neu gemacht, ${probe.length} nur als Probe${probe.length ? `: ${probe.join(' ')}` : ''}${fehlt.length ? `\nOhne Rohdatei, bleibt unverändert: ${fehlt.length > 12 ? `${fehlt.length} Bilder` : fehlt.join(' ')}` : ''}`);
