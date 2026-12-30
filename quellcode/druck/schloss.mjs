// Verschlüsselung des Pakets mit den Modellprogrammen: AES-GCM, der Schlüssel entsteht aus dem Werkstatt-Code (PBKDF2). Läuft im Browser und in Node.
// Der Zugangscode der Demo taugt dafür nicht: Er ist kurz, und seine Prüfsumme steht in jeder Seite. Wer ihn ausprobiert, hat ihn in einer Sekunde.
// Der Werkstatt-Code ist lang und zufällig, von ihm steht nirgends eine Prüfsumme: Ob er stimmt, zeigt erst das Entschlüsseln.
// Aufbau der Datei: 16 Byte Salz, 12 Byte Startwert, dann die verschlüsselten Daten.
const RUNDEN = 310000;
/** Groß- und Kleinschreibung, Bindestriche und Leerzeichen zählen nicht. */
export const glatt = (code) => String(code).toLowerCase().replace(/[^a-z0-9]/g, '');
async function schluessel(code, salz) {
  const roh = await crypto.subtle.importKey('raw', new TextEncoder().encode(glatt(code)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: RUNDEN }, roh, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function verschluessle(daten, code) {
  const salz = crypto.getRandomValues(new Uint8Array(16)), start = crypto.getRandomValues(new Uint8Array(12));
  const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: start }, await schluessel(code, salz), daten)), aus = new Uint8Array(28 + d.length);
  aus.set(salz); aus.set(start, 16); aus.set(d, 28);
  return aus;
}
/** Wirft einen OperationError, wenn der Code nicht passt. */
export async function entschluessle(datei, code) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: datei.slice(16, 28) }, await schluessel(code, datei.slice(0, 16)), datei.slice(28)));
}
