/* Untersetzer selbst zusammenstellen (Artikel U20): Motive aussuchen und die Vorschau des ganzen Sets. Bilder der Motive in bilder/motive
   (render/szenen4.py), Namen und Maße in daten/auslage.json. Die Druckdateien macht auswahl.py aus dem Auftrag (auswahl-text.js). */
/* global AUSLAGE */
import { pfad, zahl } from './umrisse.js';
import { gross } from './satz.js';
import { licht } from './licht.js';
import { anzeige, praegung, wandschrift } from './platten.js';
import { anzahl, motive } from './auswahl-text.js';

const H = window.HS, A = AUSLAGE.auswahl, { h, $, $$ } = H, B = 104, NAMEN = A.namen;
const bild = (k, klein) => `${H.W}bilder/motive/${k}${klein ? '-klein' : ''}.webp`;
const frei = '<rect x="-46" y="-46" width="92" height="92" rx="7" fill="none" stroke="#8796a2" stroke-width="1.1" stroke-dasharray="5 4"/>';
/** Schale von vorn: nur die Wand mit der Aufschrift. */
const schale = (n, farbe, s, klein) => { const S = A.schale, b = S.breite, t = S.boden + n * S.dicke + S.luft; return `<rect x="${-b / 2}" y="${zahl(-t / 2)}" width="${b}" height="${zahl(t)}" rx="1" fill="${anzeige(farbe)}"/>${s.ringe ? praegung(pfad(s.ringe), farbe === 'Schwarz' || farbe === 'Nachtblau') : ''}<g transform="scale(1 ${zahl(t / S.licht)})">${licht('u20k', klein)}</g>`; };

H.vorschau.modell.auswahl = (f, o) => {
  const n = anzahl(o.variante), l = motive(f, o.variante, NAMEN), S = A.schale, s = f.schild ? wandschrift(gross(f.schild), S.breit, S.cap, S.klein) : {}, fehler = {};
  if (s.zuviel) fehler.schild = `Zu lang. Bitte um ${s.zuviel === 1 ? 'etwa ein' : `rund ${s.zuviel}`} Zeichen kürzen.`;
  const spalten = n === 4 ? 2 : n === 6 ? 3 : 4, reihen = Math.ceil(n / spalten), t = S.boden + n * S.dicke + S.luft;
  return {
    zeilen: [], fehler, text: `${l.map((k) => NAMEN[k]).join(', ') || 'noch nichts ausgesucht'}; Schale ${f.k || 'Schwarz'}${f.schild ? ` mit der Aufschrift ${gross(f.schild)}` : ''}`,
    zeichne(e, alt) {
      const svg = e.lastChild, b = Math.max(spalten * B, S.breite) + 4, hh = reihen * B + t + 14, oben = -hh / 2, klein = o.klein && e.clientWidth < 110;
      e.firstChild.hidden = true; e.classList.add('team'); e.style.setProperty('--r', (b / hh).toFixed(4));
      svg.setAttribute('viewBox', `${zahl(-b / 2)} ${zahl(oben)} ${zahl(b)} ${zahl(hh)}`); svg.removeAttribute('aria-hidden'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', alt);
      svg.innerHTML = Array.from({ length: n }, (_, i) => `<g transform="translate(${zahl(((i % spalten) - (spalten - 1) / 2) * B)} ${zahl(oben + 2 + (Math.floor(i / spalten) + 0.5) * B)})">${l[i] ? `<image href="${bild(l[i], klein)}" x="${-A.kachel / 2}" y="${-A.kachel / 2}" width="${A.kachel}" height="${A.kachel}"/>` : frei}</g>`).join('')
        + `<g transform="translate(0 ${zahl(oben + hh - t / 2 - 4)})">${schale(n, f.k || 'Schwarz', s, o.klein)}</g>`;
    },
  };
};

/** Auswahl auf der Produktseite: Themen umschalten, Motive dazulegen und herausnehmen. */
function auswahl(form, ruf) {
  const feld = $('[data-feld="motive"]', form), stand = $('[data-stand]', form), plaetze = $('[data-plaetze]', form), themen = $$('[data-thema]', form), listen = $$('[data-motive-von]', form);
  let n = 4, voll = false;
  const l = () => String(feld.value || '').split(',').filter((k) => NAMEN[k]);
  const setze = (neu, text) => { feld.value = neu.join(','); feld.dispatchEvent(new Event('input', { bubbles: true })); if (text) stand.dataset.text = text; };
  const thema = (t) => { for (const k of themen) k.setAttribute('aria-pressed', k.dataset.thema === t); for (const x of listen) x.hidden = x.dataset.motiveVon !== t; };
  for (const k of themen) k.addEventListener('click', () => { thema(k.dataset.thema); k.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });
  form.addEventListener('click', (e) => {
    const k = e.target.closest('[data-motiv]');
    if (k) {
      const da = l().slice(0, n);
      if (da.length >= n) { stand.textContent = `Ihr Set ist voll. Nehmen Sie erst eins heraus${n < 8 ? ', oder wählen Sie oben ein größeres Set' : ''}.`; stand.classList.add('voll'); return; }
      setze([...da, k.dataset.motiv]);
      return;
    }
    const w = e.target.closest('[data-weg]');
    if (w) { const i = Number(w.dataset.weg); setze(l().filter((_, j) => j !== i)); const naechster = $$('[data-weg]', plaetze)[Math.min(i, l().length - 1)] || themen[0]; naechster.focus({ preventScroll: true }); }
  });
  $('[data-zufall]', form).addEventListener('click', () => {
    const da = l().slice(0, n), rest = Object.keys(NAMEN).filter((k) => !da.includes(k));
    while (da.length < n && rest.length) da.push(...rest.splice(Math.floor(Math.random() * rest.length), 1));
    setze(da);
  });
  $('[data-leeren]', form).addEventListener('click', () => { setze([]); themen[0].focus(); });
  thema(themen[0].dataset.thema);
  return {
    zeige(f, v) {
      n = anzahl(v);
      const da = l().slice(0, n), fehlt = n - da.length, zahl_ = {};
      for (const k of da) zahl_[k] = (zahl_[k] || 0) + 1;
      voll = !fehlt;
      for (const k of $$('[data-motiv]', form)) { const x = zahl_[k.dataset.motiv] || 0; k.classList.toggle('da', x > 0); k.dataset.mal = x || ''; k.setAttribute('aria-label', `${NAMEN[k.dataset.motiv]} dazulegen${x ? `, liegt schon ${x === 1 ? 'einmal' : `${x}-mal`} im Set` : ''}`); }
      form.querySelector('.auswahl').classList.toggle('voll', voll);
      const html = Array.from({ length: n }, (_, i) => (da[i] ? `<li><button type="button" data-weg="${i}" aria-label="${NAMEN[da[i]]} herausnehmen"><img src="${bild(da[i], true)}" alt="" width="60" height="60"></button></li>` : '<li class="leer"></li>')).join('');
      if (plaetze.stand !== html) { plaetze.stand = html; plaetze.innerHTML = html; }
      stand.classList.remove('voll');
      stand.textContent = voll ? 'Ihr Set ist komplett. Zum Tauschen eins anklicken, dann ein neues aussuchen.' : da.length ? `${da.length} von ${n} ausgesucht, noch ${fehlt} ${fehlt === 1 ? 'Platz' : 'Plätze'} frei.` : `Suchen Sie ${n} Motive aus. Dasselbe geht auch mehrmals.`;
      $('[data-zufall]', form).hidden = voll; $('[data-leeren]', form).hidden = !da.length;
    },
    /** Vor dem Bestellen: was beim Wechsel auf ein kleineres Set übrig blieb, kommt nicht mit. */
    fertig() { feld.value = l().slice(0, n).join(','); },
    /** Meldung beim Bestellen, solange Plätze frei sind. */
    fehlt() { const x = n - l().slice(0, n).length; return x > 0 ? `Bitte suchen Sie noch ${x === 1 ? 'ein Motiv' : `${x} Motive`} aus.` : null; },
  };
}
H.auswahl = { auswahl };
