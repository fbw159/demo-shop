// Motive aussuchen für das selbst zusammengestellte Untersetzer-Set (U20). Die Bedienung steht in js/auswahl.js, die Liste der Motive in daten/auslage.json.
import fs from 'node:fs';
import { esc } from '../vorlage.mjs';

const A = JSON.parse(fs.readFileSync(new URL('../daten/auslage.json', import.meta.url), 'utf8')).auswahl;
/** Der erste Reiter: aus jedem Thema etwas, damit man gleich mischen mag. */
const QUER = ['16-2', '03-5', '04-1', '09-1', '02-2', '10-1', '01-1', '16-4', '12-4', '05-1', '09-5', '15-6'];

export default (p, w, farbfeld, sicht) => {
  const F = Object.fromEntries(p.felder.map((f) => [f.id, f])), themen = [['quer', 'Querbeet', QUER.filter((k) => A.namen[k])], ...A.sets.map((s) => [s.nr, s.name, s.motive])];
  const kachel = (k, faul) => `<li><button type="button" class="motiv" data-motiv="${k}"><img src="${w}bilder/motive/${k}-klein.webp" srcset="${w}bilder/motive/${k}-klein.webp 1x, ${w}bilder/motive/${k}.webp 2x" alt="" width="112" height="112"${faul ? ' loading="lazy"' : ''} decoding="async"><span>${esc(A.namen[k])}</span></button></li>`;
  return `<div class="auswahl" data-live-ort>
<input type="hidden" data-feld="motive" value="">
<ol class="plaetze" data-plaetze aria-label="Ihr Set"></ol>
<p class="stand" data-stand role="status"></p>
<div class="themen" role="group" aria-label="Thema">${themen.map(([id, name], i) => `<button type="button" data-thema="${id}" aria-pressed="${!i}">${esc(name)}</button>`).join('')}</div>
${themen.map(([id, name, l], i) => `<ul class="motive" data-motive-von="${id}" aria-label="${esc(name)}"${i ? ' hidden' : ''}>${l.map((k) => kachel(k, i > 0)).join('')}</ul>`).join('\n')}
<p class="auswahl-knoepfe"><button type="button" class="textknopf" data-zufall>Den Rest zufällig</button><button type="button" class="textknopf" data-leeren hidden>Alle herausnehmen</button></p>
</div>
${farbfeld(F.k, sicht(F.k) ? '' : ' hidden')}
<label class="feld"><span>${F.schild.name} <span class="leise">(freiwillig)</span></span><input class="eingabe" type="text" data-feld="schild" maxlength="${F.schild.max * 2 + 20}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${esc(F.schild.beispiel)}"><small>${esc(F.schild.hilfe)}</small></label>`;
};
