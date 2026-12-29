// Alle Seiten auf sechs Breiten: ragt etwas hinaus, sind Tippflächen groß genug, laden alle Bilder, gehen alle Links, Barrierefreiheit (axe)
import fs from 'node:fs';
import path from 'node:path';
import { WEBSITE, PFAD } from './browser.mjs';
import { createRequire } from 'node:module';

const axePfad = () => { for (const o of [import.meta.url, '/opt/npm-tools/node_modules/x.js']) { try { return createRequire(o).resolve('axe-core/axe.min.js'); } catch { /* weiter */ } } return null; };

export default async function pruefe({ U, ok, melde, seite }) {
  const seiten = [...fs.readdirSync(WEBSITE).filter((f) => f.endsWith('.html')), ...fs.readdirSync(path.join(WEBSITE, 'produkt')).map((f) => `produkt/${f}`)];
  // ---------------------------------------------------------------- Verweise ohne Browser
  const ids = new Map(), html = new Map();
  for (const s of seiten) { const t = fs.readFileSync(path.join(WEBSITE, s), 'utf8'); html.set(s, t); const l = [...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); ids.set(s, new Set(l)); ok(`${s}: jede Kennung nur einmal`, l.length, new Set(l).size); }
  for (const [s, t] of html) {
    ok(`${s}: genau eine Hauptüberschrift`, (t.match(/<h1[\s>]/g) || []).length, 1);
    ok(`${s}: Titel und Beschreibung`, /<title>[^<]{8,}<\/title>/.test(t) && /<meta name="description" content="[^"]{10,}"/.test(t));
    ok(`${s}: keine Reste von Platzhaltern`, /\{\{|undefined|\[object|NaN|&amp;(amp|shy|nbsp)/.test(t.replace(/<script[\s\S]*?<\/script>/g, '')), false);
    const wurzel = path.posix.dirname(s) === '.' ? '' : 'produkt/';
    for (const m of t.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const z = m[1].replace(/&amp;/g, '&'); if (/^(https?:|mailto:|tel:|data:)/.test(z) || z === '/') continue;
      const [p, anker] = z.split('#'), ziel = !p ? s : p.startsWith(PFAD) ? p.slice(PFAD.length).split('?')[0] : path.posix.normalize(wurzel + p.split('?')[0]);
      if (!fs.existsSync(path.join(WEBSITE, ziel))) melde(`${s}: Ziel fehlt: ${z}`);
      else if (anker && ids.has(ziel) && !ids.get(ziel).has(anker) && !(ziel === 'sortiment.html' && /^(suche|untersetzer|kueste|name|zuhause|fach|selbst)$/.test(anker))) melde(`${s}: Sprungziel fehlt: ${z}`);
    }
  }
  // ---------------------------------------------------------------- im Browser
  const axeDatei = axePfad(), axe = axeDatei ? fs.readFileSync(axeDatei, 'utf8') : null;
  if (!axe) console.log('  Hinweis: axe-core fehlt, die Barrierefreiheit wird nicht geprüft');
  for (const [b, h] of [[320, 640], [390, 844], [667, 375], [768, 1024], [1024, 700], [1366, 660], [1920, 1080]]) {
    const p = await seite(b, h, { reducedMotion: 'reduce', isMobile: b < 1000, hasTouch: b < 1000 }); let netz = [];
    p.on('response', (r) => { if (r.status() >= 400) netz.push(`${r.status()} ${r.url()}`); });
    for (const s of seiten) {
      netz = []; await p.goto(U + s, { waitUntil: 'load' }); await p.waitForTimeout(100);
      const l = await p.evaluate((touch) => {
        const o = [], w = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > w + 1) o.push(`Seite ist ${document.documentElement.scrollWidth} px breit statt ${w}`);
        const da = (e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
        // Text und Knöpfe dürfen auch dann nicht hinausragen, wenn der Kasten darum abschneidet
        const rollt = (e) => { const m = e.matches('h1, h2, h3, p, button, .knopf, label, input, dd') ? /(auto|scroll)/ : /(auto|scroll|hidden)/; for (let x = e; x; x = x.parentElement) if (m.test(getComputedStyle(x).overflowX) && x !== document.body) return true; return false; };
        for (const e of document.querySelectorAll('main *, header *, footer *')) { if (!da(e) || e.closest('svg') || e.closest('.unsichtbar')) continue; const r = e.getBoundingClientRect(); if (r.width && (r.right > w + 1.5 || r.left < -1.5) && !rollt(e)) { o.push(`ragt hinaus: ${e.tagName}.${e.className} ${Math.round(r.left)} bis ${Math.round(r.right)}`); break; } }
        for (const e of document.querySelectorAll('h1,h2,h3,button,.knopf,.preis,dd,th,td,label span')) if (da(e) && !e.closest('.unsichtbar') && e.clientWidth && e.scrollWidth > e.clientWidth + (e.querySelector('mark') ? 7 : 2) && getComputedStyle(e).display !== 'inline' && !rollt(e)) { o.push(`Text breiter als sein Kasten: ${e.tagName}.${e.className} „${e.textContent.trim().slice(0, 40)}“`); break; }
        if (touch) {
          for (const e of document.querySelectorAll('button, .knopf, input:not([type=radio]):not([type=checkbox]):not([type=file]), select, .menue a, .fuss li a, summary')) { if (!da(e) || e.closest('p') || e.classList.contains('textknopf')) continue; const r = e.getBoundingClientRect(); if (r.height && r.height < 38.5) { o.push(`kleine Tippfläche, ${Math.round(r.height)} px: „${(e.textContent || e.id).trim().slice(0, 30)}“`); break; } }
          for (const e of document.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=file]), textarea, select')) if (da(e) && parseFloat(getComputedStyle(e).fontSize) < 16) { o.push(`Feld mit Schrift unter 16 px, das iPhone zoomt hinein: ${e.id || e.className}`); break; }
        }
        return o;
      }, b < 1000);
      for (const x of [...l, ...new Set(netz)]) melde(`${s} bei ${b} px: ${x}`);
      if (!l.length && !netz.length) ok(`${s} bei ${b} px`, true);
      if (b !== 390 && b !== 1366) continue;
      const kaputt = await p.evaluate(async () => { const l = [...document.images].filter((i) => i.getAttribute('src')); for (const i of l) i.loading = 'eager'; await Promise.all(l.map((i) => i.decode().catch(() => {}))); return l.filter((i) => !i.naturalWidth).map((i) => i.src); });
      ok(`${s}: alle Bilder da`, kaputt, []);
      if (!axe) continue;
      await p.evaluate(axe);
      const a = await p.evaluate(() => window.axe.run(document, { resultTypes: ['violations'], rules: { region: { enabled: false } } }).then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.length}× z. B. ${v.nodes[0].target.join(' ')}`)));
      ok(`${s}: axe bei ${b} px`, a, []);
    }
    await p.fertig();
  }
}
