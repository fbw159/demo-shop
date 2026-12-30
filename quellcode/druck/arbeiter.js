// Druckwerkstatt im Browser (nur Demo): baut in einem eigenen Faden die fertigen Projektdateien zu Artikeln mit Wunschtext.
// Beim ersten Auftrag lädt sie Python (Pyodide), die Geometrie (manifold-3d), die Schrift (HarfBuzz) und das Paket mit den Modellprogrammen
// (programme.bin, siehe packen.mjs). Gerechnet wird mit denselben Skripten wie in der Werkstatt.
// Hinein: { nr, auftrag }. Heraus: { nr, stand } | { nr, dateien: [{ name, daten }], hinweise } | { nr, fehler }.
import Module from 'manifold-3d';
import { modul } from './manifold-modul.mjs';
import { schriftModul } from './schrift-modul.mjs';
import { auspacken } from './huelle.mjs';

const da = (n) => new URL(n, import.meta.url).href, V = new URL(import.meta.url).search;
const hol = async (n) => { const r = await fetch(da(n) + V); if (!r.ok) throw new Error(`${n}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
let druck = null;

async function starte(sag) {
  sag('Druckprogramm wird geladen, beim ersten Mal rund 10 MB …');
  // HarfBuzz wartet beim Laden auf sein WASM. Stünde es oben bei den Importen, ginge der erste Auftrag verloren, weil noch niemand zuhört
  const [{ loadPyodide }, hb, M, zahlen, paket] = await Promise.all([import(da('pyodide/pyodide.mjs')), import('harfbuzzjs'), Module({ locateFile: () => da('manifold.wasm') }), hol('numpy.zip'), hol('programme.bin').then(auspacken)]);
  M.setup();
  const py = await loadPyodide({ indexURL: da('pyodide/'), stdout: () => {}, stderr: () => {} });
  sag('Druckprogramm wird gestartet …');
  py.registerJsModule('_manifold', modul(M));
  py.registerJsModule('_schrift', schriftModul(hb));
  py.unpackArchive(zahlen, 'zip', { extractDir: py.runPython("import site; site.getsitepackages()[0]") });
  py.unpackArchive(paket, 'zip', { extractDir: '/druck' });
  py.runPython("import sys; sys.path.insert(0, '/druck/ersatz'); import druck");
  return { py, modul: py.pyimport('druck') };
}

/** Meldungen aus Python: Es zählt die letzte Zeile, die Spur davor ist nur für die Konsole. */
const klartext = (e) => { const z = String(e.message || e).trim().split('\n').pop(); return z.replace(/^\w*(Error|Exit|Exception): /, ''); };

let reihe = Promise.resolve();
self.onmessage = ({ data: { nr, auftrag } }) => {
  const sag = (stand) => self.postMessage({ nr, stand });
  reihe = reihe.then(async () => {
    try {
      druck ||= starte(sag);
      let d;
      try { d = await druck; } catch (e) { druck = null; throw e; }
      d.modul.melden = sag;
      const r = d.modul.bauen(JSON.stringify(auftrag)), { dateien, hinweise } = r.toJs({ dict_converter: Object.fromEntries });
      r.destroy();
      const aus = dateien.map((p) => ({ name: p.split('/').pop(), daten: d.py.FS.readFile(p) }));
      self.postMessage({ nr, dateien: aus, hinweise }, aus.map((x) => x.daten.buffer));
    } catch (e) {
      console.error(e);
      self.postMessage({ nr, fehler: klartext(e) });
    }
  });
};
