// Gemeinsames für die Prüfungen: Browser finden, Website ausliefern, Ergebnisse zählen
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
export const WEBSITE = path.join(HIER, '../..'), DATEIEN = path.join(HIER, 'dateien');
const DEMO = JSON.parse(fs.readFileSync(path.join(HIER, '../shop.json'), 'utf8')).demo;
/** Ordner, unter dem die Seite im Netz liegt. Der kleine Server liefert sie genauso aus, damit Verweise auf „/…“ hier schon auffallen. */
export const PFAD = DEMO ? DEMO.pfad : '/';
/** Die Demo öffnet sich nur mit Code (vorlage.mjs, demoTor). Die Prüfungen bringen den Vermerk mit, den der Browser sich danach merkt. */
export const mitZugang = (c) => (DEMO ? c.addInitScript((h) => { try { localStorage.setItem('shop.demo.v1', h); } catch { window.name = `shop.demo.v1${h}`; } }, DEMO.zugang) : null);
/** Paket aus dem Projekt oder aus dem Werkzeugordner der Claude-Umgebung laden. */
export function paket(...namen) {
  for (const n of namen) for (const o of [import.meta.url, '/opt/npm-tools/node_modules/x.js']) { try { return createRequire(o)(n); } catch { /* weiter suchen */ } }
  throw new Error(`Es fehlt ${namen[0]}. Einmalig: npm install --no-save playwright-core axe-core sharp`);
}
const ART = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8' };
function server() {
  return new Promise((ja) => {
    const s = http.createServer((q, a) => {
      let p = decodeURIComponent(q.url.split('?')[0]);
      if (!p.startsWith(PFAD)) { a.writeHead(404); a.end('außerhalb der Seite'); return; }
      p = p.slice(PFAD.length); if (!p || p.endsWith('/')) p += 'index.html';
      const f = path.join(WEBSITE, p), da = f.startsWith(WEBSITE) && fs.existsSync(f) && !fs.statSync(f).isDirectory(), g = da ? f : path.join(WEBSITE, '404.html');
      a.writeHead(da ? 200 : 404, { 'content-type': ART[g.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(g).pipe(a);
    }).listen(0, '127.0.0.1', () => ja(s));
  });
}
export async function umgebung({ adresse, bilder } = {}) {
  const { chromium } = paket('playwright-core', 'playwright'), s = adresse ? null : await server();
  const U = adresse ? adresse.replace(/\/?$/, '/') : `http://127.0.0.1:${s.address().port}${PFAD}`;
  const args = ['--no-sandbox', '--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-component-update', '--disable-default-apps', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'];
  const wege = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium'].filter((p) => p && fs.existsSync(p)).map((executablePath) => ({ executablePath }));
  let br = null;
  for (const w of [...wege, { channel: 'chrome' }, { channel: 'msedge' }]) { try { br = await chromium.launch({ ...w, args }); break; } catch { /* nächster */ } }
  if (!br) throw new Error('Kein Chrome oder Edge gefunden.');
  if (bilder) fs.mkdirSync(bilder, { recursive: true });
  return {
    U, browser: br,
    zaehler(teil) {
      let gut = 0, fehler = 0;
      const melde = (t) => { fehler++; console.log(`  FEHLER ${teil}: ${t}`); };
      const ok = (t, ist, soll = true) => { const g = JSON.stringify(ist) === JSON.stringify(soll); if (g) gut++; else melde(`${t}\n    ist:  ${JSON.stringify(ist)}\n    soll: ${JSON.stringify(soll)}`); return g; };
      /** Neuer, leerer Browser mit einer Seite. b < 700 wird zum Handy mit Touch. */
      const seite = async (b = 1360, h = 850, mehr = {}) => {
        const c = await br.newContext({ viewport: { width: b, height: h }, locale: 'de-DE', hasTouch: b < 700, isMobile: b < 700, acceptDownloads: true, ...mehr }); await mitZugang(c); const p = await c.newPage();
        p.setDefaultTimeout(60000);
        p.on('pageerror', (e) => melde(`Skriptfehler ${e.message} ${(e.stack || '').split('\n')[1] || ''}`));
        p.on('console', (m) => { if (m.type() === 'error' && !/status of 404|ERR_FAILED|favicon/.test(m.text())) melde(`Konsole: ${m.text().slice(0, 200)}`); });
        p.geh = async (s, warte = 200) => { await p.goto(U + s); await p.waitForTimeout(warte); };
        p.bild = async (n, o = {}) => { if (bilder) await p.screenshot({ path: path.join(bilder, `${teil}_${n}_${b}.png`), ...o }); };
        p.fertig = () => c.close();
        /** „Bestellung als ZIP speichern“, Rückgabe: Pfad der Datei. In der Demo ohne die fertigen Projektdateien, die prüft druckdateien.mjs. */
        p.bestellZip = async () => { const o = p.locator('text=Ohne Druckdateien speichern'), [dl] = await Promise.all([p.waitForEvent('download'), (await o.count()) ? o.click() : p.click('text=Bestellung als ZIP speichern')]); return dl.path(); };
        return p;
      };
      return { ok, melde, seite, stand: () => ({ gut, fehler }) };
    },
    async ende() { await br.close(); if (s) s.close(); },
  };
}
