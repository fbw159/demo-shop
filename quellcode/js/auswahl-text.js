/* Was bei einem selbst zusammengestellten Set (Untersetzer U20) gewählt ist: Zeilen für Warenkorb und Kasse und der Auftrag für auswahl.py.
   Ohne Bilder, deshalb auf jeder Seite dabei; ausgesucht und gezeichnet wird in auswahl.js.
   Eingaben f: motive („16-2,09-1,…“: Set und Nummer des Motivs), k (Farbe der Schale), schild (Aufschrift der Schale). namen = {„16-2“: „Anker“}. */

export const HOECHSTENS = 8;
/** „U20-6“ -> 6 Untersetzer */
export const anzahl = (v) => Math.min(HOECHSTENS, Number(String(v || '').split('-')[1]) || 4);
/** Gewählte Motive; unbekannte fallen weg, mehr als in die Schale passen auch. */
export const motive = (f, v, namen) => String(f.motive || '').split(',').filter((k) => namen[k]).slice(0, v ? anzahl(v) : HOECHSTENS);

export function angaben(f, v, namen) {
  return [['Motive', motive(f, v, namen).map((k) => namen[k]).join(', ')], ['Schale', f.k || 'Schwarz'], ...(f.schild ? [['Aufschrift der Schale', f.schild]] : [])];
}
/** Auftrag, wie ihn auswahl.py liest: Schale, dann je Untersetzer Nummer und Name. */
export function auftrag(f, v, kopf, namen) {
  return [`# ${kopf.replace(/[\r\n]+/g, ' ')}`, `Schale | ${f.schild || ''} | ${f.k || 'Schwarz'}`, ...motive(f, v, namen).map((k) => `${k} | ${namen[k]}`)].join('\n') + '\n';
}
