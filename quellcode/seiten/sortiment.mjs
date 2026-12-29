import { ware, IKON, SELBST, SHOP, esc, euro, bild } from '../vorlage.mjs';
import { PRODUKTE, GRUPPEN, GESTALTEN } from '../daten/produkte.mjs';

export default () => {
  const selbst = [...SELBST, 'LD'].map((k) => { const g = GESTALTEN[k]; return { ...g, gruppen: ['selbst'], seite: `${g.slug}.html`, titel: { SK: 'Ihre eigene 3D-Stadtkarte', TO: 'Ihre eigene 3D-Reliefkarte', LI: 'Ein Leuchtbild aus Ihrem Foto', 'LI-L': 'Eine runde Lampe aus Ihrem Foto', LD: '3D-Druck nach Ihrer Datei' }[k], kurz: { SK: 'Wählen Sie einen Ort und gestalten Sie Ihre persönliche Karte – farbig oder ganz in Weiß.', TO: 'Gebirge, Insel oder Ihre Wanderung: ein Gebiet Ihrer Wahl als Relief zum Anfassen.', 'LI-L': 'Mit LED-Teelichtern darin leuchtet Ihr Lieblingsfoto rundherum.', LI: 'Aus Ihrem Lieblingsfoto wird ein individuelles Relief, das mit LED-Licht zum Leben erwacht.', LD: 'Sie haben bereits ein Modell? Wir fertigen es für Sie aus STL, 3MF, OBJ oder STEP.' }[k], suche: { SK: 'karte stadtkarte stadtplan stadt ort haus 3d relief bunt weiß weiss schlicht einfarbig schwarz-weiß herz pin geschenk umzug einzug hochzeit landkarte heimat wohnort geburtsort rostock', TO: 'karte reliefkarte relief 3d berge gebirge alpen insel küste meer tal see gipfel wandern wanderung radtour tour strecke gpx komoot höhen topografie landkarte urlaub geschenk', LI: 'lithophanie leuchtbild foto bild lampe leuchte licht led teelicht geschenk fotogeschenk andenken', 'LI-L': 'lithophanie lampe fotolampe rund zylinder foto bild leuchte nachtlicht licht led teelicht geschenk fotogeschenk andenken', LD: 'lohndruck 3d-druck 3d-modell datei stl ersatzteil prototyp prototypen auftrag druckservice drucken lassen' }[k], groessen: g.groessen || [[]] }; });
  // Reihenfolge „Empfohlen“: quer durchs Sortiment, damit auf der ersten Seite von allem etwas steht
  const folge = ['M01', 'SK', 'U18', 'M13', 'R03', 'TO', 'U16', 'U20', 'M06', 'LI', 'M08', 'U04', 'M17', 'LI-L', 'U03', 'U01', 'M24', 'M21', 'U09', 'M12', 'U17', 'M15', 'U12', 'U19', 'U02', 'M11', 'U11', 'M18', 'U05', 'M16', 'U08', 'M10', 'U15', 'M14', 'U14', 'U10', 'U13', 'U07', 'U06', 'LD'];
  const alle = [...PRODUKTE, ...selbst];
  const sortiert = folge.map((id) => alle.find((p) => p.id === id)).filter(Boolean).concat(alle.filter((p) => !folge.includes(p.id)));
  const zahl = (g) => alle.filter((p) => p.gruppen.includes(g)).length;
  return {
    pfad: 'sortiment.html', titel: 'Sortiment', js: ['sortiment'],
    text: `Alle ${alle.length} Artikel: Untersetzer, Leuchttürme, Schilder mit Ihrem Namen, Ordnung für Schreibtisch und Zuhause, ${SHOP.zeige.reliefkarte ? 'Karten' : 'Stadtkarten'} und Leuchtbilder.`,
    inhalt: (w) => `<div class="huelle">
<div class="seitenkopf sortiment-kopf"><h1>Unser Sortiment</h1><p class="vorspann" id="gruppentext" data-alle="Eigene Ideen, maritime Motive und praktische Dinge für Zuhause. Alle unsere Produkte werden von uns entworfen und in Rostock im 3D-Druck gefertigt.">Eigene Ideen, maritime Motive und praktische Dinge für Zuhause. Alle unsere Produkte werden von uns entworfen und in Rostock im 3D-Druck gefertigt.</p></div>
</div>
<div class="filter"><div class="huelle"><div class="filter-reihe" role="group" aria-label="Sortiment eingrenzen">
<button type="button" data-gruppe="" aria-pressed="true">Alles <small>${alle.length}</small></button>
${GRUPPEN.map((g) => `<button type="button" data-gruppe="${g.id}" data-text="${esc(g.text)}" aria-pressed="false">${g.name} <small>${zahl(g.id)}</small></button>`).join('\n')}
<button type="button" data-gruppe="selbst" data-text="Karten und Leuchtbilder nach Ihren Wünschen, dazu Drucke aus Ihrer eigenen Datei." aria-pressed="false">Selbst gestalten <small>${zahl('selbst')}</small></button>
</div>
<button type="button" class="schieb links" data-schieb="-1" tabindex="-1" aria-hidden="true" hidden>${IKON.zurueck}</button><button type="button" class="schieb rechts" data-schieb="1" tabindex="-1" aria-hidden="true" hidden>${IKON.vor}</button></div></div>
<div class="huelle">
<div class="werkzeuge"><label class="suche"><span class="unsichtbar">Wonach suchen Sie?</span>${IKON.suche}<input class="eingabe" id="suche" type="search" placeholder="Wonach suchen Sie?" autocomplete="off"></label>
<p class="leise preis-hinweis"><span role="status" id="treffer"></span>Alle Preise zuzüglich <a href="${w}versand-zahlung.html">Versandkosten</a>. Die Produktbilder sind am Computer erstellte Darstellungen und keine Fotografien.</p>
<label><span class="unsichtbar">Sortieren</span><select class="eingabe" id="sortieren"><option value="">Unsere Empfehlungen</option><option value="auf">Preis aufsteigend</option><option value="ab">Preis absteigend</option><option value="az">Name A–Z</option></select></label></div>
<ul class="waren" id="waren">${sortiert.map((p, i) => ware(w, p, { h: 'h2', eager: i < 4, ...(p.id === 'LD' ? { sizes: '(min-width: 700px) 52vw, 100vw' } : {}) })).join('\n')}</ul>
<div class="leer" id="leer" hidden><h2>Nichts gefunden?</h2><p>Zu diesem Suchbegriff haben wir aktuell kein passendes Produkt. Versuchen Sie es mit einem anderen Begriff oder <button type="button" class="textknopf" id="zuruecksetzen">schauen Sie sich unser gesamtes Sortiment an</button>.</p><p>Sie vermissen etwas Bestimmtes? <a href="${w}kontakt.html">Schreiben Sie uns gerne.</a></p></div>
</div>`,
  };
};
