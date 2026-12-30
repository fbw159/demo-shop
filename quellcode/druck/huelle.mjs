// Hülle um das Paket mit den Modellprogrammen, damit sie im öffentlichen Repository nicht offen lesbar herumliegen. Läuft im Browser und in Node.
// Geheim ist es damit nicht: Der Schlüssel steht hier. Als Schutz reicht der Zugangscode der Demo (Börje, 30.12.2026).
// Aufbau der Datei: 12 Byte Startwert, dann die Daten (AES-GCM).
const schluessel = async () => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('Druckprogramme der Demo')), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function einpacken(daten) {
  const start = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: start }, await schluessel(), daten)), aus = new Uint8Array(12 + d.length);
  aus.set(start); aus.set(d, 12);
  return aus;
}
export const auspacken = async (datei) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: datei.slice(0, 12) }, await schluessel(), datei.slice(12)));
