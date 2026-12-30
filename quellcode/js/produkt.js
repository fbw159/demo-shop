/* Produktseite: Galerie, Größe, eigene Angaben mit Vorschau, in den Warenkorb. */
import { galerie } from './galerie-kern.js';

const { K, S, $, $$, h, euro, korb, info, zeigeSchublade, pruefen, sauber, rein, gilt, vorschau, fremdeZeichen, fremdText, artVon, passend, wunsch, trikots, auswahl, druck, HOECHSTENS } = window.HS;
const seite = $('[data-produkt]'), P = K[seite.dataset.produkt], form = $('#kaufform'), url = new URLSearchParams(location.search);

const { zeige: zeigeBild, tafeln, nr: bildNr } = galerie(P.vergleich);

// ------------------------------------------------------------------ Größe
const variante = () => { const r = $('input[name=variante]:checked', form); return r ? P.varianten.find((v) => v.id === r.value) : null; };
function zeigeVariante(bild = true) {
  const v = variante();
  if (!v) return;
  $('[data-preis]').textContent = euro(v.cent);
  $('[data-versand]').textContent = `(${S.versand[v.v].kurz}, ${euro(S.versand[v.v].cent)})`;
  $('[data-nummer]').textContent = v.id;
  $('[data-masse]').textContent = v.masse;
  $('[data-dabei]').textContent = v.dabei || P.dabei;
  if (v.nichtDabei) $('[data-nicht-dabei]').textContent = v.nichtDabei;
  const farbe = $('[data-variante]', form);
  if (farbe) farbe.textContent = v.name;
  const i = tafeln.findIndex((t) => t.dataset.datei === v.bild.datei);
  if (bild && wahl) zeigeLive();          // wie viele Trikots es werden, zeigt nur die Vorschau
  else if (bild && i >= 0 && !(breit.matches && (benannt() || tafeln[bildNr()] === tafelLive))) zeigeBild(i);
  zeigeVorschau();
}
for (const r of $$('input[name=variante]', form)) r.addEventListener('change', () => zeigeVariante());

// ------------------------------------------------------------------ Eigene Angaben
const felder = P.felder || [], ein = (id) => $$(`[data-feld="${id}"]`, form);
/** WLAN-Name und Passwort bleiben Zeichen für Zeichen, wie sie eingegeben sind. */
const lies = () => { const o = {}; for (const x of felder) o[x.id] = x.wahl ? (ein(x.id).find((r) => r.checked) || {}).value : x.roh ? ein(x.id)[0].value : rein(ein(x.id)[0].value); return o; };
/** Felder, die zur Auswahl gehören: Auf die kleine Schraubdose passt neben dem Motiv kein Text, leere Etiketten haben keine Zeilen. */
const gilt_ = (x, f = lies()) => gilt(x, f, (variante() || {}).id);
const benannt = () => { const f = lies(); return felder.some((x) => !x.wahl && !x.zahl && gilt_(x, f) && (f[x.id] || '').trim()); };
const kasten = $('.live'), live = $('.live .vorschau'), mini = $('[data-vorschau-klein]'), hinweis = live ? h('p.vorschau-hinweis', { role: 'status', hidden: true }) : null;
if (live) $('.personal', form).append(hinweis);              // unter die Felder, sonst springen sie beim Tippen
let lage = null;
/** Auf breiten Bildschirmen steht die Vorschau links im großen Bild, auf schmalen direkt über den Feldern. */
const breit = window.matchMedia('(min-width: 760px)'), tafelLive = $('.live-tafel');
function ordne() {
  if (!live) return;
  const links = breit.matches;
  tafelLive.hidden = mini.closest('li').hidden = !links;
  if (links) tafelLive.append(kasten); else { const ort = $('[data-live-ort]', form); if (ort) ort.prepend(kasten); else $('.personal > legend', form).after(kasten); if (tafeln[bildNr()] === tafelLive) zeigeBild(0); }
}
const zeigeLive = () => { if (live && breit.matches && tafeln[bildNr()] !== tafelLive) zeigeBild(tafeln.indexOf(tafelLive)); };
ordne();
breit.addEventListener('change', () => { ordne(); zeigeVorschau(); });
/** Nur die Felder zeigen, die zur Auswahl gehören; bei Farben steht der Name der gewählten dabei. */
function zeigeFelder(f) {
  for (const x of felder) {
    const e = ein(x.id)[0], ort = e.closest('.trikot') || e.closest('.diskette, .feld, .farbwahl, .wahl, .muster, .auswahl'), name = x.wahl && $('[data-gewaehlt]', ort);
    ort.hidden = !gilt_(x, f);
    if (name) name.textContent = (x.wahl.find((w) => w[0] === f[x.id]) || x.wahl[0])[1];
  }
  if (felder.length) $('.personal', form).hidden = !felder.some((x) => gilt_(x, f));
}
/** Trikots: kleine Bilder neben Nummer und Name, eigene Farben je Stück (js/trikots.js). Wo der Zeiger steht, wird das Trikot im großen Bild umrandet. Eigenes Set: Motive aussuchen (js/auswahl.js). */
const neuZeichnen = () => zeigeVorschau();
const wahl = trikots && P.vorschau === 'trikots' ? trikots.auswahl(form, neuZeichnen) : auswahl && P.vorschau === 'auswahl' ? auswahl.auswahl(form, neuZeichnen) : null;
/** Bis zur ersten Eingabe zeigt die Vorschau ein Beispiel. */
function zeigeVorschau() {
  const f = lies(), leer = !benannt(), beispiel = leer && felder.some((x) => x.muster && gilt_(x, f)) && (P.art === 'persoenlich' || P.beispiel);
  zeigeFelder(f);
  if (wahl) wahl.zeige(putzen(f), (variante() || {}).id);
  const nurName = $('[data-nur-mit-namen]');
  if (nurName) nurName.hidden = !info({ id: P.id, v: (variante() || {}).id, f: putzen(f), n: 1 }).persoenlich;
  if (!live) return;
  const zeit = $('[data-zeit]');
  if (P.art === 'wahlweise' && zeit) { const t = info({ id: P.id, v: (variante() || {}).id, f: putzen(f), n: 1 }).persoenlich ? S.lieferzeit.persoenlich : S.lieferzeit.katalog; (zeit.querySelector('mark') || zeit).textContent = t; }
  // zu lange Texte bis zur erlaubten Länge zeigen, die Meldung steht am Feld
  const kurz = Object.fromEntries(Object.entries(putzen(f)).map(([k, t]) => { const x = felder.find((q) => q.id === k); return [k, x.wahl ? t : [...t].slice(0, x.max).join('')]; }));
  const werte = beispiel ? { ...kurz, ...Object.fromEntries(felder.filter((x) => x.muster).map((x) => [x.id, x.muster])) } : kurz;
  const eigen = $('[data-eigen]');                            // Schwarz in Schwarz ist im Bild kaum zu lesen
  if (eigen) { eigen.hidden = !kurz.text; eigen.textContent = kurz.text ? `Eingeprägt wird: ${kurz.text.toUpperCase()}` : ''; }
  vorschau(live, P.vorschau, werte, { variante: (variante() || {}).id, breit: !breit.matches, aktiv: neuZeichnen.aktiv, alt: beispiel || (leer && !wunsch) ? 'Vorschau mit Beispieltext' : undefined }).then((v) => {
    if (!v) return;
    lage = beispiel ? null : v;
    const gemeldet = felder.some((x) => !x.wahl && gilt_(x, f) && sofort(x, (f[x.id] || '').trim(), f));          // dann steht schon eine Meldung am Feld
    if (wunsch) for (const x of felder) {
      const e = ein(x.id)[0], m = !gilt_(x, f) ? null : (!x.wahl && sofort(x, (f[x.id] || '').trim(), f)) || (lage && lage.fehler[x.id]) || null;
      if (x.zu && !x.wahl) { if (v.toene) e.closest('.diskette').style.setProperty('--c', v.toene[x.id]); e.style.setProperty('--versal', v.hoehen[x.id] || ''); e.placeholder = beispiel ? x.muster : ''; }          // auf dem Etikett so groß wie im Druck; das Beispiel verschwindet mit der ersten Eingabe
      if (m || e.getAttribute('aria-invalid')) pruefen([[e, m]], { still: true });          // ob ein Text passt und eine Farbe zu sehen ist, steht hier sofort fest
    }
    hinweis.textContent = beispiel || gemeldet ? '' : v.hinweis ? v.hinweis : leer ? '' : v.zuKlein ? 'Der Text ist zu lang für den Deckel. Bitte kürzen Sie ihn.' : v.klein ? 'Der Text wird recht klein. Kürzer ist er besser zu lesen.' : v.modul && v.modul < 1.5 ? 'Der Code wird sehr fein. Mit einem kürzeren Passwort liest ihn jedes Handy leichter.' : '';
    hinweis.hidden = !hinweis.textContent;
    // Meldungen, die von der Vorschau abhängen („zu lang für den Deckel“), wieder wegnehmen
    for (const [e, m] of regeln()) if (!m && e.getAttribute('aria-invalid')) pruefen([[e, null]], { still: true });
  });
  if (breit.matches) vorschau(mini, P.vorschau, werte, { variante: (variante() || {}).id, klein: true });
}
/** „SKAT“ ist ohnehin die Aufschrift der Kartenbox und macht sie nicht zur Einzelanfertigung. Was nicht zur Auswahl gehört, kommt nicht mit. */
function putzen(f) { const o = Object.fromEntries(felder.filter((x) => gilt_(x, f)).map((x) => [x.id, f[x.id]])); if (P.vorschau === 'kartenbox' && (o.text || '').trim().toUpperCase() === 'SKAT') o.text = ''; return sauber(o); }
/** So, wie es gedruckt wird, in den Warenkorb: Großbuchstaben, aus ß wird SS. */
const druckreif = (f) => (wunsch ? Object.fromEntries(Object.entries(f).map(([k, t]) => { const x = felder.find((q) => q.id === k); return [k, x.wahl || x.zahl || !['wunsch', 'trikot'].includes(artVon(P.vorschau, k, f)) ? t : wunsch.gross(t)]; })) : f);
/** Was sich schon beim Tippen sagen lässt: zu langer Text und Zeichen, die es in der Druckschrift nicht gibt. */
function sofort(x, t, f = lies()) {
  const n = [...t].length;
  if (n > x.max) return `Hier passen höchstens ${x.max} Zeichen hin, das sind ${n}.`;
  const z = x.zahl || (P.vorschau === 'wlan' && x.id !== 'titel') ? [] : fremdeZeichen(t, artVon(P.vorschau, x.id, f));
  return z.length ? fremdText(z) : null;
}
function regeln() {
  const f = lies(), r = [], da = felder.filter((x) => gilt_(x, f)), erstes = da.find((x) => !x.wahl), ohneText = erstes && !benannt() && (P.vorschau === 'disketten' ? 'Bitte beschriften Sie mindestens eine Zeile, oder wählen Sie oben „Leer“.' : P.vorschau === 'schallplatten' ? 'Bitte schreiben Sie mindestens einen Titel.' : f.motiv === 'text' ? 'Bitte tragen Sie einen Text ein, oder wählen Sie ein Motiv.' : null);
  for (const x of da) {
    const e = ein(x.id)[0], t = (f[x.id] || '').trim();
    if (x.wahl) { r.push([e, (lage && lage.fehler[x.id]) || null]); continue; }          // zum Beispiel Rot auf Rot; die Meldung hängt immer am ersten Knopf
    let m = null;
    if (wahl && wahl.fehlt && x.id === 'motive') m = wahl.fehlt();
    else if (x.pflicht && !t) m = P.vorschau === 'wlan' ? 'Bitte tragen Sie den Namen Ihres WLANs ein.' : `Bitte tragen Sie ${x.id === 'text' ? 'Ihren Text' : 'einen Namen'} ein.`;
    else m = sofort(x, t) || (x === erstes && ohneText) || (lage && lage.fehler[x.id]) || null;
    if (!m && P.vorschau === 'wlan' && x.id === 'passwort' && t && [...t].length < 8) m = 'WLAN-Passwörter haben mindestens 8 Zeichen. Bitte prüfen Sie Ihre Eingabe.';
    if (!m && lage && lage.zuKlein && x.id === (f.zeile && [...f.zeile].length > [...(f.text || '')].length ? 'zeile' : 'text')) m = 'Der Text ist zu lang für den Deckel. Bitte kürzen Sie ihn.';
    r.push([e, m]);
  }
  return r;
}
for (const e of $$('[data-feld]', form)) {
  e.addEventListener('focus', zeigeLive);
  e.addEventListener('input', () => {
    zeigeLive(); zeigeVorschau();
    const x = felder.find((q) => q.id === e.dataset.feld), m = x.wahl ? null : sofort(x, lies()[x.id].trim()), r = regeln().find((q) => q[0] === e);
    if (m || (e.getAttribute('aria-invalid') && r && !r[1])) pruefen([[e, m]], { still: true });
  });
  if (e.type === 'radio') e.addEventListener('change', zeigeVorschau);
}

// ------------------------------------------------------------------ Menge
const me = $('#menge'), stufen = $$('[data-menge]');
const setzeMenge = (n) => { n = Math.max(1, Math.min(HOECHSTENS, Math.round(n) || 1)); me.value = n; stufen[0].disabled = n <= 1; stufen[1].disabled = n >= HOECHSTENS; };
for (const b of stufen) b.addEventListener('click', () => setzeMenge(Number(me.value) + Number(b.dataset.menge)));
me.addEventListener('change', () => { $('#zuviel').hidden = !(Number(me.value) > HOECHSTENS); setzeMenge(Number(me.value)); });

// ------------------------------------------------------------------ Aus dem Warenkorb zurück („Ändern“) oder mit Namen von der Startseite
const alt = url.get('pos') ? korb.finde(url.get('pos')) : null, aendert = alt && alt.id === P.id ? alt : null;
if (aendert) {
  for (const x of felder) for (const e of ein(x.id)) { if (x.wahl) e.checked = e.value === ((aendert.f || {})[x.id] || x.wahl[0][0]); else e.value = (aendert.f || {})[x.id] || ''; }
  for (const r of $$('input[name=variante]', form)) r.checked = r.value === aendert.v;
  setzeMenge(aendert.n);
  $('button[type=submit]', form).textContent = 'Änderung übernehmen';
} else if (url.get('name') && felder.length) {
  // passt der Name nicht ins Feld, wie auf der Startseite ein ganzes Wort daraus nehmen
  for (const x of felder) if (['name', 'text'].includes(x.id) || /^n\d$/.test(x.id)) ein(x.id)[0].value = passend(url.get('name').trim(), x.max);
  if (P.vorschau === 'tuerschild') ein('oben')[0].value = 'Familie';
  if (wahl && P.vorschau === 'trikots') ein('t1')[0].value = passend(url.get('name').trim(), felder.find((x) => x.id === 't1').max);
}
if (url.get('v')) for (const r of $$('input[name=variante]', form)) if (r.value === url.get('v')) r.checked = true;
if (P.varianten) zeigeVariante(Boolean(aendert || url.get('v'))); else zeigeVorschau();
if (felder.length && benannt()) zeigeLive();

// Nach „Zurück“ füllt der Browser die Felder erst jetzt wieder aus
window.addEventListener('pageshow', () => { if (P.varianten) zeigeVariante(false); else zeigeVorschau(); });

/** Was bestellt würde; null, wenn noch eine Angabe fehlt, dann steht die Meldung am Feld. */
function position() {
  if (wunsch) lage = vorschau.modell[P.vorschau](putzen(lies()), { variante: (variante() || {}).id });          // nicht auf das Bild warten
  if (!pruefen(regeln())) return null;
  setzeMenge(Number(me.value));
  if (wahl && wahl.fertig) wahl.fertig();
  return { id: P.id, v: (variante() || {}).id, n: Number(me.value), f: druckreif(putzen(lies())) };
}
// Demo: die fertige Projektdatei gleich hier laden, ohne zu bestellen
if (druck && P.vorschau) {
  const box = druck.kasten((sag) => { const p = position(); return p && druck.hole({ ...p, f: sauber(p.f) }, sag); });
  $('.kaufreihe', form).after(box);
  for (const t of ['input', 'change']) form.addEventListener(t, box.neu);
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const neu = position();
  if (!neu) return;
  if (aendert && korb.finde(aendert.k)) { korb.aendern(aendert.k, { v: neu.v, n: neu.n, f: neu.f }); location.href = `${window.HS.W}warenkorb.html`; return; }
  zeigeSchublade(korb.dazu(neu));
});
window.HS.bereit();
