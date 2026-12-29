# -*- coding: utf-8 -*-
"""
wunsch_daten.py – schreibt daten/wunsch.json: Schrift, Motive und Maße für die Vorschau der beiden Artikel mit eigenem Text aus dem
Programm (Untersetzer 17 „Disketten mit Wunschtext“ und Schraubdose 24 „Wunschdeckel“).

Alles kommt aus denselben Skripten wie die Druckdateien. So zeigt der Shop, was gedruckt wird, und nimmt nur Texte an, die das Programm auch
annimmt. Nach jeder Änderung an lib/wunschtext.py, dosenmotive.py, m24_… oder u17_… neu laufen lassen, danach node bauen.mjs:

    python werkzeuge/wunsch_daten.py <Pfad zu B_Modelle>        (Ordner in der OneDrive)
"""
import json
import math
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) < 2:
    sys.exit("Aufruf: python werkzeuge/wunsch_daten.py <Pfad zu B_Modelle>")
B = os.path.abspath(sys.argv[1])
sys.path.insert(0, os.path.join(B, "_generator", "modelle"))

import m24_schraubdose_wunsch as m24  # noqa: E402
from lib import geo, mindest, palette  # noqa: E402

wt, dm, m08 = m24.wt, m24.dm, m24.m08
CAP = wt.KLEINSTE                               # Umrisse bei 7,5 mm: Ob ein Text passt, entscheidet sich in dieser Größe
BLICK = 56.0                                    # Grad über der Waagerechten, aus denen das Bild der Dose aufgenommen ist (render/szenen2.py, leer_m24…)
# Farben unter den Namen, die im Programm stehen (programme/modelle/Schraubdose.cs, GRUND und BUNT)
FARBEN = {"Nachtblau": "Nachtblau", "Kobaltblau": "Kobaltblau", "Türkis": "Tuerkis", "Bambusgrün": "Bambusgruen", "Sonnenblumen-Gelb": "Sonnengelb", "Rot": "RotBasic",
          "Magenta": "Magenta", "Jadeweiß": "Jadeweiss", "Weiß": "Weiss", "Schwarz": "Schwarz"}
assert set(FARBEN.values()) == set(m24.GRUND) | set(m24.BUNT)


def zahl(v, n):
    v = round(float(v), n)
    return int(v) if v == int(v) else v


def schritte(r, mass, y=1):
    """Ring als ganze Zahlen im Raster `mass` mm: erster Punkt, danach die Schritte von Punkt zu Punkt (ohne doppelte Punkte)."""
    q = [(round(float(a) / mass), round(y * float(b) / mass)) for a, b in r]
    q = [p for i, p in enumerate(q) if p != q[i - 1]]
    return [q[0]] + [(b[0] - a[0], b[1] - a[1]) for a, b in zip(q, q[1:])]


def ringe(cs, fein=0.012):
    """Umriss eines Zeichens: je Ring eine flache Liste, Raster 0,01 mm, y nach oben."""
    return [[v for p in schritte(r, 0.01) for v in p] for r in cs.simplify(fein).to_polygons()]


def pfad(cs, fein=0.035):
    """SVG-Pfad im Raster 0,05 mm, y nach unten."""
    out = ""
    for r in cs.simplify(fein).to_polygons():
        a, *rest = schritte(r, 0.05, -1)
        out += f"M{a[0]} {a[1]}l" + " ".join(f"{x} {y}" for x, y in rest).replace(" -", "-") + "z"
    return out


def disketten():
    """Maße des Etiketts aus u17_…, ohne dessen Bibliothek zu laden (sie heißt genauso wie die der Modelle): in einem eigenen Python."""
    import subprocess
    code = ("import json, u17_disketten_wunschtext as u; print('JSON' + json.dumps(dict(etikett=u.ETIKETT, xt=u.XT, breite=u.BREITE, linien=u.LINIEN, "
            "y=[u.Y_TITEL, u.Y_ZEILE], cap=[u.CAP_TITEL, u.CAP_ZEILE], sperren=u.SPERREN)))")
    r = subprocess.run([sys.executable, "-c", code], cwd=os.path.join(B, "Untersetzer", "_generator", "sets"), capture_output=True, text=True, check=True)
    return json.loads(r.stdout.split("JSON")[1])


def schatten(koerper, g):
    """Umriss der Dose oder des Deckels, wie die Kamera ihn sieht: SVG-Pfad um die Mitte des Deckels, Raster 0,05 mm."""
    e = math.radians(BLICK)
    cs = koerper.rotate((BLICK - 90.0, 0.0, 0.0)).project().translate((0.0, -g.h_zu * math.cos(e)))
    aussen = max(cs.decompose(), key=lambda t: t.area())
    return pfad(geo.poly(max(aussen.to_polygons(), key=lambda r: abs(geo.poly(r).area()))), 0.03)


schrift = {}
for ch in wt.ZEICHEN:
    cs, vor = wt.zeichen(ch, CAP)
    schrift[ch] = [zahl(vor, 4), ringe(cs)]
leer = wt.zeichen(" ", CAP)[1]
motive = {}
for name, f in dm.MOTIVE.items():
    je = {}
    for k in "SML":
        m, a = f(k)
        je[k] = [pfad(m), pfad(a)]
    if name == "Kompassrose":
        for k in "SM":
            m, a = dm.kompassrose(k, punkte=False)
            je[k + "o"] = [pfad(m), pfad(a)]
    motive[name] = je
groessen = {g.key: dict(r=g.r, ring=g.motiv["ring"], linie=g.motiv["linie"], umriss=[schatten(m08.dose(g), g), schatten(m08.deckel(g), g)]) for g in m08.GROESSEN}
dose = dict(groessen=groessen, motive=motive, radius=dm.RADIUS, ringText=m24.RING_TEXT, capBogen=m24.CAP_BOGEN, winkelZeile=m24.WINKEL_ZEILE, winkelSumme=m24.WINKEL_SUMME,
            punkt=m24.PUNKT, mitteLuft=m24.MITTE_LUFT, capMitte=m24.CAP_MITTE, capSchreib=m24.CAP_SCHREIB, zeile2=m24.ZEILE_2)
farben = {name: palette.farbe(f) for name, f in FARBEN.items()}
daten = dict(cap=CAP, luft=wt.LUFT, leerzeichen=zahl(leer, 4), linie=mindest.LINIE, farben=farben, dose=dose, diskette=disketten(), schrift=schrift)
ziel = os.path.join(HIER, "..", "daten", "wunsch.json")
with open(ziel, "w", encoding="utf-8", newline="\n") as f:
    json.dump(daten, f, ensure_ascii=False, separators=(",", ":"))
punkte = sum(len(r) // 2 for _, rr in schrift.values() for r in rr)
print(f"{len(schrift)} Zeichen mit {punkte} Punkten, {len(motive)} Motive, {os.path.getsize(ziel) / 1024:.0f} kB")
