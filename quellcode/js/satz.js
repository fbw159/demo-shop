/* Schrift für eigene Texte: Umrisse der Zeichen, gerade Zeilen und Bögen. Rechnet wie lib/wunschtext.py (B_Modelle/_generator), mit denselben Umrissen
   (daten/wunsch.json). Benutzen es: wunsch.js (Disketten, Schraubdose), platten.js und auswahl.js. Alle Längen in mm, y nach oben. */
/* global WUNSCH */
import { abstand, entpacke, grenzen, lege } from './umrisse.js';

export const D = WUNSCH, KLEINSTE = D.cap, LUFT = D.luft, KNAPP = 0.15;          // KNAPP: So viel strenger ist der Shop, damit das Programm nie ablehnt, was er annimmt

// ------------------------------------------------------------------ Umrisse der Zeichen
const umrisse = {};
/** Zeichen in der kleinsten Schrift: {ringe, vor}. In den Daten stehen Hundertstelmillimeter, der erste Punkt und dann die Schritte. */
function zeichen(ch) {
  if (umrisse[ch]) return umrisse[ch];
  const [vor, rr] = D.schrift[ch] || [D.leerzeichen, []];
  return (umrisse[ch] = { vor, ringe: entpacke(rr) });
}
// ------------------------------------------------------------------ Text setzen (lib/wunschtext.py)
/** Großbuchstaben: aus ß wird SS. Leerzeichen am Rand und doppelte fallen weg. */
export const gross = (t) => String(t || '').normalize('NFC').replace(/[ßẞ]/g, 'SS').replace(/ı/g, 'I').toUpperCase().split(/\s+/).filter(Boolean).join(' ');
/** Gerade Zeile ab x = 0 auf der Grundlinie. Kämen zwei Zeichen einander näher als 1,06 mm, rückt das zweite weiter. */
export function setzen(text, cap, sperren = 0) {
  const k = cap / KLEINSTE, alle = [];
  let x = 0, davor = null;
  for (const ch of text) {
    const z = zeichen(ch);
    if (z.ringe.length) {
      let g = lege(z.ringe, k, 0, x, 0);
      for (let i = 0; i < 12 && davor; i++) {
        const d = abstand(g, davor, LUFT);
        if (d >= LUFT) break;
        x += LUFT - d + 0.02; g = lege(z.ringe, k, 0, x, 0);
      }
      alle.push(...g); davor = g;
    }
    x += z.vor * k + sperren;
  }
  const x0 = alle.length ? grenzen(alle).x0 : 0;
  return lege(alle, 1, 0, -x0, 0);
}
export const breite = (rr) => { const g = grenzen(rr); return g.x1 - g.x0; };
/** Zeile in höchstens `platz` mm: so groß wie `versal`, sonst in Schritten von 0,1 mm kleiner bis 7,5 mm. {ringe, cap} oder {zuviel: Zeichen}. */
export function zeile(text, versal, platz, sperren) {
  let cap = versal, roh = setzen(text, cap);
  while (breite(roh) > platz && cap > KLEINSTE + 0.01) { cap = Math.round((cap - 0.1) * 10) / 10; roh = setzen(text, cap); }
  const b = breite(roh);
  if (b > platz - (cap > KLEINSTE + 0.01 ? 0 : KNAPP)) return { zuviel: Math.max(1, Math.ceil(text.length * (1 - platz / b) - 0.15)) };
  return { ringe: setzen(text, cap, Math.min(sperren, (platz - b) / Math.max(1, text.length - 1))), cap };
}
/** Zeile auf dem Kreis um 0/0, Mitte oben (Füße zur Mitte) oder unten (Köpfe zur Mitte): {ringe, winkel in Grad}. */
export function bogen(text, cap, r, innen, sperren) {
  const k = cap / KLEINSTE, rm = innen ? r - cap / 2 : r + cap / 2, platz = [];
  const lage = (z, mitte) => { const w = (innen ? mitte : -mitte) / rm, c = Math.cos(w), s = Math.sin(w), x = (-z.vor * k) / 2, y = innen ? -r : r; return lege(z.ringe, k, w, x * c - y * s, x * s + y * c); };
  let s = 0, davor = null;
  for (const ch of text) {
    const z = zeichen(ch), v = z.vor * k;
    if (z.ringe.length) {
      let g = lage(z, s + v / 2);
      for (let i = 0; i < 12 && davor; i++) {
        const d = abstand(g, davor, LUFT);
        if (d >= LUFT) break;
        s += (LUFT - d) * 1.1 + 0.02; g = lage(z, s + v / 2);
      }
      platz.push([z, v, s + v / 2]); davor = g;
    }
    s += v + sperren;
  }
  if (!platz.length) return { ringe: [], winkel: 0 };
  const a = platz[0][2] - platz[0][1] / 2, e = platz.at(-1)[2] + platz.at(-1)[1] / 2;
  return { ringe: platz.flatMap(([z, , m]) => lage(z, m - (a + e) / 2)), winkel: ((e - a) / rm) * (180 / Math.PI) };
}
