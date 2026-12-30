/* Grundlage jeder Seite: Menü, Warenkorb, Schublade, Ablage für Dateien.
   KATALOG und LADEN setzt der Bau ein (bauen.mjs). Preise kommen immer aus dem Katalog, nie aus dem Speicher des Browsers. */
/* global KATALOG, LADEN */
import { gilt, zaehlt } from './gilt.js';
import { angaben as trikotAngaben } from './trikot-text.js';
import { angaben as auswahlAngaben } from './auswahl-text.js';
import { druckerei } from './druckdatei.js';

const K = KATALOG, S = LADEN;
const W = document.body.dataset.wurzel || '';
const NBSP = '\u00a0';

const euro = (cent) => (cent / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + NBSP + '€';
const $ = (q, e = document) => e.querySelector(q);
const $$ = (q, e = document) => [...e.querySelectorAll(q)];

/** Element bauen: h('div.klasse', {attribut: wert, onclick: f}, kinder…) */
function h(tag, attr, ...kinder) {
  const [t, ...kl] = tag.split('.');
  const e = document.createElement(t || 'div');
  if (kl.length) e.className = kl.join(' ');
  for (const [k, v] of Object.entries(attr || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
/** Inhalt ersetzen; null, false und verschachtelte Listen sind erlaubt. */
function fuelle(e, ...kinder) { e.replaceChildren(...kinder.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return e; }
const IKON = {
  zu: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>',
  minus: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
  plus: '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>',
};

// ------------------------------------------------------------------ Speicher
const ersatz = {};
function speicher(art) {
  const wo = () => (art === 'tab' ? window.sessionStorage : window.localStorage);
  return {
    lesen(k) { try { const t = wo().getItem(k); return t === null ? (ersatz[k] ?? null) : JSON.parse(t); } catch { return ersatz[k] ?? null; } },
    schreiben(k, v) { ersatz[k] = v; try { wo().setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    weg(k) { delete ersatz[k]; try { wo().removeItem(k); } catch { /* Speicher gesperrt */ } },
  };
}
const dauer = speicher('dauer'), tab = speicher('tab');

/** Größere Dateien (Druckdaten, Fotos) liegen in der Datenbank des Browsers, bis bestellt wird. */
const dateien = (() => {
  const mem = new Map();
  let db = null;
  const auf = () => (db ||= new Promise((ja, nein) => {
    let r; try { r = indexedDB.open('shop', 1); } catch (e) { nein(e); return; }
    r.onupgradeneeded = () => r.result.createObjectStore('dateien');
    r.onsuccess = () => ja(r.result);
    r.onerror = () => nein(r.error);
  }));
  const tun = async (modus, f) => { const d = await auf(); return new Promise((ja, nein) => { const t = d.transaction('dateien', modus), r = f(t.objectStore('dateien')); t.oncomplete = () => ja(r && r.result); t.onerror = t.onabort = () => nein(t.error); }); };
  return {
    /** true, wenn die Datei auch auf der nächsten Seite noch da ist; false, wenn der Browser nichts speichert. */
    async legen(k, daten) { const v = { zeit: Date.now(), daten }; try { await tun('readwrite', (s) => s.put(v, k)); return true; } catch { mem.set(k, v); return false; } },
    async holen(k) { if (mem.has(k)) return mem.get(k).daten; try { const v = await tun('readonly', (s) => s.get(k)); return v ? v.daten : null; } catch { return null; } },
    async weg(k) { mem.delete(k); try { await tun('readwrite', (s) => s.delete(k)); } catch { /* nichts zu löschen */ } },
    /** Löschen, was seit einer Stunde zu keinem Artikel im Warenkorb mehr gehört. Die Artikel selbst laufen nach 30 Tagen ab. */
    async aufraeumen(gebraucht) {
      try {
        const ks = await tun('readonly', (s) => s.getAllKeys());
        for (const k of ks) { const v = await tun('readonly', (s) => s.get(k)); const alt = Date.now() - (v ? v.zeit : 0); if (!gebraucht.has(k) && alt > 36e5) await tun('readwrite', (s) => s.delete(k)); }
      } catch { /* keine Datenbank */ }
    },
  };
})();

// ------------------------------------------------------------------ Warenkorb
const KORB = 'shop.korb.v1', TAGE = 30, HOECHSTENS = 20;
const anzahl = (n) => Math.max(1, Math.min(HOECHSTENS, Math.round(Number(n)) || 1));
/** Eingefügte Texte glätten: zerlegte Umlaute (Mac) zusammensetzen, Unsichtbares weg, Tabulator und Zeilenwechsel werden zu Leerzeichen. */
const rein = (t) => String(t ?? '').normalize('NFC').replace(/[\u00ad\u034f\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g, '').replace(/\s+/g, ' ');
/** Absenden geht erst, wenn das Skript der Seite da ist. Sonst schickte der Browser das Formular bei langsamer Verbindung selbst ab. */
const bereit = () => { for (const b of $$('[data-bereit]')) { b.disabled = false; b.removeAttribute('data-bereit'); } };
const sauber = (f) => { const o = {}; for (const [k, v] of Object.entries(f || {})) { const t = String(v ?? '').trim(); if (t) o[k] = t; } return o; };

const korb = {
  liste() {
    const l = dauer.lesen(KORB);
    return (Array.isArray(l) ? l : []).filter((p) => p && K[p.id] && p.k && Date.now() - p.t < TAGE * 864e5 && info(p)).map((p) => ({ ...p, n: anzahl(p.n) }));
  },
  /** false, wenn der Browser nichts speichert (gesperrt oder voll): Dann ist der Korb auf der nächsten Seite leer. */
  haelt: true,
  sichern(l) { korb.haelt = dauer.schreiben(KORB, l); zeigeZahl(); return korb.haelt; },
  finde: (k) => korb.liste().find((p) => p.k === k) || null,
  dazu(neu) {
    const l = korb.liste(), f = sauber(neu.f);
    const gleich = !neu.s && l.find((p) => !p.s && p.id === neu.id && (p.v || '') === (neu.v || '') && JSON.stringify(sauber(p.f)) === JSON.stringify(f));
    let p;
    korb.voll = Boolean(gleich) && gleich.n + (neu.n || 1) > HOECHSTENS;           // mehr als die Höchstmenge gewünscht
    if (gleich) { gleich.n = Math.min(HOECHSTENS, gleich.n + (neu.n || 1)); gleich.t = Date.now(); p = gleich; } else {
      p = { k: Math.random().toString(36).slice(2, 9), id: neu.id, n: Math.min(HOECHSTENS, neu.n || 1), t: Date.now() };
      if (neu.v) p.v = neu.v;
      if (Object.keys(f).length) p.f = f;
      if (neu.s) p.s = neu.s;
      l.push(p);
    }
    korb.sichern(l);
    return p;
  },
  aendern(k, neu) { const l = korb.liste(), p = l.find((x) => x.k === k); if (!p) return null; Object.assign(p, neu, { t: Date.now() }); if (p.f) p.f = sauber(p.f); korb.sichern(l); return p; },
  menge(k, n) { return korb.aendern(k, { n: anzahl(n) }); },
  weg(k) { const l = korb.liste(), p = l.find((x) => x.k === k); if (p && p.s) for (const d of [p.s.datei, `druck:${p.s.auftrag}`]) if (d) dateien.weg(d); korb.sichern(l.filter((x) => x.k !== k)); return p; },
  leeren() { for (const p of korb.liste()) if (p.s && p.s.datei) dateien.weg(p.s.datei); dauer.weg(KORB); zeigeZahl(); },
  zahl: () => korb.liste().reduce((a, p) => a + p.n, 0),
  /** Schlüssel aller Dateien, die zu Artikeln im Warenkorb gehören. */
  dateien: (l = korb.liste()) => new Set([...l.map((p) => p.s && p.s.datei).filter(Boolean), ...(druck ? druck.gemerkt(l) : [])]),
};

const ganz = (n) => Math.max(1, Math.round(Number(n)) || 1);
/**
 * Preis eines selbst gestalteten Stücks: Größe g (0, 1, 2; beim Tabletop-Zubehör die Nummer des Teils), bei Reliefkarten mal Zahl der Karten, dazu, was Farbe,
 * Halterung und Strecke mehr oder weniger kosten (aufpreis). trupp = [verschiedene Figuren, Figuren insgesamt]: Nach der ersten kostet jede andere und jede gleiche weniger.
 */
function stueckpreis(a, g, wahl, karten, trupp) {
  const cent = (wahl || []).reduce((s, k) => s + ((a.aufpreis || {})[k] || 0), a.groessen[g].cent * ganz(karten));
  if (!a.weitere || !trupp) return cent;
  const arten = ganz(trupp[0]);
  return cent + (arten - 1) * a.weitere[g] + (Math.max(arten, ganz(trupp[1])) - arten) * a.gleiche[g];
}

/** Alles, was über eine Position zu sagen ist. Personalisiert heißt: nach Kundenangaben gefertigt, kein Widerrufsrecht. */
function info(p) {
  const a = K[p.id];
  if (!a) return null;
  const v = a.varianten ? a.varianten.find((x) => x.id === p.v) || a.varianten[0] : null, f = p.f || {};
  let cent = (v || a).cent, versand = (v || a).v || a.v, zeilen = [], bild = (v && v.bild) || a.bild, art = '';
  if (a.groessen) {
    const nr = !p.s ? -1 : p.s.teil ? a.groessen.findIndex((x) => x.id === p.s.teil) : p.s.g, g = a.groessen[nr];          // teil: Kennung beim Tabletop-Zubehör
    if (!g) return null;
    art = g.titel || ''; cent = stueckpreis(a, nr, p.s.wahl, p.s.karten, p.s.trupp); versand = g.v; zeilen = (p.s.zeilen || []).slice();
  }
  if (v) zeilen.push([a.variante, [v.name, v.sub].filter(Boolean).join(', ')]);
  const felder = (a.felder || []).filter((x) => zaehlt(x, f, v && v.id)), mitText = felder.some((x) => !x.wahl && !x.zahl && f[x.id]);          // eine Nummer allein macht noch keine Einzelanfertigung
  if (a.vorschau === 'trikots') zeilen.push(...trikotAngaben(f, v.id));
  else if (a.vorschau === 'auswahl') zeilen.push(...auswahlAngaben(f, v.id, a.motive));
  else for (const x of felder) {
    if (x.zu) {                                                         // mehrere Felder in einer Zeile: „Diskette 1: JÖRN / SEIT 1986“, „Farben: Dose Rot, Deckel Weiß“
      const teile = felder.filter((y) => y.zu === x.zu), wert = (y) => (y.wahl ? `${y.kurz} ${(y.wahl.find((w) => w[0] === (f[y.id] || '')) || y.wahl[0])[1]}` : f[y.id] || '–');
      if (teile[0] === x) zeilen.push([x.zu, teile.some((y) => y.wahl || f[y.id]) ? teile.map(wert).join(x.wahl ? ', ' : ' / ') : x.leer]);
    } else if (x.wahl) zeilen.push([x.name, (x.wahl.find((w) => w[0] === f[x.id]) || x.wahl[0])[1]]);
    else if (f[x.id]) zeilen.push([x.name, f[x.id]]);
    else if (x.leer) zeilen.push([x.name, x.leer]);                    // zum Beispiel Passwort: keins, offenes Netz
  }
  if (a.ohne && !mitText) zeilen.push(a.ohne);
  const persoenlich = a.art === 'persoenlich' || (a.art === 'wahlweise' && (mitText || Boolean(p.s && p.s.text))), titel = (v && v.titel) || art || a.titel, zusatz = v && v.titel ? '' : a.untertitel || '';
  return {
    a, v, cent, versand, zeilen, bild, persoenlich, titel, zusatz, fehlt: (v && v.fehlt) || a.fehlt || '',
    ganz: zusatz ? `${titel}${/^[a-zäöü]/.test(zusatz) ? '' : ','} ${zusatz}` : titel, nummer: (v || a).id || p.id,
    masse: (v && v.masse) || (a.groessen ? '' : a.masse), material: (p.s && p.s.material) || a.material, dabei: (p.s && p.s.dabei) || (v && v.dabei) || a.dabei,
    link: p.s ? `${W}gestalten/${a.seite}.html?pos=${p.k}` : `${W}produkt/${a.slug}.html${a.felder || v ? `?pos=${p.k}` : ''}`,
    aenderbar: Boolean(p.s || a.felder || v),
  };
}

/** Summe: Versand nur einmal, der höchste Betrag zählt; die längste Lieferzeit gilt für alles. */
function summe(l = korb.liste(), abholen = false) {
  const i = l.map((p) => [p, info(p)]);
  const ware = i.reduce((s, [p, x]) => s + x.cent * p.n, 0);
  const klasse = i.map(([, x]) => x.versand).sort((a, b) => S.versand[b].cent - S.versand[a].cent)[0] || null;
  const versand = !klasse || abholen ? 0 : S.versand[klasse].cent;
  const persoenlich = i.some(([, x]) => x.persoenlich), katalog = i.some(([, x]) => !x.persoenlich);
  return { ware, klasse, versand, versandName: klasse ? S.versand[klasse].name : '', gesamt: ware + versand, persoenlich, katalog, zeit: persoenlich ? S.lieferzeit.persoenlich : S.lieferzeit.katalog, stueck: i.reduce((s, [p]) => s + p.n, 0) };
}

function zeigeZahl() {
  const n = korb.zahl(), a = $('#korb-knopf');
  if (!a) return;
  const z = $('.korbzahl', a);
  z.hidden = !n; z.textContent = n;
  a.setAttribute('aria-label', n ? `Warenkorb, ${n} Artikel` : 'Warenkorb, leer');
}

// ------------------------------------------------------------------ Bausteine für Warenkorb, Schublade und Kasse
const bildElement = (b, sizes = '136px') => {
  const p = `${W}bilder/produkte/${b.datei}`;
  return h(`div.bild.ton-${b.ton}`, null, h('picture', null, h('source', { type: 'image/avif', srcset: `${p}-540.avif 540w, ${p}-1080.avif 1080w`, sizes }), h('img', { src: `${p}-540.webp`, alt: '', width: 540, height: 540, decoding: 'async' })));
};
/** Bild einer Position: Vorschau mit den Eingaben, Bild aus dem Generator oder Produktbild. */
function postenBild(p) {
  const i = info(p);
  if (p.s && p.s.bild) return h('div.bild.ton-n', null, h('img', { src: p.s.bild, alt: `Vorschau ${i.titel}` }));
  if ((i.persoenlich || i.a.programm) && i.a.vorschau && window.HS.vorschau) {
    const e = h('div.vorschau');
    window.HS.vorschau(e, i.a.vorschau, p.f || {}, { variante: p.v, klein: true });
    return e;
  }
  return bildElement(i.bild);
}
const titelZeile = (i) => [i.titel, i.zusatz ? h('span.zusatz', null, ` ${i.zusatz}`) : null];
/** Angaben zum Stück, darunter, was man zum Benutzen noch braucht. */
const mitFehlt = (zeilen, i) => (i.fehlt ? [...zeilen, ['Nicht dabei', i.fehlt]] : zeilen);
const angabenListe = (zeilen) => (zeilen.length ? h('dl', null, zeilen.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))) : null);

// ------------------------------------------------------------------ Schublade nach „In den Warenkorb“
let schublade = null;
function zeigeSchublade(p, text = 'Im Warenkorb') {
  const i = info(p), s = summe();
  if (schublade) schublade.remove();
  schublade = h('dialog.schublade', { 'aria-labelledby': 'schub-titel' }, h('div.schublade-innen', null,
    h('div.schublade-kopf', null, h('h2', { id: 'schub-titel' }, text), h('button.kopf-knopf', { type: 'button', 'aria-label': 'Schließen', html: IKON.zu, onclick: () => schublade.close() })),
    korb.haelt ? null : h('div.meldung.schlecht', { role: 'alert' }, h('p', null, h('strong', null, 'Ihr Browser speichert hier nichts. '), 'Sobald Sie die Seite wechseln, ist der Warenkorb leer. Das passiert in manchen privaten Fenstern oder wenn der Speicher voll ist.')),
    h('ul.posten', null, h('li', null, postenBild(p), h('div', null, h('h3', null, titelZeile(i)), angabenListe(mitFehlt(i.zeilen, i)), h('div.posten-ende', null, h('span', null, `${p.n} Stück`), h('span.posten-preis', null, euro(i.cent * p.n)))))),
    korb.voll ? h('p.leise', { style: 'margin:14px 0 0' }, `Höchstens ${HOECHSTENS} Stück je Artikel, mehr liegen deshalb nicht im Warenkorb. `, h('a', { href: `${W}kontakt.html` }, 'Größere Mengen bieten wir Ihnen gern an.')) : null,
    h('p', { style: 'margin:16px 0 4px' }, `Im Warenkorb ${s.stueck === 1 ? 'liegt 1 Artikel' : `liegen ${s.stueck} Artikel`}, zusammen ${euro(s.ware)} zuzüglich Versand.`),
    h('a.knopf.voll', { href: `${W}warenkorb.html` }, 'Zum Warenkorb'),
    h('button.knopf.still', { type: 'button', onclick: () => schublade.close() }, 'Weiter einkaufen'),
    druck && druck.zu(p)));
  schublade.addEventListener('click', (e) => { if (e.target === schublade) schublade.close(); });
  schublade.addEventListener('close', () => { schublade.remove(); schublade = null; });
  document.body.append(schublade);
  schublade.showModal();
}

// ------------------------------------------------------------------ Menü
const mk = $('.menue-knopf'), menue = $('#menue');
if (mk && menue) {
  const auf = (an) => { mk.setAttribute('aria-expanded', an); menue.hidden = !an; document.documentElement.classList.toggle('menue-offen', an); mk.innerHTML = an ? IKON.zu : '<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7h17M3.5 12h17M3.5 17h17"/></svg>'; };
  mk.addEventListener('click', () => auf(menue.hidden));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menue.hidden) { auf(false); mk.focus(); } });
  menue.addEventListener('click', (e) => { if (e.target.closest('a')) auf(false); });
  // mit der Tabulatortaste hinaus: Menü schließen, sonst wandert der Zeiger unsichtbar dahinter weiter
  menue.addEventListener('focusout', (e) => { if (e.relatedTarget && e.relatedTarget !== mk && !menue.contains(e.relatedTarget)) auf(false); });
  window.matchMedia('(min-width: 1020px)').addEventListener('change', (e) => { if (e.matches) auf(false); });
}

/** Mengenfeld mit − und +. */
function menge(wert, ruf, { klein = true, name = 'Menge', hinweis = null } = {}) {
  const e = h('input', { type: 'number', min: 1, max: HOECHSTENS, inputmode: 'numeric', value: wert, 'aria-label': name });
  const setze = (n) => { n = anzahl(n); e.value = n; m.disabled = n <= 1; q.disabled = n >= HOECHSTENS; return n; };
  const m = h('button', { type: 'button', 'aria-label': `${name}: eins weniger`, html: IKON.minus, onclick: () => ruf(setze(Number(e.value) - 1)) });
  const q = h('button', { type: 'button', 'aria-label': `${name}: eins mehr`, html: IKON.plus, onclick: () => ruf(setze(Number(e.value) + 1)) });
  e.addEventListener('change', () => { if (hinweis) hinweis.hidden = !(Number(e.value) > HOECHSTENS); ruf(setze(Number(e.value))); });
  setze(wert);
  return h(`div.menge${klein ? '.klein' : ''}`, null, m, e, q);
}

/** Datei anbieten, die im Browser entstanden ist. */
function herunterladen(blob, name) {
  const u = URL.createObjectURL(blob), a = h('a', { href: u, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}

/** Fertige Projektdateien, nur in der Demo; sonst null. */
const druck = S.druck ? druckerei({ S, W, K, h, dateien, herunterladen }) : null;

/** Einfaches ZIP ohne Kompression: teile = [[name, Uint8Array|string]]. */
function zip(teile) {
  const enc = new TextEncoder(), T = zip.t || (zip.t = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const d = new Date(), zeit = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), tag = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const aus = [], verz = []; let ort = 0;
  for (const [name, inhalt] of teile) {
    const n = enc.encode(name), b = typeof inhalt === 'string' ? enc.encode(inhalt) : inhalt, c = crc(b);
    const kopf = (sig, mehr) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let o = 0; const u32 = (x) => { v.setUint32(o, x, true); o += 4; }, u16 = (x) => { v.setUint16(o, x, true); o += 2; }; u32(sig); if (mehr) u16(20); u16(20); u16(0x0800); u16(0); u16(zeit); u16(tag); u32(c); u32(b.length); u32(b.length); u16(n.length); u16(0); if (mehr) { u16(0); u16(0); u16(0); u32(0); u32(ort); } return new Uint8Array(v.buffer); };
    const k = kopf(0x04034b50, false);
    verz.push(kopf(0x02014b50, true), n);
    aus.push(k, n, b); ort += k.length + n.length + b.length;
  }
  const g = verz.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, teile.length, true); e.setUint16(10, teile.length, true); e.setUint32(12, g, true); e.setUint32(16, ort, true);
  return new Blob([...aus, ...verz, new Uint8Array(e.buffer)], { type: 'application/zip' });
}

/** Nummern wie WB-261225-7K3Q, ohne leicht verwechselbare Zeichen. */
function nummer(vor) {
  const z = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint8Array(4); crypto.getRandomValues(r);
  const d = new Date(), t = (n) => String(n).padStart(2, '0');
  return `${vor}-${String(d.getFullYear()).slice(2)}${t(d.getMonth() + 1)}${t(d.getDate())}-${[...r].map((x) => z[x % 32]).join('')}`;
}

/** Fehlertext unter ein Feld setzen, ohne Text wegnehmen. */
function fehlerAn(e, text, still) {
  const ort = e.closest('.feld, .haken, .farbwahl') || e.parentElement;
  const alt = ort.nextElementSibling && ort.nextElementSibling.matches('.fehler') ? ort.nextElementSibling : $('.fehler', ort);
  if (alt && still && alt.textContent === text) return;
  if (alt) alt.remove();
  e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); ort.classList.remove('falsch');
  if (!text) return;
  const id = `f-${e.id || e.name || e.dataset.feld || Math.random().toString(36).slice(2)}`;
  const p = h('p.fehler', { id, role: still ? 'status' : null }, text);
  if (ort.matches('.haken')) { ort.classList.add('falsch'); ort.after(p); } else ort.append(p);
  e.setAttribute('aria-invalid', 'true'); if (!ort.contains(p)) e.setAttribute('aria-describedby', id);
}
/** Steht nach dem Absenden eine Meldung am Feld, verschwindet sie, sobald die Eingabe stimmt. Neue kommen erst beim nächsten Absenden. */
const regelVon = new WeakMap();
for (const n of ['input', 'change']) document.addEventListener(n, () => { for (const e of $$('[aria-invalid="true"]')) if (regelVon.has(e)) { const r = regelVon.get(e)().find((x) => x[0] === e); fehlerAn(e, r ? r[1] : null, true); } });
/** Eingaben prüfen: Fehlertext unter das Feld, Zeiger ins erste falsche Feld. regeln = [[eingabe, text|null]] oder eine Funktion, die das liefert; still: beim Tippen, der Zeiger bleibt. */
function pruefen(regeln, { still = false } = {}) {
  let erstes = null;
  const fest = typeof regeln !== 'function';
  for (const [e, text] of fest ? regeln : regeln()) {
    if (!e) continue;
    fehlerAn(e, text, still);
    if (!text) continue;
    if (!fest) regelVon.set(e, regeln);
    erstes ||= e;
  }
  if (erstes && !still) { if (erstes.type === 'hidden') erstes = $('button, input:not([type=hidden])', erstes.parentElement); erstes.focus({ preventScroll: true }); erstes.scrollIntoView({ block: 'center' }); }
  return !erstes;
}
const mailOk = (t) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t.trim());

// Aufräumen: Abgelaufenes aus dem Warenkorb und gemerkte Einstellungen der Gestaltungsseiten nach 30 Tagen löschen
{
  const roh = dauer.lesen(KORB);
  if (Array.isArray(roh) && roh.length) { const l = korb.liste(); if (l.length < roh.length) { if (l.length) dauer.schreiben(KORB, l); else dauer.weg(KORB); dateien.aufraeumen(korb.dateien(l)); } }
  const z = dauer.lesen('kunde.zeit');
  if (z && Date.now() - z > TAGE * 864e5) for (const k of ['kunde.stadtkarte.v1', 'kunde.topografie.v1', 'kunde.lithophanie.v1', 'kunde.figuren.v1', 'kunde.zeit']) dauer.weg(k);
}

/** Kann der Browser AVIF mit Transparenz? (Safari erst ab 16.4) */
const avif = new Promise((ja) => { const i = new Image(); i.onload = () => ja(i.naturalWidth === 1); i.onerror = () => ja(false); i.src = 'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAAXBtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAADRpbG9jAAAAAERAAAIAAQAAAAABlAABAAAAAAAAACEAAgAAAAABtQABAAAAAAAAABAAAAA4aWluZgAAAAAAAgAAABVpbmZlAgAAAAABAABhdjAxAAAAABVpbmZlAgAAAAACAABhdjAxAAAAAA5waXRtAAAAAAABAAAAr2lwcnAAAACKaXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAcAAAAAA5waXhpAAAAAAEIAAAAOGF1eEMAAAAAdXJuOm1wZWc6bXBlZ0I6Y2ljcDpzeXN0ZW1zOmF1eGlsaWFyeTphbHBoYQAAAAAdaXBtYQAAAAAAAAACAAEDgQIDAAIEhAIFhgAAABppcmVmAAAAAAAAAA5hdXhsAAIAAQABAAAAOW1kYXQSAAoHOAAG0BDQaTIUH/JihOAAFgAAAJA1jjxQuAxCAJASAAoEGAAOVTIGH5AAARAP'; });

window.HS = { avif, K, S, W, druck, euro, h, fuelle, $, $$, IKON, dauer, tab, dateien, korb, info, stueckpreis, summe, postenBild, bildElement, angabenListe, titelZeile, mitFehlt, zeigeSchublade, menge, herunterladen, zip, nummer, pruefen, mailOk, sauber, rein, gilt, zaehlt, bereit, HOECHSTENS, vorschau: null };
zeigeZahl();
// In einem anderen Tab geändert: Warenkorb und Kasse zeigen dann den neuen Stand
window.addEventListener('storage', (e) => { if (e.key === KORB || e.key === null) { zeigeZahl(); window.dispatchEvent(new CustomEvent('korb-fremd')); } });
// Beim Drucken alle Antworten zeigen
window.addEventListener('beforeprint', () => { for (const d of $$('details:not([open])')) { d.open = true; d.dataset.zu = ''; } });
window.addEventListener('afterprint', () => { for (const d of $$('details[data-zu]')) { d.open = false; delete d.dataset.zu; } });
window.addEventListener('pageshow', zeigeZahl);
