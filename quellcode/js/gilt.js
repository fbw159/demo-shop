/** Gehört ein Feld zur Auswahl? wenn = [['motiv', 'text'], ['variante', 'M24M', 'M24G']]: Eine der Bedingungen genügt. Ohne „wenn“ gilt es immer. */
export const gilt = (x, f, v) => !x.wenn || x.wenn.some(([k, ...werte]) => werte.includes(k === 'variante' ? v : f[k]));
