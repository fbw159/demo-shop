# -*- coding: utf-8 -*-
"""
szenen3.py – Bilder für die Untersetzer „Trikots“ (Set 18): die vier Produktbilder und die beiden Rohlinge für die Vorschau.

    python szenen3.py 'u18_*' 'leer_u18*'            alles, je Bild 1 bis 3 Minuten
    python szenen3.py --klein=0.4 --proben=12 u18_1   schnell zum Ansehen, landet in probe/
Braucht neben gen/ (B_Modelle/_generator) den Ordner mit trikots.py. Ihn nennt die Umgebungsvariable TRIKOTS.
Der Generator der Untersetzer hat eine eigene Bibliothek „lib“, deshalb rechnet er die Teile in einem eigenen Python.
"""
import json
import math
import os
import subprocess
import sys

import numpy as np

import szenen as z
import studio as st
from szenen import SZENEN, szene, HIER
from studio import R, T, filament, glatt, netz
from mathutils import Vector

TRIKOTS = os.environ.get("TRIKOTS") or sys.exit("Bitte TRIKOTS setzen: Ordner mit trikots.py (OneDrive, F_Modelle zur Prüfung/Untersetzer/Quellcode)")

# Die Mannschaft auf den Bildern, in den Farben, mit denen die Auswahl im Shop beginnt
KREISLIGA = """
Schild: Kreisliga
Alle: Streifen; Bambusgrün, Weiß, Schwarz
1 Kalle; Ärmel; Sonnenblumen-Gelb, Schwarz, Schwarz
4 Mehmet
7 Jule
8 Jörg
23 Ida
10 Opa
"""
# Jeder in seinem Trikot
BUNT = """
Schild: Kabine
1 Kalle; Ärmel; Sonnenblumen-Gelb, Kobaltblau, Kobaltblau
4 Mehmet; Ringe; Rot, Weiß, Kobaltblau
7 Jule; Schärpe; Weiß, Rot, Kobaltblau
8 Jörg; Streifen; Kobaltblau, Weiß, Sonnenblumen-Gelb, Sonnenblumen-Gelb
10 Opa; Hälften; Kobaltblau, Rot, Weiß, Weiß
23 Svea; Seiten; Rot, Sonnenblumen-Gelb, Weiß
"""
STAMMTISCH = "Schild: Stammtisch\nAlle: Ringe; Schwarz, Türkis, Weiß\n5 Uwe\n9 Ayşe\n11 Kalle\n17 Bernd\n20 Tom\n23 Ole\n"
AUSWAHL = "Schild: Mädelsteam\nAlle: Hälften; Magenta, Nachtblau, Weiß\n9 Kim\n7 Lena\n3 Zoe\n6 Nele\n11 Ina\n21 Mia\n"

CODE = """
import json, sys
import numpy as np
import trikots as t, kabine as k
from malen import geo, unt
schild, liste = t.lesen(sys.stdin.read())
if schild == "-":                                     # leeres Schild: ein Punkt, den man nicht sieht
    t.zeile = lambda text, h: geo.CrossSection.square((0.02, 0.02), center=True)
farben = t.filamente(liste)
n = max(6, len(liste))
halter, us, aus, teile = t.halter(schild, farben, n), t.stuecke(liste, farben), {}, []
def ab(wer, netz, farbe):
    V, F = geo.mesh_arrays(netz)
    aus["V%d" % len(teile)], aus["F%d" % len(teile)] = V, F
    teile.append([wer, farbe])
for p in halter.parts:
    ab("halter", p.mesh, farben[p.filament - 1])
for i, u in enumerate(us):
    for p in u.parts:
        ab(i, p.mesh, farben[p.filament - 1])
haengt = [k.haengen(halter, i) for i in range(n)]
np.savez(sys.argv[1], teile=json.dumps(teile), haengt=json.dumps([[float(a), float(b)] for a, b in haengt]), hoch=halter.hoch)
np.savez(sys.argv[1] + ".netze", **aus)
"""
_fertig = {}


def laden(text):
    """Teile eines Auftrags: {"halter": [(V, F, Farbe)], 0: […], …}, dazu die Lage an den Haken."""
    if text not in _fertig:
        os.makedirs(z.AUS, exist_ok=True)
        ziel = os.path.join(z.AUS, "trikots_%d.npz" % len(_fertig))
        subprocess.run([sys.executable, "-c", CODE, ziel], cwd=os.path.abspath(TRIKOTS), input=text.encode("utf-8"), check=True, stdout=subprocess.DEVNULL)
        a, b = np.load(ziel), np.load(ziel + ".netze.npz")
        teile = {}
        for i, (wer, farbe) in enumerate(json.loads(str(a["teile"]))):
            teile.setdefault(wer, []).append((b["V%d" % i], b["F%d" % i], farbe))
        _fertig[text] = teile, json.loads(str(a["haengt"])), float(a["hoch"])
    return _fertig[text]


def setze(teile, M, farbe=None, name="trikot"):
    for V, F, f in teile:
        netz(V, F, filament(farbe or f), M, name)


STEHT = R("X", 90)                                   # aus der Drucklage auf dem Rücken in die Gebrauchslage


def kabine(auftrag, M, reihe):
    """Kabine mit Trikots; reihe[-1] hängt vorn."""
    teile, haengt, _ = laden(auftrag)
    setze(teile["halter"], M @ STEHT, name="kabine")
    for n, i in enumerate(reihe):
        y, z0 = haengt[n]
        # Die Trikots liegen in den Daten mit der Sichtseite nach unten: wenden, dann an die Haken
        setze(teile[i], M @ STEHT @ T(0, y, z0) @ z.FLIP)


def liegt(auftrag, i, x, y, dreh=0.0, z0=0.0):
    setze(laden(auftrag)[0][i], T(x, y, z0) @ R("Z", dreh) @ z.FLIP)


# ---------------------------------------------------------------- Produktbilder
@szene("u18_1")
def u18_1():
    """Die Kabine mit der Mannschaft, zwei Trikots liegen davor."""
    kabine(KREISLIGA, T(-8, 62, 0) @ R("Z", 8), [1, 2, 3, 5])
    liegt(KREISLIGA, 0, -62, -62, 10)
    liegt(KREISLIGA, 4, 66, -52, -9)
    z.mitte(45, 1.45)
    st.kamera((2, -4, 46), azim=-12, elev=26, abstand=10.0, brennweite=116)


@szene("u18_2")
def u18_2():
    """Sechs Trikots von oben, jedes anders."""
    for i in range(6):
        liegt(BUNT, i, (i % 2 - 0.5) * 126.0, (1 - i // 2) * 104.0)
    z.mitte(5, 1.7)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=342)


@szene("u18_3")
def u18_3():
    """Drei Mannschaften in anderen Farben."""
    kabine(STAMMTISCH, T(-128, 34, 0) @ R("Z", 20), [1, 2, 3, 4, 5, 0])
    kabine(AUSWAHL, T(128, 34, 0) @ R("Z", -20), [1, 2, 3, 4, 5, 0])
    kabine(KREISLIGA, T(0, -44, 0), [0, 1, 2, 3, 4, 5])
    z.mitte(60, 2.0)
    st.kamera((0, 0, 58), azim=0, elev=20, abstand=12.0, brennweite=104)


def saftglas(M):
    """Gerades Glas mit Apfelschorle und drei Eiswürfeln, Ø 66 mm, 128 mm hoch."""
    import bpy
    from lib import geo

    def durchsichtig(name, farbe, brechung, rau=0.0):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        b, aus = nt.nodes["Principled BSDF"], nt.nodes["Material Output"]
        b.inputs["Base Color"].default_value = (*farbe, 1)
        b.inputs["Roughness"].default_value = rau
        b.inputs["IOR"].default_value = brechung
        b.inputs["Transmission Weight"].default_value = 1.0
        # Schattenstrahlen gehen durch, sonst ist hinter dem Glas alles grau
        mix, frei, weg = nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeBsdfTransparent"), nt.nodes.new("ShaderNodeLightPath")
        frei.inputs["Color"].default_value = (*[0.35 + 0.65 * x for x in farbe], 1)
        nt.links.new(weg.outputs["Is Shadow Ray"], mix.inputs[0])
        nt.links.new(b.outputs[0], mix.inputs[1])
        nt.links.new(frei.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], aus.inputs["Surface"])
        return m

    def koerper(profil, material, name):
        z.aus_manifold(geo.CrossSection([np.array(profil, float)]).revolve(192), material, M, name)
    ra, w, h, boden, voll = 33.0, 2.0, 128.0, 9.0, 104.0
    glas = durchsichtig("glas", (0.97, 0.99, 0.99), 1.45)
    koerper([(0, 0), (ra - 1.4, 0), (ra, 1.4), (ra, h - 0.8), (ra - w / 2, h), (ra - w, h - 0.8), (ra - w, boden + 3), (ra - w - 3, boden), (0, boden)], glas, "glas")
    ri = ra - w + 0.05
    koerper([(0, boden - 0.05), (ra - w - 3, boden - 0.05), (ri, boden + 3), (ri, voll), (0, voll)], durchsichtig("schorle", (1.0, 0.70, 0.22), 1.33), "schorle")
    eis = durchsichtig("eis", (0.97, 0.99, 1.0), 1.31, 0.05)
    for x, y, h0, a in ((-9, 6, 86, 24), (12, -7, 90, -31), (3, 15, 79, 50)):
        st.runde_box(21, 21, 19, 3.0, eis, M @ T(x, y, h0) @ R("Z", a) @ R("X", 13), "eis", fase=1.4)


@szene("u18_4")
def u18_4():
    """In Gebrauch: ein Glas auf einem Trikot, die anderen hängen dahinter. Glas braucht einen gebauten Hintergrund."""
    import bpy
    z.ohne_boden()
    sc = bpy.context.scene
    sc.render.film_transparent = False
    sc.render.image_settings.color_mode = "RGB"
    st.hintergrund("#E9DEC7", 3.6)
    c = sc.cycles
    c.max_bounces, c.transmission_bounces, c.transparent_max_bounces, c.glossy_bounces, c.sample_clamp_indirect = 14, 14, 14, 6, 4.0
    kabine(KREISLIGA, T(-46, 88, 0) @ R("Z", 14), [0, 2, 3, 4, 1])
    liegt(KREISLIGA, 5, 52, -44, -10)
    saftglas(T(52, -52, 4.02))
    z.mitte(50, 1.5)
    st.kamera((4, 4, 54), azim=-6, elev=24, abstand=10.0, brennweite=104)


# ---------------------------------------------------------------- Rohlinge für die Vorschau: nur Licht und Schatten, die Farben legt die Seite darunter (js/trikots.js)
def licht_oben(r, staerke=0.8):
    """Fast von oben, damit der Schatten kurz bleibt; für Trikot und Kabine gleich, sie liegen in der Vorschau nebeneinander."""
    k = r * r * staerke
    st.flaechenlicht(Vector((-1.5, 1.1, 4.4)) * r, (0, 0, 0), 2.6 * r, 250 * k, (1.0, 0.988, 0.965))
    st.flaechenlicht(Vector((2.6, -2.2, 3.0)) * r, (0, 0, 0), 3.0 * r, 52 * k, (0.94, 0.97, 1.0))


@szene("leer_u18t", 1120, 940)
def leer_u18t():
    """Ein weißes Trikot von oben, Mitte wie in den Daten."""
    setze(laden("1; Uni; Weiß, Weiß, Schwarz")[0][0], z.FLIP, "Jadeweiss")
    licht_oben(1.5)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=140)
    return dict(punkte={"null": (0, 0, 4), "x50": (50, 0, 4)})


@szene("leer_u18k", 1120, 1240)
def leer_u18k():
    """Die leere Kabine, auf dem Rücken liegend von oben: So sieht man sie von vorn."""
    teile, _, hoch = laden("Schild: -\n1; Uni; Weiß, Weiß, Schwarz\n")
    setze(teile["halter"], T(0, -hoch / 2, 0), "Jadeweiss")
    licht_oben(1.5)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=155)
    return dict(punkte={"null": (0, 0, 4), "x50": (50, 0, 4)})


if __name__ == "__main__":
    import fnmatch
    proben, klein, aus, muster = None, 1.0, z.AUS, []
    for a in sys.argv[1:]:
        if a.startswith("--proben="): proben = int(a[9:])
        elif a.startswith("--klein="): klein = float(a[8:]); aus = os.path.join(HIER, "probe")
        else: muster.append(a)
    os.makedirs(aus, exist_ok=True)
    eigene = [n for n, f in SZENEN.items() if f[0].__module__ == "__main__"]
    for n in dict.fromkeys(n for m in muster for n in eigene if fnmatch.fnmatch(n, m)):
        try:
            z.laufen(n, proben, klein, aus)
        except Exception as e:
            import traceback
            print("FEHLER", n, e, flush=True); traceback.print_exc()
