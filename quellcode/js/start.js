/* Startseite: Der Leuchtturm wird Schicht für Schicht gedruckt, der Pegel daneben stellt die Höhe ein. Dazu die Namensprobe. */
const { K, $, $$, h, W, rein, vorschau, passend, fuelle, fremdeZeichen } = window.HS;

// ------------------------------------------------------------------ Druckfolge
const held = $('#held'), buehne = $('.held-bild', held), leinwand = $('canvas', buehne), nacht = $('.bei-nacht', buehne), erst = $('.held-erst', buehne), pegel = $('.pegel', buehne);
const N = Number(held.dataset.bilder) - 1, DRUCK = Number(held.dataset.druck) - 1, HOCH = 173, GANZ = 199, SCHICHT = 0.2;
const skala = JSON.parse(pegel.dataset.skala), ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches, sparen = navigator.connection && navigator.connection.saveData;
const FARBE = [[0, 'Rot'], [30, 'Weiß'], [54, 'Rot'], [78, 'Weiß'], [102, 'Rot'], [126, 'Schwarz']];
const START = 14;
// Handys bekommen die kleinen Bilder, das spart gut die Hälfte der Daten
const ordner = window.innerWidth >= 700 && buehne.clientWidth * (window.devicePixelRatio || 1) > 620 ? 'gross' : 'klein';
const bilder = [], c = leinwand.getContext('2d');
let stand = START, laeuft = null, fertig = false, avif = true;

const zuHoehe = (i) => (i <= DRUCK ? (HOCH * i) / DRUCK : HOCH + ((GANZ - HOCH) * (i - DRUCK)) / (N - DRUCK));
const zuBild = (z) => Math.max(0, Math.min(N, Math.round(z <= HOCH ? (z / HOCH) * DRUCK : DRUCK + ((z - HOCH) / (GANZ - HOCH)) * (N - DRUCK))));
const yVon = (z) => { let i = 0; while (i < skala.length - 2 && skala[i + 1][0] < z) i++; const [a, , ya] = skala[i], [b, , yb] = skala[i + 1]; return ya + ((yb - ya) * (z - a)) / (b - a); };
const zVon = (y) => { let i = 0; while (i < skala.length - 2 && skala[i + 1][2] > y) i++; const [a, , ya] = skala[i], [b, , yb] = skala[i + 1]; return a + ((b - a) * (y - ya)) / (yb - ya); };

function hole(i) {
  if (bilder[i]) return bilder[i].da;
  const b = new Image(), e = { b, ok: false };
  e.da = new Promise((ja) => { b.onload = () => { e.ok = true; ja(true); }; b.onerror = () => ja(false); });
  b.src = `${W}bilder/druck/${avif ? ordner : 'klein'}/${String(i).padStart(2, '0')}.${avif ? 'avif' : 'webp'}`;
  bilder[i] = e;
  return e.da;
}
/** Nächstliegendes schon geladenes Bild zeichnen. */
function zeichne(i) {
  let j = -1;
  for (let d = 0; d <= N && j < 0; d++) for (const k of [i - d, i + d]) if (bilder[k] && bilder[k].ok) { j = k; break; }
  if (j < 0) return;
  if (leinwand.hidden) { leinwand.width = bilder[j].b.naturalWidth; leinwand.height = bilder[j].b.naturalHeight; leinwand.hidden = false; erst.hidden = true; }
  c.clearRect(0, 0, leinwand.width, leinwand.height);
  c.drawImage(bilder[j].b, 0, 0, leinwand.width, leinwand.height);
}
function text(i) {
  if (i === 0) return ['Die Druckplatte ist leer', 'Ziehen Sie den Pegel nach oben.'];
  if (i <= DRUCK) {
    const z = zuHoehe(i), s = Math.round(z / SCHICHT), f = FARBE.filter((x) => x[0] < z).pop()[1];
    return [`Schicht ${s} von 865`, `${z.toLocaleString('de-DE', { maximumFractionDigits: 0 })} mm hoch, gerade läuft ${f}`];
  }
  if (i < N) return i <= DRUCK + 2 ? ['Alle 865 Schichten liegen', 'Der Lichtzylinder kommt in die Laterne.'] : ['Alle 865 Schichten liegen', 'Das Dach kommt obendrauf.'];
  return ['Fertig nach 865 Schichten', 'Ein LED-Teelicht hinein, und die Laterne leuchtet.'];
}
function setze(i, { licht = false } = {}) {
  stand = i;
  zeichne(i);
  if (!(bilder[i] && bilder[i].ok)) hole(i).then(() => { if (stand === i) zeichne(i); });
  const z = zuHoehe(i), [a, b] = text(i);
  $('.pegel-stand', pegel).style.top = `${(yVon(z) / 1180) * 100}%`;
  pegel.setAttribute('aria-valuenow', Math.round((i / N) * 100));
  pegel.setAttribute('aria-valuetext', `${a}. ${b}`);
  for (const p of $$('[data-stand]', held)) {
    fuelle(p, h('b', null, a), b);
    if (i === N) p.append(' ', h('button.textknopf', { type: 'button', style: 'color:inherit;padding:0', onclick: () => { schalte(false); spiele(0); } }, 'Noch einmal drucken'));
  }
  schalte(licht && i === N);
}
const ladeNacht = () => { if (nacht.dataset.src) { nacht.src = nacht.dataset.src.replace('avif', avif ? 'avif' : 'webp'); delete nacht.dataset.src; } };
function schalte(an) {
  if (an) ladeNacht();
  held.classList.toggle('nacht', an);
}
function halt() { if (laeuft) { clearTimeout(laeuft); laeuft = null; } }
function spiele(ab) {
  halt();
  const schritt = (i) => {
    setze(i);
    if (i >= N) { laeuft = setTimeout(() => { laeuft = null; fertig = true; schalte(true); }, 650); return; }
    const w = i < DRUCK ? 95 : i === DRUCK ? 520 : i === DRUCK + 2 ? 420 : 170;
    laeuft = setTimeout(() => schritt(i + 1), w);
  };
  schritt(ab);
}
async function beginne() {
  avif = await window.HS.avif;
  pegel.hidden = false;
  if (ruhig || sparen) { await hole(N); setze(N, { licht: true }); return; }
  setze(START);
  ladeNacht();
  // erst die Bilder, die gleich gebraucht werden, dann der Rest
  const reihe = []; for (let i = START; i <= N; i++) reihe.push(i); for (let i = START - 1; i >= 0; i--) reihe.push(i);
  let naechstes = 0;
  const strang = async () => { while (naechstes < reihe.length) await hole(reihe[naechstes++]); };
  const alle = Promise.all([strang(), strang(), strang(), strang(), strang(), strang()]);
  const los = () => { if (stand === START && !laeuft && !fertig) spiele(START); };
  const genug = Promise.all(reihe.slice(0, N - START + 1).map((i) => new Promise((ja) => { const t = setInterval(() => { if (bilder[i]) { clearInterval(t); bilder[i].da.then(ja); } }, 40); })));
  await Promise.race([genug, alle]);
  // nur loslegen, wenn der Turm zu sehen ist
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); setTimeout(los, 350); } }, { threshold: 0.2 });
  io.observe(buehne);
}

let zieht = false;
const ausZeiger = (e) => { const r = buehne.getBoundingClientRect(); fertig = true; halt(); const i = zuBild(zVon(((e.clientY - r.top) / r.height) * 1180)); setze(i, { licht: i === N }); };
pegel.addEventListener('pointerdown', (e) => { zieht = true; pegel.setPointerCapture(e.pointerId); ausZeiger(e); });
pegel.addEventListener('pointermove', (e) => { if (zieht) ausZeiger(e); });
for (const n of ['pointerup', 'pointercancel']) pegel.addEventListener(n, () => { zieht = false; });
pegel.addEventListener('keydown', (e) => {
  const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 6, PageDown: -6, Home: -N, End: N }[e.key];
  if (!d) return;
  e.preventDefault(); halt(); fertig = true;
  const i = Math.max(0, Math.min(N, stand + d));
  setze(i, { licht: i === N });
});
beginne();

// ------------------------------------------------------------------ Namensprobe
const feld = $('#probe-name');
const platz = (id, x) => K[id].felder.find((q) => q.id === x).max, KURZ = Math.min(platz('M17', 'text'), platz('M18', 'n0'));
function probe() {
  const roh = rein(feld.value).trim(), fremd = fremdeZeichen(roh, 'schreib'), t = [...roh].filter((x) => !fremd.includes(x)).join('').trim(), lang = !fremd.length && [...t].length > KURZ, o = $('#probe-hinweis');
  o.textContent = fremd.length ? `Nicht in unserer Schrift: ${fremd.slice(0, 8).join(' ')}` : lang ? `Schale und Lesezeichen: höchstens ${KURZ} Zeichen` : '';
  o.classList.toggle('leise', lang); o.classList.toggle('fehler', !lang);
  for (const e of $$('[data-vorschau]', $('#namensprobe'))) {
    const art = e.dataset.vorschau, k = passend(t, KURZ);
    const f = art === 'tuerschild' ? { name: passend(t, platz('M13', 'name')), oben: t ? 'Familie' : '' } : art === 'namensschild' ? { name: passend(t, platz('M12', 'name')) } : art === 'herzschale' ? { text: k } : art === 'trikot' ? { name: t } : { n0: k, n1: k, n2: k, n3: k, n4: k };
    vorschau(e, art, f, { klein: e.clientWidth * (window.devicePixelRatio || 1) < 560 });
  }
  for (const a of $$('[data-namenslink]')) a.href = a.href.split('?')[0] + (t ? `?name=${encodeURIComponent(t)}` : '');
}
feld.addEventListener('input', probe);
// erst laden, wenn der Abschnitt in die Nähe kommt
new IntersectionObserver((e, io) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); probe(); } }, { rootMargin: '600px' }).observe($('#namensprobe'));

// ------------------------------------------------------------------ Untersetzer blättern (Pfeile nur mit Maus, sonst wischt man)
{
  const s = $('.streifen'), pfeile = $$('[data-blatt]');
  const stelle = () => { pfeile[0].disabled = s.scrollLeft < 8; pfeile[1].disabled = s.scrollLeft > s.scrollWidth - s.clientWidth - 8; };
  for (const b of pfeile) b.addEventListener('click', () => s.scrollBy({ left: Number(b.dataset.blatt) * $('.ware', s).offsetWidth * 2, behavior: ruhig ? 'auto' : 'smooth' }));
  s.addEventListener('scroll', stelle, { passive: true });
  window.addEventListener('resize', stelle);
  stelle();
}
