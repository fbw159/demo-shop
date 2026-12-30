// Wo in der OneDrive die fertige Projektdatei eines festen Artikels liegt (für den Arbeitszettel). Die Dateien selbst gehören nicht ins Repository.
// Schlüssel ist die Artikelnummer, bei Größen und Farben die der Fassung. Ordner aus B_Modelle, bei neuen Artikeln hier ergänzen.
const M = (ordner, ...dateien) => dateien.map((d) => `B_Modelle\\${ordner}\\${d}.3mf`);
const U = (ordner, name) => M(`Untersetzer\\${ordner}`, name, `${name}_Halter`);
const DOSE = { M08K: 'Schraubdose_Kompass_58mm_klein', M08M: 'Schraubdose_Kompass_78mm_mittel', M08G: 'Schraubdose_Kompass_98mm_gross' };
export const ABLAGE = {
  M01: M('01_Leuchtturm_Hafenlicht', 'Leuchtturm_Hafenlicht'), R03: M('Rostock\\03_Leuchtturm_Warnemuende', 'Leuchtturm_Warnemuende'), M06: M('06_Liegestuhl_Handyhalter', 'Liegestuhl_Handyhalter'),
  ...Object.fromEntries(Object.entries(DOSE).map(([k, d]) => [k, M('08_Schraubdose_Kompass', d)])), M08S: M('08_Schraubdose_Kompass', ...Object.values(DOSE)),
  M14: M('14_Kabelhalter_Set', 'Kabelhalter_Set'), M14L: M('14_Kabelhalter_Set', 'Kabelhalter_Set_mit_Loechern'), M14G: M('14_Kabelhalter_Set', 'Kabelhalter_Set_gemischt'), M15: M('15_Kopfhoererhalter', 'Kopfhoererhalter'), M16: M('16_Batteriespender', 'Batteriespender'),
  U01: U('01_Formen_und_Farben', 'Formen_und_Farben'), U02: U('02_Op_Art', 'Op_Art'), U03: U('03_Mondphasen', 'Mondphasen'),
  U03S: ['', '_Halter'].map((h) => `F_Modelle zur Prüfung\\Untersetzer\\Mondphasen_Schwarz\\Mondphasen_Schwarz${h}.3mf`), U04: U('04_Schallplatten', 'Schallplatten'),
  U05: U('05_Technische_Zeichnung', 'Technische_Zeichnung'), U06: U('06_Schaltzeichen', 'Schaltzeichen'), U07: U('07_Elemente', 'Elemente'), U08: U('08_Disketten', 'Disketten'),
  U09: U('09_Pixel_Arcade', 'Pixel_Arcade'), U10: U('10_Game_On', 'Game_On'), U11: U('11_Molekuele_im_Glas', 'Molekuele_im_Glas'), U12: U('12_Unterm_Mikroskop', 'Unterm_Mikroskop'),
  U13: U('13_Naturgesetze', 'Naturgesetze'), U14: U('14_Unendlich_schoen', 'Unendlich_schoen'), U15: U('15_Hallo_Welt', 'Hallo_Welt'), U16: M('Untersetzer\\16_Kueste', 'Kueste'),
};
