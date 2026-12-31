// Sortiment. Titel, Maße, Material, „dabei / nicht dabei“ und Sicherheitshinweise stammen wörtlich bzw. sinngemäß aus
// A_Allgemein/Rechtliches/3_Produktsicherheit/02_Produktliste_und_Sicherheitshinweise.xlsx, Preise aus A_Allgemein/Preisliste.xlsx (Vorschlag).
// ton = Farbfeld hinter dem Bild (n Nebel, e Eis, s Sand, d Nacht), v = Versandklasse, cent = Preis,
// fehlt = was man zum Benutzen noch braucht; steht als „Nicht dabei“ auch im Warenkorb, an der Kasse und in der E-Mail.
// Unterscheidet es sich je Fassung, stehen fehlt und nichtDabei zusätzlich bei der Fassung in varianten (Kabelhalter).

import fs from 'node:fs';

const HITZE = 'PLA wird ab etwa 55 °C weich und ist brennbar. Nicht in die pralle Sonne, ins heiße Auto oder auf die Heizung stellen. Von offenem Feuer fernhalten.';
const KLEIN = 'Kein Spielzeug. Kleine Teile können abbrechen und verschluckt werden. Von Kindern unter 3 Jahren fernhalten.';
const INNEN = 'Nur für innen.';
const ESSEN = 'Nicht für Lebensmittel.';
const STANDARD = `${KLEIN} ${HITZE} ${INNEN} ${ESSEN}`;
// Untersetzer und ihre Halter sind aus PETG, alles andere ist aus PLA
const UNTERSETZER = 'Für kalte und heiße Getränke. Nicht für Töpfe, Pfannen, Kerzen und Teelichter: PETG wird ab etwa 70 °C weich und ist brennbar. Von offenem Feuer fernhalten. Nicht in die pralle Sonne, ins heiße Auto oder auf die Heizung legen. Nicht in die Spülmaschine. Kein Spielzeug. Lebensmittel nicht direkt darauflegen.';

export const HAKEN = {
  laterne: 'Ich bin damit einverstanden, dass in diese Laterne nur ein LED-Teelicht darf und keine echte Kerze. Echtes Feuer kann sie in Brand setzen.',
  lithophanie: 'Ich bin damit einverstanden, dass ich dieses Bild nur mit LED-Licht beleuchten darf und nicht mit einer echten Kerze, weder im Sockel noch dahinter. Echtes Feuer kann es in Brand setzen.',
  tuerschild: 'Ich bin damit einverstanden, dass dieses Schild nur für innen geeignet ist. In Sonne und Wetter verformt es sich und bleicht aus.',
  fotorechte: 'Ich habe die Rechte an diesem Foto. Abgebildete Personen sind einverstanden.',
};
export const HAKEN_KURZ = {
  laterne: 'nur LED-Teelichter, keine Kerze',
  lithophanie: 'nur LED-Licht, keine Kerze',
  tuerschild: 'nur für innen',
};

export const GRUPPEN = [
  { id: 'untersetzer', name: 'Untersetzer', titel: 'Untersetzer', text: '20 verschiedene Sets mit passenden Haltern. Für kalte und heiße Getränke und einen festen Platz auf dem Tisch.' },
  { id: 'kueste', name: 'Küste und Hafen', titel: 'Küste und Hafen', text: 'Leuchttürme, Kompassrosen und maritime Kleinigkeiten mit einem Hauch Ostsee.' },
  { id: 'name', name: 'Mit Ihrem Namen', titel: 'Mit Ihrem Namen', text: 'Persönliche Schilder, Dosen, Lesezeichen, Schalen und weitere Produkte mit Ihrem Wunschtext.' },
  { id: 'zuhause', name: 'Schreibtisch und Zuhause', titel: 'Schreibtisch und Zuhause', text: 'Praktische Helfer für mehr Ordnung. Für Kabel, Stifte, Batterien und alles, was sonst gerne herumliegt.' },
  { id: 'fach', name: 'Für Fachleute', titel: 'Für Fachleute', text: 'Besondere Motive aus Labor, Werkstatt und Hörsaal. Für Menschen, die mit den dargestellten Dingen etwas anfangen können.' },
];

// Motive, die es im selbst zusammengestellten Set (U20) gibt; die fertigen Sets dazu verweisen darauf
const WAHL = JSON.parse(fs.readFileSync(new URL('./auslage.json', import.meta.url), 'utf8')).auswahl, MISCHBAR = WAHL.sets.map((x) => Number.parseInt(x.nr, 10));
const HEISS = 'Aus PETG: Auch eine heiße Tasse darf darauf stehen';
const U = (n, d) => ({
  id: `U${String(n).padStart(2, '0')}`, gruppen: ['untersetzer', ...(d.gruppen || [])], art: 'katalog', cent: d.cent ?? 1990, v: 'S',
  slug: d.slug, titel: d.titel, untertitel: d.untertitel, kurz: `${d.anzahl} Stück mit Halter`, text: d.text, motive: d.motive, auch: d.auch || (MISCHBAR.includes(n) ? ['U20', 'Einzelne Motive mischen'] : undefined),
  masse: d.masse, material: d.material, dabei: `${d.anzahl} Untersetzer, Halter`, nichtDabei: 'Gläser',
  sicherheit: UNTERSETZER, suche: `untersetzer glasuntersetzer tassenuntersetzer kaffee tee petg ${d.suche || ''}`,
  punkte: [d.halter, HEISS, '4 mm dick, die Motive liegen bündig in der Oberfläche'],
  bilder: [
    { datei: `u${String(n).padStart(2, '0')}_1`, ton: d.ton[0], alt: d.alt[0] },
    { datei: `u${String(n).padStart(2, '0')}_2`, ton: d.ton[1], alt: d.alt[1] },
  ],
});

// Farben der Schraubdose mit eigenem Deckel, unter den Namen, die im Programm „Schraubdose erstellen“ stehen. Dose und Deckel tragen das Gewinde: nur PLA Basic.
const F = { Nachtblau: '#0A2989', Kobaltblau: '#0056B8', Türkis: '#00B1B7', Bambusgrün: '#00AE42', 'Sonnenblumen-Gelb': '#FEC600', Rot: '#C12E1F', Magenta: '#EC008C', Jadeweiß: '#F7F8F5', Weiß: '#FFFFFF', Schwarz: '#1E1F21' };
const farben = (...namen) => namen.map((n) => [n, n, F[n]]);
// Farben der Untersetzer und ihrer Halter: alle acht aus PETG Basic, die wir immer da haben (lib/palette.py). Ist eine nicht da, hier herausnehmen; sie fehlt dann überall in der Auswahl.
const PETG = { Weiß: '#FFFFFF', Grau: '#7F7E83', Schwarz: '#1E1F21', Rot: '#D6001C', Gelb: '#FFB81C', Grün: '#009639', Hellblau: '#0086D6', Dunkelblau: '#001489' };
const petg = (...ohne) => Object.entries(PETG).filter(([n]) => !ohne.includes(n)).map(([n, f]) => [n, n, f]);
const DOSE = farben('Kobaltblau', 'Nachtblau', 'Türkis', 'Bambusgrün', 'Sonnenblumen-Gelb', 'Rot', 'Magenta', 'Jadeweiß');
const MIT_TEXT = [['motiv', 'text'], ['variante', 'M24M', 'M24G']];          // auf den kleinen Deckel passt nur Motiv oder Text
const MOTIVE = ['Anker', 'Segelboot', 'Steuerrad', 'Herz', 'Sonne überm Meer', 'Wellen', 'Kompassrose'];

// Set 17: dieselben Disketten wie Set 08, den Text auf den Etiketten bestimmt die Kundin oder der Kunde. Leer oder zum Beschriften von Hand bieten wir sie nicht an (Börje, 30.12.2026).
const DISKETTEN = U(17, { slug: 'untersetzer-disketten-eigener-text', gruppen: ['name'], auch: ['U08', 'Mit fertigen Texten'], titel: 'Untersetzer „Disketten“ mit Ihrem Text', anzahl: 6, cent: 2490, ton: ['s', 'n'], masse: '6 Stück, Diskette 90 × 94 mm, 4 mm dick', material: 'PETG in Schwarz, Weiß und Grau', text: ['Was auf den Etiketten steht, bestimmen Sie: Auf jede der sechs Disketten drucken wir zwei Zeilen, oben eine große, darunter eine kleinere. Zum Beispiel die Namen der Skatrunde, sechs Urlaube oder wem welches Glas gehört.', 'Sortiert wird in der grauen Kiste.'], halter: 'Graue Kiste auf schwarzem Fuß', alt: ['Graue Kiste mit Disketten-Untersetzern, davor zwei mit den Aufschriften Jörn und Geburtstag', 'Sechs Disketten-Untersetzer mit eigenem Text, zum Beispiel Skatrunde, jeden Do'], suche: 'diskette floppy retro computer 90er nerd eigener text wunschtext name beschriftung personalisiert geschenk geburtstag büro' });

// Set 18: Trikots, bei denen Muster, Farben, Nummern und Namen zur Bestellung gehören. Die Seite rechnet wie trikots.py (js/trikots.js, daten/trikots.json).
const TRIKOTFARBEN = petg();
const TRIKOTS = U(18, { slug: 'untersetzer-trikots-eigene-namen', gruppen: ['name'], titel: 'Untersetzer „Trikots“ mit Ihren Namen', anzahl: 6, ton: ['s', 'n'], masse: '4 Stück, Trikot 115 × 93 mm, 4 mm dick; Kabine 112 × 42 × 129 mm', material: 'PETG in Weiß, dazu bis zu drei Farben Ihrer Wahl', text: ['Jeder bekommt ein eigenes Trikot mit Nummer und Namen, da weiß man auch nach der Halbzeit noch, wem welches Glas gehört. Muster und Farben suchen Sie aus: alle im selben Trikot oder jeder in seinem.', 'Nach dem Spiel geht es zurück in die Kabine: Die Trikots hängen an zwei Haken über der Bank, darüber steht auf dem Schild Ihr Text.', 'Vereinsnamen, Wappen und die Namen bekannter Spieler drucken wir nicht.'], halter: 'Halter „Kabine“ mit Bank, zwei Haken und Ihrem Schild', alt: ['Kleine Umkleidekabine mit dem Schild Kreisliga, darin hängen grün-weiß gestreifte Trikots mit Nummer und Namen, zwei liegen davor', 'Sechs Untersetzer in Form von Trikots, jedes mit anderem Muster, eigener Nummer und eigenem Namen'], suche: 'trikot trikots fußball fussball mannschaft team kicker rückennummer nummer sport handball eishockey hockey stammtisch kabine kreisliga eigener name personalisiert farben selbst gestalten geschenk geburtstag trainer' });

// Set 04 mit eigenen Titeln: Etiketten und Kiste nach Wunsch. Die Seite rechnet wie platten.py (js/platten.js, daten/auslage.json).
// Je zwei Platten teilen sich eine Farbe, so bleiben es mit Schwarz höchstens vier. Ein dunkelblaues Etikett wäre auf der schwarzen Platte kaum zu sehen.
const ETIKETTEN = petg('Schwarz', 'Dunkelblau');
const KISTEN = petg('Weiß');
const PLATTEN = U(19, { slug: 'untersetzer-schallplatten-eigene-titel', gruppen: ['name'], auch: ['U04', 'Mit fertigen Titeln'], titel: 'Untersetzer „Schallplatten“ mit Ihren Titeln', anzahl: 6, cent: 2490, ton: ['s', 'n'], masse: '6 Stück, rund Ø 96 mm, 4 mm dick', material: 'PETG in Schwarz; Etiketten und Kiste in Ihren Farben', text: ['Sechs Platten mit Titeln, die Sie sich ausdenken: oben eine Zeile, unten eine. Zum Beispiel ein Hit für jeden in der Runde, die besten Abende des Jahres oder das Datum der Hochzeit.', 'Neben dem Loch stehen wie auf einer echten Platte die Seite und die Drehzahl. Einsortiert wird in eine Kiste mit Ihrer Aufschrift.', 'Namen von Bands, Alben und Plattenfirmen drucken wir nicht.'], halter: 'Plattenkiste mit Ihrer Aufschrift auf schwarzem Fuß', alt: ['Rote Plattenkiste mit der Aufschrift Unsere Hits, darin und davor Platten mit den Titeln Küchen-Party, Opa wird 70 und Jule und Tom', 'Sechs Schallplatten-Untersetzer mit eigenen Titeln auf roten, weißen und hellblauen Etiketten'], suche: 'schallplatte vinyl musik retro eigener text wunschtext name titel personalisiert geschenk geburtstag hochzeit dj party' });

// Set 03 in zwei Farben: Dunkelblau (B_Modelle, 03_Mondphasen) und Schwarz (mondphasen_schwarz.py). Fehlt eine, hier aus der Liste nehmen.
const MONDPHASEN = U(3, { slug: 'untersetzer-mondphasen', titel: 'Untersetzer „Mondphasen“', anzahl: 8, cent: 2290, ton: ['n', 's'], masse: '8 Stück, rund Ø 96 mm, 4 mm dick', material: 'PETG in Weiß und Grau, dazu Dunkelblau oder Schwarz', motive: ['Neumond', 'Zunehmende Sichel', 'Erstes Viertel', 'Zunehmender Mond', 'Vollmond', 'Abnehmender Mond', 'Letztes Viertel', 'Abnehmende Sichel'], text: ['Von Neumond bis zur abnehmenden Sichel: acht Untersetzer, ein ganzer Umlauf.', 'Die Mare sind in Grau eingelegt, rundherum stehen Sterne. Den Himmel gibt es in Dunkelblau oder ganz klassisch in Schwarz.'], halter: 'Schale in der Farbe des Himmels', alt: ['Dunkelblaue Schale mit Mondphasen-Untersetzern', 'Acht runde Untersetzer mit den Phasen des Mondes'], suche: 'mond mondphasen vollmond sterne astronomie nacht blau schwarz weiß schwarz-weiß' });

// Selbst zusammengestelltes Set: Motive aus den fertigen Sets, rund und quadratisch gemischt (js/auswahl.js). Welche es gibt, steht in daten/auslage.json.
const AUSWAHL = U(20, { slug: 'untersetzer-eigene-auswahl', titel: 'Untersetzer „Ihre Auswahl“', anzahl: 4, cent: 1690, ton: ['e', 's'], masse: '4 Stück, rund Ø 94 bis 96 mm oder quadratisch 94 mm, 4 mm dick', material: 'PETG, Farben je nach Motiv', text: ['Anker neben Vollmond, Herz neben Gamepad: Stellen Sie sich Ihr Set selbst zusammen, runde und quadratische Motive gemischt. Jedes geht auch mehrmals.', 'Der Stapel liegt in einer Schale in der Farbe, die Sie aussuchen. Auf Wunsch steht vorn etwas drauf, zum Beispiel der Name der WG.'], halter: 'Offene Schale in acht Farben, auf Wunsch mit Ihrer Aufschrift', alt: ['Schwarze Schale mit gemischten Untersetzern, davor ein Anker und ein Gamepad', 'Sechs Untersetzer aus sechs verschiedenen Sets'], suche: 'mischen gemischt selbst zusammenstellen eigenes set auswahl motive aussuchen konfigurator kombinieren wg geschenk' });

export const PRODUKTE = [
  // ------------------------------------------------------------------ Küste und Hafen
  {
    id: 'M01', slug: 'leuchtturm-hafenlicht', titel: 'Leuchtturm „Hafenlicht“', untertitel: 'mit Laterne für LED-Teelicht', kurz: 'Mit Laterne für ein LED-Teelicht', gruppen: ['kueste'], art: 'katalog', cent: 1990, v: 'M',
    text: ['Rot-weiß geringelt, darüber eine schwarze Galerie mit 24 kleinen Bögen. In die Laterne passt ein gewöhnliches LED-Teelicht: Dach und Lichtzylinder abnehmen, Licht hineinstellen, beides wieder aufsetzen.', 'Ein Zylinder aus durchscheinendem Weiß verteilt das Licht rundum. Den Turm haben wir frei entworfen, er ist kein Nachbau eines echten Bauwerks.'],
    punkte: ['Dach zum Abnehmen', 'Der Turm wächst in 865 Schichten zu je 0,2 mm', 'Im Boden der Laterne steht „NUR LED“'],
    masse: 'Ø 74 × 198 mm', material: 'PLA Matte in Rot, Weiß und Schwarz, PLA Basic in Jadeweiß', dabei: 'Turm, Dach, Lichtzylinder', nichtDabei: 'LED-Teelicht (bis Ø 39 mm, mit Flamme bis etwa 48 mm hoch), Batterien', fehlt: 'LED-Teelicht (bis Ø 39 mm)',
    sicherheit: `Brandgefahr! Nur LED-Teelichter einsetzen, niemals eine echte Kerze. Nur LED-Teelichter mit verschraubtem Batteriefach verwenden: Verschluckte Knopfzellen sind für Kinder lebensgefährlich. ${KLEIN} ${HITZE} ${INNEN}`,
    haken: ['laterne'], suche: 'leuchtturm hafenlicht laterne teelicht deko maritim ostsee licht lampe leuchte nachtlicht windlicht geschenk andenken souvenir',
    bilder: [{ datei: 'm01_1', ton: 'e', alt: 'Rot-weiß geringelter Leuchtturm mit schwarzer Galerie und rotem Dach', skala: 198 }, { datei: 'm01_2', ton: 'd', alt: 'Der Leuchtturm im Dunkeln mit leuchtender Laterne' }, { datei: 'm01_3', ton: 'n', alt: 'Dach und Lichtzylinder neben dem Turm, in der Laterne steht ein LED-Teelicht' }, { datei: 'm01_4', ton: 's', alt: 'Der Leuchtturm neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  {
    id: 'R03', slug: 'leuchtturm-warnemuende', titel: 'Leuchtturm Warnemünde', untertitel: 'Modell im Maßstab ca. 1:160', kurz: 'Modell ca. 1:160, 19 cm hoch', gruppen: ['kueste'], art: 'katalog', cent: 1990, v: 'M',
    text: ['Nach vielen Fotos und einem Schnitt von 1898 gezeichnet: Sockel mit Gedenktafel, Schaft mit 13 grünen Bändern, zwei Galerien und eine Kuppel im Grün der Patina.', 'Fenster, Türen und die Scheiben der Laterne sind echte Öffnungen und wirken dunkel. Im Maßstab passt der Turm zu Modellbahnen der Spur N.'],
    punkte: ['Fünf Farben, die nur an Schichtgrenzen wechseln', 'Beide Geländer sind aufgesetzt und festgeklebt', 'Vorbild: der Turm von 1898 an der Seepromenade', 'Für den Druck vereinfacht: ohne Wetterfahne, die Gedenktafel ohne Inschrift'],
    masse: '191,6 mm hoch, Standplatte Ø 48 mm', material: 'PLA Matte in Weiß, Dunkelgrün, Terrakotta, Grün und Schwarz', dabei: 'Turm mit zwei festgeklebten Geländerringen', nichtDabei: '',
    sicherheit: `Modell für Sammler ab 14 Jahren, kein Spielzeug. Dünne Geländer und Spitzen können stechen, abbrechen und verschluckt werden. Von kleinen Kindern fernhalten. ${HITZE} ${INNEN}`,
    suche: 'leuchtturm warnemünde rostock modell modellbahn modelleisenbahn spur n ostsee geschenk andenken souvenir sammler',
    bilder: [{ datei: 'r03_1', ton: 's', alt: 'Modell des Leuchtturms Warnemünde mit grünen Bändern und grüner Kuppel', skala: 191.6 }, { datei: 'r03_2', ton: 'n', alt: 'Laterne, Kuppel und Galerien aus der Nähe' }, { datei: 'r03_3', ton: 'e', alt: 'Der Leuchtturm neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  {
    id: 'M06', slug: 'handyhalter-liegestuhl', titel: 'Handyhalter „Liegestuhl“', kurz: 'Hochkant oder quer', gruppen: ['kueste', 'zuhause'], art: 'katalog', cent: 1490, v: 'M',
    text: ['Das Handy macht Pause, hochkant oder quer. Es liegt auf dem gestreiften Tuch und steht unten auf einer Leiste.', 'Rahmen und Tuch halten mit vier gedruckten Dübeln zusammen, ohne Kleber. Der Liegestuhl kommt fertig zusammengesteckt.'],
    punkte: ['Für Geräte bis 12 mm Dicke, mit Hülle', 'Laden: quer bleibt der Anschluss frei, hochkant geht es nur mit seitlichem Stecker', 'Fertig zusammengesteckt', 'Auflage 62 Grad geneigt'],
    masse: '119 × 97 × 126 mm (Tiefe × Breite × Höhe)', material: 'PLA Matte in Marineblau, Weiß und Dunkelbraun', dabei: 'Tuch, zwei Rahmen, vier Dübel, fertig zusammengesteckt', nichtDabei: 'Handy, Ladekabel',
    sicherheit: `Für Geräte bis 12 mm Dicke. Nicht im Auto verwenden. ${STANDARD}`, ersatz: 'Dübel', suche: 'handyhalter liegestuhl strand handy ständer smartphone handyhalterung handyständer halterung strandstuhl',
    bilder: [{ datei: 'm06_3', ton: 's', alt: 'Liegestuhl in Blau und Weiß, darauf ein Handy im Querformat' }, { datei: 'm06_2', ton: 'n', alt: 'Der leere Liegestuhl mit gestreiftem Tuch und dunkelbraunem Rahmen' }, { datei: 'm06_1', ton: 'e', alt: 'Liegestuhl mit einem Handy im Hochformat' }],
  },
  {
    id: 'M08', slug: 'schraubdose-kompassrose', titel: 'Schraubdose mit Kompassrose', kurz: 'Drei Größen, passen ineinander', auch: ['M24', 'Mit anderem Motiv, eigenem Text und Farben nach Wahl'], gruppen: ['kueste', 'zuhause'], art: 'katalog', cent: 990, v: 'W',
    varianten: { name: 'Größe', liste: [
      { id: 'M08K', name: 'Klein', sub: 'Ø 58 mm, 73 ml', cent: 990, v: 'W', masse: 'Ø 58 × 41,5 mm, 73 ml', bild: 'm08_k' },
      { id: 'M08M', name: 'Mittel', sub: 'Ø 78 mm, 208 ml', cent: 1290, v: 'M', masse: 'Ø 78 × 57,5 mm, 208 ml', bild: 'm08_m' },
      { id: 'M08G', name: 'Groß', sub: 'Ø 98 mm, 448 ml', cent: 1490, v: 'M', masse: 'Ø 98 × 73,5 mm, 448 ml', bild: 'm08_g' },
      { id: 'M08S', name: '3er-Satz', sub: 'alle drei Größen', cent: 2990, v: 'M', masse: 'Ø 58 × 41,5 mm, Ø 78 × 57,5 mm und Ø 98 × 73,5 mm', bild: 'm08_1', dabei: 'drei Dosen mit Deckel' },
    ] },
    text: ['Nach gut einer halben Umdrehung ist sie offen. Hinein passt, was sonst in der Schublade klappert: Schlüssel, Kabel, Nähzeug, Angelzubehör.', 'Auf dem Deckel liegt eine Kompassrose mit rotem Nordzeiger. Die drei Größen passen ineinander, die kleine in die mittlere, die mittlere in die große.'],
    punkte: ['Öffnung 44, 64 oder 84 mm weit', 'Schraubgewinde mit zwei bis vier Gängen', 'Geriffelter Rand, liegt gut in der Hand'],
    masse: 'Ø 58 × 41,5 mm, 73 ml', material: 'PLA Basic in Kobaltblau und Rot, PLA Matte in Weiß', dabei: 'Dose, Deckel', nichtDabei: '',
    sicherheit: `Nicht luft- oder wasserdicht und nicht kindersicher. Keine Medikamente darin aufbewahren. ${STANDARD}`, ersatz: 'Deckel', suche: 'dose schraubdose kompass windrose aufbewahrung box maritim behälter schachtel',
    bilder: [{ datei: 'm08_1', ton: 's', alt: 'Drei blaue Schraubdosen mit Kompassrose auf dem Deckel' }, { datei: 'm08_2', ton: 'n', alt: 'Zwei offene Dosen, die Deckel lehnen davor' }, { datei: 'm08_k', ton: 'e', alt: 'Kleine Dose neben einer Karte im Scheckkartenformat', vergleich: true }, { datei: 'm08_m', ton: 'e', alt: 'Mittlere Dose neben einer Karte im Scheckkartenformat', vergleich: true }, { datei: 'm08_g', ton: 'e', alt: 'Große Dose neben einer Karte im Scheckkartenformat', vergleich: true }],
  },

  // ------------------------------------------------------------------ Mit Ihrem Namen
  {
    id: 'M24', slug: 'schraubdose-eigener-deckel', titel: 'Schraubdose mit Ihrem Deckel', kurz: 'Motiv, Text und Farben nach Wahl', auch: ['M08', 'Fertig gestaltet, auch im 3er-Satz'], gruppen: ['name', 'kueste', 'zuhause'], art: 'wahlweise', cent: 1290, v: 'W',
    varianten: { name: 'Größe', liste: [
      { id: 'M24K', name: 'Klein', sub: 'Ø 58 mm, 73 ml', cent: 1290, v: 'W', masse: 'Ø 58 × 41,5 mm, 73 ml', bild: 'm24_k' },
      { id: 'M24M', name: 'Mittel', sub: 'Ø 78 mm, 208 ml', cent: 1590, v: 'M', masse: 'Ø 78 × 57,5 mm, 208 ml', bild: 'm24_m' },
      { id: 'M24G', name: 'Groß', sub: 'Ø 98 mm, 448 ml', cent: 1790, v: 'M', masse: 'Ø 98 × 73,5 mm, 448 ml', bild: 'm24_g' },
    ] },
    text: ['Sie wählen Größe, Motiv und Farben, wir drucken den Deckel dazu. Auf der mittleren und großen Dose steht rings um das Motiv auf Wunsch ein Name, ein Datum oder ein kurzer Satz.', 'Oder nur Text: eine oder zwei Zeilen mitten auf dem Deckel, die obere auch in Schreibschrift. Motiv und Text liegen bündig in der Oberfläche.', 'Dose und Gewinde sind dieselben wie bei der Schraubdose mit Kompassrose: Nach gut einer halben Umdrehung ist sie offen.'],
    punkte: ['Sieben Motive oder nur Text', 'Öffnung 44, 64 oder 84 mm weit', 'Die drei Größen passen ineinander'],
    masse: 'Ø 58 × 41,5 mm, 73 ml', material: 'PLA Basic, Motiv und Text in PLA Basic oder PLA Matte, Farben nach Ihrer Wahl', dabei: 'Dose, Deckel', nichtDabei: '',
    sicherheit: `Nicht luft- oder wasserdicht und nicht kindersicher. Keine Medikamente darin aufbewahren. ${STANDARD}`, ersatz: 'Deckel', suche: 'dose schraubdose deckel selbst gestalten eigener text wunschtext name datum hochzeit geburtstag taufe geschenk anker segelboot steuerrad herz sonne meer wellen kompass windrose aufbewahrung box behälter schachtel personalisiert',
    vorschau: 'schraubdose', wunsch: true, programm: true, haftet: true, felderTitel: 'Ihre Dose', felder: [
      { id: 'motiv', name: 'Motiv', wahl: [...MOTIVE.map((m) => [m, m]), ['text', 'Nur Text']] },
      { id: 'oben', name: 'Text oben', max: 30, muster: 'Lotta & Ben', wenn: MIT_TEXT },
      { id: 'unten', name: 'Text unten', max: 30, muster: '14.02.2027', wenn: MIT_TEXT, hilfe: 'Alles wird in Großbuchstaben gesetzt, kurze Texte größer. Bitte prüfen Sie die Schreibweise in der Vorschau, wir drucken sie genau so.' },
      { id: 'schrift', name: 'Obere Zeile', wahl: [['block', 'Großbuchstaben'], ['schreib', 'Schreibschrift']], wenn: [['motiv', 'text']] },
      { id: 'dose', name: 'Dose', farbe: true, zu: 'Farben', kurz: 'Dose', wahl: DOSE },
      { id: 'deckel', name: 'Deckel', farbe: true, zu: 'Farben', kurz: 'Deckel', wahl: [['', 'wie die Dose'], ...DOSE] },
      { id: 'motivfarbe', name: 'Motiv und Text', farbe: true, zu: 'Farben', kurz: 'Motiv und Text', wahl: farben('Weiß', 'Schwarz', 'Nachtblau', 'Kobaltblau', 'Türkis', 'Bambusgrün', 'Sonnenblumen-Gelb', 'Rot', 'Magenta') },
      { id: 'akzent', name: 'Akzent', farbe: true, zu: 'Farben', kurz: 'Akzent', wahl: farben('Sonnenblumen-Gelb', 'Rot', 'Magenta', 'Türkis', 'Bambusgrün', 'Kobaltblau', 'Nachtblau', 'Schwarz', 'Weiß'), wenn: [['motiv', ...MOTIVE]] },
    ],
    bilder: [{ datei: 'm24_1', ton: 's', alt: 'Drei Schraubdosen: eine blaue mit Segelboot und Text, eine rote mit Herz, zwei Namen und Datum, eine kleine gelbe mit Anker' }, { datei: 'm24_2', ton: 'n', alt: 'Acht Deckel von oben: Kompassrose, Segelboot, Herz, Wellen, nur Text, Anker, Sonne überm Meer und Steuerrad' }, { datei: 'm24_3', ton: 'e', alt: 'Offene Dose in Türkis, davor ihr weißer Deckel mit der Aufschrift Omas Nähzeug, daneben eine kleine blaue Dose mit der Aufschrift Kabel' }, { datei: 'm24_k', ton: 'n', alt: 'Kleine Dose neben einer Karte im Scheckkartenformat', vergleich: true }, { datei: 'm24_m', ton: 'n', alt: 'Mittlere Dose neben einer Karte im Scheckkartenformat', vergleich: true }, { datei: 'm24_g', ton: 'n', alt: 'Große Dose neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  {
    id: 'M13', slug: 'tuerschild-bullauge', titel: 'Rundes Türschild „Bullauge“', kurz: 'Ihr Name im Bullauge, Ø 16 cm', gruppen: ['name', 'kueste'], art: 'persoenlich', cent: 1690, v: 'S',
    text: ['Ein Bullauge für die Wohnungstür: weißer Rand mit Bolzenköpfen, in der Mitte Ihr Name in Schreibschrift, darunter drei Wellen. Darüber ist Platz für eine kleine Zeile.', 'Lange Doppelnamen setzen wir in zwei Zeilen, damit sie groß bleiben. Statt des Namens geht auch eine Wohnungs- oder Zimmernummer.'],
    punkte: ['Schrift und Wellen liegen bündig im Blau', 'Mit zwei Schraublöchern oder mit geschlossenem Rand zum Kleben', 'Lochabstand 146 mm'],
    masse: 'Ø 160 × 5,4 mm', material: 'PLA Matte in Marineblau, Weiß und Eisblau', dabei: 'ein Teil', nichtDabei: 'Schrauben, Dübel, Klebepads', fehlt: 'Schrauben oder Klebepads',
    sicherheit: `Nur für innen: In Sonne und Wetter verformt es sich und bleicht aus. Mit zwei Senkkopfschrauben 4 mm oder, in der Fassung ohne Schraublöcher, mit starken Klebepads befestigen, beides liegt nicht bei. ${KLEIN} ${HITZE}`,
    haken: ['tuerschild'], suche: 'türschild namensschild familie wohnungstür bullauge wohnungsnummer zimmernummer schild klingelschild haustür',
    vorschau: 'tuerschild', felder: [
      { id: 'name', name: 'Name oder Wohnungsnummer', max: 26, muster: 'Petersen', pflicht: true, gross: 'nein' },
      { id: 'oben', name: 'Kleine Zeile darüber', max: 16, muster: 'Familie', pflicht: false, hilfe: 'wird in Großbuchstaben gesetzt, darf leer bleiben' },
      { id: 'loecher', name: 'Befestigung', wahl: [['mit', 'Mit Schraublöchern'], ['ohne', 'Ohne, zum Kleben']] },
    ],
    bilder: [{ datei: 'm13_1', ton: 's', alt: 'Rundes Türschild mit der Aufschrift Familie Petersen und drei Wellen an einer Wand' }, { datei: 'm13_2', ton: 'n', alt: 'Das Türschild liegend neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  {
    id: 'M12', slug: 'namensschild-tisch', titel: 'Namensschild für den Tisch', kurz: 'Name in Schreibschrift, mit Fuß', gruppen: ['name', 'zuhause'], art: 'persoenlich', cent: 1490, v: 'S',
    text: ['Der Name steht 1,6 mm erhaben in Schreibschrift, darunter eine Zeile für Funktion, Abteilung oder einen Gruß. Für Schreibtisch, Empfang oder Marktstand.', 'Das Schild steckt leicht nach hinten geneigt in seinem Fuß und lässt sich herausnehmen.'],
    punkte: ['Schrift fühlbar erhaben', 'Fuß dabei, 12 Grad geneigt', 'Zweite Zeile auf Wunsch'],
    masse: 'Schild 180 × 56 × 4,6 mm, Fuß 90 × 40 × 15 mm', material: 'PLA Matte in Marineblau und Weiß', dabei: 'Schild, Fuß', nichtDabei: '',
    sicherheit: STANDARD, suche: 'namensschild tischschild büro empfang schreibtisch name schreibtischschild',
    vorschau: 'namensschild', felder: [
      { id: 'name', name: 'Name', max: 24, muster: 'Lena Hansen', pflicht: true },
      { id: 'zeile', name: 'Zweite Zeile', max: 24, muster: 'Projektleitung', pflicht: false, hilfe: 'wird in Großbuchstaben gesetzt, darf leer bleiben' },
    ],
    bilder: [{ datei: 'm12_1', ton: 's', alt: 'Blaues Tischschild mit dem Namen Lena Hansen, darunter Projektleitung' }, { datei: 'm12_2', ton: 'n', alt: 'Das Tischschild neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  {
    id: 'M17', slug: 'herzschale-initialen', titel: 'Herzschale mit Initialen', kurz: 'Für Ringe und Schlüssel', gruppen: ['name'], art: 'persoenlich', cent: 1490, v: 'S',
    text: ['Eine flache Schale für Ringe, Schmuck oder den Schlüssel. Im Boden liegen Ihre Initialen oder ein kurzer Name in Schreibschrift, eingerahmt von einer roten Linie.', 'Ein Geschenk zu Hochzeit, Verlobung oder Muttertag. Kurze Texte wirken am besten.'],
    punkte: ['Schrift und Linie liegen bündig im Boden', '22 mm hoher Rand, leicht nach außen geneigt', 'Bis etwa zehn Zeichen'],
    masse: '138 × 125 × 22 mm', material: 'PLA Matte in Weiß, PLA Basic in Kobaltblau und Rot', dabei: 'ein Teil', nichtDabei: '',
    sicherheit: `Nicht für Bonbons, Nüsse oder andere Lebensmittel. Nicht als Schale für Kerzen oder Teelichter. ${KLEIN} ${HITZE} ${INNEN}`, suche: 'herz schale ringschale hochzeit verlobung schmuck geschenk initialen muttertag schmuckschale ablage',
    vorschau: 'herzschale', felder: [{ id: 'text', name: 'Initialen oder kurzer Name', max: 12, muster: 'A & M', pflicht: true }],
    bilder: [{ datei: 'm17_1', ton: 'e', alt: 'Weiße Herzschale mit blauen Initialen und roter Zierlinie' }, { datei: 'm17_2', ton: 's', alt: 'Die Herzschale mit Ringen und Schlüssel neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  {
    id: 'M18', slug: 'lesezeichen-set', titel: 'Lesezeichen mit Namen', untertitel: 'Set mit 5 Stück', kurz: '5 Stück, Namen auf Wunsch', gruppen: ['name', 'kueste'], art: 'wahlweise', cent: 1290, v: 'W',
    text: ['Anker, Segelboot, Kompass, Steuerrad und Welle: fünf Lesezeichen, 1 mm dünn. Die Zunge kommt hinter die Seite, das Motiv schaut oben aus dem Buch.', 'Auf jeder Zunge kann ein Name stehen, in einer von sechs Schriften. Leere Felder bleiben ohne Namen.'],
    punkte: ['Klemmt an der Seite', 'Sechs Schriften zur Wahl', 'Namen bis etwa neun Buchstaben in voller Größe', 'Mit Loch für ein Bändchen'],
    masse: 'je 32 × 118 × 1 mm', material: 'PLA Basic in Jadeweiß, Kobaltblau und Rot', dabei: 'fünf Lesezeichen', nichtDabei: 'Bändchen',
    sicherheit: `Dünne Kanten. ${KLEIN} ${HITZE}`, suche: 'lesezeichen buch name anker segelboot kompass steuerrad welle geschenk buchzeichen schriftart schreibschrift handschrift',
    vorschau: 'lesezeichen', felder: [
      { id: 'n0', name: 'Anker', max: 12, muster: '', pflicht: false }, { id: 'n1', name: 'Segelboot', max: 12, muster: '', pflicht: false }, { id: 'n2', name: 'Kompass', max: 12, muster: '', pflicht: false },
      { id: 'n3', name: 'Steuerrad', max: 12, muster: '', pflicht: false }, { id: 'n4', name: 'Welle', max: 12, muster: '', pflicht: false },
      { id: 'schrift', name: 'Schrift', schrift: true, mit: ['n0', 'n1', 'n2', 'n3', 'n4'], wahl: [['block', 'Blockschrift'], ['rund', 'Rund'], ['klassisch', 'Klassisch'], ['hand', 'Handschrift'], ['schreib', 'Schreibschrift'], ['comic', 'Comic']] },          // Maße dazu in js/vorschau.js, LESE
    ], ohne: ['Namen', 'keine'], felderTitel: 'Namen auf den Lesezeichen', felderHilfe: 'Alle Felder dürfen leer bleiben. Die Schrift gilt für alle fünf.',
    bilder: [{ datei: 'm18_1', ton: 'e', alt: 'Fünf weiße Lesezeichen mit Anker, Segelboot, Kompass, Steuerrad und Welle' }, { datei: 'm18_2', ton: 'n', alt: 'Ein Lesezeichen mit Steuerrad schaut oben aus einem roten Buch' }],
  },
  {
    id: 'M10', slug: 'wlan-aufsteller', titel: 'WLAN-Aufsteller mit QR-Code', kurz: 'Scannen statt abtippen', gruppen: ['name', 'zuhause'], art: 'persoenlich', cent: 1490, v: 'S',
    text: ['Gäste scannen den Code und sind im WLAN, ohne das Passwort abzutippen. Für Ferienwohnung, Café, Praxis oder den eigenen Flur.', 'Der Code ist kein Aufkleber, sondern mitgedruckt: Schwarz und Weiß liegen in derselben Schicht. Vor dem Druck lesen wir ihn zurück und vergleichen ihn mit Ihren Angaben.'],
    punkte: ['Schild steckt leicht geneigt im Fuß', 'Überschrift frei wählbar', 'Tipp: ein Gästenetz verwenden', 'Ändern Sie Netzname oder Passwort, funktioniert der Code nicht mehr'],
    masse: 'Schild 96 × 130 × 3 mm, Fuß 102 × 46 × 15 mm', material: 'PLA Matte in Weiß, Schwarz und Marineblau', dabei: 'Schild, Fuß', nichtDabei: '',
    sicherheit: `Das Passwort ist im Code lesbar. Wer den Aufsteller fotografiert, hat es. ${STANDARD}`, marke: 'QR Code ist eine eingetragene Marke der DENSO WAVE INCORPORATED.', suche: 'wlan wifi qr code aufsteller gäste ferienwohnung passwort schild internet router hotel aufstellschild',
    vorschau: 'wlan', felder: [
      { id: 'ssid', name: 'Name des WLANs', max: 32, muster: 'Strandkorb-Gast', pflicht: true, roh: true, hilfe: 'genau so, wie er im Handy angezeigt wird' },
      { id: 'passwort', name: 'Passwort', max: 63, muster: 'Moin-Ostsee-2027', pflicht: false, roh: true, zusatz: 'leer nur bei offenem Netz', leer: 'keins, offenes Netz', hilfe: 'genau wie im Router, Groß- und Kleinschreibung zählt' },
      { id: 'titel', name: 'Überschrift', max: 18, muster: 'WLAN', pflicht: false, hilfe: 'zum Beispiel GÄSTE-WLAN' },
    ],
    bilder: [{ datei: 'm10_1', ton: 'n', alt: 'Weißes Schild mit blauem Kopfbalken WLAN und QR-Code auf blauem Fuß' }, { datei: 'm10_2', ton: 'e', alt: 'Der Aufsteller neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  {
    id: 'M11', slug: 'schreibtisch-organizer', titel: 'Schreibtisch-Organizer mit Wellenmuster', kurz: 'Drei Fächer, Name auf Wunsch', gruppen: ['zuhause', 'name'], art: 'wahlweise', cent: 1490, v: 'M',
    text: ['Drei Fächer in einem Stück: hoch für Stifte, mittel für Scheren und Marker, flach für Büroklammern. Die Oberkante läuft als Welle von hoch nach niedrig.', 'Von unten nach oben wechselt die Farbe von Schwarz über Marineblau zu Weiß. Vorn kann ein Name stehen, vertieft eingeprägt, Schwarz in Schwarz.'],
    punkte: ['Fächer innen 52, 44 und 46 mm breit, je 60 mm tief', 'Aus einem Stück, nichts zum Zusammenbauen', 'Name vorn auf Wunsch'],
    masse: '150 × 64 × 92 mm', material: 'PLA Matte in Schwarz, Marineblau und Weiß', dabei: 'ein Teil', nichtDabei: 'Stifte und Zubehör',
    sicherheit: STANDARD, suche: 'organizer stiftehalter schreibtisch büro welle stifte ordnung stifthalter stiftebox stiftebecher köcher utensilo',
    vorschau: 'organizer', ohne: ['Name', 'keiner'], felder: [{ id: 'text', name: 'Name auf der Vorderseite', max: 14, muster: 'Lena', pflicht: false, hilfe: 'wird in Großbuchstaben gesetzt, darf leer bleiben' }],
    bilder: [{ datei: 'm11_1', ton: 's', alt: 'Organizer mit drei Fächern in Schwarz, Blau und Weiß, die Oberkante läuft als Welle' }, { datei: 'm11_2', ton: 'n', alt: 'Der Organizer gefüllt mit Stiften' }],
  },
  {
    id: 'M21', slug: 'spielkartenbox', titel: 'Spielkartenbox', untertitel: 'für Skatspiele', kurz: 'Für ein oder zwei Skatspiele', gruppen: ['zuhause', 'name'], art: 'wahlweise', cent: 1490, v: 'W',
    varianten: { name: 'Größe', liste: [
      { id: 'M21Z', name: 'Zwei Spiele', sub: '142 × 102,5 mm', cent: 1790, v: 'W', masse: '142 × 102,5 × 17 mm, je Fach bis 34 Karten, höchstens 64 × 92 mm', bild: 'm21_z', titel: 'Spielkartenbox für zwei Skatspiele' },
      { id: 'M21E', name: 'Ein Spiel', sub: '74 × 102,5 mm', cent: 1490, v: 'W', masse: '74 × 102,5 × 17 mm, bis 34 Karten, höchstens 64 × 92 mm', bild: 'm21_e', titel: 'Spielkartenbox für ein Skatspiel' },
    ] },
    text: ['Der Deckel läuft in einer Führung und rastet mit zwei Federzungen ein. Alles daran ist gedruckt, ohne Magnete und ohne Scharniere.', 'Auf dem Deckel stehen Kreuz, Pik, Herz und Karo, darunter „SKAT“ oder ein Text von Ihnen, auf Wunsch mit zweiter Zeile.'],
    punkte: ['Griffmulden zum Herausnehmen der Karten', 'Je Fach bis zu 34 Karten'],
    masse: '142 × 102,5 × 17 mm, je Fach bis 34 Karten, höchstens 64 × 92 mm', material: 'PLA Basic in Kobaltblau, Jadeweiß und Rot, PLA Matte in Schwarz', dabei: 'Box, Schiebedeckel', nichtDabei: 'Spielkarten', fehlt: 'Spielkarten',
    sicherheit: `Spielkarten liegen nicht bei. ${STANDARD}`, ersatz: 'Deckel', suche: 'spielkarten box skat karten kartenspiel schiebedeckel geschenk kartenbox kartenetui etui',
    vorschau: 'kartenbox', ohne: ['Aufschrift', 'SKAT'], felder: [
      { id: 'text', name: 'Text statt „SKAT“', max: 14, muster: '', pflicht: false, hilfe: 'leer lassen für „SKAT“' },
      { id: 'zeile', name: 'Zweite Zeile', max: 16, muster: '', pflicht: false },
    ],
    bilder: [{ datei: 'm21_1', ton: 'e', alt: 'Zwei Spielkartenboxen mit den vier Kartenfarben und der Aufschrift SKAT' }, { datei: 'm21_2', ton: 's', alt: 'Die große Box mit aufgeschobenem Deckel, innen liegen zwei Kartenspiele' }, { datei: 'm21_z', ton: 'n', alt: 'Die Box für zwei Spiele neben einer Karte im Scheckkartenformat', vergleich: true }, { datei: 'm21_e', ton: 'n', alt: 'Die Box für ein Spiel neben einer Karte im Scheckkartenformat', vergleich: true }],
  },

  // ------------------------------------------------------------------ Schreibtisch und Zuhause
  {
    id: 'M15', slug: 'kopfhoererhalter', titel: 'Kopfhörerhalter mit Tischklemme', kurz: 'Klemmt ohne Bohren und Kleben', gruppen: ['zuhause'], art: 'katalog', cent: 1290, v: 'S',
    text: ['Die Klemme greift um die Tischplatte, von unten drückt eine gedruckte Schraube einen drehbaren Teller dagegen. Der Kopfhörer hängt außen neben dem Tisch und liegt nicht mehr im Weg.', 'Drei Teile, alle gedruckt, ohne Bohren und ohne Kleber.'],
    punkte: ['Für Tischplatten von 15 bis 45 mm', 'Für Bügel bis 40 mm Breite'],
    masse: 'Klemme 104 × 88 × 32 mm', material: 'PLA Basic in Kobaltblau und Jadeweiß', dabei: 'Klemme, Schraube, Druckteller', nichtDabei: 'Kopfhörer',
    sicherheit: `Nicht an Glasplatten klemmen, das Glas kann springen. Nur für Kopfhörer, nicht für Taschen oder Jacken. Für Tischplatten von 15 bis 45 mm. Der Druckteller ist ein Kleinteil und kann verschluckt werden. Kein Spielzeug, von Kindern unter 3 Jahren fernhalten. ${HITZE} ${INNEN} ${ESSEN}`, ersatz: 'Druckteller', suche: 'kopfhörer halter headset tisch klemme schreibtisch gaming kopfhörerhalterung kopfhörerständer kopfhörerhaken headsethalter',
    bilder: [{ datei: 'm15_1', ton: 'n', alt: 'Blaue Klemme an einer Tischplatte, daran hängt ein Kopfhörer' }, { datei: 'm15_2', ton: 'e', alt: 'Klemme, Schraube und Druckteller zusammengesetzt' }],
  },
  {
    id: 'M14', slug: 'kabelhalter', titel: 'Kabelhalter', untertitel: 'Set mit 8 Stück', kurz: '8 Stück für ein bis fünf Kabel', gruppen: ['zuhause'], art: 'katalog', cent: 990, v: 'W',
    varianten: { name: 'Befestigung', liste: [
      { id: 'M14', name: 'Zum Kleben', sub: 'ohne Löcher', cent: 990, v: 'W', masse: '16,5 / 39,5 / 62,5 mm breit, 11,5 mm hoch, 14 mm tief', bild: 'm14_1', dabei: '4 Halter für ein Kabel, 2 für drei, 2 für fünf Kabel', nichtDabei: 'Klebeband, Kabel', fehlt: 'Klebeband' },
      { id: 'M14L', name: 'Zum Schrauben', sub: 'mit Löchern', cent: 990, v: 'W', masse: '16,5 / 39,5 / 62,5 mm breit, 11,5 mm hoch, 14 mm tief', bild: 'm14_3', dabei: '4 Halter für ein Kabel, 2 für drei, 2 für fünf Kabel, alle mit Schraublöchern', nichtDabei: '12 Senkkopfschrauben (3 bis 3,5 mm), Kabel', fehlt: '12 Senkkopfschrauben (3 bis 3,5 mm)' },
      { id: 'M14G', name: 'Gemischt', sub: '4 ohne, 4 mit Löchern', cent: 990, v: 'W', masse: '16,5 / 39,5 / 62,5 mm breit, 11,5 mm hoch, 14 mm tief', bild: 'm14_4', dabei: '4 Halter für ein Kabel, 2 für drei, 2 für fünf Kabel, davon jeweils die Hälfte mit Schraublöchern', nichtDabei: 'Klebeband, 6 Senkkopfschrauben (3 bis 3,5 mm), Kabel', fehlt: 'Klebeband, 6 Senkkopfschrauben (3 bis 3,5 mm)' },
    ] },
    text: ['An die Tischkante kleben oder schrauben, das Kabel von oben hineindrücken, und der Stecker rutscht nicht mehr hinter den Tisch.', 'Vier Halter für ein Kabel, zwei für drei und zwei für fünf Kabel. Im gemischten Set hat von jeder Größe die Hälfte Schraublöcher.'],
    punkte: ['Für Kabel von 3,5 bis 4,5 mm, zum Beispiel USB- und Ladekabel', 'Ebene Unterseite für doppelseitiges Klebeband', 'Mit Löchern: für Senkkopfschrauben mit 3 oder 3,5 mm, zum Beispiel 3,5 × 16 mm. Die Schraube sitzt unter dem Kabel', '11,5 mm hoch, 14 mm tief'],
    masse: '16,5 / 39,5 / 62,5 mm breit, 11,5 mm hoch, 14 mm tief', material: 'PLA Basic in Kobaltblau und Jadeweiß', dabei: '4 Halter für ein Kabel, 2 für drei, 2 für fünf Kabel', nichtDabei: 'Klebeband, Schrauben, Kabel', fehlt: 'Klebeband, Schrauben',
    sicherheit: `Kleinteile, die verschluckt werden können. Kein Spielzeug, von Kindern unter 3 Jahren fernhalten. Fassung mit Löchern: mit Senkkopfschrauben 3 bis 3,5 mm befestigen, höchstens so lang, wie die Platte dick ist, sonst kommt die Spitze auf der anderen Seite heraus. In einer Wand vorher nach Leitungen suchen. ${HITZE} ${INNEN} ${ESSEN}`, suche: 'kabelhalter kleben schrauben ankleben anschrauben schraublöcher kabel clip schreibtisch usb ladekabel ordnung kabelclip kabelführung kabelhalterung',
    bilder: [{ datei: 'm14_1', ton: 's', alt: 'Acht Kabelhalter in drei Größen, durch einen laufen vier Kabel' }, { datei: 'm14_3', ton: 'e', alt: 'Acht Kabelhalter mit Löchern, auf ein Brett geschraubt; die Schrauben sitzen in den Rillen für die Kabel' }, { datei: 'm14_4', ton: 'n', alt: 'Gemischtes Set auf einem Brett: links vier Kabelhalter ohne Löcher, rechts vier festgeschraubte' }, { datei: 'm14_5', ton: 'e', alt: 'Angeschraubter Halter für drei Kabel: Links liegt ein Kabel über der Schraube, rechts sieht man den Schraubenkopf' }, { datei: 'm14_2', ton: 'n', alt: 'Zwei Kabel liegen in einem Dreierhalter' }],
  },
  {
    id: 'M16', slug: 'batteriespender', titel: 'Batteriespender für AA und AAA', kurz: 'Für 8 AA und 11 AAA', gruppen: ['zuhause'], art: 'katalog', cent: 1290, v: 'S',
    text: ['Oben einlegen, unten einzeln entnehmen. Durch die Schlitze sehen Sie, wie viele noch da sind.', 'Für Werkstatt, Abstellraum oder die Innenseite der Schranktür.'],
    punkte: ['Fasst 8 AA und 11 AAA', 'Zwei Schraublöcher in der Rückwand', 'Aus einem Stück gedruckt'],
    masse: '103 × 39 × 120 mm', material: 'PLA Matte in Marineblau und Weiß', dabei: 'ein Teil', nichtDabei: 'Batterien, Schrauben, Klebepads', fehlt: 'Schrauben oder Klebepads, Batterien',
    sicherheit: `An der Wand befestigen, frei stehend kippt er: mit zwei Senkkopfschrauben 3,5 mm oder starken Klebepads, beides liegt nicht bei. Außer Reichweite von Kindern anbringen. Nur für unbeschädigte Batterien AA und AAA. ${STANDARD}`, suche: 'batterien spender aa aaa werkstatt ordnung batteriehalter batteriebox aufbewahrung',
    bilder: [{ datei: 'm16_1', ton: 'e', alt: 'Blauer Spender mit zwei Schächten an einer Wand, gefüllt mit Batterien' }, { datei: 'm16_2', ton: 's', alt: 'Der leere Spender liegend neben einer Karte im Scheckkartenformat, hinten zwei Schraublöcher', vergleich: true }],
  },

  // ------------------------------------------------------------------ Untersetzer
  U(16, { slug: 'untersetzer-kueste', gruppen: ['kueste'], titel: 'Untersetzer „Küste“', anzahl: 4, cent: 1490, ton: ['s', 'n'], masse: '4 Stück, rund Ø 94 mm, 4 mm dick', material: 'PETG in Dunkelblau, Weiß und Rot', motive: ['Kompass', 'Anker', 'Steuerrad', 'Segelboot'], text: ['Kompass, Anker, Steuerrad und Segelboot in Weiß auf Blau, jeder mit einem Tupfer Rot.', 'Der Halter ist eine flache Schale mit zwei Griffmulden. Der oberste Untersetzer schaut heraus.'], halter: 'Runde Schale mit Griffmulden', alt: ['Runde Schale mit blauen Untersetzern, davor Segelboot und Kompass', 'Vier Untersetzer mit Anker, Kompass, Segelboot und Steuerrad'], suche: 'küste maritim anker kompass segelboot steuerrad blau' }),
  {
    ...TRIKOTS,
    art: 'wahlweise', cent: 1990, kurz: '4, 6 oder 8 Stück in Ihren Farben',
    varianten: { name: 'Anzahl', liste: [[4, 1990], [6, 2490], [8, 2990]].map(([n, cent]) => (
      { id: `U18-${n}`, name: `${n} Trikots`, cent, v: 'S', masse: `${n} Stück, Trikot 115 × 93 mm, 4 mm dick; Kabine 112 × 42 × 129 mm`, dabei: `${n} Untersetzer, Halter „Kabine“`, bild: 'u18_1' })) },
    punkte: ['Zehn Muster und acht Farben, Weiß und bis zu drei weitere je Set', 'Nummern von 0 bis 99, Namen bis etwa elf Buchstaben', 'Halter „Kabine“ mit Bank, zwei Haken und Ihrem Schild', HEISS, '4 mm dick, Muster, Nummer und Name liegen bündig in der Oberfläche'],
    dabei: '4 Untersetzer, Halter „Kabine“', vorschau: 'trikots', wunsch: true, programm: true, haftet: true, felderTitel: 'Ihre Mannschaft',
    felderHilfe: 'Etwa elf Buchstaben passen auf ein Trikot, auch ohne Namen sieht es gut aus. Mit „Eigene Farben“ bekommt einer ein anderes Trikot, zum Beispiel der Torwart.',
    felder: [
      { id: 'muster', name: 'Muster', vor: 'Streifen', wahl: ['Uni', 'Ärmel', 'Seiten', 'Brustring', 'Schärpe', 'Streifen', 'Nadelstreifen', 'Ringe', 'Hälften', 'Viertel'].map((m) => [m, m]) },
      { id: 'a', name: 'Trikot', farbe: true, vor: 'Grün', wahl: TRIKOTFARBEN },
      { id: 'b', name: 'Zweite Farbe', farbe: true, vor: 'Weiß', wahl: TRIKOTFARBEN },
      { id: 'c', name: 'Nummer und Name', farbe: true, vor: 'Schwarz', wahl: TRIKOTFARBEN },
      ...[10, 7, 1, 11, 5, 17, 19, 23].flatMap((nr, n) => {
        const i = n + 1, wenn = i > 6 ? [['variante', 'U18-8']] : i > 4 ? [['variante', 'U18-6', 'U18-8']] : undefined;
        return [{ id: `z${i}`, name: `Trikot ${i}, Nummer`, max: 2, zahl: true, wert: nr, wenn }, { id: `t${i}`, name: `Trikot ${i}, Name`, max: 16, wenn }, { id: `e${i}`, name: `Trikot ${i}, eigene Farben`, max: 90, zahl: true, wenn }];
      }),
      { id: 'schild', name: 'Aufschrift der Kabine', max: 20, muster: 'KABINE' },
    ],
    bilder: [...TRIKOTS.bilder, { datei: 'u18_3', ton: 'e', alt: 'Drei Kabinen nebeneinander: gestreifte Trikots in Grün und Weiß, geringelte in Schwarz und Hellblau, halbierte in Rot und Dunkelblau' }, { datei: 'u18_4', ton: 's', alt: 'Ein Glas Apfelschorle steht auf einem Trikot, dahinter die Kabine mit den übrigen' }],
  },
  U(1, { slug: 'untersetzer-formen-und-farben', titel: 'Untersetzer „Formen und Farben“', anzahl: 6, ton: ['e', 's'], masse: '6 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Weiß, Rot, Dunkelblau und Gelb', motive: ['Dreiklang', 'Kuppeln', 'Bögen', 'Raster', 'Diagonale', 'Scheibe'], text: ['Kreis, Quadrat und Dreieck in Rot, Gelb und Blau, sechsmal neu zusammengesetzt.', 'Zusammen ergeben sie ein Bild für den Couchtisch, einzeln trägt jeder ein Glas.'], halter: 'Blaue Schale mit gelbem Boden', alt: ['Blaue Schale mit bunten Untersetzern, zwei liegen davor', 'Sechs Untersetzer mit Formen in Rot, Gelb und Blau'], suche: 'geometrisch bunt formen farben modern' }),
  U(2, { slug: 'untersetzer-op-art', titel: 'Untersetzer „Op-Art“', anzahl: 6, ton: ['s', 'e'], masse: '6 Stück, rund Ø 96 mm, 4 mm dick', material: 'PETG in Weiß und Schwarz', motive: ['Tunnel', 'Strahlen', 'Kugel', 'Wellen', 'Spirale', 'Wirbel'], text: ['Sechs Muster in Schwarz und Weiß, die sich vor den Augen zu bewegen scheinen: Tunnel, Strahlen, Kugel, Wellen, Spirale und Wirbel.', 'Flach sind sie trotzdem. Das Glas steht sicher.'], halter: 'Schwarze Schale mit weißem Boden', alt: ['Schwarze Schale mit runden schwarz-weißen Untersetzern', 'Sechs runde Untersetzer mit optischen Mustern'], suche: 'schwarz weiß muster optische täuschung spirale' }),
  {
    ...MONDPHASEN,
    kurz: '8 Stück, in Dunkelblau oder Schwarz',
    varianten: { name: 'Farbe', liste: [
      { id: 'U03', name: 'Dunkelblau', farbe: PETG.Dunkelblau, cent: 2290, v: 'S', masse: MONDPHASEN.masse, bild: 'u03_1' },
      { id: 'U03S', name: 'Schwarz', farbe: PETG.Schwarz, cent: 2290, v: 'S', masse: MONDPHASEN.masse, bild: 'u03_3' },
    ] },
    bilder: [...MONDPHASEN.bilder, { datei: 'u03_3', ton: 'e', alt: 'Dasselbe Set in Schwarz: schwarze Schale, davor das letzte Viertel und die abnehmende Sichel' }, { datei: 'u03_4', ton: 'n', alt: 'Die acht Mondphasen in Schwarz, Weiß und Grau' }],
  },
  U(4, { slug: 'untersetzer-schallplatten', auch: ['U19', 'Mit Ihren eigenen Titeln'], titel: 'Untersetzer „Schallplatten“', anzahl: 6, ton: ['e', 's'], masse: '6 Stück, rund Ø 96 mm, 4 mm dick', material: 'PETG in Schwarz, Weiß, Rot und Hellblau', motive: ['Feierabend Blues', 'Limo Disco', 'Eistee Funk', 'Schorle Soul', 'Sprudel Swing', 'Kalte Welle'], text: ['Sechs Platten, die es nie gab: Feierabend Blues, Limo Disco, Eistee Funk, Schorle Soul, Sprudel Swing und Kalte Welle.', 'Sie stehen in einer roten Kiste, durch die man blättern kann. Darauf steht, was sonst: Kalte Platten.'], halter: 'Rote Plattenkiste auf schwarzem Fuß', alt: ['Rote Plattenkiste mit Untersetzern in Form von Schallplatten', 'Sechs Schallplatten-Untersetzer mit rotem, weißem und hellblauem Etikett'], suche: 'schallplatte vinyl musik retro' }),
  {
    ...AUSWAHL,
    art: 'wahlweise', kurz: '4, 6 oder 8 Motive, frei gemischt', dabei: '4 Untersetzer, Schale',
    varianten: { name: 'Anzahl', liste: [[4, 1690], [6, 2290], [8, 2690]].map(([n, cent]) => (
      { id: `U20-${n}`, name: `${n} Stück`, cent, v: 'S', masse: `${n} Stück, rund Ø 94 bis 96 mm oder quadratisch 94 mm, 4 mm dick`, dabei: `${n} Untersetzer, Schale`, bild: 'u20_1' })) },
    punkte: [`${Object.keys(WAHL.namen).length} Motive stehen zur Wahl, runde und quadratische passen in dieselbe Schale`, 'Offene Schale in acht Farben, auf Wunsch mit Ihrer Aufschrift', HEISS, '4 mm dick, die Motive liegen bündig in der Oberfläche'],
    vorschau: 'auswahl', wunsch: true, programm: true, haftet: true, felderTitel: 'Ihr Set',
    felder: [
      { id: 'motive', name: 'Motive', max: 60, zahl: true },
      { id: 'k', name: 'Schale', farbe: true, vor: 'Schwarz', wahl: petg() },
      { id: 'schild', name: 'Aufschrift der Schale', max: 20, beispiel: 'WG KÜCHE', hilfe: 'Steht eingeprägt vorn auf der Schale. Ohne Aufschrift bleibt sie glatt.' },
    ],
    bilder: [...AUSWAHL.bilder, { datei: 'u20_3', ton: 'n', alt: 'Weiße Schale mit der Aufschrift WG Küche, davor zwei weitere Untersetzer' }],
  },
  {
    ...PLATTEN,
    art: 'persoenlich', kurz: '6 Stück mit Kiste',
    punkte: ['Plattenkiste mit Ihrer Aufschrift auf schwarzem Fuß', 'Sechs Farben für die Etiketten, bis zu drei in einem Set', 'Alles in Großbuchstaben, auch mit Umlauten', HEISS, '4 mm dick, die Schrift liegt bündig in der Oberfläche'],
    vorschau: 'schallplatten', wunsch: true, beispiel: true, felderTitel: 'Ihre Titel', felderHilfe: 'Schreiben Sie gleich auf die Etiketten. In jede Zeile passen etwa zehn Zeichen, eine darf auch leer bleiben.',
    felder: [
      ...[['Opa', 'wird 70'], ['Küchen', 'Party'], ['Jule & Tom', '12.6.2027'], ['Freitag', 'Feierabend'], ['Oma Erna', 'live'], ['WG Nord', 'Best of']].flatMap((z, i) => z.map((muster, k) => (
        { id: `${'ou'[k]}${i + 1}`, name: `Platte ${i + 1}, ${k ? 'untere' : 'obere'} Zeile`, max: 14, muster: muster.toUpperCase(), zu: `Platte ${i + 1}`, mitte: ['A ● 33', 'B ● 45', 'A ● 45', 'B ● 33', 'A ● 33', 'B ● 45'][i], leer: 'ohne Titel' }))),
      { id: 'a', name: 'Etiketten 1 und 4', kurz: '1 und 4', zu: 'Etiketten', farbe: true, vor: 'Rot', wahl: ETIKETTEN },
      { id: 'b', name: 'Etiketten 2 und 5', kurz: '2 und 5', zu: 'Etiketten', farbe: true, vor: 'Weiß', wahl: ETIKETTEN },
      { id: 'c', name: 'Etiketten 3 und 6', kurz: '3 und 6', zu: 'Etiketten', farbe: true, vor: 'Hellblau', wahl: ETIKETTEN },
      { id: 'k', name: 'Kiste', farbe: true, vor: 'Rot', wahl: KISTEN },
      { id: 'schild', name: 'Aufschrift der Kiste', max: 20, muster: 'KALTE PLATTEN', leer: 'KALTE PLATTEN', hilfe: 'Steht eingeprägt vorn auf der Kiste. Bleibt das Feld leer, steht dort „Kalte Platten“.' },
    ],
    bilder: [...PLATTEN.bilder, { datei: 'u19_3', ton: 'e', alt: 'Kiste in Grün mit der Aufschrift Kellerparty, die Etiketten in Grün, Gelb und Weiß' }],
  },
  U(8, { slug: 'untersetzer-disketten', auch: ['U17', 'Mit Ihren eigenen Texten'], titel: 'Untersetzer „Disketten“', anzahl: 6, ton: ['n', 'e'], masse: '6 Stück, Diskette 90 × 94 mm, 4 mm dick', material: 'PETG in Schwarz, Weiß und Grau', motive: ['Spiele, Disk 1 von 2', 'Spiele, Disk 2 von 2', 'Rekorde', 'Backup Sommer 96', 'Treiber Drucker', 'Geheim'], text: ['Für alle, die den Schreibschutz noch mit dem Daumennagel umgelegt haben. Auf den Etiketten steht: Backup Sommer 96, Treiber Drucker, Geheim – Finger weg.', 'Sortiert wird in der grauen Kiste.'], halter: 'Graue Kiste auf schwarzem Fuß', alt: ['Graue Kiste mit Untersetzern in Form von Disketten', 'Sechs Disketten-Untersetzer mit beschrifteten Etiketten'], suche: 'diskette floppy retro computer 90er nerd' }),
  {
    ...DISKETTEN,
    art: 'persoenlich', kurz: '6 Stück mit Kiste',
    punkte: ['Graue Kiste auf schwarzem Fuß', 'Alles in Großbuchstaben, auch mit Umlauten', HEISS, '4 mm dick, die Schrift liegt bündig in der Oberfläche'],
    vorschau: 'disketten', wunsch: true, beispiel: true, felderTitel: 'Ihre Etiketten', felderHilfe: 'Schreiben Sie gleich auf die Etiketten. In jede Zeile passen etwa zehn Zeichen, leere Zeilen bleiben weiß.',
    felder: [['Jörn', 'seit 1986'], ['Büro', 'Mo bis Fr'], ['Geburtstag', 'Mia wird 40'], ['Urlaub', 'Rügen 2027'], ['Getränk', 'für mich'], ['Skatrunde', 'jeden Do']].flatMap((z, i) => z.map((muster, k) => (
      { id: `${'ou'[k]}${i + 1}`, name: `Diskette ${i + 1}, ${k ? 'kleine' : 'große'} Zeile`, max: 18, muster: muster.toUpperCase(), zu: `Diskette ${i + 1}`, leer: 'ohne Text' }))),
  },
  U(9, { slug: 'untersetzer-pixel-arcade', titel: 'Untersetzer „Pixel-Arcade“', anzahl: 8, cent: 2290, ton: ['e', 'n'], masse: '8 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Weiß, Schwarz, Rot und Gelb', motive: ['Herz', 'Schild', 'Schwert', 'Trank', 'Schlüssel', 'Rubin', 'Bombe', 'Krone'], text: ['Alles, was man für das nächste Level braucht: Herz, Schild, Schwert, Trank, Schlüssel, Rubin, Bombe und Krone.', 'Jeder Bildpunkt ist ein sauber gedrucktes Quadrat.'], halter: 'Schwarze Schale mit rotem Boden', alt: ['Schwarze Schale mit Pixel-Motiven, davor Schlüssel und Bombe', 'Acht Untersetzer mit Pixelbildern'], suche: 'pixel arcade gaming retro spiele herz schwert' }),
  U(10, { slug: 'untersetzer-gaming', titel: 'Gaming-Untersetzer', anzahl: 6, ton: ['n', 's'], masse: '6 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Weiß, Schwarz, Hellblau und Rot', motive: ['Gamepad', 'WASD', 'Headset', 'Maus', 'Joystick', 'GG'], text: ['Gamepad, Tasten, Headset, Maus und Joystick, dazu ein GG für faire Verlierer.', 'Schwarz mit Hellblau und Rot, damit das Glas auch im Halbdunkel seinen Platz findet.'], halter: 'Schwarze Schale mit rotem Boden', alt: ['Schwarze Schale mit Gaming-Untersetzern in Hellblau und Rot', 'Sechs schwarze Untersetzer mit Gamepad, Tasten, Headset, Maus, Joystick und GG'], suche: 'gaming gamer zocken controller headset pc' }),
  U(7, { slug: 'untersetzer-elemente', gruppen: ['fach'], titel: 'Chemie-Untersetzer', untertitel: 'mit Elementsymbolen', anzahl: 7, cent: 2290, ton: ['s', 'n'], masse: '7 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Weiß, Schwarz, Hellblau und Dunkelblau', motive: ['Bismut', 'Erbium', 'Cobalt', 'Lanthan', 'Kohlenstoff', 'Helium', 'Schwefel'], text: ['Sieben Elemente mit Symbol, Ordnungszahl und Atommasse. Aus Bi und Er wird ein BiEr, aus Co und La eine CoLa.', 'Auf dem Halter steht SCHLuCK, auch das aus Elementsymbolen.'], halter: 'Dunkelblaue Schale mit hellblauem Boden', alt: ['Dunkelblaue Schale mit Untersetzern, davor Lanthan und Bismut', 'Sieben Untersetzer mit Elementsymbolen in Dunkelblau und Hellblau'], suche: 'chemie chemikerin elemente periodensystem labor laborantin bier cola geschenk' }),
  U(11, { slug: 'untersetzer-molekuele', gruppen: ['fach'], titel: 'Chemie-Untersetzer „Moleküle im Glas“', anzahl: 6, ton: ['s', 'e'], masse: '6 Stück, Sechseck 94 mm, 4 mm dick', material: 'PETG in Weiß, Schwarz, Rot und Hellblau', motive: ['Coffein', 'Ethanol', 'Chinin', 'Citronensäure', 'Menthol', 'Anethol'], text: ['Jeder Untersetzer zeigt das Molekül, das ins Glas gehört: Coffein für Cola, Ethanol für Bier, Chinin für Tonic, Citronensäure für Limonade.', 'Sauerstoff ist rot, Stickstoff blau, die Stereozentren stehen als Keile. Die sechseckige Form passt dazu.'], halter: 'Sechseckige Schale', alt: ['Sechseckige Schale mit Strukturformeln, davor Coffein', 'Sechs sechseckige Untersetzer mit Strukturformeln'], suche: 'chemie chemikerin molekül strukturformel coffein labor laborantin pharmazie apotheke promotion geschenk' }),
  U(12, { slug: 'untersetzer-mikroskop', gruppen: ['fach'], titel: 'Biologie-Untersetzer „Unterm Mikroskop“', anzahl: 6, ton: ['e', 's'], masse: '6 Stück, rund Ø 96 mm, 4 mm dick', material: 'PETG in Schwarz, Weiß, Grün und Hellblau', motive: ['Nervenzelle', 'Bakteriophage T4', 'Mitochondrium', 'Bärtierchen', 'Kieselalge', 'DNA'], text: ['Nervenzelle, Bakteriophage, Mitochondrium, Bärtierchen, Kieselalge und DNA, gezeichnet wie im Fluoreszenzmikroskop.', 'Die Maßstabsbalken stimmen. Nur die Nervenzelle hat keinen, sie ist ein Schema.'], halter: 'Schwarze Kiste auf grünem Fuß', alt: ['Schwarze Kiste mit runden Untersetzern, vorn die DNA', 'Sechs schwarze Untersetzer mit Motiven aus dem Mikroskop'], suche: 'biologie biologin biologe mikroskop dna bärtierchen labor laborantin medizin medizinerin ärztin arzt geschenk' }),
  U(13, { slug: 'untersetzer-naturgesetze', gruppen: ['fach'], titel: 'Physik-Untersetzer „Naturgesetze“', anzahl: 6, ton: ['s', 'n'], masse: '6 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Dunkelblau, Weiß und Gelb', motive: ['Gravitationsgesetz', 'Maxwell-Gleichungen', 'Energiequanten', 'Masse und Energie', 'Schrödingergleichung', 'Unschärferelation'], text: ['Sechs Formeln, die alles zusammenhalten, vom Gravitationsgesetz 1687 bis zur Unschärferelation 1927, jede mit ihrer Jahreszahl.', 'Schwere Kost. Da hilft eine Tasse Kaffee.'], halter: 'Dunkelblaue Schale', alt: ['Dunkelblaue Schale mit Formeln, davor die Schrödingergleichung', 'Sechs dunkelblaue Untersetzer mit physikalischen Formeln'], suche: 'physik physikerin formeln naturgesetze maxwell schrödinger geschenk studium lehrerin' }),
  U(14, { slug: 'untersetzer-mathematik', gruppen: ['fach'], titel: 'Mathematik-Untersetzer', anzahl: 6, ton: ['e', 's'], masse: '6 Stück, Gleichdick 100 mm, 4 mm dick', material: 'PETG in Weiß, Schwarz, Hellblau und Rot', motive: ['Mandelbrot-Menge', 'Goldener Schnitt', 'Satz des Pythagoras', 'Sierpiński-Dreieck', 'Eulersche Identität', 'Normalverteilung'], text: ['Schon die Form ist Mathematik: ein Gleichdick, in jeder Richtung genau 100 mm breit.', 'Darauf: Mandelbrot-Menge, Goldener Schnitt, Pythagoras, Sierpiński-Dreieck, Eulersche Identität und Normalverteilung. Auf der Kiste steht: Q.E.D.'], halter: 'Hellblaue Kiste auf weißem Fuß', alt: ['Hellblaue Kiste mit dreieckig gerundeten Untersetzern', 'Sechs Untersetzer mit mathematischen Motiven'], suche: 'mathe mathematik mathematikerin formeln pythagoras euler gleichdick geschenk studium lehrerin' }),
  U(15, { slug: 'untersetzer-informatik', gruppen: ['fach'], titel: 'Informatik-Untersetzer', anzahl: 6, ton: ['n', 'e'], masse: '6 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Schwarz, Weiß, Grün und Hellblau', motive: ['./hallo', 'while (kaffee--)', 'Kaffee in Bits', 'Rekursion', 'Kopieren und Einfügen', '404'], text: ['Ein Terminal, eine Schleife mit Kaffee, das Wort KAFFEE in Bits, eine Rekursion, Kopieren und Einfügen und ein Fehler 404: Tasse nicht gefunden.', 'KAFFEE steht nicht nur drauf: Die heiße Tasse darf auch wirklich darauf.'], halter: 'Schwarze Schale mit grünem Boden', alt: ['Schwarze Schale mit Terminal-Motiven', 'Sechs schwarze Untersetzer mit Programmcode'], suche: 'informatik informatikerin programmieren programmiererin code nerd terminal 404 entwicklerin geschenk' }),
  U(5, { slug: 'untersetzer-technische-zeichnung', gruppen: ['fach'], titel: 'Untersetzer „Technische Zeichnung“', anzahl: 6, ton: ['s', 'e'], masse: '6 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Weiß und Dunkelblau', motive: ['Zahnrad', 'Kugellager', 'Schraube', 'Kurbeltrieb', 'Werkzeug', 'Fachwerk'], text: ['Zahnrad, Kugellager, Schraube, Kurbeltrieb, Schraubenschlüssel und Fachwerk, weiß auf blau wie auf einer alten Blaupause.', 'Mit Maßen, Mittellinien und Lagern, wie es sich gehört.'], halter: 'Blaue Schale mit weißem Boden', alt: ['Blaue Schale mit technischen Zeichnungen, davor eine Schraube', 'Sechs blaue Untersetzer mit technischen Zeichnungen'], suche: 'technik technikerin maschinenbau ingenieurin blaupause werkstatt geschenk' }),
  U(6, { slug: 'untersetzer-schaltzeichen', gruppen: ['fach'], titel: 'Untersetzer „Schaltzeichen“', anzahl: 6, ton: ['n', 's'], masse: '6 Stück, quadratisch 94 mm, 4 mm dick', material: 'PETG in Weiß, Grün und Gelb', motive: ['Widerstand', 'Kondensator', 'LED', 'Transistor', 'Operationsverstärker', 'UND-Gatter'], text: ['Widerstand, Kondensator, LED, Transistor, Operationsverstärker und UND-Gatter, grün wie eine Platine und mit gelben Lötaugen.', 'Löten nicht nötig.'], halter: 'Grüne Schale mit gelbem Boden', alt: ['Grüne Schale mit Schaltzeichen, davor Widerstand und UND-Gatter', 'Sechs grüne Untersetzer mit elektronischen Schaltzeichen'], suche: 'elektronik elektronikerin elektrotechnik schaltplan platine elektrikerin maker geschenk' }),
];

// ------------------------------------------------------------------ Selbst gestalten
// Stadt- und Reliefkarte haben in der Produktliste denselben Hinweis
const KARTE_SICHER = `Kein Spielzeug. Dünne Türme und Spitzen können stechen, abbrechen und verschluckt werden. Von Kindern unter 3 Jahren fernhalten. Zum Aufhängen zwei Schrauben mit Kopf bis 8 mm und Schaft bis 4 mm verwenden, sie liegen nicht bei. Nicht über Bett oder Sitzplatz hängen. ${HITZE} ${INNEN}`;
// Leuchtbild und runde Lampe ebenso
const LICHT_SICHER = `Brandgefahr! Nur mit LED-Licht beleuchten, niemals mit einer echten Kerze, weder im Sockel noch dahinter. Nicht über andere Leuchten stülpen. Nur LED-Teelichter mit verschraubtem Batteriefach verwenden: Verschluckte Knopfzellen sind für Kinder lebensgefährlich. Die dünne Bildplatte kann brechen, Bruchkanten sind scharf. Kein Spielzeug, von Kindern unter 3 Jahren fernhalten. ${HITZE} ${INNEN}`;
// Figuren und Zubehör ebenso. Der erste Satz steht so im Wissensspeicher, Dokument 03
const FIGUR_SICHER = `Kein Spielzeug. Von Kindern unter 3 Jahren fernhalten. Kleine, zum Teil spitze Teile können abbrechen, stechen und verschluckt werden. ${HITZE} ${INNEN}`;
// Reliefkarte (TO), runde Lampe (LI-L) und Figuren mit Zubehör (FI, FI-Z) lassen sich in shop.json unter „zeige“ aus- und einschalten. gestaltung: Seite unter gestalten/, wenn sie anders heißt.
export const GESTALTEN = {
  SK: {
    // cent ist der kleinste Preis („ab …“). In groessen stehen die Preise der bunten Karte zum Aufhängen, in aufpreis, was dazukommt
    // oder abgeht: die weiße Karte, zwei Standfüße (Quadrat, Rechteck, Sechseck), der größere Ständer (Kreis, Herz). Gerechnet in js/app.js.
    id: 'SK', slug: 'stadtkarte', titel: '3D-Stadtkarte mit eigenem Ausschnitt', kurzTitel: 'Stadtkarte', cent: 1990, v: 'P', art: 'persoenlich',
    groessen: [['Klein', '15 cm', 2990], ['Mittel', '18 cm', 3990], ['Groß', '21 cm, als Rechteck, Sechseck und Herz 23 cm', 4990]],
    aufpreis: { weiss: -1000, fuesse: 200, staender: 300 },
    masse: '15, 18, 21 oder 23 cm breit, bis gut 29 mm hoch', material: 'PLA Matte in Weiß, Marineblau, Grün und Schwarz, die weiße Karte in Weiß, Schwarz und Rot; Standfüße oder Ständer weiß oder schwarz', dabei: 'Karte, je nach Wahl Standfüße oder Ständer', nichtDabei: 'Schrauben, Dübel, Bilderrahmen',
    sicherheit: KARTE_SICHER,
    bilder: [{ datei: 'sk_1', ton: 'n', alt: 'Runde 3D-Stadtkarte von Rostock im Ständer' }, { datei: 'sk_8', ton: 'e', alt: 'Dieselbe Karte der Lübecker Altstadt zweimal, links bunt mit blauem Wasser und grünen Parks, rechts ganz in Weiß mit rotem Pin' }, { datei: 'sk_6', ton: 's', alt: 'Weiße Stadtkarte in Herzform mit zwei Namen, einem Datum und einem roten Herz in der Mitte' }, { datei: 'sk_2', ton: 'e', alt: 'Häuser, Straßen und Grünflächen der bunten Karte aus der Nähe' }, { datei: 'sk_7', ton: 'n', alt: 'Die weiße Karte aus der Nähe: Häuser und Straßen als Relief, dazwischen ein roter Pin' }, { datei: 'sk_3', ton: 's', alt: 'Bunte Stadtkarte in Herzform mit den Koordinaten von Rostock' }, { datei: 'sk_4', ton: 'n', alt: 'Quadratische Stadtkarte neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  TO: {
    // groessen: Preis je Karte, liegen mehrere nebeneinander, zählt jede. aufpreis: zwei Standfüße, eigene Strecke als roter Streifen
    id: 'TO', slug: 'reliefkarte', titel: '3D-Reliefkarte mit eigenem Ausschnitt', kurzTitel: 'Reliefkarte', cent: 2990, v: 'P', art: 'persoenlich',
    groessen: [['Klein', '15 cm', 2990], ['Mittel', '18 cm', 3990], ['Groß', '21 cm, als Rechteck und Sechseck 23 cm', 4990]],
    aufpreis: { fuesse: 200, strecke: 500 },
    masse: '15, 18, 21 oder 23 cm breit, die Höhe des Reliefs hängt vom Gebiet ab', material: 'PLA Matte in Weiß, Marineblau, Grün und Grau, Meeresboden in zwei Blautönen auch mit Eisblau, eine eigene Strecke aus PLA Basic in Rot', dabei: 'Karte, je nach Wahl Standfüße oder Aufhänger, bei mehreren Karten Klammern zum Verbinden', nichtDabei: 'Schrauben, Dübel',
    sicherheit: KARTE_SICHER,
    bilder: [{ datei: 'to_1', ton: 'n', alt: 'Quadratische Reliefkarte der Zugspitze mit weißem Rahmen auf zwei Standfüßen' }, { datei: 'to_2', ton: 'e', alt: 'Dieselbe Karte aus der Nähe: der Eibsee, grauer Fels und weißer Schnee' }, { datei: 'to_5', ton: 'e', alt: 'Reliefkarte mit einer eigenen Strecke als roter Linie vom Tal bis zum Gipfel' }, { datei: 'to_4', ton: 'n', alt: 'Drei sechseckige Karten ohne Rahmen, aneinandergelegt rund um den Königssee' }, { datei: 'to_3', ton: 's', alt: 'Rechteckige Reliefkarte von Rügen neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  LI: {
    id: 'LI', slug: 'leuchtbild', titel: 'Leuchtbild aus Ihrem Foto', kurzTitel: 'Leuchtbild', cent: 2290, v: 'M', art: 'persoenlich',
    groessen: [['Klein', 'rund 10 cm breit', 2290], ['Mittel', 'rund 13 cm breit', 2790], ['Groß', 'rund 17 cm breit', 3490]],
    masse: 'flach 10, 13 oder 17 cm breit; gebogen 10,6 / 13,9 / 17,2 cm breit (entlang der Rundung 12 / 16 / 20 cm); Höhe nach Foto', material: 'PLA Basic in Jadeweiß, Halterung aus PLA Matte in der Farbe Ihrer Wahl', dabei: 'Bildplatte, je nach Wahl Halterung', nichtDabei: 'LED-Teelichter (bis Ø 40 mm), Batterien', fehlt: 'LED-Teelichter (bis Ø 40 mm)',
    sicherheit: LICHT_SICHER,
    haken: ['lithophanie', 'fotorechte'],
    bilder: [{ datei: 'li_1', ton: 'd', alt: 'Leuchtendes Bild einer Katze auf schwarzem Sockel im Dunkeln' }, { datei: 'li_2', ton: 'n', alt: 'Dasselbe Bild bei Tageslicht: ein weißes Relief' }, { datei: 'li_3', ton: 'e', alt: 'Rückseite mit zwei schrägen Haltern für LED-Teelichter' }],
  },
  'LI-L': {
    id: 'LI-L', slug: 'fotolampe', gestaltung: 'leuchtbild', titel: 'Runde Lampe aus Ihrem Foto', kurzTitel: 'Fotolampe', cent: 3490, v: 'P', art: 'persoenlich',
    groessen: [['Klein', 'Ø 8 cm', 3490], ['Mittel', 'Ø 10 cm', 3990], ['Groß', 'Ø 12 cm', 4690]],
    masse: 'Ø 8, 10 oder 12 cm, Höhe nach Foto, höchstens 16 cm', material: 'Bildzylinder und Deckel aus PLA Basic in Jadeweiß, Sockel aus PLA Matte in der Farbe Ihrer Wahl', dabei: 'Bildzylinder, Sockel, weißer Deckel', nichtDabei: 'LED-Teelichter (bis Ø 40 mm), Batterien', fehlt: 'LED-Teelichter (bis Ø 40 mm)',
    sicherheit: LICHT_SICHER,
    haken: ['lithophanie', 'fotorechte'],
    bilder: [{ datei: 'li_4', ton: 'd', alt: 'Runde Lampe im Dunkeln, rundherum leuchtet das Foto einer Katze' }, { datei: 'li_5', ton: 'n', alt: 'Dieselbe Lampe bei Tageslicht: weißes Relief auf schwarzem Sockel, daneben Deckel und LED-Teelicht' }],
  },
  // Figuren (FI) und Zubehör (FI-Z) entstehen auf einer Seite, gestalten/figuren.html. Die Preise sind ein Vorschlag vom 30.12.2026, gerechnet wie
  // in der Preisliste. FI: groessen ist der Preis der ersten Figur, weitere der jeder anderen im selben Stück, gleiche der jeder weiteren
  // gleichen, je Größe (js/app.js, stueckpreis). FI-Z: je Teil Name, Maße, Preis und { Kennung im Generator, Titel im Warenkorb, Versand }.
  FI: {
    id: 'FI', slug: 'tabletop-figuren', gestaltung: 'figuren', titel: 'Tabletop-Figuren', kurzTitel: 'Tabletop-Figuren', cent: 990, v: 'S', art: 'wahlweise',
    groessen: [['Klein', 'Maßstab 32 mm', 990], ['Mittel', 'Maßstab 54 mm', 1190], ['Groß', 'Maßstab 75 mm', 1490]],
    weitere: [590, 750, 890], gleiche: [250, 390, 590],
    masse: 'Ein Mensch ist ohne Base rund 37, 63 oder 88 mm hoch, Zwerge und Goblins sind kleiner, Trolle und Reiter größer. Figuren je nach Höhe 3 bis 5 mm dick, Bases rund ab 25 mm, für Reiter und Vierbeiner länglich ab 60 × 35 mm', material: 'PLA Matte und PLA Basic, vier Farben je Figur aus 19 zur Wahl', dabei: 'Figuren und Bases, zum Zusammenstecken', nichtDabei: 'Würfel, Kleber',
    sicherheit: FIGUR_SICHER,
    bilder: [{ datei: 'fi_1', ton: 's', alt: 'Ork mit Doppelaxt, Ritterin mit Schild und Elf mit Bogen, drei farbige flache Figuren auf runden Bases' }, { datei: 'fi_2', ton: 'n', alt: 'Dieselben drei Figuren von hinten: roter Umhang, Köcher und breites Kreuz sind auf der Rückseite eigens gezeichnet' }, { datei: 'fi_3', ton: 'e', alt: 'Ritterin auf einem Pferd mit roter Decke, Goblin auf einem Wolf und ein einzelner Wolf auf länglichen Bases' }, { datei: 'fi_4', ton: 'n', alt: 'Fünf verschiedene Goblins vor einem grauen Troll, vorn einer mit Namen auf der Base' }, { datei: 'fi_5', ton: 's', alt: 'Dieselbe Ritterin in den drei Größen neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  'FI-Z': {
    id: 'FI-Z', slug: 'tabletop-zubehoer', gestaltung: 'figuren', titel: 'Tabletop-Zubehör', kurzTitel: 'Tabletop-Zubehör', cent: 1390, v: 'S', art: 'wahlweise',
    groessen: [
      ['Wachturm', 'Würfelturm, 112 × 161 × 184 mm', 2490, { id: 'wachturm', titel: 'Würfelturm „Wachturm“', v: 'M' }], ['Drachenschlund', 'Würfelturm, 124 × 167 × 189 mm', 2490, { id: 'drache', titel: 'Würfelturm „Drachenschlund“', v: 'M' }], ['Taverne', 'Würfelturm, 119 × 162 × 194 mm', 2490, { id: 'taverne', titel: 'Würfelturm „Taverne“', v: 'M' }],
      ['Wappenbox', 'für sieben Würfel, 91 × 103 × 25 mm', 1490, { id: 'wappenbox', titel: 'Würfelbox „Wappen“', v: 'S' }], ['Würfelfass', 'mit Schraubdeckel, 67 × 67 × 72 mm', 1490, { id: 'fass', titel: 'Würfelfass', v: 'M' }], ['Würfelarena', 'Würfelteller, 188 × 188 × 25 mm', 1690, { id: 'arena', titel: 'Würfelarena', v: 'S' }], ['Würfelkerker', 'Zelle für Würfel, 61 × 61 × 45 mm', 1490, { id: 'kerker', titel: 'Würfelkerker', v: 'M' }],
      ['Mauer-Baukasten', '17 Teile, Mauern bis 95 × 62 mm', 1990, { id: 'mauern', titel: 'Mauer-Baukasten', v: 'S' }], ['Steckbäume', '3 Bäume, 96 bis 110 mm hoch', 1590, { id: 'baeume', titel: 'Steckbäume', v: 'S' }], ['Deckung „Lager“', '6 Teile, 45 bis 59 mm hoch', 1590, { id: 'lager', titel: 'Deckung „Lager“', v: 'S' }], ['Deckung „Alte Ruinen“', '4 Teile, 39 bis 61 mm hoch', 1490, { id: 'ruinen', titel: 'Deckung „Alte Ruinen“', v: 'S' }], ['Stapelhügel', '3 Stufen, 167 × 124 × 38 mm', 1590, { id: 'huegel', titel: 'Stapelhügel', v: 'S' }], ['Geländeflächen', '3 Stück, bis 131 × 94 mm', 1590, { id: 'flaechen', titel: 'Geländeflächen', v: 'S' }],
      ['Zustandsringe', '8 Ringe für eine Basegröße', 1390, { id: 'ringe', titel: 'Zustandsringe', v: 'S' }], ['Marschblock', 'bis 4 Reihen, 96 bis 216 mm lang', 1390, { id: 'marschblock', titel: 'Marschblock', v: 'S' }], ['Messschwert und Messdolch', '12 und 6 Zoll', 1390, { id: 'klingen', titel: 'Messschwert und Messdolch', v: 'S' }],
    ],
    masse: 'Breite × Tiefe × Höhe stehen oben bei jedem Teil', material: 'PLA Matte und PLA Basic, Farben je Teil aus 19 zur Wahl', dabei: 'das gewählte Teil oder Set, zum Zusammenstecken ohne Kleber', nichtDabei: 'Würfel, Figuren',
    sicherheit: FIGUR_SICHER,
    bilder: [{ datei: 'fz_1', ton: 'e', alt: 'Grauer Würfelturm mit Zinnen und rotem Banner, davor zwei Figuren und zwei Würfel' }, { datei: 'fz_2', ton: 'n', alt: 'Zwei Würfeltürme: ein roter Drachenkopf mit offenem Maul und ein Fachwerkhaus mit rotem Dach' }, { datei: 'fz_3', ton: 's', alt: 'Gelände für den Spieltisch: gesteckte Mauern, drei Bäume, Grabsteine, Brunnen und türkise Kristalle' }, { datei: 'fz_4', ton: 'n', alt: 'Runde Würfelarena, Wappenbox mit Krone und Namen, Fass und Würfelkerker' }, { datei: 'fz_5', ton: 'e', alt: 'Marschblock mit acht Figuren, Figuren in farbigen Zustandsringen und ein Messdolch mit Zollmarken' }, { datei: 'fz_6', ton: 's', alt: 'Der Wachturm neben einer Karte im Scheckkartenformat', vergleich: true }],
  },
  LD: {
    id: 'LD', slug: 'druckauftrag', titel: 'Druck nach Ihrer Datei', kurzTitel: 'Druckauftrag', cent: 1290, art: 'anfrage',
    sicherheit: `Gefertigt nach Ihrer Datei. Ob das Teil für Ihren Zweck geeignet ist, prüfen wir nicht. Nicht für Lebensmittel, nicht als Spielzeug, nicht für Aufgaben, von denen Sicherheit abhängt. Kleine Teile von Kindern unter 3 Jahren fernhalten. ${HITZE}`,
    bilder: [{ datei: 'ld_1', ton: 's', alt: 'Verschiedene gedruckte Teile: Zahnrad, Drehknopf, Winkel, Schelle, Haken und ein Gehäuse mit Deckel' }],
  },
};

export const NICHT_WIDERRUFBAR = 'Dieses Produkt wird nach Ihren persönlichen Vorgaben angefertigt. Daher ist ein Widerruf ausgeschlossen (§ 312g Abs. 2 Nr. 1 BGB). Ihre gesetzlichen Rechte bei Mängeln bleiben davon unberührt.';

// Acht Farben PETG Basic, nur für Untersetzer: Name und Farbwert
export const FARBEN_PETG = petg().map(([n, , f]) => [n, f]);
// Filamente für den Lohndruck, alles PLA (A_Allgemein/Filamente_Standardpalette.xlsx)
export const FARBEN = [
  ['Weiß', '#FFFFFF', 'Matte'], ['Jadeweiß', '#F7F8F5', 'Basic'], ['Grau', '#9B9EA0', 'Matte'], ['Schwarz', '#1E1F21', 'Matte'], ['Beige', '#E8DBB7', 'Matte'], ['Dunkelbraun', '#7D6556', 'Matte'],
  ['Rot', '#DE4343', 'Matte'], ['Rot, kräftig', '#C12E1F', 'Basic'], ['Magenta', '#EC008C', 'Basic'], ['Sonnenblumen-Gelb', '#FEC600', 'Basic'], ['Grün', '#61C680', 'Matte'], ['Bambusgrün', '#00AE42', 'Basic'],
  ['Eisblau', '#A3D8E1', 'Matte'], ['Türkis', '#00B1B7', 'Basic'], ['Marineblau', '#0078BF', 'Matte'], ['Kobaltblau', '#0056B8', 'Basic'], ['Nachtblau', '#0A2989', 'Basic'],
];
