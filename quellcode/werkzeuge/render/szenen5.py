# -*- coding: utf-8 -*-
"""
szenen5.py – Bilder für die Reliefkarte (to_1 bis to_5) und für die runde Lithophanie-Lampe (li_4, li_5).

    node relief.mjs zugspitze ruegen waben tour     baut die Karten mit dem Rechenkern des Generators (karten/<name>.json und .bin)
    node lampe.mjs <foto> lampe 100                 baut die Lampe samt Leuchtfarbe je Punkt (litho/lampe.json und .bin)
    python szenen5.py 'to_*' li_4 li_5              rechnet die Bilder nach out/, je rund eine Minute. Danach node ../bilder.mjs
    python szenen5.py --klein=0.4 --proben=12 to_1  schnell zum Ansehen, landet in probe/
"""
import json
import os
import sys

import numpy as np

import szenen as z
import szenen2 as z2
import studio as st
from szenen import SZENEN, szene, karte, mitte, HIER
from szenen2 import opak, spalte
from studio import R, T, filament, glatt, netz
from mathutils import Matrix, Vector

FARBNAME = {("#FFFFFF", "PLA-Matte"): "Weiss", ("#FFFFFF", "PLA"): "Jadeweiss", ("#0078BF", "PLA-Matte"): "Marineblau", ("#61C680", "PLA-Matte"): "Gruen",
            ("#9B9EA0", "PLA-Matte"): "Grau", ("#C12E1F", "PLA"): "RotBasic", ("#DE4343", "PLA-Matte"): "Rot"}


# ---------------------------------------------------------------- Reliefkarte
def relief(name, M=None, stehend=True, ohne=()):
    M = M or T(0, 0, 0)
    j = json.load(open(os.path.join(HIER, "karten", name + ".json")))
    b = open(os.path.join(HIER, "karten", name + ".bin"), "rb").read()
    lage = M @ spalte(j["pose"]["map"]) if stehend else M
    for t in j["teile"]:
        if t["key"] in ohne or (t["art"] == "fuss" and not stehend):
            continue
        V = np.frombuffer(b, np.float32, t["nv"] * 3, t["op"]).reshape(-1, 3)
        F = np.frombuffer(b, np.uint32, t["ni"], t["oi"]).reshape(-1, 3).astype(np.int32)
        netz(V, F, filament(FARBNAME[(t["farbe"].upper(), t["kind"])]), M @ spalte(t["pose"]) if t["art"] == "fuss" else lage, "relief_" + t["key"], winkel=38)
    return j


@szene("to_1")
def to_1():
    """Zugspitze, 18 cm, mit Rahmen und Standfüßen"""
    relief("zugspitze", T(0, -20, 0))
    mitte(92, 1.25)
    st.kamera((0, 0, 86), azim=-20, elev=15, abstand=9.0, brennweite=124)


@szene("to_2")
def to_2():
    """Fels und Schnee aus der Nähe"""
    relief("zugspitze", R("Z", 16), stehend=False)
    st.licht((-0.2, -0.3, 0.08), 0.8, kontrast=1.5)
    st.kamera((-20, -34, 12), azim=0, elev=31, abstand=9.0, brennweite=265, blende=2.4)


@szene("to_3")
def to_3():
    """Rügen, 23 cm, zum Aufhängen; daneben eine Karte im Scheckkartenformat"""
    relief("ruegen", R("Z", 0), stehend=False)
    karte(98, -128, 10)
    mitte(8, 1.6)
    st.kamera((14, -28, 0), azim=-14, elev=54, abstand=10.0, brennweite=103)


@szene("to_4")
def to_4():
    """Ohne Rahmen: drei Sechsecke rund um den Königssee"""
    relief("waben", T(-68, 0, 0), stehend=False, ohne=("clip", "hanger"))
    mitte(12, 2.1, kontrast=1.3)
    st.kamera((0, 0, 4), azim=-16, elev=52, abstand=12.0, brennweite=112)


@szene("to_5")
def to_5():
    """Eigene Strecke als roter Streifen im Relief"""
    relief("tour", R("Z", 14), stehend=False)
    st.licht((0.1, 0.1, 0.08), 0.95, kontrast=1.4)
    st.kamera((8, 8, 8), azim=0, elev=40, abstand=9.0, brennweite=190, blende=3.6)


# ---------------------------------------------------------------- Lithophanie-Lampe
def leuchtbild_material(staerke):
    """Weißes PLA, das so leuchtet, wie es der Generator aus Dicke und Teelicht berechnet (Farbe je Punkt)."""
    import bpy
    m = bpy.data.materials.new("lampe")
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.80, 0.79, 0.76, 1)
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Specular IOR Level"].default_value = 0.35
    if staerke > 0:
        a = N.new("ShaderNodeVertexColor")
        a.layer_name = "licht"
        L.new(a.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = staerke
    return m


def lampe(name="lampe", M=None, licht=1.35, deckel=None, bild=None):
    """deckel, bild: eigene Lage (zum Abheben), sonst zusammengesetzt"""
    M = M or T(0, 0, 0)
    j = json.load(open(os.path.join(HIER, "litho", name + ".json")))
    b = open(os.path.join(HIER, "litho", name + ".bin"), "rb").read()
    for t in j["teile"]:
        V = np.frombuffer(b, np.float32, t["nv"] * 3, t["op"]).reshape(-1, 3)
        F = np.frombuffer(b, np.uint32, t["ni"], t["oi"]).reshape(-1, 3).astype(np.int32)
        if t["key"] == "litho":
            ob = netz(V, F, leuchtbild_material(licht), M @ (bild or T()), "lampe_bild", winkel=60)
            if licht > 0:
                C = np.frombuffer(b, np.float32, t["nv"] * 4, t["oc"])
                ob.data.color_attributes.new(name="licht", type="FLOAT_COLOR", domain="POINT").data.foreach_set("color", C)
        elif t["key"] == "deckel":
            g = max(j["deckel"])          # etwas zu Weiß gemischt: Im Dunkeln sähe der weiße Deckel sonst wie Holz aus
            hexwert = "#%02X%02X%02X" % tuple(int(round(255 * min(1, 1.055 * (0.38 + 0.62 * c / g) ** (1 / 2.4) - 0.055))) for c in j["deckel"])
            netz(V, F, filament("Jadeweiss", leuchtet=(hexwert, g * licht * 1.75)) if licht > 0 else filament("Jadeweiss"), M @ (deckel or T()), "lampe_deckel", winkel=28)
        else:
            netz(V, F, filament("Schwarz"), M, "lampe_sockel", winkel=28)
    return j


@szene("li_4")
def li_4():
    """Runde Lampe im Dunkeln"""
    opak("#46639C", 0.16)
    lampe(licht=1.35)
    st.flaechenlicht((-2.4, -2.2, 2.6), (0, 0, 0.5), 2.4, 13, (0.72, 0.82, 1.0))
    st.flaechenlicht((2.6, -1.2, 1.6), (0, 0, 0.5), 1.6, 5, (0.72, 0.82, 1.0))
    st.kamera((0, 0, 58), azim=-14, elev=9, abstand=9.0, brennweite=172)


@szene("li_5")
def li_5():
    """Bei Tageslicht, der Deckel liegt daneben: Hinein kommt ein LED-Teelicht"""
    lampe(licht=0.0, M=T(-52, 26, 0), deckel=T(116, -62, -111.4))
    z.teelicht(-6, -78, 0)
    mitte(50, 1.25, kontrast=1.6)
    st.kamera((3, -4, 42), azim=-10, elev=22, abstand=9.0, brennweite=121)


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
