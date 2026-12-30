/* Fertige Projektdateien für Bambu Studio zu allem, was sich selbst gestalten lässt. Nur in der Demo (shop.json, demo.druckdateien): So lässt sich jedes
   Stück gleich drucken, und in der Bestellung liegt es fertig dabei. Karten und Leuchtbilder rechnen ihre Datei auf der Gestaltungsseite aus
   (gestalten/auftrag.js), alles mit Wunschtext oder eigener Auswahl baut druck/arbeiter.js aus denselben Skripten wie in der Werkstatt.
   Diese Skripte liegen verschlüsselt auf der Seite. Der Werkstatt-Code dazu kommt einmal je Browser, aus dem Link (…#werkstatt=<Code>) oder von Hand. */
import { auftrag as trikotAuftrag } from './trikot-text.js';
import { auftrag as plattenAuftrag } from './platten-text.js';
import { auftrag as auswahlAuftrag } from './auswahl-text.js';

const TEXTE = { trikots: trikotAuftrag, schallplatten: plattenAuftrag, auswahl: auswahlAuftrag }, CODE = 'shop.werkstatt.v1';

export function druckerei({ S, W, K, h, fuelle, dateien, herunterladen }) {
  const V = S.druck;                                       // Fassung der Druckprogramme: Kommt eine neue, zählen gemerkte Dateien nicht mehr
  /** Prüfzahl über einen Text, 53 Bit (cyrb53). */
  const zahl = (t) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  /** Gibt es zu dieser Position eine Projektdatei? Fertige Artikel ohne eigene Angaben liegen als Datei in der Werkstatt. */
  const kann = (p) => Boolean(p && K[p.id] && (K[p.id].groessen ? p.s && p.s.druck : K[p.id].vorschau));
  const schluessel = (p) => (p.s ? `druck:${p.s.auftrag}` : `druck:${V}:${zahl(JSON.stringify([p.id, p.v || '', Object.entries(p.f || {}).sort()]))}`);

  // ---------------------------------------------------------------- Werkstatt-Code: Mit ihm sind die Druckprogramme verschlüsselt
  let imTab = '';                                          // falls der Browser nichts speichert
  const code = {
    lies() { try { return localStorage.getItem(CODE) || imTab; } catch { return imTab; } },
    merke(c) { imTab = c; try { if (c) localStorage.setItem(CODE, c); else localStorage.removeItem(CODE); } catch { /* Speicher gesperrt */ } },
  };

  // ---------------------------------------------------------------- Rechnen im eigenen Faden
  let arbeiter = null, nr = 0;
  const offen = new Map();
  function baue(auftrag, sag) {
    if (!arbeiter) {
      arbeiter = new Worker(new URL(`${W}druck/arbeiter.js?v=${V}`, location.href), { type: 'module' });
      arbeiter.onmessage = ({ data: d }) => {
        const o = offen.get(d.nr);
        if (!o) return;
        if (d.stand) { o.sag(d.stand); return; }
        offen.delete(d.nr);
        if (d.fehler) o.nein(Object.assign(new Error(d.fehler), { zugang: d.zugang })); else o.ja(d);
      };
      arbeiter.onerror = (e) => { e.preventDefault(); arbeiter.terminate(); arbeiter = null; for (const o of offen.values()) o.nein(new Error('Das Druckprogramm ließ sich nicht laden. Bitte laden Sie die Seite neu.')); offen.clear(); };
    }
    const c = code.lies();
    if (!c) return Promise.reject(Object.assign(new Error('Werkstatt-Code fehlt'), { zugang: true }));
    return new Promise((ja, nein) => { const n = ++nr; offen.set(n, { ja, nein, sag }); arbeiter.postMessage({ nr: n, auftrag, code: c }); });
  }
  /** Eingaben so, wie sie sonst auf dem Arbeitszettel stehen (druck/druck.py). */
  const auftrag = (p) => { const a = K[p.id], art = a.vorschau, t = TEXTE[art]; return t ? { art, v: p.v || '', text: t(p.f || {}, p.v, 'Demo', a.motive) } : { art, v: p.v || '', f: p.f || {} }; };
  /** Woran man die Datei im Ordner „Downloads“ wiedererkennt: der erste eigene Text. */
  function zusatz(p) {
    const x = (K[p.id].felder || []).filter((q) => !q.wahl && !q.zahl && q.id !== 'passwort').map((q) => (p.f || {})[q.id]).find(Boolean) || '';
    const t = x.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/[ÄÖÜ](?=[a-zäöüß])/g, (c) => ({ Ä: 'Ae', Ö: 'Oe', Ü: 'Ue' }[c])).replace(/[ÄÖÜ]/g, (c) => ({ Ä: 'AE', Ö: 'OE', Ü: 'UE' }[c])).replace(/ß/g, 'ss').normalize('NFD').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
    return t && `_${t}`;
  }
  /** Projektdateien einer Position: [{ name, blob }]. Einmal gerechnet, liegen sie im Browser, bis das Stück aus dem Warenkorb ist. */
  async function hole(p, sag = () => {}) {
    const k = schluessel(p), da = await dateien.holen(k);
    if (da) return da;
    if (p.s) throw new Error('Diese Datei hat Ihr Browser schon gelöscht. Bitte öffnen Sie das Stück mit „Ändern“ und legen Sie es neu in den Warenkorb.');
    const r = await baue(auftrag(p), sag), z = zusatz(p);
    const l = r.dateien.map(({ name, daten }) => ({ name: name.replace(/((?:_Halter)?)\.3mf$/, `${z}$1.3mf`), blob: new Blob([daten], { type: 'model/3mf' }) }));
    if (r.hinweise.length) l.hinweise = r.hinweise;
    await dateien.legen(k, l);
    return l;
  }

  // ---------------------------------------------------------------- Anzeige
  const groesse = (b) => (b.size > 1048576 ? `${(b.size / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(b.size / 1024))} kB`);
  const HINWEIS = 'Nur in der Demo: die fertige Datei für Bambu Studio (.3mf). Das Rechnen dauert bis zu einer Minute.';
  /** Knopf neben „In den Warenkorb“. gib(sag) liefert die Dateien oder null, wenn noch eine Angabe fehlt. */
  function kasten(gib, { knopf = 'Projektdatei zum Drucken laden', hinweis = HINWEIS, klein = false, voll = false } = {}) {
    const b = h(klein ? 'button.textknopf' : `button.knopf.${voll ? 'voll' : 'still'}.ganz`, { type: 'button' }, knopf), stand = h('p.druck-stand', { role: 'status' }, hinweis), liste = h('ul.druck-dateien', { hidden: true }), box = h(`div.druck${klein ? '.klein' : ''}`, null, b, stand, liste);
    let links = [], laeuft = false;
    const leeren = () => { for (const u of links) URL.revokeObjectURL(u); links = []; liste.replaceChildren(); liste.hidden = true; };
    const sage = (t, schlecht = false) => { stand.textContent = t; stand.classList.toggle('schlecht', schlecht); };
    /** Der Code ist zum Entschlüsseln nötig. Wer schon früher in der Demo war, gibt ihn hier einmal ein. */
    function frage(falsch) {
      const e = h('input.eingabe', { type: 'text', maxlength: 60, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Werkstatt-Code', placeholder: 'Werkstatt-Code' });
      const f = h('form.druck-code', null, e, h('button.knopf.klein', { type: 'submit' }, 'Weiter'));
      f.addEventListener('submit', (x) => { x.preventDefault(); x.stopPropagation(); const c = e.value.trim(); if (!c) { e.focus(); return; } code.merke(c); f.remove(); los(); });
      sage(falsch ? 'Der Werkstatt-Code stimmt nicht.' : 'Dafür braucht dieser Browser einmal den Werkstatt-Code. Er merkt ihn sich.', falsch);
      const ort = box.closest('form') ? h('div.druck-code', null, ...f.childNodes) : f;          // im Kaufformular geht kein zweites Formular
      if (ort !== f) { const w = () => { const c = e.value.trim(); if (!c) { e.focus(); return; } code.merke(c); ort.remove(); los(); }; ort.querySelector('button').type = 'button'; ort.querySelector('button').addEventListener('click', w); e.addEventListener('keydown', (x) => { if (x.key === 'Enter') { x.preventDefault(); w(); } }); }
      stand.after(ort); e.focus();
    }
    async function los() {
      if (laeuft) return;
      laeuft = true; b.setAttribute('aria-busy', 'true'); leeren();
      for (const x of box.querySelectorAll('.druck-code')) x.remove();
      const hatte = Boolean(code.lies()), t0 = Date.now(); let text = 'Einen Moment …';
      const zeige = () => { const s = Math.round((Date.now() - t0) / 1000); sage(s > 2 ? `${text} (${s} s)` : text); }, uhr = setInterval(zeige, 500);
      try {
        const l = await gib((t) => { text = t; zeige(); });
        clearInterval(uhr);
        if (!l) { sage(hinweis); return; }
        links = l.map((x) => URL.createObjectURL(x.blob));
        liste.replaceChildren(...l.map((x, i) => h('li', null, h('a', { href: links[i], download: x.name }, x.name), ` ${groesse(x.blob)}`)));
        liste.hidden = false;
        sage(l.hinweise ? `Bitte ansehen: ${l.hinweise.join(' · ')}` : l.length > 1 ? `${l.length} Dateien sind fertig. Lädt nur eine, klicken Sie die andere hier an:` : 'Die Datei ist fertig und liegt bei Ihren Downloads.', Boolean(l.hinweise));
        for (const [i, x] of l.entries()) { if (i) await new Promise((r) => setTimeout(r, 700)); herunterladen(x.blob, x.name); }
      } catch (e) {
        clearInterval(uhr);
        if (e.zugang) frage(hatte); else { console.error(e); sage(`Das hat nicht geklappt: ${e.message}`, true); }
      } finally { clearInterval(uhr); laeuft = false; b.removeAttribute('aria-busy'); }
    }
    b.addEventListener('click', los);
    /** Nach einer Änderung an den Angaben: Die Datei von eben gehört nicht mehr dazu. */
    box.neu = () => { if (!laeuft && !liste.hidden) { leeren(); sage(hinweis); } };
    return box;
  }
  /** Link mit Werkstatt-Code: merken, aus der Adresse nehmen, gleich ausprobieren und sagen, ob er stimmt. */
  function ausLink() {
    const m = /[#&]werkstatt=([^&]+)/.exec(location.hash);
    if (!m) return;
    const alt = code.lies(), sag = h('p', null, 'Der Werkstatt-Code wird geprüft …'), box = h('div.huelle', null, h('div.meldung', { role: 'status', style: 'margin: 20px 0' }, sag));
    history.replaceState(history.state, '', location.pathname + location.search);
    code.merke(m[1]); document.querySelector('main').before(box);
    const fertig = (art, ...text) => { box.firstChild.classList.add(art); fuelle(sag, ...text); };
    baue(null, () => {}).then(() => fertig('gut', h('strong', null, 'Werkstatt-Code gemerkt. '), 'In diesem Browser gibt es jetzt zu allem, was sich selbst gestalten lässt, die fertige Projektdatei: neben „In den Warenkorb“, im Warenkorb und in der Bestellung.'))
      .catch((e) => { code.merke(alt); fertig('schlecht', e.zugang ? 'Der Werkstatt-Code in diesem Link stimmt nicht.' : `Der Werkstatt-Code ließ sich nicht prüfen: ${e.message}`); });
  }
  ausLink();
  /** Kasten zu einer Position im Warenkorb oder in der Bestellung; null, wenn es zu ihr keine Datei gibt. */
  const zu = (p, wie) => (kann(p) ? kasten((sag) => hole(p, sag), wie) : null);
  /** Alles, was zu diesen Positionen im Browser liegen bleiben soll. */
  const gemerkt = (l) => l.filter(kann).map(schluessel);
  return { kann, hole, kasten, zu, gemerkt, schluessel };
}
