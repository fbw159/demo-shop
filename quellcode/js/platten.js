/* Untersetzer „Schallplatten“ mit eigenen Titeln (Artikel U19): rechnet und zeichnet wie platten.py (F_Modelle zur Prüfung/Untersetzer/Quellcode).
   Was der Shop annimmt, nimmt auch das Druckskript an. Maße in daten/auslage.json (werkzeuge/auslage_daten.py). */
/* global AUSLAGE */
import { abstand, grenzen, kreis, lege, pfad, weitester, zahl } from './umrisse.js';
import { KLEINSTE, LUFT, bogen, breite, gross, setzen } from './satz.js';
import { licht } from './licht.js';
import { farbeVon } from './platten-text.js';

const H = window.HS, P = AUSLAGE.platte, SCHWARZ = '#1D1E20', B = 104, KISTE_H = 60;
export const anzeige = (name) => ({ Weiß: '#F6F7F5', Schwarz: SCHWARZ })[name] || AUSLAGE.farben[name] || '#F6F7F5';          // reines Weiß und Schwarz gibt es bei Kunststoff nicht
/** Loch, links davon die Seite, rechts die Drehzahl, abwechselnd wie bei Set 04. */
const mitten = {};
function mitte(nr) {
  const [seite, upm] = P.mitte[(nr - 1) % P.mitte.length], ab = P.loch + 2.2, s = setzen(seite, P.versal, 0.09 * P.versal), k = seite + upm;
  return (mitten[k] ||= { ringe: [...lege(s, 1, 0, -ab - breite(s), -P.versal / 2), ...lege(setzen(upm, P.versal, 0.09 * P.versal), 1, 0, ab, -P.versal / 2)], loch: kreis(P.loch) });
}
/** Zeile am Rand des Etiketts entlang; null, wenn sie der Mitte zu nahe käme. */
function bogenzeile(text, cap, sperren, unten, nr) {
  const g = grenzen(setzen(text, cap)), tief = Math.max(0, -g.y0), knapp = cap > KLEINSTE ? 0 : 0.03;
  let r = unten ? P.aussen - tief : P.aussen - g.y1, z = null;
  for (let i = 0; i < 3; i++) { z = bogen(text, cap, r, unten, sperren); const zuviel = weitester(z.ringe) - P.aussen; if (zuviel <= 0.005) break; r -= zuviel + 0.005; }
  if ((unten ? r - cap : r) < P.innen + knapp) return null;
  const frei = mitte(nr);
  return abstand(z.ringe, frei.ringe, 3) >= LUFT + knapp && z.ringe.every((q) => { for (let i = 0; i < q.length; i += 2) if (Math.hypot(q[i], q[i + 1]) < P.loch + LUFT + knapp) return false; return true; }) ? z : null;
}
/** Beide Zeilen gleich groß, so groß wie möglich: {ringe, cap}; null, wenn sie nicht auf das Etikett passen. */
const gemerkt = new Map();
export function titel(oben, unten, nr) {
  const k = `${oben}|${unten}|${nr % 6}`;
  if (gemerkt.has(k)) return gemerkt.get(k);
  const zeilen = [[oben, false], [unten, true]].filter((z) => z[0]);
  let aus = null;
  suche: for (const [weit, winkel] of [[0.09, P.schoen], [0, P.schoen], [0, P.winkel]]) for (let cap = P.cap; cap >= KLEINSTE - 1e-6; cap -= 0.25) {
    const enger = cap > KLEINSTE ? 0 : 0.5, satz = [];
    for (const [t, u] of zeilen) { const z = bogenzeile(t, cap, weit * cap, u, nr); if (!z || z.winkel > winkel - enger) break; satz.push(z); }
    if (satz.length === zeilen.length && satz.reduce((a, z) => a + z.winkel, 0) <= P.summe - enger) { aus = { ringe: satz.flatMap((z) => z.ringe), cap }; break suche; }
  }
  if (gemerkt.size > 400) gemerkt.clear();
  gemerkt.set(k, aus);
  return aus;
}
/** Aufschrift einer Wand, um 0/0: {ringe} oder {zuviel: Zeichen}. */
export function wandschrift(text, breit, gross_, klein) {
  let cap = gross_, t = setzen(text, cap);
  while (breite(t) > breit && cap > klein + 1e-6) { cap = Math.max(klein, Math.round((cap - 0.1) * 100) / 100); t = setzen(text, cap); }
  const b = breite(t);
  if (b > breit - (cap > klein + 1e-6 ? 0 : 0.15)) return { zuviel: Math.max(1, Math.ceil(text.length * (1 - breit / b) - 0.15)) };
  t = setzen(text, cap, Math.min(cap * 0.12, (breit - b) / Math.max(1, text.length - 1)));
  const g = grenzen(t);
  return { ringe: lege(t, 1, 0, -(g.x0 + g.x1) / 2, -cap / 2) };
}
/** Geprägte Schrift: dunkler Grund, unten eine helle Kante. Auf Schwarz und Dunkelblau wäre das nicht zu lesen, dort ist sie heller als die Wand. */
export const praegung = (d, farbe) => {
  const dunkel = farbe === 'Schwarz' || farbe === 'Dunkelblau';
  return d ? `<path d="${d}" fill="#fff" opacity="${dunkel ? '.16' : '.45'}" transform="translate(.12 .42)"/>${dunkel ? '' : `<path d="${d}" fill="${anzeige(farbe)}"/>`}<path d="${d}" fill="${dunkel ? '#fff' : '#000'}" opacity=".36"/>` : '';
};

const RILLEN = [34, 38, 42, 45.5].map((r) => `<circle r="${r}" fill="none" stroke="#fff" stroke-width=".5" opacity=".07"/>`).join('');
const platte = (nr, t, farbe) => { const m = mitte(nr); return `<circle r="48" fill="${SCHWARZ}"/>${RILLEN}<circle r="${P.etikett}" fill="${anzeige(farbe)}"/><path d="${pfad([...m.ringe, ...(t ? t.ringe : [])])}${m.loch}" fill="${SCHWARZ}" fill-rule="evenodd"/>`; };
const kiste = (d, farbe) => { const K = P.kiste, x = K.breite / 2; return `<rect x="${-K.fuss / 2}" y="${zahl(K.vorn / 2)}" width="${K.fuss}" height="${K.boden}" fill="${SCHWARZ}"/><rect x="${-x}" y="${zahl(K.vorn / 2 - K.hinten)}" width="${K.breite}" height="${K.hinten}" fill="${anzeige(farbe)}"/>${praegung(d, farbe)}`; };

H.vorschau.modell.schallplatten = (f, o) => {
  const fehler = {}, hoehen = {}, toene = {}, l = [];
  for (let nr = 1; nr <= 6; nr++) {
    const a = gross(f[`o${nr}`]), b = gross(f[`u${nr}`]), t = a || b ? titel(a, b, nr) : null;
    if ((a || b) && !t) fehler[[...a].length >= [...b].length ? `o${nr}` : `u${nr}`] = `Der Titel passt nicht auf das Etikett. Bitte kürzen${a && b ? '' : ' oder auf oben und unten verteilen'}.`;
    for (const id of [`o${nr}`, `u${nr}`]) { hoehen[id] = t ? t.cap : KLEINSTE; toene[id] = AUSLAGE.farben[farbeVon(f, nr)]; }
    l.push({ nr, t, farbe: farbeVon(f, nr), text: [a, b].filter(Boolean).join(' ') });
  }
  const schild = gross(f.schild) || P.kiste.text, s = wandschrift(schild, P.kiste.breit, P.kiste.cap, P.kiste.klein);
  if (s.zuviel) fehler.schild = `Zu lang. Bitte um ${s.zuviel === 1 ? 'etwa ein' : `rund ${s.zuviel}`} Zeichen kürzen.`;
  return {
    zeilen: [], fehler, hoehen, toene, text: `${l.map((x) => x.text || 'ohne Titel').join(', ')}, auf der Kiste: ${schild}`,
    zeichne(e, alt) {
      const svg = e.lastChild, b = 3 * B + 4, h = 2 * B + KISTE_H, oben = -h / 2;
      e.firstChild.hidden = true; e.classList.add('team'); e.style.setProperty('--r', (b / h).toFixed(4));
      svg.setAttribute('viewBox', `${-b / 2} ${zahl(oben)} ${b} ${h}`); svg.removeAttribute('aria-hidden'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', alt);
      const bilder = !o.klein || e.clientWidth > 90;
      svg.innerHTML = l.map((x, i) => `<g transform="translate(${((i % 3) - 1) * B} ${zahl(oben + 2 + (Math.floor(i / 3) + 0.5) * B)})" data-platte="${x.nr}">${platte(x.nr, x.t, x.farbe)}${bilder ? licht('u19p', o.klein) : ''}</g>`).join('')
        + `<g transform="translate(0 ${zahl(oben + h - P.kiste.vorn / 2 - P.kiste.boden - 5)})">${kiste(s.ringe ? pfad(s.ringe) : '', f.k || 'Rot')}${bilder ? licht('u19k', o.klein) : ''}</g>`;
    },
  };
};
H.platten = { titel, wandschrift };
