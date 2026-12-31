// Gestaltungsseiten: Preis zur gewählten Größe, Farbe und Halterung, „Ändern“ aus dem Warenkorb (Einstellungen und Foto wieder laden).
import { unzipSync, strFromU8 } from 'fflate';

window.HS.dauer.schreiben('kunde.zeit', Date.now());          // app.js löscht die gemerkten Einstellungen 30 Tage nach dem letzten Besuch
const H = window.HS, ID = document.body.dataset.artikel, MERK = { SK: 'kunde.stadtkarte.v1', TO: 'kunde.topografie.v1', LI: 'kunde.lithophanie.v1', FI: 'kunde.figuren.v1' }[ID], frage = new URLSearchParams(location.search);
/** Gehört dieses Stück zu dieser Seite? Leuchtbild und runde Lampe teilen sich eine, Figuren und Zubehör ebenso. */
H.vonHier = (p) => Boolean(p && H.K[p.id] && H.K[p.id].seite === H.K[ID].seite);
const pos = H.korb.finde(frage.get('pos') || ''), alt = H.vonHier(pos) ? pos.s : null;
if (alt && alt.stand) { try { localStorage.setItem(MERK, alt.stand); } catch { /* ohne Speicher */ } } else if (frage.has('form')) form(frage.get('form'));

/**
 * ?form=lampe oder bild: Der Knopf auf der Seite der Lampe wählt die Lampe vor, der auf der Seite des Leuchtbilds nimmt sie zurück.
 * Bei Figuren und Zubehör: figuren, zubehoer oder die Kennung eines Teils (zum Beispiel wachturm).
 */
function form(f) {
  let m = null;
  try { m = JSON.parse(localStorage.getItem(MERK) || 'null'); } catch { /* von vorn */ }
  const lampe = Boolean(m && m.shape === 'zylinder');
  try { if (ID === 'FI') { const p = { ...(m && m.params) }; if (H.K['FI-Z'].groessen.some((x) => x.id === f)) p.zubehoer = { ...p.zubehoer, id: f }; localStorage.setItem(MERK, JSON.stringify({ ...m, params: { ...p, bereich: f === 'figuren' ? 'figuren' : 'zubehoer' } })); } else if (f === 'lampe' && !lampe && H.K['LI-L']) localStorage.setItem(MERK, JSON.stringify({ holderColor: '#000000', size: 'M', ...m, shape: 'zylinder', contour: 'rechteck', holder: 'lampensockel', lights: 0 })); else if (f === 'bild' && lampe) localStorage.removeItem(MERK); } catch { /* ohne Speicher */ }
  frage.delete('form'); history.replaceState(history.state, '', location.pathname + (String(frage) ? `?${frage}` : ''));
}

/** Gewählter Knopf einer Reihe des Generators. */
const an = (reihe) => { const b = document.querySelector(`${reihe} .opt[aria-pressed="true"]`); return b ? b.dataset.v : ''; };
/** Kreis und Herz stehen in einem Ständer, die übrigen Formen auf zwei Füßen (wie oneStand im Generator). */
const halter = () => (['circle', 'heart'].includes(an('#formen')) ? 'staender' : 'fuesse');
/** Artikel im Katalog: Die runde Lampe entsteht auf der Seite des Leuchtbilds, ist aber ein eigener. So auch das Zubehör auf der Seite der Figuren. */
H.artikel = () => (ID === 'LI' && an('#formen') === 'zylinder' && H.K['LI-L'] ? 'LI-L' : ID === 'FI' && an('#bereich') === 'zubehoer' ? 'FI-Z' : ID);
/** Zeile der Preisliste: die Größe, beim Zubehör das Teil. */
H.stufe = () => (H.artikel() === 'FI-Z' ? H.K['FI-Z'].groessen.findIndex((x) => x.id === an('#zb-liste')) : ['S', 'M', 'L'].indexOf(an('#groessen')));
/** Figuren: [verschiedene, insgesamt]. Nach der ersten kosten sie weniger (js/app.js, stueckpreis). */
H.trupp = () => { if (H.artikel() !== 'FI' || !window.__kunde) return undefined; const l = window.__kunde.S.params.figuren; return [l.length, l.reduce((s, q) => s + q.anzahl, 0)]; };
/** Sätze und Preise, die der Generator in seine Seite einsetzt (bauen.mjs). */
H.mehrpreis = () => { const i = Math.max(0, H.stufe()), A = H.K.FI; return `Jede weitere gleiche Figur kostet ${H.euro(A.gleiche[i])}, jede andere ${H.euro(A.weitere[i])}.`; };
H.teilpreis = (id) => H.euro(H.K['FI-Z'].groessen.find((x) => x.id === id).cent);
const strecke = () => { const e = document.querySelector('#strecke-info'); return Boolean(e && !e.hidden); };
/** Was den Preis der Karten neben der Größe bestimmt: Schlüssel aus „aufpreis“ in daten/produkte.mjs. Auch für den Warenkorb (auftrag.js). */
H.wahl = () => ({ SK: () => [an('#farben') === 'weiss' && 'weiss', an('#halt') === 'stehen' && halter()], TO: () => [an('#halt') === 'stehen' && 'fuesse', strecke() && 'strecke'], LI: () => [], FI: () => [] }[ID]().filter(Boolean));
/** Reliefkarten ohne Rahmen lassen sich aneinanderlegen, jede kostet gleich viel. */
H.karten = () => (ID === 'TO' && window.__kunde ? Math.max(1, window.__kunde.S.params.fields.list.length) : 1);

document.addEventListener('DOMContentLoaded', () => {
  const ziel = document.querySelector('#preis'), dazu = document.querySelector('#halt-preis'), mehr = document.querySelector('.kopf nav a');
  let zuletzt = '';
  const zeige = () => {
    const A = H.K[H.artikel()], i = H.stufe(), t = i < 0 ? '' : H.euro(H.stueckpreis(A, i, H.wahl(), H.karten(), H.trupp()));
    if (dazu) { const h = `, + ${H.euro(A.aufpreis[halter()])}`; if (dazu.textContent !== h) dazu.textContent = h; }
    // „Größen und Preise“ im Kopf führt zu dem Artikel, der gerade entsteht: Leuchtbild oder runde Lampe, Figuren oder Zubehör
    if (mehr && !mehr.href.endsWith(`/${A.slug}.html`)) mehr.href = `../${A.slug}.html`;
    if (t === zuletzt) return;
    zuletzt = t;
    ziel.innerHTML = t ? `<b>${t}</b><small>zzgl. Versand</small>` : '';
  };
  new MutationObserver(zeige).observe(document.querySelector('#gestalten'), { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });
  zeige();
  zurueckTaste();
  tastatur();
  freigeben();
  if (H.druck) druckKnopf();
  if (!alt) return;
  const w = document.querySelector('#wunsch');
  if (alt.wunsch) { w.value = alt.wunsch; w.dispatchEvent(new Event('input')); }
  if (ID === 'LI') fotoZurueck(); else if (ID === 'TO') streckeZurueck();
});

/** Demo: die fertige Projektdatei gleich neben „In den Warenkorb“, zu sehen in der letzten Ansicht. */
function druckKnopf() {
  const box = H.druck.kasten(async () => {
    const r = await window.__kunde.onlyFile('Projektdatei wird gerechnet');
    return r && [{ name: r.mfName, blob: new Blob([r.mf], { type: 'model/3mf' }) }];
  }, { hinweis: 'Nur in der Demo: die fertige Datei für Bambu Studio (.3mf).' });
  document.querySelector('.leiste-fuss').append(box);
  const zeige = () => { box.hidden = !document.body.classList.contains('phase-pruefen'); if (box.hidden) box.neu(); };
  new MutationObserver(zeige).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  zeige();
}

/** Die Zurück-Taste führt aus der 3D-Ansicht zurück ins Gestalten und nicht gleich aus der Seite. */
function zurueckTaste() {
  const ansehen = () => document.body.classList.contains('phase-pruefen'), hier = () => Boolean(history.state && history.state.ansehen);
  if (hier()) history.replaceState(null, '');
  new MutationObserver(() => { if (ansehen() && !hier()) history.pushState({ ansehen: true }, ''); else if (!ansehen() && hier()) history.back(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  let gewechselt = 0;
  const pruefen = document.querySelector('#pruefen');
  new MutationObserver(() => { if (!pruefen.hidden) gewechselt = Date.now(); }).observe(pruefen, { attributes: true, attributeFilter: ['hidden'] });
  // Der zweite Klick eines Doppelklicks auf „Weiter“ träfe sonst schon „In den Warenkorb“
  document.addEventListener('click', (e) => { if (Date.now() - gewechselt < (e.detail > 1 ? 1200 : 350) && e.target.closest('#btn-weiter')) { e.preventDefault(); e.stopPropagation(); } }, true);
  window.addEventListener('popstate', () => {
    if (document.body.dataset.posFertig && location.search) history.replaceState(history.state, '', location.pathname);          // das Stück liegt im Korb, das nächste ist ein neues
    if (!window.__kunde) return; if (!hier() && ansehen()) window.__kunde.toDesign(); else if (hier() && !ansehen()) window.__kunde.toView();
  });
}

/** Leiste freigeben, sobald alles da ist. Bis dahin sagt die Bühne „Wird geladen“. */
function freigeben() {
  const o = document.querySelector('#laedt'), t0 = Date.now(), t = setInterval(() => {
    if (window.__kunde) { clearInterval(t); o.remove(); document.querySelector('.leiste').removeAttribute('inert'); } else if (Date.now() - t0 > 40000) o.textContent = 'Das dauert ungewöhnlich lange. Bitte laden Sie die Seite neu.';
  }, 40);
}

/** Der Generator baut seine Knopfreihen bei jeder Wahl neu. Der Tastaturfokus soll dabei auf dem gewählten Knopf bleiben. */
function tastatur() {
  let letzter = null;
  const g = document.querySelector('#gestalten');
  g.addEventListener('focusin', (e) => { const b = e.target.closest('.opt[data-v]'); letzter = b && b.parentElement.id ? [b.parentElement.id, b.dataset.v] : null; });
  new MutationObserver(() => {
    if (!letzter || (document.activeElement && document.activeElement !== document.body)) return;
    const b = [...document.querySelectorAll(`#${letzter[0]} .opt`)].find((x) => x.dataset.v === letzter[1] && !x.disabled);
    if (b) b.focus({ preventScroll: true });
  }).observe(g, { childList: true, subtree: true });
}

/** Inhalt der Auftragsdatei, die beim Stück im Warenkorb liegt; null, wenn der Browser sie gelöscht hat. */
async function auftragsdatei() {
  const b = await H.dateien.holen(alt.datei);
  return b ? JSON.parse(strFromU8(unzipSync(new Uint8Array(await b.arrayBuffer()), { filter: (f) => f.name === 'auftrag.json' })['auftrag.json'])) : null;
}
const bereit = async () => { for (let i = 0; i < 200 && !window.__kunde; i++) await new Promise((r) => setTimeout(r, 50)); };
/** Die eigene Strecke merkt sich die Seite nicht. Beim Ändern kommt sie aus der Auftragsdatei zurück. */
async function streckeZurueck() {
  if (!(alt.wahl || []).includes('strecke')) return;
  const d = await auftragsdatei();
  if (!d || !d.track || !d.track.segments) return;
  await bereit();
  window.__kunde.strecke(d.track, d.params.gpx);
}

/** Foto und Ausschnitt aus der gespeicherten Auftragsdatei wieder in die Seite holen. */
async function fotoZurueck() {
  const d = await auftragsdatei();
  if (!d || !d.image) return;
  await bereit();
  const k = window.__kunde, roh = await (await fetch(d.image)).blob();
  await k.loadPhoto(new File([roh], d.imageName || 'Foto', { type: roh.type }));
  const { name, ...p } = d.params;
  k.S.wish = k.S.size = ['S', 'M', 'L'][alt.g] || k.S.size;
  k.S.ratio = alt.ratio || null;
  // Gespeichert ist das Foto verkleinert, genannt wird die Größe des Originals
  if (alt.px) { const o = document.querySelector('#foto-info'); [k.S.srcW, k.S.srcH] = alt.px; o.textContent = o.textContent.replace(/\d+ × \d+ Pixel/, `${alt.px[0]} × ${alt.px[1]} Pixel`); }
  k.S.p = k.normalize({ ...k.S.p, ...p });
  const da = k.offered(k.S.p).map((x) => x[0]); if (!da.includes(k.S.size)) k.S.size = da[da.length - 1];
  k.schedule({ image: true, model: true, frame: true });
  document.querySelector('#rechte').checked = Boolean(d.auftrag && d.auftrag.bildrechte && d.auftrag.bildrechte.bestaetigt);
}
