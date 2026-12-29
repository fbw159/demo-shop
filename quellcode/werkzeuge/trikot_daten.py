# -*- coding: utf-8 -*-
"""
trikot_daten.py – schreibt daten/trikots.json: Umriss, Muster, Ziffern, Buchstaben und Farben für die Vorschau der Untersetzer „Trikots“ (Set 18).

Alles kommt aus denselben Skripten wie die Druckdateien (trikots.py und kabine.py). So zeigt der Shop, was gedruckt wird, und nimmt nur Namen,
Nummern und Farben an, die das Skript auch annimmt. Nach jeder Änderung an den beiden neu laufen lassen, danach node bauen.mjs:

    python werkzeuge/trikot_daten.py <Ordner mit trikots.py>      (OneDrive: F_Modelle zur Prüfung/Untersetzer/Quellcode)
"""
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) < 2:
    sys.exit("Aufruf: python werkzeuge/trikot_daten.py <Ordner mit trikots.py>")
Q = os.path.abspath(sys.argv[1])
sys.path.insert(0, Q)

import kabine as kab  # noqa: E402
import trikots as t  # noqa: E402
from malen import geo, mindest, palfil, plus, rechteck, unt, versatz  # noqa: E402

KLEIN, GROSS, BREIT = 8.5, 10.0, 61.0           # Namen: kleinste und größte Höhe, Platz zwischen den Ärmeln (trikots.namenszug)
H = 46.0                                        # Höhe der Ziffern in den Daten; andere Größen rechnet die Seite um
# Zeichen, die sich in dieser Größe sauber drucken lassen – gemessen mit mindest.messen_flaeche() in 8,5 bis 10 mm. Bei : ? * @ # % „ " verschwindet
# etwas oder läuft zu, Ð Đ Ķ Ņ Ŗ ebenso.
ZEICHEN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÄÖÜÀÁÂÃÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕØŒÙÚÛÝŸĂĄĆČĎĖĘĚĞĢĮİŁĹĽĻŃŇŔŘŚŠŞŤŢŮŲŹŻŽ&’'.,-–!+/()"
# Farben zur Wahl: Name im Shop -> Name in lib/palette.py. Der Auftrag nennt sie genauso (trikots.FILAMENTNAMEN, FARBNAMEN)
FARBEN = {"Weiß": "Weiss", "Grau": "Grau", "Schwarz": "Schwarz", "Rot": "RotBasic", "Magenta": "Magenta", "Rosa": "Rosa", "Sonnenblumen-Gelb": "Sonnengelb",
          "Bambusgrün": "Bambusgruen", "Türkis": "Tuerkis", "Eisblau": "Eisblau", "Kobaltblau": "Kobaltblau", "Nachtblau": "Nachtblau"}


def zahl(v, n):
    v = round(float(v), n)
    return int(v) if v == int(v) else v


def schritte(r, mass, y=1):
    """Ring als ganze Zahlen im Raster `mass` mm: erster Punkt, danach die Schritte von Punkt zu Punkt (ohne doppelte Punkte)."""
    q = [(round(float(a) / mass), round(y * float(b) / mass)) for a, b in r]
    q = [p for i, p in enumerate(q) if p != q[i - 1]]
    return [q[0]] + [(b[0] - a[0], b[1] - a[1]) for a, b in zip(q, q[1:])] if len(q) > 2 else []


def ringe(cs, fein=0.012):
    """Umriss eines Zeichens: je Ring eine flache Liste, Raster 0,01 mm, y nach oben."""
    return [[v for p in schritte(r, 0.01) for v in p] for r in cs.simplify(fein).to_polygons()]


def pfad(cs, fein=0.03):
    """SVG-Pfad im Raster 0,05 mm, y nach unten."""
    out = ""
    for r in cs.simplify(fein).to_polygons():
        s = schritte(r, 0.05, -1)
        if s:
            a, *rest = s
            out += f"M{a[0]} {a[1]}l" + " ".join(f"{x} {y}" for x, y in rest).replace(" -", "-") + "z"
    return out


def huelle(cs):
    """Konvexe Hülle einer Ziffer als Punktliste in mm, ohne die vielen Punkte der runden Ecken."""
    r = max(cs.simplify(0.05).to_polygons(), key=len)
    return [[zahl(x, 2), zahl(y, 2)] for x, y in r]


def ziffern():
    out = {}
    for z in "0123456789":
        g, b = t.ziffer(z, H)
        voll = g if z == "1" else geo.CrossSection.batch_hull([g])
        out[z] = [zahl(b, 3), pfad(g), huelle(voll)]
    return out


def muster():
    """Je Muster: Fläche in der zweiten Farbe und davon der Teil auf den Ärmeln, der über dem Feld hinter Nummer und Name liegt."""
    out, aermel = {}, t.TEILE["aermel"]
    for name, schluessel in t.MUSTERNAMEN.items():
        g = t.MUSTER[schluessel]() ^ t.UMRISS
        if schluessel == "streifen":
            g = mindest._oeffnen(g - t.TEILE["naht"], 0.55)
        if schluessel == "nadelstreifen":            # die Seite setzt sie einzeln: [x, unten, oben], gekürzt um den Kragen
            g = mindest._oeffnen(g - versatz(t.TEILE["kragen"], 1.1), 0.66)
            b = [c.bounds() for c in g.decompose() if c.area() > 8.0]
            out[name] = {"art": schluessel, "striche": [[zahl((x0 + x1) / 2, 2), zahl(y0, 2), zahl(y1, 2)] for x0, y0, x1, y1 in sorted(b)]}
            continue
        out[name] = {"art": schluessel, "flaeche": pfad(g), "aermel": pfad(g ^ aermel)}
        if schluessel in t.UNRUHIG:
            out[name]["unruhig"] = True
        elif schluessel not in ("uni", "aermel", "seiten"):
            out[name]["grenze"] = True               # läuft hinter der Nummer durch: Kontur, wenn sie sich von der zweiten Farbe zu wenig abhebt
    out["Nadelstreifen"]["unruhig"] = True
    return out


def halter():
    """Die Kabine von vorn, so wie sie auf der Druckplatte liegt: dunkle Pfosten mit Schild, davor Bank und Haken in Weiß."""
    o = kab.kabine(t.UMRISS, "I", (2, 1), 6)
    schild = o.ys + kab.SCHILD / 2
    dunkel, hell = (next(p.mesh for p in o.parts if p.name == n) for n in ("Pfosten_und_Schild", "Bank_Haken_Schrift"))
    vorn = hell.project() - rechteck(0, schild, 60, kab.SCHILD - 0.5)          # ohne den Buchstaben auf dem Schild
    return {"dunkel": pfad(dunkel.project()), "hell": pfad(vorn), "schild": zahl(schild, 2), "platz": kab.BREIT - 10.0, "luft": kab.SCHILD - 2.4, "gross": 9.4, "klein": 8.5,
            "breite": kab.BREIT, "hoehe": zahl(o.hoch, 2)}


schrift = {}
for ch in ZEICHEN:
    g, vor = t.buchstabe(ch, KLEIN)
    schrift[ch] = [zahl(vor, 4), ringe(g)]
um, T = t.UMRISS, t.TEILE
daten = dict(
    kasten=[zahl(v, 2) for v in um.bounds()], umriss=pfad(um), punkte=[[zahl(x, 2), zahl(y, 2)] for x, y in um.simplify(0.06).to_polygons()[0]], rand=pfad(um - versatz(um, -unt.RAND)), teile={k: pfad(T[k]) for k in ("kragen", "buendchen", "aermel", "naht")},
    muster=muster(), ziffern=ziffern(), hoch=H, schrift=schrift, klein=KLEIN, gross=GROSS, breit=BREIT, luecke=t.LUECKE, lesbar=t.LESBAR, kabine=halter(),
    farben={name: palfil(f).color for name, f in FARBEN.items()})
for name in FARBEN:                                   # Der Auftrag muss jede Farbe unter ihrem Namen im Shop verstehen
    t.lesen(f"1; Uni; {name}, {name}, {'Schwarz' if name in ('Weiß', 'Grau', 'Rosa', 'Sonnenblumen-Gelb', 'Eisblau', 'Bambusgrün', 'Türkis') else 'Weiß'}")
ziel = os.path.join(HIER, "..", "daten", "trikots.json")
with open(ziel, "w", encoding="utf-8", newline="\n") as f:
    json.dump(daten, f, ensure_ascii=False, separators=(",", ":"))
print(f"{len(schrift)} Zeichen, {len(daten['muster'])} Muster, {len(FARBEN)} Farben, {os.path.getsize(ziel) / 1024:.0f} kB")
