// Prüft die gebaute Website im echten Browser. Aufruf im Ordner quellcode:
//   node pruefung/alles.mjs                       alles
//   node pruefung/alles.mjs seiten einkauf        nur einzelne Teile
//   node pruefung/alles.mjs --adresse=https://…/  eine Fassung im Netz oder auf einem anderen Server
//   node pruefung/alles.mjs --bilder=<ordner>     legt Bildschirmfotos ab
// Braucht einmalig: npm install --no-save playwright-core axe-core sharp   und ein installiertes Chrome oder Edge.
import { umgebung } from './browser.mjs';

const TEILE = ['seiten', 'funktion', 'vorschau', 'lesezeichen', 'wunsch', 'trikots', 'platten', 'auswahl', 'mondphasen', 'einkauf', 'druckauftrag', 'leuchtbild', 'fotolampe', 'stadtkarte', 'reliefkarte', 'figuren', 'druckdateien', 'zugang'];
const wahl = process.argv.slice(2).filter((a) => !a.startsWith('--')), arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=').slice(1).join('=');
const falsch = wahl.filter((t) => !TEILE.includes(t));
if (falsch.length) { console.error(`Unbekannt: ${falsch.join(', ')}. Es gibt: ${TEILE.join(', ')}`); process.exit(2); }
const u = await umgebung({ adresse: arg('adresse'), bilder: arg('bilder') });
let schlecht = 0;
for (const t of wahl.length ? wahl : TEILE) {
  const { default: pruefe } = await import(`./${t}.mjs`), t0 = Date.now(), z = u.zaehler(t);
  try { await pruefe({ ...u, ...z }); } catch (e) { z.ok(`bricht ab: ${e.message.split('\n')[0]}`, false); }
  const { gut, fehler } = z.stand(); schlecht += fehler;
  console.log(`${t}: ${gut} in Ordnung, ${fehler} Fehler (${Math.round((Date.now() - t0) / 1000)} s)`);
}
await u.ende();
console.log(schlecht ? `\n${schlecht} Fehler insgesamt` : '\nAlles in Ordnung');
process.exit(schlecht ? 1 : 0);
