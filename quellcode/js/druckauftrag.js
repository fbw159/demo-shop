/* Druckauftrag: Datei im Browser lesen (STL, OBJ, 3MF), ansehen, Richtpreis schätzen, Anfrage zusammenstellen.
   Schätzung an 29 geschnittenen eigenen Modellen geeicht: Gewicht im Mittel 8 % daneben, Zeit 7 %. */
/* global FARBEN */
import { inflateSync } from 'fflate';

const { $, h, W, S, euro, pruefen, mailOk, zip, herunterladen, nummer, IKON, fuelle } = window.HS;
const MAX = 100 * 1048576, BETT = 256, PROZENT = 100000, teile = [];
const L = S.lohndruck;

// ------------------------------------------------------------------ Dateien lesen -> Float32Array mit 9 Zahlen je Dreieck, in mm
function ausStl(buf) {
  const v = new DataView(buf), n = buf.byteLength > 84 ? v.getUint32(80, true) : 0;
  if (n && Math.abs(84 + n * 50 - buf.byteLength) <= 2) {
    const d = new Float32Array(n * 9);
    for (let i = 0, o = 96; i < n; i++, o += 50) for (let k = 0; k < 9; k++) d[i * 9 + k] = v.getFloat32(o + k * 4, true);
    return d;
  }
  const t = new TextDecoder().decode(buf), o = [], re = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g; let m;
  while ((m = re.exec(t))) o.push(+m[1], +m[2], +m[3]);
  return Float32Array.from(o.slice(0, Math.floor(o.length / 9) * 9));
}
function ausObj(buf) {
  const p = [], o = [];
  for (const z of new TextDecoder().decode(buf).split('\n')) {
    if (z.startsWith('v ')) { const a = z.trim().split(/\s+/); p.push([+a[1], +a[2], +a[3]]); } else if (z.startsWith('f ')) {
      const a = z.trim().split(/\s+/).slice(1).map((x) => { const i = parseInt(x, 10); return p[i < 0 ? p.length + i : i - 1]; });
      for (let i = 1; i + 1 < a.length; i++) if (a[0] && a[i] && a[i + 1]) o.push(...a[0], ...a[i], ...a[i + 1]);
    }
  }
  return Float32Array.from(o);
}
/** ZIP-Verzeichnis lesen und einzelne Einträge entpacken. */
async function auspacken(buf) {
  const v = new DataView(buf); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('kein ZIP');
  const n = v.getUint16(e + 10, true), aus = new Map(); let o = v.getUint32(e + 16, true);
  for (let i = 0; i < n; i++) {
    const art = v.getUint16(o + 10, true), gross = v.getUint32(o + 20, true), nl = v.getUint16(o + 28, true), xl = v.getUint16(o + 30, true), kl = v.getUint16(o + 32, true), ort = v.getUint32(o + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buf, o + 46, nl)), a = ort + 30 + v.getUint16(ort + 26, true) + v.getUint16(ort + 28, true);
    aus.set(name.replace(/^\//, ''), async () => { const roh = new Uint8Array(buf, a, gross); if (art === 0) return roh; if (typeof DecompressionStream === 'undefined') return inflateSync(roh); const s = new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); });
    o += 46 + nl + xl + kl;
  }
  return aus;
}
async function aus3mf(buf) {
  const z = await auspacken(buf), geladen = new Map(), faktor = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };
  const matrix = (t) => (t ? t.trim().split(/\s+/).map(Number) : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
  const mal = (a, b) => { const r = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j] + (i === 3 ? b[9 + j] : 0)); return r; };
  const attr = (e, n) => e.getAttribute(n) ?? [...e.attributes].filter((x) => x.localName === n).map((x) => x.value)[0] ?? null;
  async function modell(pfad) {
    pfad = pfad.replace(/^\//, '');
    if (geladen.has(pfad)) return geladen.get(pfad);
    const lies = z.get(pfad); if (!lies) throw new Error('Modell fehlt');
    const d = new DOMParser().parseFromString(new TextDecoder().decode(await lies()), 'text/xml'), m = { d, einheit: faktor[attr(d.documentElement, 'unit') || 'millimeter'] || 1, objekte: new Map() };
    for (const o of d.getElementsByTagNameNS('*', 'object')) m.objekte.set(o.getAttribute('id'), o);
    geladen.set(pfad, m);
    return m;
  }
  const haupt = [...z.keys()].find((k) => /^3D\/[^/]+\.model$/i.test(k)) || [...z.keys()].find((k) => /\.model$/i.test(k));
  if (!haupt) throw new Error('kein Modell');
  const aus = [], farben = new Set();
  async function sammeln(pfad, id, m, tief = 0) {
    if (tief > 12 || aus.length > 5000) throw new Error('verschachtelt');          // verweist eine Datei auf sich selbst, hängt sonst der Tab
    const mo = await modell(pfad), o = mo.objekte.get(id); if (!o || o.getAttribute('type') === 'support') return;
    const mesh = [...o.children].find((x) => x.localName === 'mesh');
    if (mesh) {
      const vs = [...mesh.children].find((x) => x.localName === 'vertices'), ts = [...mesh.children].find((x) => x.localName === 'triangles'), p = new Float32Array(vs.children.length * 3); let i = 0;
      for (const v of vs.children) { const x = +v.getAttribute('x'), y = +v.getAttribute('y'), q = +v.getAttribute('z'), f = mo.einheit; p[i++] = (x * m[0] + y * m[3] + q * m[6] + m[9]) * f; p[i++] = (x * m[1] + y * m[4] + q * m[7] + m[10]) * f; p[i++] = (x * m[2] + y * m[5] + q * m[8] + m[11]) * f; }
      const d = new Float32Array(ts.children.length * 9); let k = 0;
      for (const t of ts.children) for (const a of ['v1', 'v2', 'v3']) { const j = +t.getAttribute(a) * 3; d[k++] = p[j]; d[k++] = p[j + 1]; d[k++] = p[j + 2]; }
      aus.push(d); if (o.getAttribute('pindex')) farben.add(`${o.getAttribute('pid')}/${o.getAttribute('pindex')}`);
      return;
    }
    const c = [...o.children].find((x) => x.localName === 'components');
    for (const k of c ? c.children : []) await sammeln(attr(k, 'path') || pfad, k.getAttribute('objectid'), mal(matrix(k.getAttribute('transform')), m), tief + 1);
  }
  const mo = await modell(haupt), je = [];
  for (const b of mo.d.getElementsByTagNameNS('*', 'item')) { const vorher = aus.length; await sammeln(attr(b, 'path') || haupt, b.getAttribute('objectid'), matrix(b.getAttribute('transform'))); if (aus.length > vorher) je.push(aus.slice(vorher).reduce((s, x) => s + x.length, 0)); }
  const n = aus.reduce((s, x) => s + x.length, 0), d = new Float32Array(n); let o = 0;
  for (const x of aus) { d.set(x, o); o += x.length; }
  d.je = je;                                               // ein Projekt kann mehrere Teile auf mehreren Platten enthalten
  return d;
}

/** Maße, Volumen, Oberfläche. */
function messen(d) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; let v = 0, a = 0;
  for (let i = 0; i < d.length; i += 9) {
    for (let k = 0; k < 9; k++) { const x = d[i + k], j = k % 3; if (x < lo[j]) lo[j] = x; if (x > hi[j]) hi[j] = x; }
    const ax = d[i], ay = d[i + 1], az = d[i + 2], ux = d[i + 3] - ax, uy = d[i + 4] - ay, uz = d[i + 5] - az, vx = d[i + 6] - ax, vy = d[i + 7] - ay, vz = d[i + 8] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    a += Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
    v += ((ax - lo[0]) * nx + (ay - lo[1]) * ny + (az - lo[2]) * nz) / 6;
  }
  // Volumen gegen einen festen Punkt: zweiter Durchgang, weil lo sich oben noch bewegt
  v = 0; const [px, py, pz] = lo;
  for (let i = 0; i < d.length; i += 9) { const ax = d[i] - px, ay = d[i + 1] - py, az = d[i + 2] - pz, bx = d[i + 3] - px, by = d[i + 4] - py, bz = d[i + 5] - pz, cx = d[i + 6] - px, cy = d[i + 7] - py, cz = d[i + 8] - pz; v += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6; }
  const gross = hi.map((x, i) => x - lo[i]);
  // Einzelne Teile eines 3MF-Projekts getrennt vermessen: Das größte zählt für „passt auf den Drucker“
  let teil = gross, zahlTeile = 1;
  if (d.je && d.je.length > 1) {
    let o = 0; const alle = d.je.map((n) => { const l = [Infinity, Infinity, Infinity], m = [-Infinity, -Infinity, -Infinity]; for (let i = o; i < o + n; i++) { const j = i % 3; if (d[i] < l[j]) l[j] = d[i]; if (d[i] > m[j]) m[j] = d[i]; } o += n; return m.map((x, i) => x - l[i]); });
    teil = alle.reduce((a, b) => (Math.max(...b) > Math.max(...a) ? b : a)); zahlTeile = alle.length;
  }
  if (![...lo, ...hi, v, a].every(Number.isFinite)) throw new Error('keine Zahl');
  return { lo, hi, gross, teil, zahlTeile, volumen: Math.abs(v), flaeche: a };
}

// ------------------------------------------------------------------ Schätzung
function schaetze(m, f) {
  const V = m.volumen * f ** 3, A = m.flaeche * f ** 2, s = Math.min(V, A * 1.03), g = (1.204 * (s + 0.15 * (V - s))) / 1000, lagen = (m.teil[2] * f) / 0.2;
  return { g, min: 4.1 + Math.max(1.335 * g, lagen * 0.117) };
}
const zeit = (min) => { const m = Math.max(5, Math.round(min / 5) * 5); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`; };
const gramm = (g) => (g < 10 ? `${Math.max(1, Math.round(g))} g` : `${Math.round(g / 5) * 5} g`);
function richtpreis() {
  let g = 0, min = 0, offen = 0, farben = new Set(), mehr = false, zuGross = false;
  for (const t of teile) {
    farben.add(t.farbe); if (t.mehrfarbig) mehr = true;
    if (!t.m) { offen++; continue; }
    const f = t.prozent / 100, q = schaetze(t.m, f);
    if (Math.max(...t.m.teil) * f > BETT) zuGross = true;
    g += q.g * t.n; min += q.min * t.n;
  }
  const roh = L.grundpauschale + L.jeGramm * g + (L.jeStunde * min) / 60 + (mehr ? L.mehrfarbig : 0);
  return { g, min, offen, zuGross, cent: Math.round(Math.max(L.mindestens, roh) * 10) * 10 };
}
function zeigePreis() {
  const o = $('#rp-inhalt');
  $('#ablage').classList.toggle('klein', teile.length > 0);
  if (!teile.length) { fuelle(o, h('p.preis', null, `ab ${euro(L.mindestens * 100)}`), h('p', null, 'Sobald Ihre Datei geladen ist, steht hier der Preis für Ihr Teil.')); return; }
  const r = richtpreis();
  if (r.offen === teile.length) { fuelle(o, h('p', null, 'STEP-Dateien können wir hier nicht vermessen. Den Preis nennen wir Ihnen im Angebot.')); return; }
  const n = teile.reduce((s, t) => s + (t.m ? t.n : 0), 0);                 // STEP zählt nicht mit, es ist auch im Preis nicht drin
  fuelle(o, 
    h('p.preis', null, euro(r.cent)),
    h('p', null, n === 1 ? 'für ein Stück' : n === 2 ? 'für beide zusammen' : `für alle ${n} Stück zusammen`, ', zuzüglich Versand'),
    h('table', null, h('tbody', null, h('tr', null, h('td', null, 'Material'), h('td', null, `etwa ${gramm(r.g)}`)), h('tr', null, h('td', null, 'Druckzeit'), h('td', null, `rund ${zeit(r.min)}`)))),
    r.offen ? h('p', null, 'STEP-Dateien sind darin noch nicht enthalten.') : null,
    r.zuGross ? h('p', null, h('strong', null, 'Zu groß für ein Stück. '), 'Wir sehen uns an, ob sich das Teil teilen lässt.') : null,
    h('p.leise', { style: 'color:inherit' }, 'Geschätzt aus Volumen und Oberfläche. Verbindlich ist der Preis in unserem Angebot.'));
}

// ------------------------------------------------------------------ Ansicht (WebGL2, ohne Bibliothek)
const VS = `#version 300 es
in vec3 p; uniform mat4 m; uniform mat3 r; out vec3 q; void main(){ q = r * p; gl_Position = m * vec4(p, 1.); }`;
const FS = `#version 300 es
precision highp float; in vec3 q; uniform vec3 f; out vec4 o;
void main(){ vec3 n = normalize(cross(dFdx(q), dFdy(q))); float a = max(dot(n, normalize(vec3(-.35,.55,.8))), 0.), b = max(dot(n, normalize(vec3(.8,.1,.45))), 0.), c = .5 + .5 * n.y;
 vec3 k = f * (.34 + .2 * c + .56 * a + .16 * b) + .05 * pow(a, 18.); o = vec4(pow(k, vec3(1./2.2)), 1.); }`;
const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
/** Eine gemeinsame, unsichtbare 3D-Fläche für alle Dateien: Android hält höchstens acht davon offen. Das fertige Bild wird kopiert. */
const flaeche = (() => {
  let g = null, runde = 0;
  const start = () => {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (a, s) => { const x = gl.createShader(a); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const ort = gl.getAttribLocation(pr, 'p'), u = (n) => gl.getUniformLocation(pr, n);
    gl.enableVertexAttribArray(ort); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    cv.addEventListener('webglcontextlost', () => { g = null; });           // nimmt der Browser sie doch weg, entsteht beim nächsten Zeichnen eine neue
    return { cv, gl, ort, m: u('m'), r: u('r'), f: u('f'), runde: ++runde };
  };
  return () => (g ||= start());
})();
function ansicht(cv, t) {
  const bild = cv.getContext('2d');
  if (!flaeche()) return null;
  let puffer = null, runde = 0;
  const { lo, hi, gross } = t.m, mitte = lo.map((x, i) => (x + hi[i]) / 2), rad = Math.hypot(...gross) / 2 || 1;
  let az = -0.6, el = 0.5, nah = 1;
  function male() {
    const b = cv.clientWidth, hh = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    const w = b && flaeche();
    if (!w) return;
    const { gl } = w;
    if (runde !== w.runde) { runde = w.runde; puffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, puffer); gl.bufferData(gl.ARRAY_BUFFER, t.d, gl.STATIC_DRAW); } else gl.bindBuffer(gl.ARRAY_BUFFER, puffer);
    gl.vertexAttribPointer(w.ort, 3, gl.FLOAT, false, 0, 0);
    if (cv.width !== Math.round(b * d) || cv.height !== Math.round(hh * d)) { cv.width = Math.round(b * d); cv.height = Math.round(hh * d); }
    if (w.cv.width !== cv.width || w.cv.height !== cv.height) { w.cv.width = cv.width; w.cv.height = cv.height; }
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
    // z zeigt im Druck nach oben
    const R = [ca, sa * se, -sa * ce, -sa, ca * se, -ca * ce, 0, ce, se], s = nah / rad / 1.08, ax = b > hh ? hh / b : 1, ay = b > hh ? 1 : b / hh;
    const T = [0, 1, 2].map((i) => -(R[i] * mitte[0] + R[3 + i] * mitte[1] + R[6 + i] * mitte[2]));
    const P = [s * ax, s * ay, -s * 0.45];
    gl.uniformMatrix4fv(w.m, false, [R[0] * P[0], R[1] * P[1], R[2] * P[2], 0, R[3] * P[0], R[4] * P[1], R[5] * P[2], 0, R[6] * P[0], R[7] * P[1], R[8] * P[2], 0, T[0] * P[0], T[1] * P[1], T[2] * P[2], 1]);
    gl.uniformMatrix3fv(w.r, false, R); gl.uniform3fv(w.f, lin(FARBEN[t.farbe][1]));
    gl.drawArrays(gl.TRIANGLES, 0, t.d.length / 3);
    bild.clearRect(0, 0, cv.width, cv.height); bild.drawImage(w.cv, 0, 0);
  }
  let zieh = null;
  cv.addEventListener('pointerdown', (e) => { zieh = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!zieh) return; az += (e.clientX - zieh[0]) * 0.009; el = Math.max(-1.5, Math.min(1.5, el + (e.clientY - zieh[1]) * 0.009)); zieh = [e.clientX, e.clientY]; male(); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { zieh = null; });
  cv.addEventListener('keydown', (e) => { const w = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]; if (!w) return; e.preventDefault(); az += w[0]; el = Math.max(-1.5, Math.min(1.5, el + w[1])); male(); });
  const ro = new ResizeObserver(male); ro.observe(cv);
  return { male, weg() { ro.disconnect(); const w = flaeche(); if (w && puffer && runde === w.runde) w.gl.deleteBuffer(puffer); } };
}

// ------------------------------------------------------------------ Liste der Dateien
const zahl = (x) => x.toLocaleString('de-DE', { maximumFractionDigits: x < 1 ? 2 : 1 });
function karte(t) {
  const masse = h('dd'), gew = h('dd'), li = h('li.datei'), hin = h('p.leise', { style: 'margin:0 0 12px' }), id = Math.random().toString(36).slice(2, 7);
  const cv = t.m ? h('canvas', { tabindex: 0, role: 'img', 'aria-label': `3D-Ansicht von ${t.name}. Mit den Pfeiltasten drehen.` }) : null;
  const neu = () => {
    if (t.m) {
      const f = t.prozent / 100, g = t.m.teil.map((x) => x * f), q = schaetze(t.m, f), gr = Math.max(...g);
      masse.textContent = `${g.map(zahl).join(' × ')} mm${t.m.zahlTeile > 1 ? ` (größtes von ${t.m.zahlTeile} Teilen)` : ''}`; gew.textContent = `etwa ${gramm(q.g)}, rund ${zeit(q.min)}${t.m.zahlTeile > 1 ? '' : ' je Stück'}`;
      const winzig = gr < 3;
      hin.textContent = winzig ? 'Das Teil ist sehr klein. In welcher Einheit ist die Datei gespeichert?' : gr > BETT ? `Unsere Drucker schaffen ${BETT} mm in jeder Richtung.` : t.m.volumen < 1e-4 * t.m.gross[0] * t.m.gross[1] * Math.max(t.m.gross[2], 0.01) ? 'Das Modell ist wohl nicht ganz geschlossen. Wir sehen nach, ob sich die Lücke füllen lässt.' : '';
      hin.hidden = !hin.textContent; hin.style.color = 'var(--rot)';
      if (winzig) hin.append(h('span', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin-top:8px' }, [['Zentimeter', 1000], ['Zoll', 2540], ['Meter', 100000]].map(([n, p]) => h('button.knopf.klein.still', { type: 'button', onclick: () => { t.prozent = p; pr.value = p; neu(); pr.focus(); } }, n))));
    }
    zeigePreis();
  };
  const pr = h('input.eingabe', { type: 'number', min: 1, max: PROZENT, step: 1, value: 100, inputmode: 'numeric', id: `g${id}`, style: 'min-height:0;height:45px' });
  pr.addEventListener('input', () => { const x = Number(pr.value); if (x >= 1 && x <= PROZENT) { t.prozent = x; neu(); } });
  pr.addEventListener('change', () => { pr.value = t.prozent; });
  const fn = h('span', null, FARBEN[t.farbe][0]);
  li.append(
    h(`div.datei-ansicht${t.m ? '' : '.ohne'}`, null, cv, h('p', null, t.m ? 'Ziehen zum Drehen' : 'Keine Ansicht für STEP. Wir öffnen die Datei bei uns.')),
    h('div', null,
      h('div.datei-kopf', null, h('h2', null, t.name), h('button.textknopf', { type: 'button', 'aria-label': `${t.name} entfernen`, style: 'flex:none;padding:0', onclick: () => { teile.splice(teile.indexOf(t), 1); if (t.sicht) t.sicht.weg(); li.remove(); neu(); $('#wahl').focus(); } }, 'Entfernen')),
      t.m ? h('dl.angaben', null, h('div', null, h('dt', null, 'Maße'), masse), h('div', null, h('dt', null, 'Schätzung'), gew)) : h('p.leise', { style: 'margin:8px 0 14px' }, t.datei.size < 104858 ? `${Math.max(1, Math.round(t.datei.size / 1024))} kB` : `${zahl(t.datei.size / 1048576)} MB`),
      hin,
      h('fieldset.farbwahl', null, h('legend', null, 'Farbe: ', fn), h('div.farben', null, FARBEN.map(([n, c, a], i) => h('label', { title: `${n}, PLA ${a}` }, h('input', { type: 'radio', name: `f${id}`, value: i, checked: i === t.farbe, 'aria-label': `${n}, PLA ${a}`, onchange: () => { t.farbe = i; fn.textContent = n; if (t.sicht) t.sicht.male(); neu(); } }), h('span', { style: `--c:${c}` }))))),
      h('label.haken', null, h('input', { type: 'checkbox', onchange: (e) => { t.mehrfarbig = e.target.checked; neu(); } }), h('span', null, 'Mehrfarbig. Welche Fläche welche Farbe bekommt, schreibe ich unten in die Nachricht.')),
      h('div', { style: 'display:flex;gap:18px;align-items:end;flex-wrap:wrap;margin-top:6px' }, h('div', null, h('span.feldname', null, 'Stückzahl'), stueck(t, neu)), t.m ? h('label', { style: 'width:8.5rem' }, h('span.feldname', null, 'Größe in %'), pr) : null)));
  if (cv) t.sicht = ansicht(cv, t);
  if (t.sicht) requestAnimationFrame(t.sicht.male); else if (cv) { const k = cv.parentElement; k.classList.add('ohne'); k.replaceChildren(h('p', null, 'Ihr Browser zeigt hier kein 3D. Maße und Richtpreis stimmen trotzdem.')); }
  neu();
  return li;
}
function stueck(t, neu) {
  const e = h('input', { type: 'number', min: 1, max: 500, value: 1, inputmode: 'numeric', 'aria-label': `Stückzahl ${t.name}` });
  const setze = (n) => { t.n = Math.max(1, Math.min(500, Math.round(n) || 1)); e.value = t.n; m.disabled = t.n <= 1; neu(); };
  const m = h('button', { type: 'button', 'aria-label': 'Eins weniger', disabled: true, html: IKON.minus, onclick: () => setze(t.n - 1) }), q = h('button', { type: 'button', 'aria-label': 'Eins mehr', html: IKON.plus, onclick: () => setze(t.n + 1) });
  e.addEventListener('change', () => setze(Number(e.value)));
  return h('div.menge.klein', null, m, e, q);
}
const meld = (t, art = 'schlecht') => { fuelle($('#datei-meldung'), ...(t ? [h(`div.meldung.${art}`, { style: 'margin-top:14px' }, h('p', null, t))] : [])); };
async function aufnehmen(liste) {
  const fehler = [];
  for (const f of liste) {
    const e = (f.name.split('.').pop() || '').toLowerCase();
    if (!['stl', 'obj', '3mf', 'step', 'stp'].includes(e)) { fehler.push(`„${f.name}“ können wir nicht lesen. Möglich sind STL, 3MF, OBJ und STEP.`); continue; }
    if (f.size > MAX) { fehler.push(`„${f.name}“ ist größer als 100 MB. Schicken Sie uns bitte eine E-Mail, dann finden wir einen Weg.`); continue; }
    if (teile.length >= 12) { fehler.push('Mehr als zwölf Dateien auf einmal gehen nicht. Den Rest schicken Sie bitte mit einer zweiten Anfrage.'); break; }
    meld(`„${f.name}“ wird gelesen …`, 'info');
    await new Promise((ja) => setTimeout(ja, 30));
    const stamm = f.name.replace(/\.[^.]+$/, ''), endung = f.name.slice(stamm.length), da = (n) => teile.some((x) => x.name.toLowerCase() === n.toLowerCase());
    let name = f.name; for (let i = 2; da(name); i++) name = `${stamm} (${i})${endung}`;          // zwei gleichnamige Dateien auseinanderhalten
    const t = { name, datei: f, n: 1, farbe: 0, prozent: 100, mehrfarbig: false, d: null, m: null };
    if (!['step', 'stp'].includes(e)) {
      try {
        const buf = await f.arrayBuffer();
        t.d = e === 'stl' ? ausStl(buf) : e === 'obj' ? ausObj(buf) : await aus3mf(buf);
        if (!t.d.length || !t.d.every((x, i) => i > 900 || Number.isFinite(x))) throw new Error('leer');
        t.m = messen(t.d);
      } catch { fehler.push(`„${f.name}“ ließ sich nicht lesen. Ist die Datei vollständig? Speichern Sie sie am besten noch einmal als STL.`); continue; }
    }
    teile.push(t);
    $('#dateien').append(karte(t));
  }
  meld(fehler.join(' '));
}
const ablage = $('#ablage'), wahl = $('#wahl');
wahl.addEventListener('change', async () => { const l = [...wahl.files]; wahl.value = ''; await aufnehmen(l); });
let tiefe = 0;
for (const n of ['dragenter', 'dragover']) ablage.addEventListener(n, (e) => { e.preventDefault(); if (n === 'dragenter') tiefe++; ablage.classList.add('zieht'); });
ablage.addEventListener('dragleave', () => { tiefe = Math.max(0, tiefe - 1); if (!tiefe) ablage.classList.remove('zieht'); });
ablage.addEventListener('drop', (e) => { e.preventDefault(); tiefe = 0; ablage.classList.remove('zieht'); aufnehmen([...e.dataTransfer.files]); });
for (const n of ['dragover', 'drop']) window.addEventListener(n, (e) => { if (!ablage.contains(e.target)) e.preventDefault(); });

/** Beispielteil: ein Drehknopf, hier berechnet, damit man die Seite ohne eigene Datei ausprobieren kann. */
$('#beispiel').addEventListener('click', () => {
  const N = 96, o = [], P = (r, z) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * Math.PI, rr = r > 14 ? r + 0.9 * Math.cos(a * 16) : r; return [rr * Math.cos(a), rr * Math.sin(a), z]; });
  const band = (a, b) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; o.push(...a[i], ...a[j], ...b[j], ...a[i], ...b[j], ...b[i]); } };
  const ringe = [P(4, 0), P(18, 0), P(18.6, 1), P(18.6, 15), P(16.5, 18), P(4, 18)].concat([P(4, 0)]);
  for (let i = 0; i < ringe.length - 1; i++) band(ringe[i], ringe[i + 1]);
  const d = Float32Array.from(o), n = d.length / 9, b = new ArrayBuffer(84 + n * 50), v = new DataView(b);
  v.setUint32(80, n, true);
  for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) v.setFloat32(84 + i * 50 + 12 + k * 4, d[i * 9 + k], true);
  aufnehmen([new File([b], 'Drehknopf_Beispiel.stl')]);
});

// ------------------------------------------------------------------ Anfrage
let laeuft = false;
$('#anfrage').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (laeuft) return;
  const v = (id) => $(`#${id}`).value.trim();
  if (!teile.length) { meld('Bitte laden Sie zuerst Ihre Datei hoch.'); $('#wahl').focus(); $('#ablage').scrollIntoView({ block: 'center' }); return; }
  if (!pruefen(() => [[$('#zweck'), v('zweck') ? null : 'Bitte schreiben Sie kurz, wofür das Teil gedacht ist.'], [$('#nachricht'), teile.some((t) => t.mehrfarbig) && !v('nachricht') ? 'Bitte beschreiben Sie, welche Fläche welche Farbe bekommen soll.' : null], [$('#name'), v('name') ? null : 'Bitte tragen Sie Ihren Namen ein.'], [$('#email'), mailOk(v('email')) ? null : 'Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@beispiel.de.'], [$('#plz'), !v('plz') || /^\d{5}$/.test(v('plz')) ? null : 'Die Postleitzahl hat fünf Ziffern.'], [$('#rechte'), $('#rechte').checked ? null : 'Bitte bestätigen Sie, dass wir die Datei drucken dürfen.']])) return;
  const namen = []; for (const t of teile) { let n = t.name.replace(/[^\w.\- ()äöüÄÖÜß]/g, '_'); while (namen.includes(n)) n = `x_${n}`; namen.push(n); }          // so heißen die Dateien im ZIP
  const r = richtpreis(), nr = nummer('LD'), ohne = namen.filter((_, i) => !teile[i].m);          // STEP steckt nicht im Richtpreis
  const a = { nummer: nr, zeit: new Date().toISOString(), name: v('name'), email: v('email'), plz: v('plz'), zweck: v('zweck'), passgenau: $('#passgenau').checked, nachricht: v('nachricht'), richtpreis: r.offen === teile.length ? null : r.cent / 100, richtpreis_ohne: ohne.length ? ohne : undefined, material_g: Math.round(r.g), druckzeit_h: Math.round(r.min / 6) / 10,
    teile: teile.map((t, i) => ({ datei: namen[i], stueck: t.n, farbe: `${FARBEN[t.farbe][0]} (PLA ${FARBEN[t.farbe][2]})`, mehrfarbig: t.mehrfarbig, groesse_prozent: t.prozent, masse_mm: t.m ? t.m.teil.map((x) => Math.round(x * t.prozent) / 100) : null, volumen_cm3: t.m ? Math.round((t.m.volumen * (t.prozent / 100) ** 3) / 100) / 10 : null })) };
  const text = `Anfrage ${nr}\n\nName: ${a.name}\nE-Mail: ${a.email}\n${a.plz ? `Postleitzahl: ${a.plz}\n` : ''}Wofür: ${a.zweck}\nMuss genau passen: ${a.passgenau ? 'ja' : 'nein'}\n${a.nachricht ? `Nachricht: ${a.nachricht}\n` : ''}\n${a.teile.map((t) => `${t.stueck} × ${t.datei}, ${t.farbe}${t.mehrfarbig ? ', mehrfarbig' : ''}, ${t.groesse_prozent} %${t.masse_mm ? `, ${t.masse_mm.map(zahl).join(' × ')} mm` : ''}`).join('\n')}\n\nRichtpreis: ${a.richtpreis === null ? 'offen (STEP)' : `${euro(r.cent)} (${a.material_g} g, ${zahl(a.druckzeit_h)} h)${ohne.length ? `, noch ohne ${ohne.join(', ')}` : ''}`}\n`;
  const dt = [];
  const k = $('#anfrage button[type=submit]'); laeuft = true; k.disabled = true;
  try {
    for (const [i, t] of teile.entries()) {
      let b; try { b = await t.datei.arrayBuffer(); } catch { meld(`„${t.name}“ hat sich seit dem Laden geändert oder ist nicht mehr da. Bitte entfernen Sie die Datei hier und laden Sie sie noch einmal.`); $('#ablage').scrollIntoView({ block: 'center' }); return; }
      dt.push([`dateien/${namen[i]}`, new Uint8Array(b)]);
    }
  } finally { laeuft = false; k.disabled = false; }
  const paket = zip([['anfrage.json', JSON.stringify(a, null, 1)], ['anfrage.txt', text], ...dt]);
  $('#auftrag').hidden = $('#vorspann').hidden = true;
  const g = $('#gesendet'), t = $('#titel'); g.hidden = false;
  t.textContent = 'Danke, Ihre Anfrage ist da';
  fuelle(g,
    ...(S.entwurf ? [h('div.meldung.warnung', null, h('p', null, h('strong', null, 'Das war ein Probelauf. '), 'Diese Seite ist noch ein Entwurf, die Anfrage hat das Gerät nicht verlassen.'))] : []),
    h('p.vorspann', null, `Wir sehen uns ${teile.length > 1 ? `Ihre ${teile.length} Dateien` : 'Ihre Datei'} an und schicken Ihnen ein Angebot an ${a.email}. Ihre Anfrage hat die Nummer ${nr}.`),
    h('div.knopfreihe', null, S.entwurf ? h('button.knopf.voll', { type: 'button', onclick: () => herunterladen(paket, `${nr}.zip`) }, 'Anfrage als ZIP speichern') : null, h('a.knopf.still', { href: `${W}druckauftrag.html` }, 'Weitere Datei anfragen')));
  window.scrollTo(0, 0); t.focus({ preventScroll: true });
});
zeigePreis();
window.HS.bereit();
