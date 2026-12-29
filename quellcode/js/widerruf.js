/* „Vertrag widerrufen“ (§ 356a BGB): Angaben, Zusammenfassung mit „Widerruf bestätigen“, Eingangsbestätigung mit Datum und Uhrzeit. */
const { $, h, S, pruefen, mailOk, herunterladen, fuelle } = window.HS;
const form = $('#w-form'), pruef = $('#w-pruefen'), fertig = $('#w-fertig'), titel = $('#wt');
const teil = () => $('input[name=w_was]:checked').value === 'teil';
const zeige = (e) => { for (const x of [form, pruef, fertig]) x.hidden = x !== e; window.scrollTo(0, 0); titel.focus({ preventScroll: true }); };
const zeigeTeil = () => { $('#w-teil').hidden = !teil(); };
form.addEventListener('change', zeigeTeil);
window.addEventListener('pageshow', zeigeTeil);          // nach dem Neuladen merkt sich der Browser die Auswahl
const nr = new URLSearchParams(location.search).get('nr');
if (nr) $('#w_nummer').value = nr;
const angaben = () => [['Name', $('#w_name').value.trim()], ['Bestellung', $('#w_nummer').value.trim()], ['Widerrufen', teil() ? $('#w_artikel').value.trim() : 'die ganze Bestellung'], ['E-Mail für die Bestätigung', $('#w_mail').value.trim()], ['Nachricht', $('#w_text').value.trim()]].filter((x) => x[1]);
const tafel = (l) => l.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', { style: 'white-space:pre-line;overflow-wrap:anywhere' }, b)));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = (id) => $(`#${id}`).value.trim();
  if (!pruefen(() => [[$('#w_name'), v('w_name') ? null : 'Bitte tragen Sie Ihren Namen ein.'], [$('#w_nummer'), v('w_nummer') ? null : 'Bitte tragen Sie die Bestellnummer ein. Haben Sie sie nicht zur Hand, schreiben Sie das Bestelldatum hinein.'], [$('#w_artikel'), !teil() || v('w_artikel') ? null : 'Bitte nennen Sie die Artikel.'], [$('#w_mail'), mailOk(v('w_mail')) ? null : 'Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@beispiel.de.']])) return;
  fuelle($('#w-angaben'), ...tafel(angaben()));
  titel.textContent = 'Widerruf prüfen';
  zeige(pruef);
});
$('#w-zurueck').addEventListener('click', () => { titel.textContent = 'Vertrag widerrufen'; zeige(form); });
$('#w-ja').addEventListener('click', () => {
  const jetzt = new Date(), tag = jetzt.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), zeit = jetzt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const l = angaben(), text = `Guten Tag ${l[0][1]},\n\nwir haben Ihren Widerruf am ${tag} um ${zeit} Uhr erhalten.\n\n${l.map(([a, b]) => `${a}: ${b}`).join('\n')}\n\nWir melden uns in Kürze. Katalogware schicken Sie bitte spätestens 14 Tage nach Ihrem Widerruf an: ${S.anschrift}.\n\n${S.anbieter}\n`;
  titel.textContent = 'Ihr Widerruf ist eingegangen';
  fuelle(fertig, 
    ...(S.entwurf ? [h('div.meldung.warnung', null, h('p', null, h('strong', null, 'Das war ein Probelauf. '), 'Diese Seite ist noch ein Entwurf, der Widerruf hat das Gerät nicht verlassen.'))] : []),
    h('p.vorspann', null, `Eingegangen am ${tag} um ${zeit} Uhr. Dieselbe Bestätigung geht an ${l.find((x) => x[0].startsWith('E-Mail'))[1]}.`),
    h('dl.angaben', null, ...tafel(l)),
    h('div.knopfreihe', { style: 'margin-top:24px' }, h('button.knopf', { type: 'button', onclick: () => herunterladen(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }), `Widerruf_${jetzt.toISOString().slice(0, 10)}.txt`) }, 'Bestätigung speichern'), h('button.knopf.still', { type: 'button', onclick: () => window.print() }, 'Drucken')));
  zeige(fertig);
});
window.HS.bereit();
