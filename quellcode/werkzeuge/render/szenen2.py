# -*- coding: utf-8 -*-
"""Weitere Szenen: Stadtkarte, Lithophanie, Nachtbilder, Lohndruck, Leerbilder für die Namensvorschau, Druckfolge für die Startseite."""
import json
import math
import os
import sys

import numpy as np

import szenen as z
import studio as st
from szenen import SZENEN, szene, teile, aus_manifold, karte, mitte, HIER
from studio import R, T, filament, glatt, netz, stl
from mathutils import Matrix, Vector

NACHT = "#1B2A4A"


def opak(farbe, umgebung=0.05, wandtiefe=3.2):
    """Szene mit gebautem Hintergrund statt Schattenfänger (für Nachtbilder)."""
    import bpy
    z.ohne_boden()
    sc = bpy.context.scene
    sc.render.film_transparent = False
    sc.render.image_settings.color_mode = "RGB"
    st.hintergrund(farbe, wandtiefe)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = umgebung


def roh(ordner, name):
    j = json.load(open(os.path.join(HIER, ordner, name + ".json")))
    b = open(os.path.join(HIER, ordner, name + ".bin"), "rb").read()
    for t in j["teile"]:
        t["V"] = np.frombuffer(b, np.float32, t["nv"] * 3, t["op"]).reshape(-1, 3)
        t["F"] = np.frombuffer(b, np.uint32, t["ni"], t["oi"]).reshape(-1, 3).astype(np.int32)
    return j


def spalte(m):
    """4x4 in Spaltenordnung (JavaScript) -> Matrix"""
    return Matrix([[m[c * 4 + r] for c in range(4)] for r in range(4)])


FARBNAME = {"#FFFFFF": "Weiss", "#0078BF": "Marineblau", "#000000": "Schwarz", "#61C680": "Gruen", "#DE4343": "Rot"}


# ---------------------------------------------------------------- Stadtkarte
def stadtkarte(name, M=None, stehend=True, fuss=True):
    M = M or T(0, 0, 0)
    j = roh("karten", name)
    lage = M @ spalte(j["pose"]["map"]) if stehend else M
    n = 0
    for t in j["teile"]:
        f = filament(FARBNAME[t["farbe"].upper()])
        if t["art"] == "karte":
            netz(t["V"], t["F"], f, lage @ T(0, 0, t["z"]), "karte_" + t["key"], winkel=20)
        elif stehend and fuss:
            for fm in ([j["pose"]["feet"][0]] if len(j["pose"]["feet"]) == 1 else [j["pose"]["feet"][n]]):
                netz(t["V"], t["F"], f, M @ spalte(fm), "fuss")
            n += 1
    return j


@szene("sk_1")
def sk_1():
    stadtkarte("kreis", T(0, -30, 0))
    mitte(90, 1.25)
    st.kamera((0, 0, 90), azim=-20, elev=12, abstand=9.0, brennweite=122)
    return dict(achse=(0, 0), hoehe=184)


@szene("sk_2")
def sk_2():
    stadtkarte("kreis", R("Z", 24), stehend=False)
    st.licht((0.05, -0.25, 0.05), 0.8)
    st.kamera((12, -34, 4), azim=0, elev=30, abstand=9.0, brennweite=300, blende=2.2)


@szene("sk_3")
def sk_3():
    stadtkarte("herz", T(0, -30, 0))
    mitte(85, 1.25)
    st.kamera((0, 0, 84), azim=18, elev=12, abstand=9.0, brennweite=126)


@szene("sk_4")
def sk_4():
    stadtkarte("quadrat", T(0, 0, 0), stehend=False)
    karte(96, -150, 8)
    mitte(10, 1.6)
    st.kamera((26, -26, 0), azim=-14, elev=52, abstand=10.0, brennweite=100)


@szene("sk_5")
def sk_5():
    stadtkarte("kreis", T(-104, 40, 0))
    stadtkarte("herz", T(86, -34, 0))
    mitte(85, 1.7)
    st.kamera((-6, 0, 80), azim=-8, elev=14, abstand=12.0, brennweite=122)


# Karten der drei Bilder aus dem Generator 3.15 (karten/<name>.json und .bin, geschrieben wie bei sk_1 bis sk_4):
#   weiss_herz     Hamburg, 53.5480 / 9.9930, Herz 23 cm, 1,5 km, „ANNA & BEN“ und „12.06.2026“, Herz in der Mitte, Ständer
#   weiss_quadrat  Lübeck, 53.8667 / 10.6860, Quadrat 21 cm, 1,8 km, Pin auf 53.8641 / 10.6905, Standfüße
#   bunt_quadrat   dieselbe Karte in „Bunt“
@szene("sk_6")
def sk_6():
    """Ausführung „Weiß“: Herz mit Namen und Datum, die Markierung in Rot"""
    stadtkarte("weiss_herz", T(0, -30, 0))
    mitte(105, 1.5, staerke=0.86, kontrast=0.85)
    st.kamera((0, 0, 101), azim=-18, elev=12, abstand=9.0, brennweite=99)


@szene("sk_7")
def sk_7():
    """„Weiß“ von nah: Straßen, Wasser und Häuser nur als Relief"""
    stadtkarte("weiss_quadrat", R("Z", 24), stehend=False)
    st.licht((0.05, -0.25, 0.05), 0.8, staerke=1.0, kontrast=0.4)
    st.kamera((34, -28, 4), azim=0, elev=34, abstand=9.0, brennweite=290, blende=2.4)


@szene("sk_8")
def sk_8():
    """Dieselbe Karte in „Bunt“ und in „Weiß“"""
    stadtkarte("bunt_quadrat", T(-112, 62, 0))
    stadtkarte("weiss_quadrat", T(96, -48, 0))
    mitte(95, 1.9, staerke=0.9)
    st.kamera((-14, 0, 88), azim=-14, elev=13, abstand=12.0, brennweite=87)


# ---------------------------------------------------------------- Lithophanie
def litho_material(name, j, art, staerke):
    """Weißes PLA, das genau so leuchtet, wie es der Generator aus Dicke und Teelichtern berechnet."""
    import bpy
    m = bpy.data.materials.new("litho_" + name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.80, 0.79, 0.76, 1)
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Specular IOR Level"].default_value = 0.35
    if staerke > 0:
        t = N.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(HIER, "litho", "%s_%s.png" % (name, art)), check_existing=True)
        t.extension = "EXTEND"
        tc = N.new("ShaderNodeTexCoord")
        s = N.new("ShaderNodeSeparateXYZ")
        L.new(tc.outputs["Object"], s.inputs[0])
        u0, u1, v0, v1 = j["domain"]
        def abb(aus, a, b_):
            mr = N.new("ShaderNodeMapRange")
            mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = a, b_
            L.new(aus, mr.inputs["Value"])
            return mr.outputs[0]
        c = N.new("ShaderNodeCombineXYZ")
        L.new(abb(s.outputs["X"], u0, u1), c.inputs["X"])
        L.new(abb(s.outputs["Z"], v0, v1), c.inputs["Y"])
        L.new(c.outputs[0], t.inputs["Vector"])
        L.new(t.outputs[0], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = staerke
    return m


HOLZFARBE = {"#000000": "Schwarz", "#FFFFFF": "Weiss", "#0078BF": "Marineblau"}


def lithophanie(name, M=None, licht=0.0, art="licht", teelichter=True, an=False):
    M = M or T(0, 0, 0)
    j = roh("litho", name)
    for t in j["teile"]:
        lage = M @ spalte(t["lage"])
        if t["key"] == "litho":
            netz(t["V"], t["F"], litho_material(name, j, art, licht), lage, "litho", winkel=60)
        else:
            netz(t["V"], t["F"], filament(HOLZFARBE[j["holderColor"].upper()]), lage, "halter", winkel=28)
    return j


def seite(j):
    """Auf welcher Seite das Relief liegt und wie das Teil steht – nur zum Nachsehen."""
    for t in j["teile"]:
        print(t["key"], t["name"], t["V"].min(0), t["V"].max(0), [round(x, 2) for x in t["lage"]])
    print(j["lights"], j["domain"])


@szene("li_1")
def li_1():
    opak("#46639C", 0.16)
    lithophanie("mittel", R("Z", 0), licht=1.35)
    st.flaechenlicht((0, 0.55, 0.65), (0, 0, 0.45), 0.5, 2.6, (1.0, 0.62, 0.28))
    st.flaechenlicht((-2.4, -2.2, 2.6), (0, 0, 0.4), 2.4, 13, (0.72, 0.82, 1.0))
    st.kamera((0, 0, 50), azim=-16, elev=9, abstand=9.0, brennweite=172)


@szene("li_2")
def li_2():
    lithophanie("mittel", R("Z", 0), licht=0.0)
    st.licht((0, 0, 0.45), 1.1, kontrast=2.2)
    st.kamera((0, 0, 48), azim=-24, elev=14, abstand=9.0, brennweite=166)


@szene("li_3")
def li_3():
    """Von hinten: zwei LED-Teelichter auf ihren Säulen."""
    j = lithophanie("mittel", R("Z", 180), licht=0.0)
    for x, y, h, ax in j["lights"]:
        pass
    st.licht((0, 0, 0.45), 1.1)
    st.kamera((0, 0, 42), azim=-28, elev=26, abstand=9.0, brennweite=160)


# ---------------------------------------------------------------- Nachtbild Leuchtturm
def nachtlicht(mz=1.55):
    """Warmes Licht aus der Laterne und kühles Abendlicht von außen."""
    import bpy
    for a in range(0, 360, 45):
        l2 = bpy.data.lights.new("Q", "POINT"); l2.energy = 0.75; l2.color = (1.0, 0.56, 0.20); l2.shadow_soft_size = 0.10
        o2 = bpy.data.objects.new("Q", l2); o2.location = (0.272 * math.cos(math.radians(a)), 0.272 * math.sin(math.radians(a)), mz)
        o2.visible_camera = False
        bpy.context.collection.objects.link(o2)
    st.flaechenlicht((-2.6, -2.8, 2.6), (0, 0, 0.9), 2.6, 62, (0.70, 0.80, 1.0))
    st.flaechenlicht((3.0, 2.0, 2.2), (0, 0, 0.9), 1.6, 60, (0.55, 0.70, 1.0))


@szene("m01_2")
def m01_2():
    opak("#2C4270", 0.30)
    z.turm01(licht_an=("#FFC27A", 1.25))
    nachtlicht()
    st.kamera((0, 0, 97), azim=-22, elev=9, abstand=9.0, brennweite=118)


# ---------------------------------------------------------------- Lohndruck: Teile, wie sie Kundinnen und Kunden schicken
def ersatzteile():
    """Eigene, frei gezeichnete Alltagsteile."""
    from lib import geo
    P = geo.poly
    t = {}
    # Drehknopf mit Griffmulden
    k = geo.circle(17, 160)
    for i in range(12):
        a = 2 * math.pi * i / 12
        k -= geo.circle(3.0, 40).translate((18.4 * math.cos(a), 18.4 * math.sin(a)))
    k = k.offset(0.8).offset(-0.8)
    kn = geo.stack_extrude(k, 16, bottom=0.6, top=1.6) + geo.cyl(4, 21, None, 128)
    kn += geo.box(3.0, 14.0, 1.2, z0=15.6).translate((0, 8.0, 0))
    kn -= geo.cyl(12, 4.0, None, 64, z0=-1)
    t["knopf"] = kn
    # Zahnrad mit Nabe
    z_ = 24; m_ = 2.2; rk = z_ * m_ / 2
    g = geo.circle(rk - 1.2 * m_, 160)
    zahn = P([(-1.75, -1.0), (1.75, -1.0), (1.05, 2.25 * m_), (-1.05, 2.25 * m_)])
    for i in range(z_):
        g += zahn.translate((0, rk - 1.25 * m_)).rotate(360 / z_ * i)
    loch = geo.circle(5, 64)
    for i in range(5):
        loch += geo.circle(5.4, 64).translate((13.5 * math.cos(2 * math.pi * i / 5), 13.5 * math.sin(2 * math.pi * i / 5)))
    t["zahnrad"] = (geo.stack_extrude(g, 9, bottom=0.4, top=0.4) + geo.cyl(15, 9, None, 96)) - geo.extrude(loch, 20, -1)
    # Winkel mit Rippe und Langlöchern
    prof = P([(0, 0), (46, 0), (46, 5), (5, 5), (5, 46), (0, 46)])
    w = geo.across_y(prof, -17, 17) + geo.across_y(P([(4, 4), (32, 4), (4, 32)]), -2.2, 2.2)
    for yy in (-9.5, 9.5):
        w -= geo.cyl(8, 2.4, None, 48, z0=-1).translate((34, yy, 0))
        w -= geo.cyl(8, 2.4, None, 48, z0=-1).rotate((0, 90, 0)).translate((0, yy, 34))
    t["winkel"] = w
    # Rohrschelle
    s = geo.circle(15, 128) - geo.circle(11.2, 128) - P([(-7.4, 6), (7.4, 6), (13, 22), (-13, 22)])
    s += geo.rrect(44, 6, 2.0).translate((0, -13.6))
    s -= geo.circle(11.2, 128)
    sch = geo.stack_extrude(s, 14, bottom=0.4, top=0.4)
    for xx in (-17.6, 17.6):
        sch -= geo.cyl(12, 2.1, None, 40, z0=-6).rotate((90, 0, 0)).translate((xx, -13.6, 7))
    t["schelle"] = sch
    # Gehäuse mit Lüftungsschlitzen, Deckel daneben
    a, b, h = 66, 44, 22
    geh = geo.stack_extrude(geo.rrect(a, b, 5), h, bottom=0.6, top=0.4) - geo.extrude(geo.rrect(a - 4.4, b - 4.4, 3.2), h, 2.2)
    for i in range(6):
        geh -= geo.box(2.4, 12, 11, z0=6).translate((-15 + i * 6, -b / 2, 0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            geh += (geo.cyl(h - 3, 3.6, None, 48, z0=1.0) - geo.cyl(h, 1.3, None, 32, z0=6)).translate((sx * (a / 2 - 5.4), sy * (b / 2 - 5.4), 0))
    t["gehaeuse"] = geh
    d = geo.stack_extrude(geo.rrect(a, b, 5), 2.6, bottom=0.4, top=0.4)
    for sx in (-1, 1):
        for sy in (-1, 1):
            d -= geo.cyl(5, 1.7, None, 32, z0=-1).translate((sx * (a / 2 - 5.4), sy * (b / 2 - 5.4), 0))
    d -= geo.extrude(geo.rrect(28, 13, 1.5), 6, -1).translate((0, 6, 0))
    t["deckel"] = d
    # Möbelfuß / Kappe
    t["kappe"] = geo.stack_extrude(geo.rrect(30, 30, 4), 14, bottom=1.6, top=0.4) - geo.extrude(geo.rrect(25, 25, 2.4), 14, 3)
    # Haken
    hk = geo.stroke([(0, 0), (0, 34)], 7) + geo.stroke([(12 - 12 * math.cos(math.radians(q)), -12 * math.sin(math.radians(q))) for q in range(0, 171, 5)], 7)
    t["haken"] = geo.stack_extrude(hk + geo.circle(8, 64).translate((0, 34)), 12, bottom=0.6, top=0.6) - geo.cyl(20, 2.6, None, 40, z0=-2).translate((0, 34, 0))
    return t


@szene("ld_1")
def ld_1():
    t = ersatzteile()
    for n, f, M in (("gehaeuse", "Grau", T(-34, 34, 0) @ R("Z", 14)), ("deckel", "Grau", T(38, 64, 0) @ R("Z", -12)),
                    ("zahnrad", "Schwarz", T(46, -4, 0) @ R("Z", 8)), ("knopf", "RotBasic", T(-2, -34, 0) @ R("Z", 30)),
                    ("winkel", "Kobaltblau", T(-79, -10, 0) @ R("Z", -28)), ("schelle", "Bambusgruen", T(-54, -72, 0) @ R("Z", 12)),
                    ("kappe", "Schwarz", T(20, -72, 0) @ R("Z", 20)), ("haken", "Sonnengelb", T(74, -66, 0) @ R("Z", -24))):
        aus_manifold(t[n], filament(f), M, n)
    mitte(10, 1.25)
    st.kamera((7, -2, 4), azim=-14, elev=44, abstand=9.0, brennweite=120)


# ---------------------------------------------------------------- Farbkarten der Filamente
CHIPS = ["Weiss", "Jadeweiss", "Grau", "Schwarz", "Beige", "Dunkelbraun", "Terrakotta", "Rot", "RotBasic", "Magenta", "Sonnengelb", "Gruen", "Bambusgruen",
         "Dunkelgruen", "Eisblau", "Tuerkis", "Marineblau", "Kobaltblau", "Nachtblau"]


@szene("farben", 1500, 640)
def farben():
    from lib import geo
    cs = geo.rrect(26, 60, 5) - geo.circle(3, 48).translate((0, 24))
    chip = geo.stack_extrude(cs, 2.4, bottom=0.3, top=0.3)
    n = len(CHIPS)
    for i, f in enumerate(CHIPS):
        a = (i - (n - 1) / 2)
        M = T(a * 13.4, abs(a) ** 1.7 * -0.55, 0.9 * i) @ R("Z", -a * 2.6) @ R("Y", 4)
        aus_manifold(chip, filament(f), M, "chip_" + f)
    mitte(5, 1.3)
    st.kamera((0, -9, 4), azim=0, elev=62, abstand=9.0, brennweite=118)


# ---------------------------------------------------------------- Gruppenbild (Über uns, Vorschaubild beim Teilen)
@szene("gruppe", 2000, 840)
def gruppe():
    stadtkarte("kreis", T(-352, 55, 0) @ R("Z", 14))
    z.turm01(M=T(-196, 10, 0) @ R("Z", 10))
    ordner = z.SETS["u16"][0]
    n = z.us_objekte(ordner)
    z.us_halter(ordner, "schale", [n[0], n[2], n[3]], T(-104, -96, 0) @ R("Z", 6))
    z.us_teile(ordner, n[1], T(2, -128, 0) @ R("Z", -8))
    M = T(-38, 62, 0) @ R("Z", 5) @ z.steh_im_fuss(56.0, 4.6, 9.0)
    teile(z.O12, "Schild", M)
    teile(z.O12, "Fuss", T(-38, 62, 0) @ R("Z", 5))
    z.warnemuende(T(104, 24, 0) @ R("Z", 14))
    teile(z.O17, "Herzschale", T(122, -112, 0) @ R("Z", 10))
    z.dose("gross", T(212, 0, 0) @ R("Z", 12))
    z.dose("klein", T(236, -92, 0) @ R("Z", 6))
    L = T(372, 10, 0) @ R("Z", -124) @ T(0, 42, 0)
    z.liegestuhl(L)
    z.handy06(False, L)
    st.licht((0, 0, 0.8), 3.1)
    st.kamera((5, 0, 82), azim=-5, elev=15, abstand=24.0, brennweite=88)


# ---------------------------------------------------------------- Leerbilder für die Namensvorschau (senkrecht auf die Schrift, ohne Verzerrung)
def licht_oben(z, r, staerke=1.0):
    """Für die Rohlinge: großes weiches Licht fast von oben, damit der Schatten kurz bleibt und nicht am Bildrand abreißt."""
    m = Vector((0, 0, z * st.S))
    k = r * r * staerke
    st.flaechenlicht(m + Vector((-1.5, 1.1, 4.4)) * r, m, 2.6 * r, 250 * k, (1.0, 0.988, 0.965))
    st.flaechenlicht(m + Vector((2.6, -2.2, 3.0)) * r, m, 3.0 * r, 52 * k, (0.94, 0.97, 1.0))


def ortho_meta(punkte, b, h):
    return {k: [round(v, 3) for v in st.bildpunkt(p, b, h)] for k, p in punkte.items()}


@szene("leer_m12", 1400, 620)
def leer_m12():
    import m12_namensschild as m
    from lib import geo
    M = z.steh_im_fuss(56.0, 3.0, 9.0)
    teile(z.O12, "Fuss")
    aus_manifold(geo.stack_extrude(geo.rrect(m.B, m.H, 8.0), m.T, bottom=0.4), filament("Marineblau"), M, "platte")
    mitte(35, 1.15)
    c = M @ Vector((0, 0, 3.0))
    st.kamera(tuple(c + Vector((0, 0, -4))), azim=0, elev=12, abstand=12.0, ortho=226)
    return dict(punkte={"null": tuple(c), "x90": tuple(M @ Vector((90, 0, 3.0))), "y28": tuple(M @ Vector((0, 28, 3.0)))})


@szene("leer_m13o", 1000, 1000)
def leer_m13o():
    return leer_m13(False)


@szene("leer_m13", 1000, 1000)
def leer_m13(loecher=True):
    import m13_tuerschild as m
    from lib import geo, proj
    from lib.proj import Part
    z.ohne_boden(); z.wand()
    grund = geo.stack_extrude(geo.circle(m.R), m.T_FELD, bottom=0.4)
    p = proj.with_inlays(grund, [(geo.ring(m.R_FELD - 2.4, m.R_FELD - 3.8), 2, "Schrift"), (m.wellen(), 3, "Wellen")], m.T_FELD, m.INTARSIE)
    rand = [geo.stack_extrude(geo.ring(m.R, m.R_FELD), m.H_RAND, z0=m.T_FELD, top=0.4)]
    for i in range(8):
        a = math.radians(45.0 * i); x, y = m.R_BOLZEN * math.cos(a), m.R_BOLZEN * math.sin(a)
        if not loecher or i not in (0, 4):
            rand.append(geo.extrude(geo.ngon(6, 3.4, 45.0 * i), m.H_BOLZEN + 0.2, m.T_FELD + m.H_RAND - 0.2).translate((x, y, 0)))
    p.append(Part("Rand", geo.union(rand), 2))
    for q, f in zip(p, [None] * len(p)):
        aus_manifold(q.mesh, filament({1: "Marineblau", 2: "Weiss", 3: "Eisblau"}[q.filament]), R("X", 90), q.name)
    if loecher:
        z.schraube13(73, 0, -3.9); z.schraube13(-73, 0, -3.9)
    st.licht((0, -0.2, 0), 1.2)
    st.kamera((0, 0, 0), azim=0, elev=0, abstand=12.0, ortho=186)
    return dict(punkte={"null": (0, -3.2, 0), "x80": (80, -3.2, 0), "y80": (0, -3.2, 80)})


@szene("leer_m17", 1000, 940)
def leer_m17():
    import m17_herzschale as m
    from lib import geo, proj
    h = m.herz(m.BREITE)
    aussen = geo.extrude(h, m.H, scale=m.WEITUNG)
    k0 = 1.0 + (m.WEITUNG - 1.0) * m.T_BODEN / m.H
    boden = h.scale((k0, k0)).offset(-m.T_WAND)
    r = m.BREITE * 0.42
    k1 = (m.WEITUNG * r - m.T_WAND) / (k0 * r - m.T_WAND)
    koerper = aussen - geo.extrude(boden, m.H - m.T_BODEN + 0.01, m.T_BODEN, scale=k1)
    linie = geo.clean2(boden.offset(-5.0) - boden.offset(-6.4))
    for q in proj.with_inlays(koerper, [(linie, 3, "Zierlinie")], m.T_BODEN, m.INTARSIE):
        aus_manifold(q.mesh, filament({1: "Weiss", 3: "RotBasic"}[q.filament]), None, q.name)
    licht_oben(10, 0.95, 0.8)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=176)
    return dict(punkte={"null": (0, 0, 2.4), "x60": (60, 0, 2.4), "y50": (0, 50, 2.4)})


@szene("leer_m18", 1400, 980)
def leer_m18():
    import m18_lesezeichen as m
    pk = {}
    for i, n in enumerate(["anker", "segelboot", "kompass", "steuerrad", "welle"]):
        o = m.lesezeichen(n, "")
        x = (i - 2) * 38.0
        for q in o.parts:
            aus_manifold(q.mesh, filament({1: "Jadeweiss", 2: "Kobaltblau", 3: "RotBasic"}[q.filament]), T(x, 0, 1.0) @ R("Y", 180), n)
        pk["m%d" % i] = (x, 0, 1.0)
    pk["y50"] = (0, 50, 1.0)
    mitte(5, 1.3)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=196)
    return dict(punkte=pk)


@szene("leer_m11", 1400, 900)
def leer_m11():
    import m11_organizer as m
    from lib import geo
    k = m.organizer("")
    for q, f in zip(geo.split_z(k, m.ZONEN), ("Schwarz", "Marineblau", "Weiss")):
        aus_manifold(q, filament(f), None, f)
    mitte(45, 1.2)
    st.kamera((0, 0, 45), azim=0, elev=4, abstand=12.0, ortho=182)
    return dict(punkte={"null": (0, -32, 13), "x50": (50, -32, 13), "y40": (0, -32, 53)})


@szene("leer_m10", 1000, 1300)
def leer_m10():
    import m10_qr_aufsteller as m
    from lib import geo
    M = z.steh_im_fuss(130.0, 3.0, 10.0)
    teile(z.O10, "Fuss")
    koerper = geo.stack_extrude(geo.rrect(m.B, m.H, 8.0), m.T, bottom=0.4, top=0.4)
    balken = geo.rrect(m.B - 14.0, 20.0, 6.0).translate((0, m.H / 2 - 18.0))
    k, b = geo.inlay(koerper, balken, m.INTARSIE, m.T)
    aus_manifold(k, filament("Weiss"), M, "schild")
    aus_manifold(b, filament("Marineblau"), M, "balken")
    mitte(70, 1.15)
    c = M @ Vector((0, 0, 3.0))
    st.kamera(tuple(c + Vector((0, 0, -5))), azim=0, elev=12, abstand=12.0, ortho=162)
    return dict(punkte={"null": tuple(c), "x48": tuple(M @ Vector((48, 0, 3.0))), "y65": tuple(M @ Vector((0, 65, 3.0)))})


def leer_m21(faecher):
    import m21_spielkartenbox as m
    M = m.masse(m.SPIELE["skat"][0], faecher)
    alt = m.zeilen_setzen
    m.zeilen_setzen = lambda *_: []                          # vier Farben auf ihrem Platz über der Schrift, Schrift selbst fehlt
    try:
        b, dt, o_box, o_deckel, satz = m.bauen(M, faecher, "SKAT", "")
    finally:
        m.zeilen_setzen = alt
    dt = m.gebogen(M, b, dt)[0]                              # geschlossen drückt der Rand die Federzungen etwas nach innen
    D = R("Z", 0) if faecher == 2 else R("Z", -90)
    aus_manifold(b, filament("Kobaltblau"), D, "box")
    for q in dt:
        aus_manifold(q.mesh, filament({2: "Jadeweiss", 3: "RotBasic", 4: "Schwarz"}[q.filament]), D, q.name)
    licht_oben(10, 1.15, 0.8)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=(182 if faecher == 2 else 140))
    h = M["h"]
    return dict(punkte={"null": (0, 0, h), "x40": (40, 0, h), "y30": (0, 30, h)})


@szene("leer_m21z", 1200, 900)
def leer_m21z():
    return leer_m21(2)


@szene("leer_m21e", 1200, 900)
def leer_m21e():
    return leer_m21(1)


@szene("leer_u17", 1400, 1000)
def leer_u17():
    """Sechs Disketten mit ganz leerem Etikett: Schrift und Schreiblinien zeichnet die Seite (js/wunsch.js). Der Generator der Untersetzer hat eine
    eigene Bibliothek „lib“, deshalb läuft er in einem eigenen Python."""
    import subprocess
    code = """
import io, sys, numpy as np, u17_disketten_wunschtext as u
u.linien = lambda texte: u.geo.CrossSection()
o = u.diskette(1, "", "")
b = [p.mesh.bounding_box() for p in o.parts]
x, y = (min(q[0] for q in b) + max(q[3] for q in b)) / 2, (min(q[1] for q in b) + max(q[4] for q in b)) / 2
aus = {}
for i, p in enumerate(o.parts):
    V, F = u.geo.mesh_arrays(p.mesh.translate((-x, 0, 0)))
    aus["V%d" % i], aus["F%d" % i], aus["f%d" % i] = V, F, p.filament
np.savez(sys.argv[1], n=len(o.parts), **aus)
"""
    sets, ziel = os.path.join(os.path.realpath(z.GEN), "..", "Untersetzer", "_generator", "sets"), os.path.join(z.AUS, "diskette_leer.npz")
    os.makedirs(z.AUS, exist_ok=True)
    subprocess.run(["python3", "-c", code, ziel], cwd=sets, check=True, stdout=subprocess.DEVNULL)
    d = np.load(ziel)
    for i in range(6):
        ort = T((i % 3 - 1) * 98.0, (0.5 - i // 3) * 102.0, 0)          # wie REIHE in js/wunsch.js
        for k in range(int(d["n"])):
            netz(d["V%d" % k], d["F%d" % k], filament({1: "Schwarz", 2: "Weiss", 3: "Grau"}[int(d["f%d" % k])]), ort @ z.FLIP, "diskette")
    licht_oben(4, 1.75, 0.8)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=322)
    return dict(punkte={"null": (0, 0, 4), "x100": (100, 0, 4), "y50": (0, 50, 4)})


def leer_m24(key):
    """Weiße Dose, schräg von oben: Nur Licht und Schatten zählen, die Farben legt die Seite darunter (js/wunsch.js, Umrisse aus wunsch_daten.py)."""
    import m08_schraubdose as m8
    g = [x for x in m8.GROESSEN if x.key == key][0]
    aus_manifold(m8.dose(g), filament("Jadeweiss"), None, "dose")
    aus_manifold(m8.deckel(g).rotate((180, 0, 0)).translate((0, 0, g.h_zu)), filament("Jadeweiss"), R("X", 180) @ T(0, 0, -g.h_zu), "deckel")
    e = math.radians(BLICK)
    hoch = 2 * g.r * math.sin(e) + g.h_zu * math.cos(e)                  # so hoch ist die Dose im Bild
    st.licht((0, 0, g.h_zu * st.S), g.r / 49.0 * 1.0)
    st.kamera((0, 0, g.h_zu / 2), azim=0, elev=BLICK, abstand=12.0, ortho=hoch * 1.22)
    return dict(punkte={"null": (0, 0, g.h_zu), "x20": (20, 0, g.h_zu), "y20": (0, 20, g.h_zu)})


BLICK = 56.0                                                             # wie BLICK in ../wunsch_daten.py


@szene("leer_m24k", 1000, 1000)
def leer_m24k():
    return leer_m24("klein")


@szene("leer_m24m", 1000, 1000)
def leer_m24m():
    return leer_m24("mittel")


@szene("leer_m24g", 1000, 1000)
def leer_m24g():
    return leer_m24("gross")


if __name__ == "__main__":
    import fnmatch
    proben, klein, aus, fehl, muster = None, 1.0, z.AUS, False, []
    for a in sys.argv[1:]:
        if a.startswith("--proben="): proben = int(a[9:])
        elif a.startswith("--klein="): klein = float(a[8:]); aus = os.path.join(HIER, "probe")
        elif a == "--fehlende": fehl = True
        else: muster.append(a)
    os.makedirs(aus, exist_ok=True)
    eigene = [n for n, f in SZENEN.items() if f[0].__module__ == "__main__"]
    for n in dict.fromkeys(n for m in muster for n in eigene if fnmatch.fnmatch(n, m)):
        if fehl and os.path.exists(os.path.join(aus, n + ".png")):
            continue
        try:
            z.laufen(n, proben, klein, aus)
        except Exception as e:
            import traceback
            print("FEHLER", n, e, flush=True); traceback.print_exc()
