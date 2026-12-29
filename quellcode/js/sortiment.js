/* Sortiment: eingrenzen, suchen, sortieren. Die Gruppe steht in der Adresse (#untersetzer), damit Links darauf zeigen können. */
const { $, $$ } = window.HS;
const liste = $('#waren'), waren = $$('.ware', liste), suche = $('#suche'), sort = $('#sortieren'), leer = $('#leer'), treffer = $('#treffer'), gt = $('#gruppentext');
const knoepfe = $$('[data-gruppe]');
let gruppe = '';
// „Türschild“ findet man als türschild, turschild und tuerschild
const glatt = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u00ad]/g, '').replace(/ß/g, 'ss');
const lang = (t) => glatt(t.toLowerCase().normalize('NFC').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'));
const texte = new Map(waren.map((w) => { const t = `${w.dataset.text} ${$('h2', w).textContent}`; return [w, `${glatt(t)} ${lang(t)} `]; }));
// „Leuchttürme“ findet den Leuchtturm, „Dosen“ die Dose: Endung weg, mindestens vier Buchstaben bleiben. Der Rest muss am Wortende stehen, sonst fände „Schalen“ auch Schallplatten.
const staemme = (x) => ['ern', 'en', 'er', 'es', 'e', 'n', 's'].filter((e) => x.endsWith(e) && x.length - e.length > 3).map((e) => new RegExp(`${x.slice(0, -e.length).replace(/[^a-z0-9]/g, '\\$&')}(?:ern|en|er|es|e|n|s)?(?![a-z0-9])`));
const FUELL = new Set(['mit', 'und', 'fur', 'aus', 'von', 'der', 'die', 'das', 'den', 'ein', 'eine', 'einen', 'im', 'in', 'zum', 'zur', 'oder', 'auf', 'als', 'ihr', 'ihre', 'mein', 'meine', 'meinen']);
/** Suchtext -> je Wort alle Schreibweisen. „Türschild mit Namen“ sucht nach Türschild und Namen. */
function begriffe(t) {
  const alle = t.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean), kern = alle.filter((x) => !FUELL.has(glatt(x)));
  return (kern.length ? kern : alle).map((x) => { const f = [...new Set([glatt(x), lang(x), glatt(x).replace(/([aou])e/g, '$1')])];          // zuletzt für „Leuchttuerme“
    return [...f, ...f.flatMap(staemme)]; });
}

function zeige() {
  const worte = begriffe(suche.value);
  const passt = (w) => (!gruppe || w.dataset.gruppen.split(' ').includes(gruppe)) && worte.every((x) => x.some((y) => (typeof y === 'string' ? texte.get(w).includes(y) : y.test(texte.get(w)))));
  const da = waren.filter(passt), s = sort.value;
  const geordnet = da.slice().sort((a, b) => (s === 'auf' ? a.dataset.cent - b.dataset.cent : s === 'ab' ? b.dataset.cent - a.dataset.cent : s === 'az' ? $('h2', a).textContent.localeCompare($('h2', b).textContent, 'de') : 0) || waren.indexOf(a) - waren.indexOf(b));
  for (const w of waren) w.hidden = !da.includes(w);
  liste.append(...geordnet);
  leer.hidden = da.length > 0;
  treffer.textContent = worte.length ? `${da.length} Treffer. ` : '';
  for (const k of knoepfe) k.setAttribute('aria-pressed', k.dataset.gruppe === gruppe && !worte.length);          // beim Suchen ist keine Gruppe gewählt
  const k = knoepfe.find((x) => x.dataset.gruppe === gruppe);
  gt.textContent = gruppe && k ? k.dataset.text : gt.dataset.alle;
  abschluss();
}
/** Steht „Druck nach Ihrer Datei“ allein in der letzten Reihe, füllt es sie ganz. */
function abschluss() {
  const a = $('[data-abschluss]', liste), n = waren.filter((w) => !w.hidden).length;
  a.classList.toggle('breit', !a.hidden && liste.lastElementChild === a && n % getComputedStyle(liste).gridTemplateColumns.split(' ').length === 1);
}
window.addEventListener('resize', abschluss);
function waehle(g, { adresse = true } = {}) {
  gruppe = knoepfe.some((k) => k.dataset.gruppe === g) ? g : '';
  if (gruppe || adresse) suche.value = '';                  // entweder suchen oder eine Gruppe ansehen
  if (adresse) history.replaceState(null, '', gruppe ? `#${gruppe}` : location.pathname + location.search);
  const k = knoepfe.find((x) => x.dataset.gruppe === gruppe), r = k.parentElement;
  r.scrollTo({ left: k.offsetLeft - r.clientWidth / 2 + k.offsetWidth / 2, behavior: 'smooth' });
  zeige();
}
for (const k of knoepfe) k.addEventListener('click', () => waehle(k.dataset.gruppe));
// Passen nicht alle Gruppen in die Leiste, zeigt ein Pfeil an ihrem Ende, dass es weitergeht
{
  const r = $('.filter-reihe'), p = $$('[data-schieb]');
  const stelle = () => { p[0].hidden = r.scrollLeft < 8; p[1].hidden = r.scrollLeft > r.scrollWidth - r.clientWidth - 8; };
  for (const b of p) b.addEventListener('click', () => r.scrollBy({ left: Number(b.dataset.schieb) * r.clientWidth * 0.7, behavior: 'smooth' }));
  r.addEventListener('scroll', stelle, { passive: true });
  window.addEventListener('resize', stelle);
  document.fonts.ready.then(stelle);
  stelle();
}
suche.addEventListener('input', () => { if (suche.value && gruppe) { gruppe = ''; history.replaceState(null, '', location.pathname); } zeige(); });
sort.addEventListener('change', zeige);
$('#zuruecksetzen').addEventListener('click', () => { suche.value = ''; waehle(''); suche.focus(); });
function ausAdresse() {
  const a = decodeURIComponent(location.hash.slice(1));
  if (a === 'suche') { suche.focus(); suche.scrollIntoView({ block: 'center' }); return; }
  waehle(a, { adresse: false });
}
window.addEventListener('hashchange', ausAdresse);
window.addEventListener('pageshow', zeige);          // nach „Zurück“ stellt der Browser Suche und Sortierung erst jetzt wieder her
const q = new URLSearchParams(location.search).get('q');
if (q) suche.value = q;
ausAdresse();
zeige();
