// Demo: Hinweis auf jeder Seite, hinein geht es nur über den Link mit Code. Der echte Code steht nicht im Repo, geprüft wird mit einem anderen.
import fs from 'node:fs';
import path from 'node:path';
import { WEBSITE, PFAD } from './browser.mjs';
import { DEMO, pruefsumme } from '../vorlage.mjs';

export default async function pruefe({ U, browser, ok }) {
  if (!DEMO) { ok('keine Demo: keine Seite zeigt einen Demo-Hinweis', fs.readdirSync(WEBSITE).filter((f) => f.endsWith('.html') && /class="demo"|shop\.demo/.test(fs.readFileSync(path.join(WEBSITE, f), 'utf8'))), []); return; }
  const alle = ['.', 'produkt', 'gestalten'].flatMap((o) => fs.readdirSync(path.join(WEBSITE, o)).filter((f) => f.endsWith('.html')).map((f) => path.posix.join(o, f))), lies = (f) => fs.readFileSync(path.join(WEBSITE, f), 'utf8');
  ok('Demo-Hinweis und Zugangsprüfung auf jeder Seite', alle.filter((f) => f !== 'zugang.html' && !(/<p class="demo">/.test(lies(f)) && lies(f).includes(`const H = "${DEMO.zugang}"`) && lies(f).indexOf('shop.demo.v1') < 700)), []);
  ok('alle Seiten sind für Suchmaschinen gesperrt', alle.filter((f) => !/<meta name="robots" content="noindex">/.test(lies(f))), []);
  const CODE = 'probe-1234', neu = async (mehr = {}) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', ...mehr }), fehler = [];
    await c.route('**/*', async (r) => { if (!r.request().url().startsWith(U)) return r.abort(); const a = await r.fetch().catch(() => null); if (!a) return undefined; /* Seite ist schon zu */ const t = a.headers()['content-type'] || ''; return /html/.test(t) ? r.fulfill({ response: a, body: (await a.text()).replaceAll(DEMO.zugang, pruefsumme(CODE)) }) : r.fulfill({ response: a }); });
    const p = await c.newPage(); p.on('pageerror', (e) => fehler.push(e.message)); p.setDefaultTimeout(20000);
    return { c, p, fehler, wo: () => { const u = new URL(p.url()); return u.pathname.slice(PFAD.length) + u.search + u.hash; } };
  };
  {
    const { c, p, wo, fehler } = await neu();
    await p.goto(`${U}sortiment.html#kueste`); await p.waitForURL('**/zugang.html*'); ok('ohne Code: Eingang statt Seite', wo(), 'zugang.html?weiter=sortiment.html%23kueste');
    ok('der Eingang verrät den Namen des Shops nicht', /WeseBro/i.test(await p.content()), false);
    await p.click('button[type=submit]'); ok('leeres Feld wird gemeldet', await p.textContent('#falsch'), 'Bitte geben Sie den Code ein.'); await p.fill('#code', 'falsch-1'); await p.click('button[type=submit]'); ok('falscher Code wird gemeldet', [await p.textContent('#falsch'), wo().slice(0, 11)], ['Der Code stimmt nicht.', 'zugang.html']);
    await p.fill('#code', ` ${CODE.toUpperCase()} `); await p.click('button[type=submit]'); await p.waitForURL('**/sortiment.html*'); await p.waitForTimeout(300); ok('richtiger Code führt zur gewünschten Seite, ohne Code in der Adresse', wo(), 'sortiment.html#kueste');
    await p.goto(`${U}gestalten/stadtkarte.html`); await p.waitForTimeout(300); ok('danach geht jede Seite auf, auch die Gestaltung', wo(), 'gestalten/stadtkarte.html'); ok('der Hinweis steht oben', await p.evaluate(() => { const r = document.querySelector('.demo').getBoundingClientRect(); return [r.top, Math.round(r.height)]; }), [0, 36]); ok('keine Skriptfehler', fehler, []);
    await c.close();
  }
  {
    const { c, p, wo } = await neu();
    await p.goto(`${U}?code=${CODE}`); await p.waitForTimeout(400); ok('Link mit Code: Startseite, Code verschwindet aus der Adresse', [wo(), await p.isVisible('.held')], ['', true]);
    await p.click('.held a[href*="sortiment.html"]'); await p.waitForTimeout(400); ok('und gilt weiter', wo(), 'sortiment.html');
    await p.goto(`${U}produkt/leuchtturm-hafenlicht.html?code=alt`); await p.waitForTimeout(400); ok('ein falscher Code im Link wirft niemanden hinaus, der schon drin ist', wo(), 'produkt/leuchtturm-hafenlicht.html');
    await p.goto(`${U}gibt/es/nicht.html`); await p.waitForTimeout(400); ok('Fehlerseite unter fremder Adresse: Bilder, Schrift und Verweise stimmen', await p.evaluate(async (pfad) => [document.querySelector('h1').textContent, getComputedStyle(document.querySelector('h1')).fontFamily.includes('Archivo'), new URL(document.querySelector('main a').href).pathname === `${pfad}sortiment.html`], PFAD), ['Hier ist nur Wasser.', true, true]);
    await c.close();
  }
  { const { c, p, wo } = await neu(); await p.goto(`${U}?code=alter-code`); await p.waitForURL('**/zugang.html*'); ok('falscher Code im Link: Eingang mit Hinweis', [wo(), await p.textContent('#falsch')], ['zugang.html?weiter=&falsch=1', 'Der Code in Ihrem Link stimmt nicht mehr.']);
    await p.goto(`${U}zugang.html?weiter=${encodeURIComponent('https://example.org/')}`); await p.fill('#code', CODE); await p.click('button[type=submit]'); await p.waitForTimeout(500); ok('weiter geht es nur innerhalb der Seite', wo(), 'index.html'); await c.close(); }
  { // Speicher gesperrt: Der Zugang hält im selben Tab trotzdem
    const { c, p, wo } = await neu(); await p.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('gesperrt'); } }); });
    await p.goto(`${U}?code=${CODE}`); await p.waitForTimeout(300); await p.goto(`${U}kontakt.html`); await p.waitForTimeout(300); ok('ohne Browser-Speicher bleibt der Zugang im selben Tab offen', wo(), 'kontakt.html'); await c.close(); }
}
