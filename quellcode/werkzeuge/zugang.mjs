// Neuer Code für den Zugang zur Demo: node werkzeuge/zugang.mjs <code>
// Trägt nur die Prüfsumme in shop.json ein, der Code selbst gehört nicht ins Repo. Danach bauen: node bauen.mjs --generator=…
// Der Link heißt dann https://fbw159.github.io/demo-shop/?code=<code>. Alte Links und alle, die schon drin waren, brauchen den neuen Code.
import fs from 'node:fs';
import path from 'node:path';
import { HIER, pruefsumme } from '../vorlage.mjs';

const code = (process.argv[2] || '').trim();
if (code.length < 6) { console.error('Aufruf: node werkzeuge/zugang.mjs <code>, mindestens 6 Zeichen'); process.exit(1); }
const f = path.join(HIER, 'shop.json'), t = fs.readFileSync(f, 'utf8'), neu = t.replace(/("zugang":\s*")[^"]*(")/, (_, a, b) => a + pruefsumme(code) + b);
if (!/"zugang":/.test(t)) { console.error('In shop.json fehlt "demo": { "zugang": … }'); process.exit(1); }
fs.writeFileSync(f, neu);
console.log(neu === t ? 'Der Code gilt schon.' : 'Eingetragen. Jetzt neu bauen, damit er auf allen Seiten gilt.');
