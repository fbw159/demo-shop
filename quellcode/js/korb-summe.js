const { h, S, euro } = window.HS;

/** Tabelle mit Zwischensumme, Versand und Gesamtpreis (auch für die Kasse). */
export function summenTabelle(s, abholen = false) {
  const z = (a, b, kl) => h(`tr${kl || ''}`, null, h('th', { scope: 'row' }, a), h('td', null, b));
  return h('table', null, h('tbody', null,
    z(s.stueck === 1 ? '1 Artikel' : `${s.stueck} Artikel`, euro(s.ware)),
    z(abholen ? 'Abholung in Rostock' : [`Versand`, h('small', null, s.versandName)], abholen ? 'kostenlos' : euro(s.versand)),
    z(['Gesamtpreis', h('small', { style: 'font:400 .9rem/1.4 var(--text)' }, S.steuer)], euro(s.gesamt), '.gesamt')));
}
