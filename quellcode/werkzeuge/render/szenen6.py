# -*- coding: utf-8 -*-
"""
szenen6.py – Bilder für die Tabletop-Figuren (fi_1 bis fi_5) und das Zubehör (fz_1 bis fz_6).

    node figuren.mjs --generator=<Pfad>             baut die Modelle mit dem Rechenkern des Generators (figuren/<name>.json und .bin)
    python szenen6.py 'fi_*' 'fz_*'                 rechnet die Bilder nach out/, je rund eine Minute. Danach node ../bilder.mjs
    python szenen6.py --klein=0.4 --proben=12 fi_1  schnell zum Ansehen, landet in probe/
"""
import json
import math
import os
import sys

import numpy as np

import szenen as z
import studio as st
from szenen import SZENEN, szene, karte, mitte, HIER
from szenen2 import spalte
from studio import R, T, filament, glatt, netz

# Kennung im Generator (figuren/src/core/params.js, PALETTE) -> Name in studio.FARBEN
FARBNAME = {"schwarz": "Schwarz", "grau": "Grau", "weiss": "Weiss", "beige": "Beige", "braun": "Dunkelbraun", "terrakotta": "Terrakotta", "rot": "Rot", "rotbasic": "RotBasic", "magenta": "Magenta", "rosa": "#E8AFCF", "gelb": "Sonnengelb",
            "gruen": "Gruen", "bambusgruen": "Bambusgruen", "dunkelgruen": "Dunkelgruen", "tuerkis": "Tuerkis", "eisblau": "Eisblau", "marineblau": "Marineblau", "kobaltblau": "Kobaltblau", "nachtblau": "Nachtblau"}


def modell(name, M=None, ohne=(), nur=None, farben=None, einzeln=False):
    """Figur auf ihrer Base oder ein Zubehör, zusammengebaut. ohne, nur: Namen der Teile; farben: andere Filamente; einzeln: Lage M ab der Drucklage."""
    M = M or T(0, 0, 0)
    j = json.load(open(os.path.join(HIER, "figuren", name + ".json")))
    b = open(os.path.join(HIER, "figuren", name + ".bin"), "rb").read()
    for t in j["teile"]:
        if t["name"] in ohne or (nur and t["name"] not in nur):
            continue
        for k in t["koerper"]:
            V = np.frombuffer(b, np.float32, k["nv"] * 3, k["op"]).reshape(-1, 3)
            F = np.frombuffer(b, np.uint32, k["ni"], k["oi"]).reshape(-1, 3).astype(np.int32)
            for m in ([None] if einzeln else t["lagen"]):
                netz(V, F, filament(FARBNAME[(farben or {}).get(k["farbe"], k["farbe"])]), M @ spalte(m) if m else M, name + "_" + t["name"], winkel=30)
    return j


def lage(x, y, dreh=0.0, hoch=0.0):
    return T(x, y, hoch) @ R("Z", dreh)


# ---------------------------------------------------------------- Requisiten: Würfel ohne Zahlen, einfarbig
def w20(x, y, d=20.0, farbe="#0A2989", dreh=0.0, z0=0.0):
    import trimesh
    m = trimesh.creation.icosahedron()
    V = np.asarray(m.vertices)
    n = m.face_normals[0]
    A = trimesh.geometry.align_vectors(n, [0, 0, -1])[:3, :3]          # auf einer Fläche liegend
    V = V @ A.T
    V *= d / (V[:, 2].max() - V[:, 2].min())
    V[:, 2] -= V[:, 2].min()
    ob = netz(V, m.faces, glatt(farbe, 0.28, 0.5, name="w20" + farbe), lage(x, y, dreh, z0), "w20", winkel=1)
    mod = ob.modifiers.new("f", "BEVEL"); mod.width = 0.5; mod.segments = 3
    return ob


def w6(x, y, d=14.0, farbe="#C12E1F", dreh=0.0, z0=0.0):
    st.runde_box(d, d, d, 1.6, glatt(farbe, 0.28, 0.5, name="w6" + farbe), lage(x, y, dreh, z0), "w6", fase=1.1)


# ---------------------------------------------------------------- Figuren
@szene("fi_1")
def fi_1():
    """Ritterin, Ork und Elf im Maßstab 32 mm"""
    modell("ritterin", lage(0, -16, -8))
    modell("ork", lage(-46, 8, 6))
    modell("elf", lage(45, 6, -14))
    mitte(24, 0.62, kontrast=1.35)
    st.kamera((-4, -4, 21), azim=-14, elev=15, abstand=9.0, brennweite=212)


@szene("fi_2")
def fi_2():
    """Dieselben drei von hinten: eigenes Bild auf der Rückseite"""
    modell("ritterin", lage(0, -16, 172))
    modell("ork", lage(46, 8, 186))
    modell("elf", lage(-45, 6, 166))
    mitte(24, 0.62, kontrast=1.35)
    st.kamera((4, -4, 21), azim=12, elev=15, abstand=9.0, brennweite=212)


@szene("fi_3")
def fi_3():
    """Beritten und Tiere: Ritterin zu Pferd, Wolfsreiter, Bär"""
    modell("pferderitter", lage(-36, 10, -12))
    modell("wolfsreiter", lage(42, 22, -18))
    modell("wolf", lage(-6, -56, -10))
    mitte(28, 0.72, kontrast=1.35)
    st.kamera((3, -6, 20), azim=-12, elev=24, abstand=9.0, brennweite=184)


@szene("fi_4")
def fi_4():
    """Goblin-Trupp mit Troll, vorn einer mit Namen auf der Base"""
    modell("troll", lage(4, 36, -4))
    for i, (x, y, d) in enumerate([(4, -38, -8), (-36, -22, 6), (42, -20, -14), (-52, 20, 4), (56, 22, -14)], 1):
        modell("goblin%d" % i, lage(x, y, d))
    mitte(24, 0.74, kontrast=1.35)
    st.kamera((0, -2, 20), azim=-10, elev=20, abstand=9.0, brennweite=204)


@szene("fi_5")
def fi_5():
    """Die drei Größen 32, 54 und 75 mm neben einer Karte im Scheckkartenformat"""
    modell("ritterin", lage(-70, -22, -6))
    modell("ritterin54", lage(-14, 4, -8))
    modell("ritterin75", lage(62, 22, -12))
    karte(8, -66, 12)
    mitte(40, 0.95, kontrast=1.3)
    st.kamera((2, -12, 38), azim=-14, elev=19, abstand=9.0, brennweite=134)


# ---------------------------------------------------------------- Zubehör
@szene("fz_1")
def fz_1():
    """Wachturm, davor zwei Figuren und Würfel (nicht dabei)"""
    modell("wachturm", lage(0, 20, -20))
    modell("ritterin", lage(-74, -24, 4))
    modell("skelett", lage(66, -70, -24))
    w20(-30, -86, 20, "#0A2989", 24)
    w6(4, -100, 14, "#C12E1F", 38)
    mitte(80, 1.2, kontrast=1.3)
    st.kamera((-4, -8, 84), azim=-4, elev=14, abstand=9.0, brennweite=119)


@szene("fz_2")
def fz_2():
    """Drachenschlund und Taverne"""
    modell("drache", lage(-76, 0, 14))
    modell("taverne", lage(80, 14, -24))
    w20(8, -84, 20, "#0A2989", 10)
    mitte(80, 1.45, kontrast=1.3)
    st.kamera((-3, -8, 82), azim=-8, elev=13, abstand=9.0, brennweite=101)


@szene("fz_3")
def fz_3():
    """Gelände: Mauern, Bäume und Ruinen mit Figuren"""
    modell("mauern", lage(-24, 34, -24))
    modell("baeume", lage(38, 96, -8))
    modell("ruinen", lage(90, -52, -22))
    modell("ork", lage(8, -96, 8))
    modell("elf", lage(-104, -56, 12))
    mitte(40, 1.7, kontrast=1.35)
    st.kamera((22, 2, 30), azim=-10, elev=28, abstand=10.0, brennweite=110)


@szene("fz_4")
def fz_4():
    """Für Würfel: Arena, Wappenbox, Fass und Kerker"""
    modell("arena", lage(22, 62, 8))
    modell("wappenbox", lage(-76, -52, 18))
    modell("fass", lage(98, -42, 0))
    modell("kerker", lage(20, -84, -22))
    w20(6, 76, 20, "#0A2989", 24, 4)
    w20(52, 44, 20, "#C12E1F", 70, 4)
    mitte(20, 1.6, kontrast=1.35)
    st.kamera((6, -6, 14), azim=-8, elev=38, abstand=10.0, brennweite=119)


@szene("fz_5")
def fz_5():
    """Spielhilfen: Marschblock mit Trupp, Zustandsringe, Messdolch"""
    B = lage(-30, 46, -8)
    modell("marschblock", B)
    for i, x in enumerate((-46, -15, 16, 47)):
        modell("goblin%d" % (2 + i % 4), B @ lage(x, -14, 0, -1.8), nur=("figur",))
        modell(("skelett", "zwerg", "skelett", "zwerg")[i], B @ lage(x, 16, 0, -1.8), nur=("figur",))
    ring = lambda n, x, y, d=0: modell("ringe", lage(x, y, d), nur=("Ring „%s“" % n,), einzeln=True)
    ring("brennt", 74, 22, 6); modell("ritterin", lage(74, 22, -8))
    ring("vergiftet", 22, -32, -4); modell("elf", lage(22, -32, -14))
    ring("geschützt", -34, -34, 10); ring("betäubt", 78, -42, -6)
    modell("klingen", lage(-8, -101, 97) @ R("Y", 180) @ T(0, -82, -3), nur=("Messdolch 6 Zoll",), einzeln=True)
    mitte(20, 1.1, kontrast=1.35)
    st.kamera((2, -20, 8), azim=-8, elev=33, abstand=10.0, brennweite=138)


@szene("fz_6")
def fz_6():
    """Wachturm neben einer Karte im Scheckkartenformat"""
    modell("wachturm", lage(-24, 10, -22))
    karte(74, -72, 14)
    mitte(80, 1.25, kontrast=1.3)
    st.kamera((14, -14, 76), azim=-10, elev=20, abstand=9.0, brennweite=112)


if __name__ == "__main__":
    import fnmatch
    proben, klein, aus, muster = None, 1.0, z.AUS, []
    for a in sys.argv[1:]:
        if a.startswith("--proben="):
            proben = int(a.split("=")[1])
        elif a.startswith("--klein="):
            klein = float(a.split("=")[1])
            aus = os.path.join(HIER, "probe")
        else:
            muster.append(a)
    for n in dict.fromkeys(n for m in muster for n in SZENEN if fnmatch.fnmatch(n, m)):
        z.laufen(n, proben, klein, aus)
