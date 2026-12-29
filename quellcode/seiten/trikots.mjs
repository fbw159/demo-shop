// Eingabefelder der Untersetzer „Trikots“ (Set 18): Muster und Farben für alle, dann je Trikot Nummer, Name und auf Wunsch eigene Farben.
// Die kleinen Bilder zeichnet js/trikots.js, ebenso die aufklappbare Auswahl je Trikot.
import { esc } from '../vorlage.mjs';

const SILBEN = { Nadelstreifen: 'Nadel&shy;streifen', Brustring: 'Brust&shy;ring' };

export default (p, farbfeld, sicht) => {
  const F = Object.fromEntries(p.felder.map((f) => [f.id, f])), zu = (f) => (sicht(f) ? '' : ' hidden');
  const eingabe = (f, mehr) => `<input class="eingabe" type="text" data-feld="${f.id}" maxlength="${f.max * 2 + 20}" autocomplete="off" spellcheck="false" ${mehr}>`;
  const spieler = Array.from({ length: 8 }, (_, n) => n + 1).map((i) => `<li class="trikot" data-trikot="${i}"${zu(F[`t${i}`])}>
<button type="button" class="trikot-bild" aria-label="Trikot ${i}: eigene Farben wählen"></button>
<label class="feld nr"><span class="unsichtbar">Trikot ${i}, Nummer</span>${eingabe(F[`z${i}`], `inputmode="numeric" value="${F[`z${i}`].wert}"`)}</label>
<label class="feld"><span class="unsichtbar">Trikot ${i}, Name</span>${eingabe(F[`t${i}`], 'placeholder="Name" autocapitalize="characters"')}</label>
<button type="button" class="textknopf" data-anders aria-expanded="false">Eigene Farben</button>
<input type="hidden" data-feld="e${i}" value="">
<div class="eigen" hidden></div>
</li>`).join('\n');
  return `<div class="mannschaft" data-live-ort>
<p class="leise nur-breit">Das große Bild zeigt gleich, was Sie wählen.</p>
<fieldset class="muster"><legend>Muster: <span data-gewaehlt>${F.muster.vor}</span></legend><div class="muster-reihe">${F.muster.wahl.map(([v]) => `<label><input type="radio" name="p-muster" value="${v}" data-feld="muster"${v === F.muster.vor ? ' checked' : ''}><span><span></span><small>${SILBEN[v] || v}</small></span></label>`).join('')}</div></fieldset>
${['a', 'b', 'c'].map((id) => farbfeld(F[id], '')).join('\n')}
<p class="farbstand" data-farbstand role="status"></p>
</div>
<fieldset class="spieler"><legend>Nummern und Namen</legend>
<p class="leise">${p.felderHilfe}</p>
<ol class="trikots">
${spieler}
</ol></fieldset>
<label class="feld"><span>${F.schild.name}</span>${eingabe(F.schild, `placeholder="${esc(F.schild.muster)}" autocapitalize="characters"`)}<small>Steht auf dem Schild über den Haken, zum Beispiel der Name der Runde. Bleibt das Feld leer, steht dort „Kabine“.</small></label>`;
};
