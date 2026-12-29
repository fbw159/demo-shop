/* Auftrag für ein Set „Schallplatten“ mit eigenen Titeln (U19), wie ihn platten.py liest: Kiste, dann je Platte oben, unten und Farbe.
   Getrennt wird mit senkrechten Strichen, die gibt es in der Druckschrift nicht. Eingaben f: o1 … u6 (Titel), a, b, c (Etiketten 1 und 4, 2 und 5, 3 und 6), k (Kiste), schild. */
export const FARBE = 'abc';
export const farbeVon = (f, nr) => f[FARBE[(nr - 1) % 3]] || 'Weiß';
export function auftrag(f, v, kopf) {
  return [`# ${kopf.replace(/[\r\n]+/g, ' ')}`, `Kiste | ${f.schild || 'KALTE PLATTEN'} | ${f.k || 'Rot'}`,
    ...[1, 2, 3, 4, 5, 6].map((nr) => `${nr} | ${f[`o${nr}`] || ''} | ${f[`u${nr}`] || ''} | ${farbeVon(f, nr)}`)].join('\n') + '\n';
}
