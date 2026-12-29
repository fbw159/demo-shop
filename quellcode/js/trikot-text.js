/* Was bei einem Set „Trikots“ (Untersetzer 18) gewählt ist: die einzelnen Trikots, die Zeilen für Warenkorb und Kasse und der Auftrag für trikots.py.
   Ohne Schrift und Umrisse, deshalb auf jeder Seite dabei; gezeichnet wird in trikots.js.
   Eingaben f: muster, a (Trikot), b (zweite Farbe), c (Nummer und Name) für alle; je Trikot z1 … z8 (Nummer), t1 … t8 (Name) und
   e1 … e8 (eigenes Muster und eigene Farben als „Muster|Trikot|zweite|Nummer“, leer = wie alle); schild (Aufschrift der Kabine). */

export const HOECHSTENS = 8;                                     // mehr hängen nicht an den Haken
/** „U18-6“ -> 6 Trikots */
export const anzahl = (v) => Math.min(HOECHSTENS, Number(String(v || '').split('-')[1]) || 4);
/** Muster und Farben für alle. */
export const mannschaft = (f) => [f.muster || 'Uni', f.a || 'Weiß', f.b || 'Schwarz', f.c || 'Schwarz'];
export const zusammen = (l) => l.join('|');
/** „Ärmel|Rot|Weiß|Weiß“ -> Liste; null, wenn das Trikot aussieht wie alle. */
export function eigenes(f, i) {
  const t = String(f[`e${i}`] || ''), l = t.split('|');
  return l.length === 4 && l.every(Boolean) && t !== zusammen(mannschaft(f)) ? l : null;
}
/** Alle Trikots des Sets: [{i, nr, name, muster, a, b, c, eigen}] */
export const trikots = (f, v) => Array.from({ length: anzahl(v) }, (_, n) => {
  const i = n + 1, e = eigenes(f, i), [muster, a, b, c] = e || mannschaft(f);
  return { i, nr: String(f[`z${i}`] ?? '').trim(), name: String(f[`t${i}`] || '').trim(), muster, a, b, c, eigen: Boolean(e) };
});

/** Zeilen für Warenkorb, Übersicht und Eingangsbestätigung. */
export function angaben(f, v) {
  const l = trikots(f, v), [muster, a, b, c] = mannschaft(f);
  return [
    ...(l.every((t) => t.eigen) ? [] : [['Muster', muster], ['Farben', `Trikot ${a}, zweite Farbe ${b}, Nummer und Name ${c}`]]),
    ['Trikots', l.map((t) => `${`${t.nr} ${t.name}`.trim()}${t.eigen ? ` (${t.muster} in ${t.a} und ${t.b}, Nummer ${t.c})` : ''}`).join(', ')],
    ['Aufschrift der Kabine', f.schild || 'KABINE'],
  ];
}
/** Auftrag, wie ihn trikots.py liest: eine Zeile für alle, dann je Trikot Nummer und Name und dahinter, was anders ist. */
export function auftrag(f, v, kopf) {
  const l = trikots(f, v), [muster, a, b, c] = mannschaft(f);
  return [`# ${kopf.replace(/[\r\n]+/g, ' ')}`, `Schild: ${f.schild || 'Kabine'}`, `Alle: ${muster}; ${a}, ${b}, ${c}`, ...l.map((t) => `${`${t.nr} ${t.name}`.trim()}${t.eigen ? `; ${t.muster}; ${t.a}, ${t.b}, ${t.c}` : ''}`)].join('\n') + '\n';
}
