# -*- coding: utf-8 -*-
"""Alle Produktszenen der Shop-Seite. Aufruf: python szenen.py <name|muster> … (siehe SZENEN)."""
import fnmatch
import glob
import json
import math
import os
import re
import sys
import time

HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HIER)
WURZEL = os.path.dirname(HIER)
GEN = os.path.join(WURZEL, "gen")
STL = os.path.join(WURZEL, "stl")
AUS = os.path.join(HIER, "out")
sys.path.insert(0, os.path.join(GEN, "modelle"))
sys.path.insert(0, GEN)

import numpy as np
import studio as st
from studio import R, T, filament, glatt, netz, stl
from mathutils import Matrix, Vector

SZENEN = {}
KANTE = 1080


def szene(name, breite=KANTE, hoehe=KANTE):
    def deko(f):
        SZENEN[name] = (f, breite, hoehe)
        return f
    return deko


def farbe_aus(datei):
    return re.search(r"__F\d+-(\w+)\.stl$", datei).group(1)


def teile(ordner, objekt, matrix=None, farbe=None, ohne=(), stoff="", **mat):
    """Alle Farbteile eines Objekts laden: <objekt>__<Teil>__F#-Farbe.stl; stoff="PETG " nimmt die Farben der Untersetzer (studio.FARBEN)."""
    obs = []
    for f in sorted(glob.glob(os.path.join(STL, ordner, objekt + "__*__F*.stl"))):
        teil = os.path.basename(f).split("__")[1]
        if teil in ohne:
            continue
        n = farbe or stoff + farbe_aus(f)
        kw = dict(mat)
        if n == "Jadeweiss":
            kw.setdefault("schein", 0.0)
        obs.append(netz(*stl(f), filament(n, **kw), matrix, name=objekt + "_" + teil))
    assert obs, (ordner, objekt)
    return obs


def aus_manifold(m, material, matrix=None, name="mf"):
    from lib import geo
    V, F = geo.mesh_arrays(m)
    return netz(V, F, material, matrix, name)


def karte(x, y, dreh=18, z=0.0):
    """Größenvergleich: neutrale Karte im Scheckkartenformat (85,6 × 54 × 0,8 mm), liegt flach."""
    M = T(x, y, z) @ R("Z", dreh)
    st.runde_box(85.6, 54.0, 0.8, 3.2, glatt("#F4F6F7", 0.35, 0.5, name="karte"), M, "karte", fase=0.15)
    st.runde_box(70.0, 7.0, 0.12, 0.8, glatt("#AEB9C1", 0.5, 0.3, name="karte2"), M @ T(0, 14, 0.78), "karte_streifen", fase=0)
    st.runde_box(12.0, 9.0, 0.12, 1.6, glatt("#C9B37A", 0.35, 0.6, 0.4, name="karte3"), M @ T(-28, -8, 0.78), "karte_chip", fase=0)


def mitte(z, r, **kw):
    st.licht((0, 0, z * st.S), r, **kw)


# ---------------------------------------------------------------- 01 Leuchtturm „Hafenlicht“
O1 = "01_Leuchtturm_Hafenlicht"


def teelicht(x=0, y=0, z=0.0, an=False):
    """LED-Teelicht ohne Marke: weißer Becher, kleine Kunststoffflamme."""
    import trimesh
    M = T(x, y, z)
    b = trimesh.creation.cylinder(18.8, 17.0, sections=96); b.apply_translation((0, 0, 8.5))
    netz(b.vertices, b.faces, glatt("#F1F1EC", 0.45, 0.4, name="tl"), M, "tl")
    d = trimesh.creation.cylinder(16.6, 0.6, sections=96); d.apply_translation((0, 0, 17.0))
    netz(d.vertices, d.faces, glatt("#E4E4DC", 0.6, 0.3, name="tl2"), M, "tl2")
    t = np.linspace(0, np.pi, 24)
    r = 3.6 * np.sin(t) ** 0.8 * (1 - 0.35 * (t / np.pi))
    z_ = 17.0 + 15.0 * t / np.pi
    f = trimesh.creation.revolve(np.c_[r, z_], sections=32)
    m = st.leuchtend((1.0, 0.62, 0.22), 60.0) if an else glatt("#F6D79A", 0.35, 0.5, name="fl")
    netz(f.vertices, f.faces, m, M, "flamme")


def turm01(dach=True, zyl=True, licht_an=None, M=None):
    M = M or T(0, 0, 0)
    teile(O1, "Turm", M)
    if zyl:
        netz(*stl(f"{STL}/{O1}/Lichtzylinder__Lichtzylinder__F4-Jadeweiss.stl"),
             filament("Jadeweiss", leuchtet=licht_an) if licht_an else filament("Jadeweiss"), M @ T(0, 0, 132))
    if dach:
        teile(O1, "Dach", M @ T(0, 0, 172.2))


@szene("m01_1")
def m01_1():
    turm01()
    mitte(95, 1.2)
    st.kamera((0, 0, 97), azim=-22, elev=9, abstand=9.0, brennweite=118)
    return dict(achse=(0, 0), hoehe=199)


@szene("m01_3")
def m01_3():
    """Offen: Dach daneben, Teelicht im Lichtzylinder."""
    turm01(dach=False, zyl=False)
    netz(*stl(f"{STL}/{O1}/Lichtzylinder__Lichtzylinder__F4-Jadeweiss.stl"), filament("Jadeweiss"), T(66, 6, 0))
    teile(O1, "Dach", T(72, -58, 0))
    teelicht(0, 0, 132)
    mitte(80, 1.25)
    st.kamera((24, -10, 80), azim=-20, elev=30, abstand=9.0, brennweite=112)


@szene("m01_4")
def m01_4():
    turm01()
    karte(70, -52, 16)
    mitte(95, 1.25)
    st.kamera((22, -10, 92), azim=-20, elev=15, abstand=9.0, brennweite=108)
    return dict(achse=(0, 0), hoehe=199)


# ---------------------------------------------------------------- 06 Liegestuhl
O6 = "06_Liegestuhl_Handyhalter"


def liegestuhl(M=None):
    import m06_liegestuhl as m6
    M = M or T(0, 0, 0)
    auf = R("X", 90)
    teile(O6, "Tuch", M @ auf)
    for obj, vor in (("Rahmen_1", T(0, m6.T_RAHMEN + 0.3, 0) @ auf), ("Rahmen_2", T(0, -m6.BREITE - 0.3, 0) @ auf @ R("Z", 180))):
        teile(O6, obj, M @ vor)
    i = 1
    for p in (m6.PB, m6.PT):
        teile(O6, "Duebel_%d" % i, M @ T(p[0], m6.T_RAHMEN + 0.3 + m6.H_KOPF, p[1]) @ auf)
        teile(O6, "Duebel_%d" % (i + 1), M @ T(p[0], -m6.BREITE - 0.3 - m6.T_RAHMEN - m6.H_KOPF, p[1]) @ R("X", -90))
        i += 2


def handy06(quer, M):
    import m06_liegestuhl as m6
    aus_manifold(m6.handy(quer), glatt("#1B1F26", 0.32, 0.5, name="handy"), M, "handy")
    # Bildschirm: schlichte Uhr-Ansicht als leicht leuchtende Fläche
    b, h = (76.0, 160.0) if not quer else (160.0, 76.0)
    vor = (m6.T_TUCH / 2 + 0.3) if not quer else (m6.B_HOLM / 2 - (m6.R_STAB - m6.T_TUCH / 2) + 0.3)
    U, V = m6.U, m6.V
    o = m6.P0 + U * (m6.T_TUCH / 2 + 0.3) + V * vor
    S_ = Matrix(((U[0], V[0], 0, o[0]), (0, 0, 1, -m6.BREITE / 2 - b / 2), (U[1], V[1], 0, o[1]), (0, 0, 0, 1)))
    # lokale Lage: x = Länge, y = Dicke, z = Breite; Bildschirm knapp vor der Vorderseite (y = 9)
    # Bild: x' nach rechts (Breite), y' nach oben (Länge)
    dreh = Matrix(((0, 1, 0, h / 2), (0, 0, 1, 9.12), (1, 0, 0, b / 2), (0, 0, 0, 1)))
    st.bildplatte(b - 6, h - 6, 6.0, st.bildflaeche(os.path.join(HIER, "tex", "quer.png" if quer else "hoch.png")), M @ S_ @ dreh, "schirm")


@szene("m06_1")
def m06_1():
    M = R("Z", -128) @ T(0, 42, 0)
    liegestuhl(M)
    handy06(False, M)
    mitte(60, 1.25)
    st.kamera((0, 0, 74), azim=-20, elev=15, abstand=9.0, brennweite=136)


@szene("m06_2")
def m06_2():
    M = R("Z", -128) @ T(0, 42, 0)
    liegestuhl(M)
    mitte(55, 1.15)
    st.kamera((0, 0, 52), azim=-20, elev=17, abstand=9.0, brennweite=160)


@szene("m06_3")
def m06_3():
    M = R("Z", -128) @ T(0, 42, 0)
    liegestuhl(M)
    handy06(True, M)
    mitte(55, 1.2)
    st.kamera((0, 0, 54), azim=-20, elev=15, abstand=9.0, brennweite=136)


# ---------------------------------------------------------------- 08 Schraubdose
O8 = "08_Schraubdose_Kompass"
DOSE = {"klein": (29.0, 41.4), "mittel": (39.0, 57.4), "gross": (49.0, 73.4)}


def dose(g, M, offen=None):
    """Dose mit Deckel; offen = eigene Matrix für den Deckel."""
    import m08_schraubdose as m8
    gr = [x for x in m8.GROESSEN if x.key == g][0]
    teile(O8, "Dose_" + g, M)
    zu = R("X", 180) @ T(0, 0, -gr.h_zu)
    teile(O8, "Deckel_" + g, (M @ zu) if offen is None else offen)
    return gr


@szene("m08_1")
def m08_1():
    dose("gross", T(-34, 34, 0) @ R("Z", 12))
    dose("mittel", T(58, 8, 0) @ R("Z", -8))
    dose("klein", T(6, -52, 0) @ R("Z", 6))
    mitte(35, 1.2)
    st.kamera((8, -6, 28), azim=-14, elev=36, abstand=9.0, brennweite=132)


@szene("m08_2")
def m08_2():
    """Offen: Deckel lehnen an den Dosen."""
    import m08_schraubdose as m8
    for g, x, y in (("gross", -58, 26), ("mittel", 42, 16)):
        gr = [q for q in m8.GROESSEN if q.key == g][0]
        teile(O8, "Dose_" + g, T(x, y, 0))
        r = gr.r
        w = 62
        zu = R("X", 180)
        # Deckel steht auf der Kante und lehnt an der Dose; Kompass zeigt nach vorn
        h = r * math.sin(math.radians(w))
        teile(O8, "Deckel_" + g, T(x + 6, y - r - 30, h + 1.0) @ R("X", w) @ zu)
    mitte(35, 1.2)
    st.kamera((-2, -18, 34), azim=-16, elev=26, abstand=9.0, brennweite=128)


def dose_einzeln(g, bw):
    gr = dose(g, R("Z", 10))
    karte(gr.r + 42, -gr.r - 14, 14)
    mitte(gr.h_zu / 2, 1.0)
    st.kamera((gr.r * 0.55 + 20, -gr.r * 0.3 - 6, gr.h_zu * 0.40), azim=-14, elev=34, abstand=9.0, brennweite=bw)
    return dict(achse=(0, -gr.r), hoehe=gr.h_zu)


@szene("m08_k")
def m08_k():
    return dose_einzeln("klein", 156)


@szene("m08_m")
def m08_m():
    return dose_einzeln("mittel", 140)


@szene("m08_g")
def m08_g():
    return dose_einzeln("gross", 125)


# ---------------------------------------------------------------- 24 Schraubdose mit eigenem Deckel
def wunschdose(M, offen=None, nur_deckel=False, **wahl):
    """Dose „Wunschdeckel“ frisch aus dem Generator; wahl = Größe, Motiv, Text und Farben wie in m24_schraubdose_wunsch.projekt()."""
    import m08_schraubdose as m8
    import m24_schraubdose_wunsch as m24
    x = m24.projekt(**wahl)[2]
    g, dose_f = x["g"], wahl.get("dose", "Kobaltblau")
    farbe = {"deckel": wahl.get("deckel") or dose_f, "motiv": wahl.get("m_farbe", "Weiss"), "akzent": wahl.get("a_farbe", "RotBasic")}
    if not nur_deckel:
        aus_manifold(m8.dose(g), filament(dose_f), M, "Dose")
    zu = M @ R("X", 180) @ T(0, 0, -g.h_zu) if offen is None else offen
    for name, k, rolle in x["teile"]:                        # in Druckposition wie im Generator: Sichtseite unten
        aus_manifold(k.rotate((180, 0, 0)).translate((0, 0, g.h_zu)), filament(farbe[rolle]), zu, name)
    return g


KLEIN24 = dict(groesse="klein", motiv="Anker", dose="Sonnengelb", m_farbe="Kobaltblau", a_farbe="RotBasic")
MITTEL24 = dict(groesse="mittel", motiv="Herz", zeile1="Lotta & Ben", zeile2="14.02.2027", dose="RotBasic", m_farbe="Weiss", a_farbe="Weiss")
GROSS24 = dict(groesse="gross", motiv="Segelboot", zeile1="Käpt’n Jörn", zeile2="Müritz 2026", dose="Kobaltblau", m_farbe="Weiss", a_farbe="Sonnengelb")


@szene("m24_1")
def m24_1():
    """Die drei Muster des Modells: je Größe eine Dose mit anderem Motiv."""
    wunschdose(T(-33, 32, 0) @ R("Z", 8), **GROSS24)
    wunschdose(T(60, 4, 0) @ R("Z", -8), **MITTEL24)
    wunschdose(T(10, -57, 0) @ R("Z", 4), **KLEIN24)
    mitte(35, 1.2)
    st.kamera((9, -8, 26), azim=-6, elev=47, abstand=9.0, brennweite=136)


@szene("m24_2")
def m24_2():
    """Alle sieben Motive und ein Deckel nur mit Text, von oben. Die Deckel liegen ohne Dose auf dem Boden, sonst werfen sie lange Schatten."""
    w = [[dict(motiv="Kompassrose", dose="Kobaltblau", a_farbe="RotBasic"), dict(motiv="Segelboot", dose="Tuerkis", m_farbe="Weiss", a_farbe="RotBasic"), dict(motiv="Herz", dose="Jadeweiss", m_farbe="RotBasic", a_farbe="Magenta")],
         [dict(motiv="Wellen", dose="Nachtblau", m_farbe="Weiss", a_farbe="Tuerkis"), dict(motiv="nur Text", zeile1="Omas", zeile2="Nähzeug", schreib=True, dose="Magenta")],
         [dict(motiv="Anker", dose="RotBasic", a_farbe="Sonnengelb"), dict(motiv="Sonne überm Meer", dose="Nachtblau", a_farbe="Sonnengelb"), dict(motiv="Steuerrad", dose="Sonnengelb", m_farbe="Schwarz", a_farbe="RotBasic")]]
    for z, reihe in enumerate(w):
        for s, e in enumerate(reihe):
            wunschdose(T((s - (len(reihe) - 1) / 2) * 90, (1 - z) * 84, -44.0), groesse="mittel", nur_deckel=True, **e)
    mitte(5, 1.6)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=306)


@szene("m24_3")
def m24_3():
    """Offen: Der Deckel lehnt an der Dose, Dose und Deckel in zwei Farben, nur Text in Schreibschrift."""
    e = dict(groesse="gross", motiv="nur Text", zeile1="Omas", zeile2="Nähzeug", schreib=True, dose="Tuerkis", deckel="Jadeweiss", m_farbe="Nachtblau")
    import m08_schraubdose as m8
    r, w = 49.0, 62
    wunschdose(T(-22, 22, 0), offen=T(-12, 22 - r - 32, r * math.sin(math.radians(w)) + 1.0) @ R("X", w) @ R("X", 180), **e)
    wunschdose(T(66, -18, 0) @ R("Z", -6), groesse="klein", motiv="nur Text", zeile1="Kabel", dose="Kobaltblau", m_farbe="Weiss")
    mitte(35, 1.2)
    st.kamera((8, -20, 33), azim=-8, elev=32, abstand=9.0, brennweite=140)


def wunsch_einzeln(e, bw):
    g = wunschdose(R("Z", 4), **e)
    karte(g.r + 42, -g.r - 14, 14)
    mitte(g.h_zu / 2, 1.0)
    st.kamera((g.r * 0.55 + 20, -g.r * 0.3 - 6, g.h_zu * 0.40), azim=-8, elev=44, abstand=9.0, brennweite=bw)
    return dict(achse=(0, -g.r), hoehe=g.h_zu)


@szene("m24_k")
def m24_k():
    return wunsch_einzeln(KLEIN24, 156)


@szene("m24_m")
def m24_m():
    return wunsch_einzeln(MITTEL24, 140)


@szene("m24_g")
def m24_g():
    return wunsch_einzeln(GROSS24, 125)


# ---------------------------------------------------------------- 10 WLAN-Aufsteller
O10 = "10_WLAN_QR_Aufsteller"


def steh_im_fuss(h, t, tiefe, h_fuss=15.0, neig=12.0):
    return T(0, -4.0, h_fuss - tiefe + 0.6) @ R("X", -neig) @ T(0, t / 2, h / 2) @ R("X", 90)


def wlan(M=None):
    M = M or T(0, 0, 0)
    teile(O10, "Fuss", M)
    teile(O10, "Schild", M @ steh_im_fuss(130.0, 3.0, 10.0) @ T(0, 0, 3.0) @ R("Y", 180))


@szene("m10_1")
def m10_1():
    wlan()
    mitte(70, 1.15)
    st.kamera((0, 0, 68), azim=-20, elev=10, abstand=9.0, brennweite=150)
    return dict(achse=(0, 0), hoehe=134)


@szene("m10_2")
def m10_2():
    wlan(R("Z", 8))
    karte(66, -62, 12)
    mitte(70, 1.2)
    st.kamera((22, -16, 58), azim=-24, elev=22, abstand=9.0, brennweite=127)


# ---------------------------------------------------------------- 11 Organizer
O11 = "11_Schreibtisch_Organizer_Welle"


def stift(x, y, z0, neig, richt, laenge, farbe, r=3.6, spitze=True):
    import trimesh
    M = T(x, y, z0) @ R("Z", richt) @ R("Y", neig)
    k = trimesh.creation.cylinder(r, laenge, sections=6)
    k.apply_translation((0, 0, laenge / 2))
    netz(k.vertices, k.faces, glatt(farbe, 0.42, 0.45, name="stift"), M, "stift")
    if spitze:
        c = trimesh.creation.cone(r * 0.98, 15.0, sections=24); c.apply_translation((0, 0, laenge))
        netz(c.vertices, c.faces, glatt("#D9B98C", 0.6, 0.3, name="holz"), M, "holz")
        c2 = trimesh.creation.cone(r * 0.32, 5.0, sections=16); c2.apply_translation((0, 0, laenge + 10.2))
        netz(c2.vertices, c2.faces, glatt(farbe, 0.5, 0.4, name="mine"), M, "mine")


@szene("m11_1")
def m11_1():
    teile(O11, "Organizer")
    mitte(45, 1.2)
    st.kamera((0, 0, 42), azim=-26, elev=20, abstand=9.0, brennweite=150)
    return dict(achse=(-75, -32), hoehe=92)


@szene("m11_2")
def m11_2():
    teile(O11, "Organizer")
    for a in ((-62, -6, 3, -5, 10, 158, "#C12E1F"), (-46, 12, 3, 7, -20, 164, "#0A2989"), (-52, 14, 3, 4, 120, 150, "#FEC600"),
              (-36, -10, 3, 9, 30, 146, "#1C7A4B"), (-66, 16, 3, 3, 200, 168, "#22262b")):
        stift(*a)
    import trimesh
    for x, y, d, c in ((44, 8, 20, "#F1F1EC"), (58, -8, -30, "#F1F1EC")):          # zwei Radiergummis im flachen Fach
        st.runde_box(26, 14, 9, 2.0, glatt(c, 0.6, 0.3, name="radierer"), T(x, y, 3) @ R("Z", d), "radierer", fase=0.8)
    stift(2, 4, 3, 8, 90, 96, "#4B5A67", r=5.0, spitze=False)
    stift(12, -8, 3, 5, 200, 92, "#D7DEE3", r=5.0, spitze=False)
    mitte(70, 1.3)
    st.kamera((0, 0, 74), azim=-22, elev=20, abstand=9.0, brennweite=116)


# ---------------------------------------------------------------- 12 Namensschild
O12 = "12_Tisch_Namensschild"


@szene("m12_1")
def m12_1():
    teile(O12, "Fuss")
    teile(O12, "Schild", steh_im_fuss(56.0, 3.0, 9.0))
    mitte(35, 1.15)
    st.kamera((0, 0, 28), azim=-20, elev=12, abstand=9.0, brennweite=138)


@szene("m12_2")
def m12_2():
    teile(O12, "Fuss")
    teile(O12, "Schild", steh_im_fuss(56.0, 3.0, 9.0))
    karte(76, -66, 8)
    mitte(35, 1.15)
    st.kamera((20, -20, 22), azim=-26, elev=30, abstand=9.0, brennweite=120)


# ---------------------------------------------------------------- 13 Türschild (an der Wand)
O13 = "13_Tuerschild_Bullauge"


def wand(farbe="#D5DFE4", y=0.0):
    import bpy
    me = bpy.data.meshes.new("wand")
    me.from_pydata([(-30, y, -30), (30, y, -30), (30, y, 30), (-30, y, 30)], [], [(0, 1, 2, 3)])
    ob = bpy.data.objects.new("wand", me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(glatt(farbe, 0.95, 0.05, name="wand"))
    ob.is_shadow_catcher = True
    return ob


def ohne_boden():
    import bpy
    ob = bpy.data.objects.get("sf")
    if ob:
        bpy.data.objects.remove(ob)


def schraube13(x, z, y):
    import trimesh
    k = trimesh.creation.cylinder(4.0, 1.0, sections=48)
    netz(k.vertices, k.faces, glatt((0.55, 0.56, 0.58), 0.28, 0.6, 1.0, name="stahl"), T(x, y, z) @ R("X", 90), "kopf")
    for a in (20, 110):
        st.runde_box(5.4, 1.0, 0.7, 0.2, glatt("#1a1c1f", 0.7, 0.2, name="kreuz"), T(x, y - 0.35, z) @ R("X", 90) @ R("Z", a), "kreuz", fase=0)


@szene("m13_1")
def m13_1():
    ohne_boden(); wand()
    teile(O13, "Tuerschild", R("X", 90))
    schraube13(73, 0, -3.9); schraube13(-73, 0, -3.9)
    st.licht((0, -0.2, 0), 1.2)
    st.kamera((0, 0, 0), azim=-20, elev=8, abstand=9.0, brennweite=150)


@szene("m13_2")
def m13_2():
    teile(O13, "Tuerschild", T(0, 0, 0))
    karte(74, -96, 10)
    mitte(5, 1.2)
    st.kamera((24, -26, 0), azim=-16, elev=46, abstand=9.0, brennweite=122)


# ---------------------------------------------------------------- 14 Kabelhalter
O14 = "14_Kabelhalter_Set"


def schlauch(punkte, r, material):
    """Kabel als Kurve (Punkte in mm)."""
    import bpy
    cu = bpy.data.curves.new("kabel", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r * st.S
    cu.bevel_resolution = 6
    cu.resolution_u = 24
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(punkte) - 1)
    for bp, p in zip(sp.bezier_points, punkte):
        bp.co = Vector(p) * st.S
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    cu.materials.append(material)
    ob = bpy.data.objects.new("kabel", cu)
    bpy.context.collection.objects.link(ob)
    return ob


def kabelhalter(art, x, y, d=0, loch=False, z=0.0, schrauben=()):
    """Halter für 1, 3 oder 5 Kabel; loch = mit Schraublöchern, schrauben = Nummern der Kanäle, in denen eine Senkkopfschraube steckt."""
    M = T(x, y, z) @ R("Z", d) @ T(0, 7, 0) @ R("X", 90)
    teile(O14, "Kabelhalter_%der_%s%d" % (art, "Loch_" if loch else "", {1: 1, 3: 5, 5: 7}[art]), M)
    if schrauben:
        import m14_kabelhalter as m
        koerper, _ = m.schraube()
        for i in schrauben:
            aus_manifold(koerper, glatt((0.80, 0.60, 0.26), 0.34, 0.6, 0.85, name="schraube"), M @ T(m.mitte(art, i), 0, 0), "schraube")       # gelb verzinkt


@szene("m14_1")
def m14_1():
    for a in ((5, -50, 0, 0), (5, 40, 36, 0), (3, 28, 4, 0), (3, 76, 4, 0), (1, 14, -28, 0), (1, 38, -28, 0), (1, 62, -28, 0), (1, 86, -28, 0)):
        kabelhalter(*a)
    dunkel, hell, rot = glatt("#23272d", 0.5, 0.4, name="k1"), glatt("#EEF0F0", 0.45, 0.4, name="k2"), glatt("#C12E1F", 0.45, 0.4, name="k3")
    for x, m, s_ in ((-73, dunkel, -10), (-61.5, hell, -5), (-50, rot, 0), (-38.5, dunkel, 5)):
        schlauch([(x + s_ * 1.4, -230, 2.4), (x + s_ * 0.6, -60, 2.5), (x, -8, 5.7), (x, 0, 5.7), (x, 8, 5.7), (x + s_ * 0.6, 60, 2.5), (x + s_ * 2.2, 240, 2.4)], 2.2, m)
    mitte(5, 1.0)
    st.kamera((10, 2, 4), azim=-16, elev=40, abstand=9.0, brennweite=160)


@szene("m14_2")
def m14_2():
    kabelhalter(3, 0, 0)
    dunkel, hell = glatt("#23272d", 0.5, 0.4, name="k1"), glatt("#EEF0F0", 0.45, 0.4, name="k2")
    schlauch([(-11.5, -140, 2.3), (-11.5, -50, 2.6), (-11.5, -8, 5.7), (-11.5, 0, 5.7), (-11.5, 8, 5.7), (-10, 50, 2.4), (0, 160, 2.4)], 2.25, dunkel)
    schlauch([(0, -140, 2.3), (0, -46, 2.6), (0, -8, 5.7), (0, 0, 5.7), (0, 8, 5.7), (3, 54, 2.4), (16, 160, 2.4)], 2.0, hell)
    mitte(6, 0.7)
    st.kamera((0, 0, 5), azim=-26, elev=26, abstand=9.0, brennweite=480)


def satz14(loch):
    """Die acht Halter eines Sets auf einem Brett; loch = welche davon Schraublöcher haben und festgeschraubt sind (die ersten vier stehen links)."""
    st.runde_box(148, 88, 14, 4.0, glatt("#D9C7AB", 0.6, 0.3, name="holz"), T(0, 0, 0), "brett", fase=0.8)
    for i, (art, x, y) in enumerate(((5, -35, 27), (3, -23.5, 1), (1, -36, -25), (1, -12, -25), (5, 35, 27), (3, 23.5, 1), (1, 12, -25), (1, 36, -25))):
        kabelhalter(art, x, y, 0, loch(i), 14.0, {1: (0,), 3: (0, 2), 5: (1, 3)}[art] if loch(i) else ())
    mitte(14, 0.95)
    st.kamera((1, 0, 14), azim=-10, elev=60, abstand=9.0, brennweite=184)


@szene("m14_3")
def m14_3():
    satz14(lambda i: True)


@szene("m14_4")
def m14_4():
    satz14(lambda i: i > 3)


@szene("m14_5")
def m14_5():
    # aufs Brett geschraubt: links liegt schon ein Kabel über der Schraube, rechts sieht man sie noch
    st.runde_box(84, 52, 18, 3.0, glatt("#D9C7AB", 0.6, 0.3, name="holz"), T(0, 0, 0), "brett", fase=0.8)
    kabelhalter(3, 0, 0, 0, True, 18.0, (0, 2))
    dunkel = glatt("#23272d", 0.5, 0.4, name="k1")
    schlauch([(-13, -170, 2.3), (-12.6, -75, 3.2), (-12, -36, 19.6), (-11.5, -8, 23.7), (-11.5, 0, 23.7), (-11.5, 8, 23.7), (-11, 36, 19.6), (-9, 75, 3.2), (-4, 170, 2.3)], 2.2, dunkel)
    mitte(18, 0.7)
    st.kamera((1, 0, 22), azim=12, elev=60, abstand=9.0, brennweite=440)


# ---------------------------------------------------------------- 15 Kopfhörerhalter
O15 = "15_Kopfhoererhalter"


def halter15(dicke, M=None, dreh=25.0):
    import m15_kopfhoererhalter as m
    M = M or T(0, 0, 0)
    teile(O15, "Klemme", M @ T(0, m.BREITE / 2, 0) @ R("X", 90) @ R("Z", 180))
    zs = -dicke - m.T_BODEN - (m.STREIFEN[1] + m.L_GEWINDE + m.KOPFHOEHE)
    psi = 360.0 * (zs + m.STREIFEN[1] - (m.Y_UNTEN - 1.0)) / m.STEIGUNG
    teile(O15, "Schraube", M @ T(m.X_SCHRAUBE, 0, zs) @ R("Z", psi % 360.0))
    teile(O15, "Druckteller", M @ T(m.X_SCHRAUBE, 0, -dicke) @ R("Z", dreh) @ R("X", 180))
    return m


@szene("m15_1")
def m15_1():
    ohne_boden()
    m = halter15(25.0)
    holz = glatt("#CFAE86", 0.55, 0.35, name="tisch")
    st.runde_box(420, 420, 25, 2.0, holz, T(210, 60, -25), "tisch", fase=0.8)
    for mf, c in m.kopfhoerer():
        aus_manifold(mf, glatt("#2A2E35", 0.5, 0.4, name="kh"), None, "kh")
    st.licht((-0.2, 0, -0.7), 1.5)
    st.kamera((-26, 0, -92), azim=-52, elev=6, abstand=11.0, brennweite=106)


@szene("m15_2")
def m15_2():
    # stehend auf der Seite: so sieht man Klemme, Schraube und Teller
    halter15(34.0, T(0, 0, 96))
    ohne_boden()
    st.licht((0, 0, 0.55), 1.15)
    st.kamera((4, 0, 48), azim=-30, elev=12, abstand=9.0, brennweite=150)


# ---------------------------------------------------------------- 16 Batteriespender
O16 = "16_Batteriespender"


def batterie_schoen(m, x0, c, vers):
    """Batterien ohne Marke: grauer Körper, farbiges Ende."""
    from lib import geo
    yf, ytot, zf, z_lippe, z_auf = m.masse(c)
    r, luft = c["dia"] / 2, 0.25
    rz = r / math.cos(math.atan(m.NEIGUNG)) + luft
    orte = [(ytot - m.T - r - luft, zf(ytot - m.T - r - luft) + rz)]
    y_s = m.T_RUECK + c["d"] / 2
    z = zf(y_s) + rz
    orte.append((y_s, z))
    while z + c["dia"] + r < m.HOEHE:
        z += c["dia"] + 0.05
        orte.append((y_s, z))
    x = x0 + m.T + (c["w"] - c["laenge"]) / 2
    grau, rot, metall = glatt("#E9ECEE", 0.35, 0.5, 0.0, name="b1"), glatt("#1C7A4B", 0.35, 0.5, 0.0, name="b2"), glatt((0.7, 0.7, 0.72), 0.25, 0.6, 1.0, name="b3")
    for y, zz in orte:
        M = T(*vers) @ T(x, -y, zz) @ R("Y", 90)
        la = c["laenge"]
        for a, b, rr, mat in ((0, la * 0.74, r, grau), (la * 0.74, la - 1.6, r, rot), (la - 1.6, la - 1.5, r - 0.4, metall), (la - 1.5, la, r * 0.38, metall)):
            aus_manifold(geo.cyl(b - a, rr, None, 96, z0=a), mat, M, "bat")


@szene("m16_1")
def m16_1():
    import m16_batteriespender as m
    from lib import geo
    teile(O16, "Batteriespender")
    aa, aaa = m.ZELLEN
    k = geo.union([m.magazin(aa), m.magazin(aaa).translate((aa["w"] + m.T, 0, 0))])
    b = k.bounding_box()
    vers = (-(b[0] + b[3]) / 2, -(b[1] + b[4]) / 2, 0)
    batterie_schoen(m, 0.0, aa, vers)
    batterie_schoen(m, aa["w"] + m.T, aaa, vers)
    # an der Wand, denn frei stehend kippt er
    ohne_boden(); wand(y=(b[4] - b[1]) / 2 * st.S)
    st.licht((0, -0.2, 0.6), 1.2)
    st.kamera((-1, 0, 57), azim=-25, elev=17, abstand=9.0, brennweite=152)


@szene("m16_2")
def m16_2():
    # liegend, auf der Rückwand
    teile(O16, "Batteriespender", T(0, -60, 19.5) @ R("X", -90))
    karte(104, -34, 12)
    mitte(15, 1.2)
    st.kamera((41, -4, 4), azim=-12, elev=60, abstand=9.0, brennweite=121)


# ---------------------------------------------------------------- 17 Herzschale
O17 = "17_Herzschale_Initialen"


def ring_schmuck(x, y, z, r=9.2, d=1.05, farbe=(0.83, 0.62, 0.25), M=None):
    import trimesh
    t = trimesh.creation.torus(r, d, major_sections=96, minor_sections=24)
    netz(t.vertices, t.faces, glatt(farbe, 0.18, 0.7, 1.0, name="gold"), T(x, y, z) @ (M or Matrix.Identity(4)), "ring")


def schluessel(x, y, z, d):
    """Einfacher Schlüssel (Requisite)."""
    from lib import geo
    k = geo.circle(11.0, 64) - geo.circle(3.0, 32).translate((0, 5.0))
    k += geo.rect(8.0, 36.0).translate((0, -26.0))
    for i, (yy, t) in enumerate(((-18, 2.2), (-23, 1.2), (-28, 2.8), (-33, 1.6), (-38, 2.4))):
        k -= geo.rect(t * 2, 3.0).translate((4.0, yy))
    aus_manifold(geo.stack_extrude(k, 2.2, bottom=0.2, top=0.2), glatt((0.62, 0.63, 0.65), 0.26, 0.6, 1.0, name="stahl2"), T(x, y, z) @ R("Z", d), "schluessel")


@szene("m17_1")
def m17_1():
    teile(O17, "Herzschale")
    mitte(10, 0.95)
    st.kamera((0, -2, 6), azim=-14, elev=56, abstand=9.0, brennweite=168)


@szene("m17_2")
def m17_2():
    teile(O17, "Herzschale")
    ring_schmuck(-34, 22, 3.6); ring_schmuck(-22, 30, 3.6, 8.2, 0.8, (0.86, 0.86, 0.88))
    schluessel(26, 27, 2.5, 112)
    karte(78, -78, 12)
    mitte(10, 1.0)
    st.kamera((26, -20, 4), azim=-14, elev=52, abstand=9.0, brennweite=128)


# ---------------------------------------------------------------- 18 Lesezeichen
O18 = "18_Lesezeichen_Set"
MOTIVE18 = ["Anker", "Segelboot", "Kompass", "Steuerrad", "Welle"]


@szene("m18_1")
def m18_1():
    for i, m in enumerate(MOTIVE18):
        a = (i - 2) * 11.0
        M = T(0, -150, 0.6 * i) @ R("Z", -a) @ T(0, 175, 1.0) @ R("Y", 180)
        teile(O18, "Lesezeichen_" + m, M)
    mitte(5, 1.0)
    st.kamera((0, 10, 0), azim=-8, elev=58, abstand=9.0, brennweite=150)


@szene("m18_2")
def m18_2():
    """Im Buch: Zunge hinter der Seite, Motiv schaut oben heraus."""
    papier, einband = glatt("#F3EFE4", 0.8, 0.2, name="papier"), glatt("#C9574A", 0.6, 0.3, name="einband")
    B = T(-8, -46, 0) @ R("Z", 6)
    st.runde_box(130, 186, 2.6, 2, einband, B, "deckel", fase=0.6)
    st.runde_box(123, 180, 14, 1, papier, B @ T(3, 0, 2.6), "block", fase=0.4)
    teile(O18, "Lesezeichen_Steuerrad", B @ T(-26, 86, 17.8) @ R("Y", 180))
    st.runde_box(123, 180, 2.0, 1, papier, B @ T(3, 0, 18.0), "block2", fase=0.2)
    st.runde_box(130, 186, 2.6, 2, einband, B @ T(0, 0, 20.0), "deckel2", fase=0.6)
    teile(O18, "Lesezeichen_Segelboot", T(88, -6, 1.0) @ R("Z", -14) @ R("Y", 180))
    mitte(20, 1.3)
    st.kamera((16, 22, 10), azim=-12, elev=52, abstand=9.0, brennweite=146)


# ---------------------------------------------------------------- 21 Spielkartenbox
O21 = "21_Spielkartenbox_Skat"


def kartenbox(faecher, M=None, auf=0.0):
    M = M or T(0, 0, 0)
    n = "zwei_Decks" if faecher == 2 else "ein_Deck"
    import m21_spielkartenbox as m
    masse = m.masse(m.SPIELE["skat"][0], faecher)
    teile(O21, "Box_" + n, M @ R("Z", 90))
    # Deckel: Druck mit Sichtseite unten, um 90° gedreht -> zurückdrehen und aufsetzen
    D = M @ T(auf, 0, masse["h"]) @ R("Y", 180) @ R("Z", -90)
    if auf:
        teile(O21, "Deckel_" + n, D)
        return m, masse
    b, dt = m.bauen(masse, faecher, "SKAT")[:2]                # geschlossen drückt der Rand die Federzungen etwas nach innen
    for p in m.deckel_aufs_bett(m.gebogen(masse, b, dt)[0]):
        aus_manifold(p.mesh, {2: filament("Jadeweiss", schein=0.0), 3: filament("RotBasic"), 4: filament("Schwarz")}[p.filament], D, p.name)
    return m, masse


def deck(m, masse, faecher, M):
    """Kartenstapel ohne Marke: weiße Karten, oberste mit schlichter Rückseite."""
    b, l, h = 59.0, 91.0, 32 * m.KARTENDICKE
    for i in range(faecher):
        x = -masse["xi"] / 2 + masse["fb"] / 2 + i * (masse["fb"] + m.TRENN)
        st.runde_box(b, l, h, 4.0, glatt("#F4F3EE", 0.6, 0.3, name="karten"), M @ T(x, 0, m.BODEN), "deck", fase=0)
        st.runde_box(b - 7, l - 7, 0.08, 2.5, glatt("#B8433A" if i else "#2A5FA8", 0.55, 0.3, name="rueck"), M @ T(x, 0, m.BODEN + h), "rueck", fase=0)


@szene("m21_1")
def m21_1():
    kartenbox(2, T(-28, 44, 0) @ R("Z", 8))
    kartenbox(1, T(48, -62, 0) @ R("Z", -82))
    mitte(10, 1.2)
    st.kamera((9, -4, 6), azim=-14, elev=44, abstand=9.0, brennweite=117)


@szene("m21_2")
def m21_2():
    M = T(-24, 6, 0) @ R("Z", 8)
    m, ma = kartenbox(2, M, auf=78)
    deck(m, ma, 2, M)
    mitte(10, 1.2)
    st.kamera((12, 0, 6), azim=-14, elev=42, abstand=9.0, brennweite=119)


@szene("m21_z")
def m21_z():
    kartenbox(2, R("Z", 8))
    karte(70, -88, 10)
    mitte(10, 1.1)
    st.kamera((22, -22, 4), azim=-14, elev=42, abstand=9.0, brennweite=124)


@szene("m21_e")
def m21_e():
    kartenbox(1, R("Z", -82))
    karte(82, -66, 10)
    mitte(10, 1.0)
    st.kamera((35, -16, 4), azim=-14, elev=42, abstand=9.0, brennweite=128)


# ---------------------------------------------------------------- Rostock 03 Leuchtturm Warnemünde
OR3 = "Rostock/03_Leuchtturm_Warnemuende"


def warnemuende(M=None):
    M = M or T(0, 0, 0)
    teile(OR3, "Leuchtturm", M)
    teile(OR3, "Gelaender_unten", M @ T(0, 0, 89.0))
    teile(OR3, "Gelaender_oben", M @ T(0, 0, 155.0))


@szene("r03_1")
def r03_1():
    warnemuende(R("Z", 14))
    mitte(95, 1.15)
    st.kamera((0, 0, 95), azim=-20, elev=8, abstand=9.0, brennweite=120)
    return dict(achse=(0, 0), hoehe=192)


@szene("r03_2")
def r03_2():
    warnemuende(R("Z", 14))
    st.licht((0, 0, 1.35), 1.0)
    st.kamera((0, 0, 142), azim=-24, elev=10, abstand=9.0, brennweite=245)


@szene("r03_3")
def r03_3():
    warnemuende(R("Z", 14))
    karte(58, -44, 14)
    mitte(95, 1.2)
    st.kamera((18, -8, 90), azim=-20, elev=15, abstand=9.0, brennweite=112)


# ---------------------------------------------------------------- Untersetzer
FLIP = T(0, 0, 4.0) @ R("Y", 180)          # Sichtseite nach oben
SETS = {                                   # Ordner, Halterart, Reihenfolge der Motive (Nummern in Ordnerreihenfolge), Spalten im Übersichtsbild
    "u01": ("01_Formen_und_Farben", "schale", None),
    "u02": ("02_Op_Art", "schale", None),
    "u03": ("03_Mondphasen", "schale", None),
    "u04": ("04_Schallplatten", "kiste", None),
    "u05": ("05_Technische_Zeichnung", "schale", None),
    "u06": ("06_Schaltzeichen", "schale", None),
    "u07": ("07_Elemente", "schale", (0, 3, 2, 1, 5, 6, 4)),
    "u08": ("08_Disketten", "kiste", None),
    "u09": ("09_Pixel_Arcade", "schale", None),
    "u10": ("10_Game_On", "schale", None),
    "u11": ("11_Molekuele_im_Glas", "schale", None),
    "u12": ("12_Unterm_Mikroskop", "kiste", None),
    "u13": ("13_Naturgesetze", "schale", None),
    "u14": ("14_Unendlich_schoen", "kiste", None),
    "u15": ("15_Hallo_Welt", "schale", None),
    "u16": ("16_Kueste", "schale", None),
    "u17": ("17_Disketten_Wunschtext", "kiste", None),
}


def us_objekte(ordner):
    """Namen der Untersetzer eines Sets, in Ordnerreihenfolge (Dateiname: Untersetzer_<Motiv>__<Teil>__F#-Farbe.stl, bei Set 17 Diskette_<Nummer>__…)."""
    namen = {}
    for f in sorted(glob.glob(os.path.join(STL, "Untersetzer", ordner, "*__F*.stl"))):
        n = os.path.basename(f).rsplit("__", 2)[0]
        if not n.startswith("Halter"):
            namen.setdefault(n, 1)
    return list(namen)


def us_masse(ordner, name):
    b = [stl(f)[0] for f in glob.glob(os.path.join(STL, "Untersetzer", ordner, name + "__Grundkoerper*.stl"))]
    v = np.vstack(b)
    return v.min(0), v.max(0)


def us_teile(ordner, name, M):
    lo, hi = us_masse(ordner, name)
    c = T(-(lo[0] + hi[0]) / 2 * -1, -(lo[1] + hi[1]) / 2, 0)      # nach dem Wenden mittig
    teile("Untersetzer/" + ordner, name, M @ c @ FLIP, stoff="PETG ")


def us_halter(ordner, art, namen, M, boden=2.4):
    """Halter mit Untersetzern: Schale liegend, Kiste hochkant (Sichtseite nach vorn). namen[0] ist oben bzw. vorn."""
    teile("Untersetzer/" + ordner, "Halter", M, stoff="PETG ")
    lo, hi = us_masse(ordner, namen[0])
    if art == "schale":
        for i, o in enumerate(reversed(namen)):
            us_teile(ordner, o, M @ T(0, 0, boden + i * 4.0))
    else:
        n = len(us_objekte(ordner))
        it = n * 4.0 + 2.4
        for i, o in enumerate(namen):
            y = it / 2 - (len(namen) - i - 1) * 4.0 - 0.6            # hinten anliegend
            us_teile(ordner, o, M @ T(0, y, boden + (hi[1] - lo[1]) / 2) @ R("X", 90))


def us_haupt(key, vorn=(0, 1), oben=None):
    ordner, art, folge = SETS[key]
    namen = us_objekte(ordner)
    if folge:
        namen = [namen[i] for i in folge]
    vor = [namen[i] for i in vorn]
    rest = [n for n in namen if n not in vor]
    if oben is not None:
        rest.remove(namen[oben]); rest.insert(0, namen[oben])
    if art == "schale":
        us_halter(ordner, art, rest, T(-34, 44, 0) @ R("Z", 6))
        us_teile(ordner, vor[0], T(64, -30, 0) @ R("Z", -10))
        us_teile(ordner, vor[1], T(-34, -70, 0) @ R("Z", 12))
        blick, bw, el = (10, -10, 6), 128, 47
    else:
        us_halter(ordner, art, rest, T(-20, 52, 0) @ R("Z", 6))
        us_teile(ordner, vor[0], T(60, -34, 0) @ R("Z", -10))
        us_teile(ordner, vor[1], T(-44, -54, 0) @ R("Z", 12))
        blick, bw, el = (6, -4, 24), 124, 34
    mitte(15, 1.3)
    st.kamera(blick, azim=-10, elev=el, abstand=9.0, brennweite=bw)


def us_alle(key):
    ordner, art, folge = SETS[key]
    namen = us_objekte(ordner)
    if folge:
        namen = [namen[i] for i in folge]
    n = len(namen)
    lo, hi = us_masse(ordner, namen[0])
    tx, ty = hi[0] - lo[0] + 11, hi[1] - lo[1] + 11
    reihen = {4: [2, 2], 6: [3, 3], 7: [3, 2, 2] if False else [4, 3], 8: [4, 4]}[n]
    if n in (6, 7, 8):
        reihen = {6: [2, 2, 2], 7: [2, 3, 2], 8: [3, 2, 3]}[n]
    i = 0
    for z, k in enumerate(reihen):
        for s in range(k):
            x = (s - (k - 1) / 2) * tx
            y = ((len(reihen) - 1) / 2 - z) * ty
            us_teile(ordner, namen[i], T(x, y, 0))
            i += 1
    mitte(5, 1.6)
    weit = max(max(reihen) * tx, len(reihen) * ty) + 34
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=weit)


VORN = {"u01": (5, 0, 3), "u02": (4, 5, 0), "u03": (6, 7, 2), "u04": (0, 2, 1), "u05": (0, 3, 1), "u06": (3, 5, 2), "u07": (0, 4, 2), "u08": (0, 5, 3),
        "u09": (0, 5, 1), "u10": (0, 3, 1), "u11": (0, 3, 1), "u12": (0, 5, 2), "u13": (0, 4, 1), "u14": (0, 3, 1), "u15": (0, 4, 2), "u16": (1, 2, 0), "u17": (0, 2, 3)}
for _k in SETS:
    SZENEN[_k + "_1"] = ((lambda k=_k: us_haupt(k, VORN[k][:2], VORN[k][2])), KANTE, KANTE)
    SZENEN[_k + "_2"] = ((lambda k=_k: us_alle(k)), KANTE, KANTE)


@szene("u17_3")
def u17_3():
    """Set 17 leer: sechsmal das Etikett ohne Text."""
    ordner, leer = SETS["u17"][0], us_objekte(SETS["u17"][0])[-1]
    us_halter(ordner, "kiste", [leer] * 4, T(-20, 52, 0) @ R("Z", 6))
    us_teile(ordner, leer, T(60, -34, 0) @ R("Z", -10))
    us_teile(ordner, leer, T(-44, -54, 0) @ R("Z", 12))
    mitte(15, 1.3)
    st.kamera((6, -4, 24), azim=-10, elev=34, abstand=9.0, brennweite=124)


# ---------------------------------------------------------------- Ausführung
def laufen(name, proben=None, klein=1.0, aus=AUS):
    f, b, h = SZENEN[name]
    b, h = int(b * klein), int(h * klein)
    st._mats.clear()
    t = time.time()
    st.neu(b, h, proben=proben or 40)
    meta = f() or {}
    if "achse" in meta:
        x, y = meta["achse"]
        meta["skala"] = [[z, *[round(v, 2) for v in st.bildpunkt((x, y, z), b, h)]] for z in range(0, int(meta["hoehe"]) + 11, 10)]
    if "punkte" in meta:
        meta["px"] = {k: [round(v, 3) for v in st.bildpunkt(p, b, h)] for k, p in meta["punkte"].items()}
    meta.update(breite=b, hoehe_px=h)
    st.rendern(os.path.join(aus, name + ".png"))
    json.dump(meta, open(os.path.join(aus, name + ".json"), "w"))
    print("FERTIG %s %.0f s" % (name, time.time() - t), flush=True)


if __name__ == "__main__":
    proben = None
    klein, aus, neu_nur = 1.0, AUS, False
    muster = []
    for a in sys.argv[1:]:
        if a.startswith("--proben="):
            proben = int(a.split("=")[1])
        elif a.startswith("--klein="):
            klein = float(a.split("=")[1])
            aus = os.path.join(HIER, "probe")
        elif a == "--fehlende":
            neu_nur = True
        else:
            muster.append(a)
    reihe = [n for m in muster for n in SZENEN if fnmatch.fnmatch(n, m)]
    for n in dict.fromkeys(reihe):
        if True:
            if neu_nur and os.path.exists(os.path.join(aus, n + ".png")):
                continue
            try:
                laufen(n, proben, klein, aus)
            except Exception as e:
                import traceback
                print("FEHLER", n, e, flush=True)
                traceback.print_exc()
