// Druckwerkstatt der Demo in die Seite legen: Ordner druck/ mit dem Arbeiter, Python (Pyodide), der Geometrie, der Schrift und den verschlüsselten Modellprogrammen.
// Geladen wird das alles erst, wenn jemand auf „Projektdatei zum Drucken laden“ klickt. Rückgabe: Kennung der Fassung, sie hängt an allen Adressen.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { HIER, ZIEL } from '../vorlage.mjs';

const hier = (n) => path.join(HIER, 'druck', n);
/** Prüfsumme über alles, was packen.py aus diesem Ordner mitnimmt. Sie liegt in programme.stand neben dem Paket: So fällt auf, wenn es veraltet ist. */
export function quellenStand() {
  const h = createHash('sha256'), l = fs.readdirSync(hier('ersatz'), { recursive: true }).filter((n) => n.endsWith('.py')).map((n) => `ersatz/${n.replaceAll(path.sep, '/')}`).sort();
  for (const n of ['druck.py', ...l]) h.update(n).update(fs.readFileSync(hier(n), 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 16);
}

export async function baueDruck() {
  const nm = (...p) => path.join(HIER, 'node_modules', ...p);
  if (!fs.existsSync(hier('programme.bin'))) throw new Error('druck/programme.bin fehlt: node druck/packen.mjs <Ordner mit B_Modelle> <Werkstatt-Code>, oder in shop.json "druckdateien" auf false setzen');
  if (!fs.existsSync(hier('programme.stand')) || fs.readFileSync(hier('programme.stand'), 'utf8').trim() !== quellenStand()) console.error('Achtung: druck/druck.py oder druck/ersatz/ hat sich geändert, programme.bin ist noch die alte Fassung. Neu packen: node druck/packen.mjs <Ordner mit B_Modelle> <Werkstatt-Code>');
  const js = (await esbuild.build({ entryPoints: [hier('arbeiter.js')], bundle: true, format: 'esm', platform: 'browser', target: ['es2022', 'safari16'], minify: true, legalComments: 'none', logLevel: 'warning', write: false, external: ['node:*', 'module', 'fs', 'path', 'crypto', 'url', 'worker_threads'] })).outputFiles[0].contents;
  const dateien = {
    'LIZENZEN.txt': fs.readFileSync(hier('LIZENZEN.txt')), 'arbeiter.js': js, 'programme.bin': fs.readFileSync(hier('programme.bin')), 'numpy.zip': fs.readFileSync(hier('numpy.zip')),
    'manifold.wasm': fs.readFileSync(nm('manifold-3d', 'manifold.wasm')), 'harfbuzz.wasm': fs.readFileSync(nm('harfbuzzjs/dist/harfbuzz.wasm')),
    ...Object.fromEntries(['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'].map((n) => [`pyodide/${n}`, fs.readFileSync(nm('pyodide', n))])),
  };
  const ziel = path.join(ZIEL, 'druck'), soll = new Set(Object.keys(dateien));
  fs.mkdirSync(path.join(ziel, 'pyodide'), { recursive: true });
  for (const o of ['', 'pyodide/']) for (const n of fs.readdirSync(path.join(ziel, o), { withFileTypes: true })) if (n.isFile() && !soll.has(o + n.name)) fs.unlinkSync(path.join(ziel, o, n.name));
  for (const [n, d] of Object.entries(dateien)) { const f = path.join(ziel, n); if (!fs.existsSync(f) || Buffer.compare(fs.readFileSync(f), Buffer.from(d))) fs.writeFileSync(f, d); }
  console.log(`druck/ ${(Object.values(dateien).reduce((s, d) => s + d.length, 0) / 1048576).toFixed(1)} MB`);
  return createHash('sha256').update(js).update(dateien['programme.bin']).update(dateien['numpy.zip']).digest('hex').slice(0, 8);
}
