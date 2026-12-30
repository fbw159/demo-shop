/** Gehört ein Feld zur Auswahl? wenn = [['motiv', 'text'], ['variante', 'M24M', 'M24G']]: Eine der Bedingungen genügt. Ohne „wenn“ gilt es immer. */
export const gilt = (x, f, v) => !x.wenn || x.wenn.some(([k, ...werte]) => werte.includes(k === 'variante' ? v : f[k]));
/** Kommt es auch in Warenkorb und Bestellung? mit = ['n0', 'n1']: nur, wenn in einem dieser Felder etwas steht. Eine Schrift ohne Namen ist keine Angabe. */
export const zaehlt = (x, f, v) => gilt(x, f, v) && (!x.mit || x.mit.some((k) => String(f[k] || '').trim()));
