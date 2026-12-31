/* Warenkorb: Artikel mit Vorschau, Menge ändern, entfernen, Summe. */
import { summenTabelle } from './korb-summe.js';

const { $, h, euro, korb, info, summe, postenBild, angabenListe, titelZeile, mitFehlt, menge, dateien, druck, fuelle, HOECHSTENS } = window.HS;
const liste = $('#posten'), meld = $('#korb-meldung');

/** Die Übersicht vor dem Kauf (Kasse) zeigt alles. Hier steht, woran man sein Stück erkennt und was den Preis bestimmt. */
const LANG = ['Ausschnitt', 'Auf Ihrer Karte', 'Base'], RELIEF = ['Relief', 'Farben', 'Fels und Schnee', 'Gewässer'];
const knapp = (l, id) => l.filter(([k, v]) => !LANG.includes(k) && !(id === 'TO' && RELIEF.includes(k)) && !(k === 'Markierung' && v === 'keine')).map(([k, v]) => [k, k === 'Farben' ? v.split(':')[0] : k === 'Gebiet' ? v.replace(/ \([-\d., ]+\)$/, '') : v]);
function zeile(p) {
  const i = info(p), zuviel = h('p.leise', { role: 'status', hidden: true, style: 'margin:8px 0 0' }, `Höchstens ${HOECHSTENS} Stück. Mehr bieten wir Ihnen gern auf Anfrage an.`);
  const li = h('li', null, postenBild(p), h('div', null,
    h('h2', null, h('a', { href: i.link }, titelZeile(i))),
    angabenListe(mitFehlt(p.s ? knapp(i.zeilen, p.id) : i.zeilen, i)),
    i.persoenlich ? h('p.ohne-widerruf', null, 'Nach Ihren Angaben gefertigt, deshalb ohne Widerrufsrecht') : null,
    h('div.posten-ende', null,
      menge(p.n, (n) => { korb.menge(p.k, n); zeigeSumme(); preis.textContent = euro(i.cent * n); }, { name: `Menge ${i.ganz}`, hinweis: zuviel }),
      h('span', null,
        i.aenderbar ? [h('a', { href: i.link, class: 'textknopf' }, 'Ändern'), '\u2002'] : null,
        h('button.textknopf', { type: 'button', 'aria-label': `${i.ganz} entfernen`, onclick: () => { korb.weg(p.k); meld.textContent = `${i.ganz} wurde entfernt.`; zeige(); $('h1').tabIndex = -1; $('h1').focus({ preventScroll: true }); } }, 'Entfernen')),
    ), zuviel, druck && druck.zu(p, { klein: true, knopf: 'Projektdatei zum Drucken', hinweis: '' })));
  const preis = h('span.posten-preis', null, euro(i.cent * p.n));
  li.querySelector('.posten-ende').append(preis);
  return li;
}
function zeigeSumme() {
  const s = summe();
  fuelle($('#summe'), summenTabelle(s), h('p', { style: 'margin:14px 0 0' }, `Lieferzeit: ${s.zeit}`, s.persoenlich && s.katalog ? h('small.leise', { style: 'display:block' }, 'Alles kommt zusammen in einer Sendung. Es zählt die längste Lieferzeit.') : null));
}
function zeige() {
  const l = korb.liste();
  $('#korb-voll').hidden = !l.length; $('#korb-leer').hidden = l.length > 0;
  if (!l.length) return;
  fuelle(liste, ...l.map(zeile));
  zeigeSumme();
}
zeige();
window.addEventListener('korb-fremd', zeige);
dateien.aufraeumen(korb.dateien());
window.addEventListener('pageshow', (e) => { if (e.persisted) zeige(); });
