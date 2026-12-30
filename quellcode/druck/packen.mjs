// Packt die Modellprogramme für die Druckdateien der Demo neu, nötig nach jeder Änderung an den Modellen, an druck.py oder ersatz/:
//   node druck/packen.mjs <Ordner mit B_Modelle und „F_Modelle zur Prüfung“>
// Ergebnis: programme.bin. Danach bauen (node bauen.mjs …) und prüfen: node pruefung/alles.mjs druckdateien
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { HIER } from '../vorlage.mjs';
import { einpacken, auspacken } from './huelle.mjs';
import { quellenStand } from './bauen.mjs';

const ordner = process.argv[2];
if (!ordner) { console.error('Aufruf: node druck/packen.mjs <Ordner mit B_Modelle und „F_Modelle zur Prüfung“>'); process.exit(1); }
const zip = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'druck-')), 'programme.zip');
let r;
for (const python of [process.env.PYTHON, 'python3', 'python'].filter(Boolean)) { r = spawnSync(python, [path.join(HIER, 'druck/packen.py'), path.resolve(ordner), zip], { stdio: 'inherit' }); if (!r.error) break; }
if (r.error || r.status) process.exit(1);
const daten = new Uint8Array(fs.readFileSync(zip)), ziel = path.join(HIER, 'druck/programme.bin');
fs.writeFileSync(ziel, await einpacken(daten));
if (Buffer.compare(Buffer.from(await auspacken(new Uint8Array(fs.readFileSync(ziel)))), Buffer.from(daten))) throw new Error('Gegenprobe fehlgeschlagen');
fs.writeFileSync(path.join(HIER, 'druck/programme.stand'), `${quellenStand()}\n`);
fs.rmSync(path.dirname(zip), { recursive: true });
console.log(`druck/programme.bin ${(fs.statSync(ziel).size / 1048576).toFixed(1)} MB. Jetzt bauen.`);
