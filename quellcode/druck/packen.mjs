// Packt die Modellprogramme für die Druckdateien der Demo neu, nötig nach jeder Änderung an den Modellen, an druck.py oder ersatz/:
//   node druck/packen.mjs <Ordner mit B_Modelle und „F_Modelle zur Prüfung“> <Werkstatt-Code>
// Ohne Code denkt sich das Programm einen neuen aus und zeigt ihn an. Dann fragt jeder Browser einmal danach.
// Ergebnis: programme.bin, mit dem Code verschlüsselt. Der Code und die Programme selbst gehören nicht ins Repository, das ist öffentlich.
// Danach bauen (node bauen.mjs …) und prüfen: WERKSTATT_CODE=<Code> node pruefung/alles.mjs druckdateien
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomInt } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { HIER } from '../vorlage.mjs';
import { verschluessle, entschluessle, glatt } from './schloss.mjs';
import { quellenStand } from './bauen.mjs';

const ZEICHEN = 'abcdefghjkmnpqrstuvwxyz23456789', [ordner, gegeben] = process.argv.slice(2);      // ohne i, l, o, 0 und 1: beim Abtippen leicht zu verwechseln
if (!ordner) { console.error('Aufruf: node druck/packen.mjs <Ordner mit B_Modelle und „F_Modelle zur Prüfung“> <Werkstatt-Code>'); process.exit(1); }
const code = gegeben || Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => ZEICHEN[randomInt(ZEICHEN.length)]).join('')).join('-');
if (glatt(code).length < 12) { console.error('Der Werkstatt-Code braucht mindestens 12 Buchstaben und Ziffern: Ein kurzer ist schnell ausprobiert, und das Paket liegt öffentlich im Repository.'); process.exit(1); }
const zip = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'druck-')), 'programme.zip');
let r;
for (const python of [process.env.PYTHON, 'python3', 'python'].filter(Boolean)) { r = spawnSync(python, [path.join(HIER, 'druck/packen.py'), path.resolve(ordner), zip], { stdio: 'inherit' }); if (!r.error) break; }
if (r.error || r.status) process.exit(1);
const daten = new Uint8Array(fs.readFileSync(zip)), ziel = path.join(HIER, 'druck/programme.bin');
fs.writeFileSync(ziel, await verschluessle(daten, code));
if (Buffer.compare(Buffer.from(await entschluessle(new Uint8Array(fs.readFileSync(ziel)), code)), Buffer.from(daten))) throw new Error('Gegenprobe fehlgeschlagen');
fs.writeFileSync(path.join(HIER, 'druck/programme.stand'), `${quellenStand()}\n`);
fs.rmSync(path.dirname(zip), { recursive: true });
console.log(`druck/programme.bin ${(fs.statSync(ziel).size / 1048576).toFixed(1)} MB. Jetzt bauen.${gegeben ? '' : `\nNeuer Werkstatt-Code: ${code}\nNicht ins Repository schreiben. Link für neue Geräte: …/demo-shop/?code=<Zugangscode>#werkstatt=${code}`}`);
