# Demo-Shop

Die Shop-Website als Demo zum Ausprobieren: Sortiment, Warenkorb, Kasse und die Seiten, auf denen Kunden ihre Stadtkarte, Reliefkarte, ihr Leuchtbild oder ihre runde Lampe selbst gestalten. **Hier wird nichts verkauft.** Bestellungen bleiben im Browser, jede Seite trägt oben einen Demo-Hinweis, und Suchmaschinen sind ausgesperrt.

**Online:** `https://fbw159.github.io/demo-shop/?code=…` (GitHub Pages, Branch `main`, Ordner `/ (root)`). Ohne Code landet man auf einer Eingangsseite. Der Code steht nicht hier, weil das Repo öffentlich ist. Er ist auch kein echter Schutz: Er sorgt nur dafür, dass niemand zufällig in der Demo landet.

**Neu am 30.12.2026:** Zu allem, was sich selbst gestalten lässt, gibt es in der Demo die fertige Projektdatei für Bambu Studio, siehe „Projektdateien zum Drucken“.

**Stand 30.12.2026**, Gestaltungsseiten aus dem [Generator 3D-Shop](https://github.com/fbw159/Generator_3D-Shop) 3.20.

---

## Aufbau

| Wo | Was |
|---|---|
| Hauptordner, `produkt/`, `gestalten/`, `druck/`, `css/`, `js/`, `bilder/`, `schriften/`, `dokumente/` | die fertige Seite. **Hier nichts von Hand ändern**, der nächste Bau überschreibt es |
| `quellcode/` | woraus sie gebaut wird |

Im `quellcode/`:

| Datei oder Ordner | Inhalt |
|---|---|
| `shop.json` | Name, Demo, Angaben fürs Impressum, Versandpreise, Lieferzeiten, Lohndruckpreise, was im Shop zu sehen ist (`zeige`) |
| `daten/produkte.mjs` | Artikel mit Preisen, Texten, Maßen und Sicherheitshinweisen. Unter `GESTALTEN` stehen Stadtkarte (SK), Reliefkarte (TO), Leuchtbild (LI) und runde Lampe (LI-L) mit ihren Größen und Aufpreisen |
| `seiten/` | Texte und Aufbau der Seiten. „Über uns“, „Kontakt“, „Material und Pflege“ und „Fragen und Antworten“ stehen in `seiten/texte.mjs`, die Seiten der selbst gestalteten Artikel in `seiten/gestalten.mjs` |
| `recht/` | Rechtstexte. Vorlage sind die Word-Dateien in der OneDrive |
| `js/`, `css/shop.css` | Warenkorb, Kasse, Vorschau mit Namen, Aussehen |
| `gestalten/` | macht aus den Kundenseiten des Generators die Gestaltungsseiten des Shops |
| `druck/` | rechnet im Browser die Projektdateien zum Drucken, siehe unten |
| `werkzeuge/` | Bilder umrechnen, Vorschaudaten aus den Modellordnern lesen, Zugangscode ändern |
| `pruefung/` | klickt sich im echten Browser durch den ganzen Shop |

**Nicht hier, sondern weiter in der OneDrive:** Modelle und Druckdateien, Preisliste, Produktliste, Rechtstexte als Word-Dateien. Die Programme der Modelle mit Wunschtext liegen nur verschlüsselt hier (`druck/programme.bin`).

## Etwas ändern

Am einfachsten Claude machen lassen, auch vom Handy: einen Chat mit diesem Repo öffnen, für Änderungen an den Gestaltungsseiten zusätzlich mit `Generator_3D-Shop`. Vorher den neuesten Stand holen, denn hier arbeiten zwei Leute. Was auf `main` liegt, ist nach ein bis zwei Minuten online.

```bash
cd quellcode
npm install                                                     # einmalig
node bauen.mjs                                                  # alles außer den Gestaltungsseiten
node bauen.mjs --generator=../../Generator_3D-Shop/quellcode    # auch die Gestaltungsseiten (im Generator vorher einmal: npm ci)
node pruefung/alles.mjs                                         # danach prüfen, dauert etwa zehn Minuten
```

- **Preis der Gestaltungsartikel geändert?** Mit `--generator` bauen, denn die Aufpreise stehen auch an den Knöpfen der Gestaltungsseiten.
- **Etwas aus- oder einblenden:** in `shop.json` unter `zeige`. `reliefkarte` und `lampe` nehmen den Artikel ganz aus dem Shop: Menü, Startseite, Sortiment, eigene Seite, Texte. Danach mit `--generator` bauen. `bilderrahmen` (für LED-Leuchtplatten) ist aus und hat noch keinen Preis.
- **Eine Farbe ist nicht da:** Schraubdose mit eigenem Deckel, Trikots, Schallplatten, Mondphasen und das eigene Set haben ihre Farben oben in `daten/produkte.mjs` (`DOSE`, `TRIKOTFARBEN`, `ETIKETTEN`, `KISTEN`, `SCHALEN`) oder in `varianten`.
- **Neuer Zugangscode:** `node werkzeuge/zugang.mjs <neuer code>`, dann bauen. Eingetragen wird nur eine Prüfsumme. Den Code nicht ins Repo und nicht in eine Commit-Nachricht schreiben.
- **Echte Fotos:** quadratisch als `quellcode/fotos/<Bildname>.jpg` ablegen, zum Beispiel `m01_1.jpg` für den Leuchtturm (die Namen stehen in `produkte.mjs` bei `bilder`), dann `node werkzeuge/bilder.mjs` und `node bauen.mjs`. Der Hinweis „Computeransicht“ verschwindet bei diesem Bild von selbst. Handyfotos enthalten oft den Aufnahmeort: vorher ohne Ortsdaten speichern, das Repo ist öffentlich.
- **Vorschau mit Namen:** `daten/wunsch.json`, `trikots.json` und `auslage.json` nicht von Hand ändern. `werkzeuge/wunsch_daten.py`, `trikot_daten.py` und `auslage_daten.py` lesen sie aus den Modellordnern der OneDrive.
- **Bilder:** Die Produktbilder entstehen aus den Druckdaten (`werkzeuge/render/`, Blender als Python-Modul `bpy`). Für Reliefkarte und Lampe rechnen `relief.mjs` und `lampe.mjs` die Modelle mit dem Generator.

**Gelb und gepunktet:** Gelbe Felder wie `[TELEFON]` fehlen noch in `shop.json` unter `angaben`. Gepunktet unterstrichen sind Werte, die in den Rechtstexten als Vorschlag stehen. Stimmen sie, `vorschlaegeBestaetigt` auf `true` setzen.

## Projektdateien zum Drucken

Nur in der Demo: Neben „In den Warenkorb“ steht **Projektdatei zum Drucken laden**. Heraus kommt die fertige `.3mf` für Bambu Studio, mit Platten, Farben und Druckeinstellungen wie aus der Werkstatt. Denselben Knopf gibt es im Warenkorb, und in der Bestell-ZIP liegt alles Selbstgestaltete im Ordner `Druckdateien`.

| Artikel | Wer rechnet | Dauer |
|---|---|---|
| Stadtkarte, Reliefkarte, Leuchtbild, runde Lampe | die Gestaltungsseite selbst, mit dem Rechenkern des Generators | wenige Sekunden |
| WLAN-Aufsteller, Organizer, Namensschild, Türschild, Herzschale, Lesezeichen, Spielkartenbox, Schraubdose, Disketten, Trikots, Schallplatten, Ihre Auswahl | `druck/`: die Python-Skripte aus der OneDrive, unverändert im Browser | 5 bis 45 Sekunden, beim ersten Mal lädt der Browser dazu rund 10 MB |
| fertige Artikel ohne eigene Angaben | niemand, ihre Datei liegt in der OneDrive. Der Arbeitszettel der Bestellung nennt den Ort (`daten/ablage.mjs`) | |

- **Werkstatt-Code:** Die Skripte sind unsere eigenen und liegen deshalb nur verschlüsselt im Repo. Jeder Browser braucht dafür einmal den Werkstatt-Code, am einfachsten über den Link `https://fbw159.github.io/demo-shop/?code=…#werkstatt=…`, sonst fragt der Knopf danach. Er ist lang und zufällig und **nicht** der Zugangscode der Demo: Der ist kurz, seine Prüfsumme steht in jeder Seite, damit wären die Skripte sofort offen. Den Werkstatt-Code nicht ins Repo und nicht in eine Commit-Nachricht schreiben. Stadtkarte, Reliefkarte, Leuchtbild und Lampe brauchen ihn nicht.
- **Aus- und einschalten:** in `shop.json` unter `demo` `druckdateien` auf `false`, dann mit `--generator` bauen. Ohne `demo` ist der Teil immer weg.
- **Modell geändert?** `node druck/packen.mjs <Ordner mit B_Modelle und „F_Modelle zur Prüfung“> <Werkstatt-Code>`, dann bauen und prüfen. Ohne Code denkt sich das Programm einen neuen aus, dann fragt jeder Browser einmal danach. Wer nur `druck/druck.py` oder `druck/ersatz/` ändert, muss auch neu packen, sonst warnt der Bau. Es braucht Python mit den Paketen des Modellgenerators (`B_Modelle/_generator/requirements.txt`).
- **Noch nicht drucken:** Hat ein Modell einen bekannten Fehler, steht es mit einem Satz in `WARTEN` (`druck/druck.py`). Die Seite zeigt ihn am Knopf, und in der Bestellung liegt er als `Druckdateien/VOR_DEM_DRUCK_ANSEHEN.txt`. Zurzeit ist das die Spielkartenbox: Ihr Schiebedeckel hält noch nicht fest, zuerst kommt die neue Passprobe.
- **Wie das geht:** `druck/arbeiter.js` startet Python im Browser (Pyodide) in einem eigenen Faden. `druck/ersatz/` ersetzt die großen Pakete, die es dort nicht gibt oder die zu schwer wären (manifold3d, matplotlib, scipy, Pillow), durch kleine Bausteine mit denselben Aufrufen. `druck/druck.py` ruft das Skript des Modells so auf wie „… erstellen.exe“. Kommt ein neues Modell dazu: Skript in `packen.py`, Aufruf in `druck.py` (`ARTEN`).
- **`druck/numpy.zip`** ist NumPy 2.6.0 für Pyodide (`numpy-2.6.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl` von PyPI), ohne Tests, `random`, `fft`, `polynomial`, `f2py` und Typangaben, sonst unverändert. Zusammen mit einer neuen Pyodide-Fassung erneuern.
- **Prüfen:** `WERKSTATT_CODE=<Code> node pruefung/alles.mjs druckdateien`. Ohne Code prüft es nur Knöpfe und Meldungen. Am 30.12.2026 mit dem Python der Werkstatt verglichen, 15 Aufträge aus allen zwölf Artikeln: gleiche Teile, Platten, Farben und Einstellungen, Volumen auf 0,02 mm³ gleich.

## Noch nicht angeschlossen

Bestellungen, Druckanfragen und Widerrufe verlassen den Browser nicht. Am Ende gibt es sie als ZIP-Datei zum Ansehen: mit allen Angaben, der Eingangsbestätigung für den Kunden, einem Arbeitszettel, den fertigen Projektdateien und den Auftragsdateien für den Generator. Der öffnet auch die ganze Bestell-ZIP: **Auftrag öffnen** wählen, bei mehreren selbst gestalteten Stücken fragt er, welches.

PayPal fehlt ebenfalls. Angeschlossen wird beides in `js/kasse.js`, Funktion `absenden`, dazu `js/druckauftrag.js` und `js/widerruf.js`. Vorher muss feststehen, auf welchem Webspace der Shop läuft. GitHub Pages ist nur für die Demo gedacht und erlaubt keinen echten Shop.

## Vor dem echten Start

1. Was noch nicht fertig ist, in `shop.json` unter `zeige` ausschalten, zum Beispiel Reliefkarte und Lampe.
2. Angaben in `shop.json` eintragen, Vorschläge in den Rechtstexten bestätigen.
3. Bestellungen anschließen, dann `bestellungenGehenRaus` auf `true`, `entwurf` auf `false` und `demo` auf `null` setzen. Damit verschwinden Demo-Hinweis, Zugangscode, die Sperre für Suchmaschinen und die Projektdateien zum Drucken. Vorher entscheiden, wo sie bei echten Bestellungen entstehen: Im Browser der Kunden geht es nur ohne die Skripte aus `druck/`, also bei uns nach dem Eingang. Der Bau bricht ab, solange das nicht zusammenpasst.
4. Mit `--generator` bauen, prüfen und den Hauptordner ohne `quellcode/` auf den eigenen Webspace legen.
5. Fotos der echten Drucke. Alle Bilder sind bisher am Computer entstanden und so beschriftet.
6. Den Gewährleistungshinweis der EU (`bilder/eu-gewaehrleistung.png` und das PDF in `dokumente/`) einmal frisch von der Seite der EU-Kommission laden.
7. Alles auf echten Handys durchspielen, iPhone und Android, die Karten mit echten Kartendaten.

## Früher

Bis zum 29.12.2026 lag hier die schlichte Kundenversion des Generators („3D-Shop_Kundenversion“). Ihr letzter Stand (3.18) ist der Commit [4ed2375](https://github.com/fbw159/demo-shop/tree/4ed2375). Ihr Quellcode liegt weiter in `Generator_3D-Shop` unter `quellcode/kunde`, daraus entstehen die Gestaltungsseiten.
