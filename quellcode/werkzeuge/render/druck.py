# -*- coding: utf-8 -*-
"""Druckfolge für die Startseite: Der Leuchtturm „Hafenlicht“ wächst Schicht für Schicht (Druckdaten, je Bild an einer Höhe geschnitten).
Dazu die Nahaufnahme der Düse. Aufruf: python druck.py folge|nacht|makro [--klein=…]"""
import json
import math
import os
import sys
import time

import numpy as np

import szenen as z
import szenen2 as z2
import studio as st
from szenen import aus_manifold, HIER
from studio import R, T, filament, glatt, netz
from mathutils import Matrix, Vector

B, H = 900, 1180
KAM = dict(blick=(0, 0, 106), azim=-20, elev=13, abstand=9.0, brennweite=128)
Z_ENDE = 173.0
SCHRITTE = 44


def duese(M, farbe, faden=260.0):
    """Schlichte Düse mit Heizblock, Kühlkörper und Filament in der Farbe der Schicht."""
    import trimesh
    from lib import geo
    messing, block, alu = glatt((0.78, 0.56, 0.23), 0.28, 0.6, 1.0, name="messing"), glatt("#2F3A46", 0.6, 0.35, name="block"), glatt((0.72, 0.74, 0.76), 0.3, 0.6, 1.0, name="alu")
    aus_manifold(geo.cyl(4.4, 0.7, 3.4, 64) + geo.extrude(geo.ngon(6, 4.4), 4.0, 4.4), messing, M, "duese")
    st.runde_box(24, 18, 11, 2.2, block, M @ T(3, 0, 8.4), "heizblock", fase=1.0)
    k = geo.cyl(3.4, 2.4, None, 48, z0=19.3)
    for i in range(6):
        k += geo.cyl(1.5, 9.0, None, 96, z0=22.4 + i * 3.6)
    k += geo.cyl(23.0, 4.2, None, 64, z0=22.0)
    aus_manifold(k, alu, M, "kuehler")
    f = geo.cyl(faden, 0.95, None, 32, z0=44.0)
    aus_manifold(f, filament(farbe, struktur=0), M, "faden")


def platte():
    """Druckplatte: dunkel, fein gekörnt, abgerundet."""
    m = filament("#2B323A", struktur=0.8, flach=True)
    st.runde_box(150, 150, 3.0, 9, m, T(0, 0, -3.0), "platte", fase=0.5)
    import bpy
    sf = bpy.data.objects.get("sf")
    if sf:                                                   # Schatten fallen auf den Tisch unter der Platte
        sf.location.z = -3.02 * st.S


def turmteile():
    import m01_leuchtturm as m
    rot, weiss, schwarz = m.turm()
    return m, [(rot, "Rot"), (weiss, "Weiss"), (schwarz, "Schwarz")]


def gedruckt(teile, c, fuellung=True):
    """Alles unterhalb der Höhe c; die obersten Millimeter zeigen Wände und Füllgitter statt einer massiven Fläche."""
    from lib import geo
    out = []
    unten = [(p ^ geo.box(200, 200, c + 10, z0=-10), f) for p, f in teile]
    weg = None
    if fuellung and 3.0 < c < 131.0:
        cs = geo.union2([p.slice(c - 0.05) for p, f in teile if not p.slice(c - 0.05).is_empty()])
        innen = cs.offset(-1.25)
        gitter = []
        for i in range(-12, 13):
            for w in (45, -45):
                gitter.append(geo.rect(140, 0.62).translate((0, i * 5.2)).rotate(w))
        tief = min(9.0, c - 1.4)
        weg = geo.extrude(innen - geo.union2(gitter), tief + 1.0, c - tief)
    for p, f in unten:
        if weg is not None:
            p = p - weg
        if not p.is_empty() and p.volume() > 0.01:
            out.append((p, f))
    return out


def farbe_bei(c):
    return "Schwarz" if c > 126.01 else ("Weiss" if (30 < c <= 54 or 78 < c <= 102) else "Rot")


def radius(m, c):
    if c <= 3: return 36.4
    if c <= 6: return 37 - (c - 3) - 0.5
    if c <= 126: return m.r_turm(c) - 0.5
    if c <= 134: return m.R_KOPF + (m.R_DECK - m.R_KOPF) * (c - 126) / 8 - 0.5
    if c <= 145: return m.R_DECK - 0.8
    return m.R_LAT_A - 1.0


def bild(i, klein, proben, aus):
    """i = 0 … SCHRITTE: Druck; danach Lichtzylinder und Dach."""
    from lib import geo
    b, h = int(B * klein), int(H * klein)
    st._mats.clear()
    st.neu(b, h, proben=proben)
    m, teile = turmteile()
    platte()
    info = {}
    if i <= SCHRITTE:
        c = round(Z_ENDE * i / SCHRITTE / 0.2) * 0.2
        info["z"] = round(c, 1)
        if c > 0.1:
            for p, f in gedruckt(teile, c):
                aus_manifold(p, filament(f), None, f)
        if i < SCHRITTE:
            w = math.radians(-90 + 52 * math.sin(i * 0.62))
            r = radius(m, max(c, 0.2))
            duese(T(r * math.cos(w), r * math.sin(w), c + 0.15), farbe_bei(c + 0.1))
    else:
        for p, f in teile:
            aus_manifold(p, filament(f), None, f)
        k = i - SCHRITTE                                     # 1, 2: Lichtzylinder · 3 … 6: Dach
        zyl = {1: 26.0, 2: 8.0}.get(k, 0.0)
        aus_manifold(m.lichtzylinder(), filament("Jadeweiss"), T(0, 0, m.Z_MULDE + zyl), "lz")
        if k >= 3:
            dz = {3: 34.0, 4: 18.0, 5: 6.0}.get(k, 0.0)
            aus_manifold(m.dach(), filament("Rot"), T(0, 0, 172.2 + dz), "dach")
        info["z"] = Z_ENDE
        info["teil"] = "licht" if k <= 2 else "dach"
    st.licht((0, 0, 0.95), 1.25)
    st.kamera(**KAM)
    pfad = os.path.join(aus, "folge_%02d.png" % i)
    info["skala"] = [[q, *[round(v / klein, 2) for v in st.bildpunkt((0, 0, q), b, h)]] for q in range(0, 201, 10)]
    st.rendern(pfad)
    json.dump(info, open(pfad[:-4] + ".json", "w"))


def nacht(klein, proben, aus):
    b, h = int(B * klein), int(H * klein)
    st._mats.clear()
    st.neu(b, h, proben=proben, umgebung=0.34, boden=None)
    platte()
    z.turm01(licht_an=("#FFC27A", 1.25))
    z2.nachtlicht()
    st.kamera(**KAM)
    st.rendern(os.path.join(aus, "folge_nacht.png"))


def makro(klein, proben, aus):
    from lib import geo
    b, h = int(1800 * klein), int(1000 * klein)
    st._mats.clear()
    st.neu(b, h, proben=proben)
    m, teile = turmteile()
    c = 62.0
    fein = {}
    for p, f in gedruckt(teile, c):
        aus_manifold(p, filament(f, struktur=1.25), None, f)
    r = m.r_turm(c) - 0.45
    w = math.radians(-62)
    duese(T(r * math.cos(w), r * math.sin(w), c + 0.12), "Rot", faden=80)
    st.licht((0, 0, 0.6), 0.62)
    st.kamera((2, -6, 60), azim=-14, elev=27, abstand=5.2, brennweite=150, blende=2.4, schaerfe=None)
    import bpy
    bpy.context.view_layer.update()
    cam = bpy.context.scene.camera
    ziel = Vector((r * math.cos(w), r * math.sin(w), c)) * st.S
    blickr = (cam.matrix_world.to_quaternion() @ Vector((0, 0, -1)))
    cam.data.dof.focus_distance = (ziel - cam.location).dot(blickr)
    st.rendern(os.path.join(aus, "makro_1.png"))


if __name__ == "__main__":
    klein, proben, aus = 1.0, 32, z.AUS
    was = []
    for a in sys.argv[1:]:
        if a.startswith("--klein="): klein = float(a[8:]); aus = os.path.join(HIER, "probe")
        elif a.startswith("--proben="): proben = int(a[9:])
        else: was.append(a)
    os.makedirs(aus, exist_ok=True)
    for a in was:
        t = time.time()
        if a == "nacht": nacht(klein, proben, aus)
        elif a == "makro": makro(klein, proben + 24, aus)
        elif a == "folge":
            for i in range(SCHRITTE + 7):
                if klein == 1.0 and os.path.exists(os.path.join(aus, "folge_%02d.json" % i)): continue
                t = time.time(); bild(i, klein, proben, aus); print("FERTIG folge", i, "%.0f s" % (time.time() - t), flush=True)
        else: bild(int(a), klein, proben, aus)
        print("FERTIG", a, "%.0f s" % (time.time() - t), flush=True)
