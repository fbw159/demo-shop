const { $, $$ } = window.HS;
/** Bilder umschalten: Daumenbilder, Wischen, Pfeiltasten. vergleich = Bilder mit der Vergleichskarte. */
export function galerie(vergleich) {
  const tafeln = $$('.tafel-bild'), daumen = $$('[data-zu]'), feld = $('.galerie-bild'), hinweis = $('[data-vergleich]'), render = $('[data-render]');
  const da = () => tafeln.filter((t) => !t.hidden);
  let nr = 0, wischt = null;
  const zeige = (i) => {
    nr = i;
    tafeln.forEach((t, j) => { t.classList.toggle('aus', j !== nr); t.setAttribute('aria-hidden', j !== nr); });
    for (const d of daumen) if (Number(d.dataset.zu) === nr) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    for (const im of $$('img', tafeln[nr])) im.loading = 'eager';
    if (hinweis) hinweis.hidden = !vergleich.includes(tafeln[nr].dataset.datei);
    if (render) render.hidden = 'foto' in tafeln[nr].dataset;
  };
  const weiter = (r) => { const d = da(); zeige(tafeln.indexOf(d[(d.indexOf(tafeln[nr]) + r + d.length) % d.length])); };
  for (const d of daumen) {
    d.addEventListener('click', () => zeige(Number(d.dataset.zu)));
    d.addEventListener('keydown', (e) => { const r = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!r) return; e.preventDefault(); weiter(r); daumen.find((x) => Number(x.dataset.zu) === nr).focus(); });
  }
  feld.addEventListener('pointerdown', (e) => { wischt = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; });
  feld.addEventListener('pointerup', (e) => { if (!wischt) return; const dx = e.clientX - wischt[0], dy = e.clientY - wischt[1]; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) weiter(dx < 0 ? 1 : -1); wischt = null; });
  feld.style.touchAction = 'pan-y pinch-zoom';
  zeige(0);
  return { zeige, tafeln, nr: () => nr };
}
