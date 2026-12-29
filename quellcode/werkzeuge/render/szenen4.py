# -*- coding: utf-8 -*-
"""
szenen4.py – Bilder für die Untersetzer nach Wunsch: „Schallplatten“ mit eigenen Titeln (U19) und das selbst zusammengestellte Set (U20),
dazu die Mondphasen in Schwarz-Weiß.

    python szenen4.py 'u19_*' 'leer_u19*'            alles, je Bild 1 bis 3 Minuten
    python szenen4.py --klein=0.4 --proben=12 u19_1   schnell zum Ansehen, landet in probe/
    python szenen4.py --kacheln [09 16-2 …]          die einzelnen Motive für das selbst zusammengestellte Set, je etwa 10 Sekunden
Die Teile rechnen die Skripte, die auch die Druckdateien machen (OneDrive, F_Modelle zur Prüfung/Untersetzer/Quellcode). Den Ordner nennt die Umgebungsvariable QUELLE.
Der Generator der Untersetzer hat eine eigene Bibliothek „lib“, deshalb läuft er in einem eigenen Python.
"""
import json
import os
import subprocess
import sys

import numpy as np

import szenen as z
import studio as st
from szenen import SZENEN, szene, HIER
from studio import R, T, filament, netz
from mathutils import Vector

QUELLE = os.environ.get("QUELLE") or sys.exit("Bitte QUELLE setzen: Ordner mit platten.py (OneDrive, F_Modelle zur Prüfung/Untersetzer/Quellcode)")
CODE = """
import importlib, json, sys
import numpy as np
halter, us, farben = importlib.import_module(sys.argv[2]).fuer_bilder(sys.stdin.read())
from malen import geo
aus, teile = {}, []
for wer, o in [("halter", halter)] + list(enumerate(us)):
    b = [p.mesh.bounding_box() for p in o.parts]
    m = (0, 0) if wer == "halter" else ((min(q[0] for q in b) + max(q[3] for q in b)) / 2, (min(q[1] for q in b) + max(q[4] for q in b)) / 2)
    for p in o.parts:
        V, F = geo.mesh_arrays(p.mesh.translate((-m[0], -m[1], 0)))
        aus["V%d" % len(teile)], aus["F%d" % len(teile)] = V, F
        teile.append([wer, farben[p.filament - 1]])
np.savez(sys.argv[1], teile=json.dumps(teile), innen=[float(v) for v in halter.innen], hoehe=[max(p.mesh.bounding_box()[4] for p in o.parts) - min(p.mesh.bounding_box()[1] for p in o.parts) for o in us], **aus)
"""
_fertig = {}


def laden(modul, text):
    """{"halter": [(V, F, Farbe)], 0: […], …}, Innenmaße des Halters, Höhe der Untersetzer"""
    k = (modul, text)
    if k not in _fertig:
        os.makedirs(z.AUS, exist_ok=True)
        ziel = os.path.join(z.AUS, "%s_%d.npz" % (modul, os.getpid() * 100 + len(_fertig)))
        subprocess.run([sys.executable, "-c", CODE, ziel, modul], cwd=os.path.abspath(QUELLE), input=text.encode("utf-8"), check=True, stdout=subprocess.DEVNULL)
        a = np.load(ziel)
        teile = {}
        for i, (wer, farbe) in enumerate(json.loads(str(a["teile"]))):
            teile.setdefault(wer, []).append((a["V%d" % i], a["F%d" % i], farbe))
        _fertig[k] = teile, [float(v) for v in a["innen"]], [float(v) for v in a["hoehe"]]
        os.remove(ziel)
    return _fertig[k]


def setze(teile, M, farbe=None, name="untersetzer"):
    for V, F, f in teile:
        netz(V, F, filament(farbe or f), M, name)


def kiste(satz, M, reihe):
    """Kiste, in der die Untersetzer hochkant stehen; reihe[0] vorn."""
    teile, (_, tief, boden, _), hoch = satz
    setze(teile["halter"], M, name="kiste")
    for n, i in enumerate(reihe):
        setze(teile[i], M @ T(0, tief / 2 - (len(reihe) - n - 1) * 4.0 - 0.6, boden + hoch[i] / 2) @ R("X", 90) @ z.FLIP)


def schale(satz, M, reihe):
    """Schale mit liegendem Stapel; reihe[0] oben."""
    teile, (_, _, boden, _), _ = satz
    setze(teile["halter"], M, name="schale")
    for n, i in enumerate(reversed(reihe)):
        setze(teile[i], M @ T(0, 0, boden + n * 4.0) @ z.FLIP)


def liegt(satz, i, x, y, dreh=0.0):
    setze(satz[0][i], T(x, y, 0) @ R("Z", dreh) @ z.FLIP)


def licht_oben(r, staerke=0.8):
    """Fast von oben, damit der Schatten kurz bleibt; für alle Rohlinge gleich, sie liegen in der Vorschau nebeneinander."""
    k = r * r * staerke
    st.flaechenlicht(Vector((-1.5, 1.1, 4.4)) * r, (0, 0, 0), 2.6 * r, 250 * k, (1.0, 0.988, 0.965))
    st.flaechenlicht(Vector((2.6, -2.2, 3.0)) * r, (0, 0, 0), 3.0 * r, 52 * k, (0.94, 0.97, 1.0))


WAHL_1 = ["16-2 | Anker", "10-1 | Gamepad", "03-5 | Vollmond", "09-1 | Herz", "04-1 | Feierabend Blues", "01-1 | Dreiklang"]            # Motive auf den Bildern; [0] und [1] liegen vorn
WAHL_2 = ["12-4 | Bärtierchen", "09-5 | Schlüssel", "02-2 | Strahlen", "16-4 | Segelboot", "05-1 | Zahnrad", "15-6 | 404"]


# ---------------------------------------------------------------- Schallplatten mit eigenen Titeln
HITS = """
Kiste | UNSERE HITS | Rot
1 | OPA | WIRD 70 | Rot
2 | KÜCHEN | PARTY | Weiß
3 | JULE & TOM | 12.6.2027 | Türkis
4 | FREITAG | FEIERABEND | Rot
5 | OMA ERNA | LIVE | Weiß
6 | WG NORD | BEST OF | Türkis
"""
BUNT = """
Kiste | KELLERPARTY | Magenta
1 | KALLE | LEGT AUF | Magenta
2 | SOMMER | 2027 | Sonnenblumen-Gelb
3 | TANZ | IN DEN MAI | Weiß
4 | MÄDELS | ABEND | Magenta
5 | LETZTE | RUNDE | Sonnenblumen-Gelb
6 | NOCH | EINE | Weiß
"""


@szene("u19_1")
def u19_1():
    s = laden("platten", HITS)
    kiste(s, T(-20, 52, 0) @ R("Z", 6), [1, 3, 4, 5])
    liegt(s, 0, 60, -34, -10)
    liegt(s, 2, -44, -54, 12)
    z.mitte(15, 1.3)
    st.kamera((6, -4, 24), azim=-10, elev=34, abstand=9.0, brennweite=124)


@szene("u19_2")
def u19_2():
    s = laden("platten", HITS)
    for i in range(6):
        liegt(s, i, (i % 2 - 0.5) * 107.0, (1 - i // 2) * 107.0)
    z.mitte(5, 1.6)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=355)


@szene("u19_3")
def u19_3():
    s = laden("platten", BUNT)
    kiste(s, T(-20, 52, 0) @ R("Z", 6), [0, 2, 4, 5])
    liegt(s, 1, 60, -34, -10)
    liegt(s, 3, -44, -54, 12)
    z.mitte(15, 1.3)
    st.kamera((6, -4, 24), azim=-10, elev=34, abstand=9.0, brennweite=124)


KISTE_Z = 2.4 + 27.0 / 2                              # Höhe der Aufschrift über dem Tisch (platten.py, halter)


@szene("leer_u19p", 1040, 1040)
def leer_u19p():
    """Eine weiße Platte von oben, ohne Etikett: nur Licht und Schatten."""
    from lib import geo
    z.aus_manifold(geo.stack_extrude(geo.circle(48.0, 192), 4.0, bottom=0.4, top=0.4), filament("Jadeweiss"), z.FLIP, "platte")
    licht_oben(1.5)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=116)
    return dict(punkte={"null": (0, 0, 4), "x50": (50, 0, 4)})


@szene("leer_u19k", 1240, 640)
def leer_u19k():
    """Die leere Kiste, auf dem Rücken liegend von oben: So sieht man sie von vorn. Mitte = Mitte der Aufschrift."""
    z.ohne_boden()
    teile = laden("platten", "Kiste | | Weiß\n" + "".join("%d | | | Weiß\n" % i for i in range(1, 7)))[0]
    setze(teile["halter"], T(0, -KISTE_Z, 0) @ R("X", -90), "Jadeweiss")
    licht_oben(1.5)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=132)
    return dict(punkte={"null": (0, 0, 0), "x50": (50, 0, 0)})


# ---------------------------------------------------------------- Selbst zusammengestellte Sets
def motive():
    """Nummern aller Motive, die es im Shop gibt."""
    return list(json.load(open(os.path.join(HIER, "..", "..", "daten", "auslage.json"), encoding="utf-8"))["auswahl"]["namen"])


GEMISCHT = "Schale | | Schwarz\n" + "\n".join(WAHL_1)
WG = "Schale | WG KÜCHE | Weiß\n" + "\n".join(WAHL_2)


@szene("u20_1")
def u20_1():
    s = laden("auswahl", GEMISCHT)
    schale(s, T(-34, 44, 0) @ R("Z", 6), [2, 3, 4, 5])
    liegt(s, 0, 64, -30, -10)
    liegt(s, 1, -34, -70, 12)
    z.mitte(15, 1.3)
    st.kamera((10, -10, 6), azim=-10, elev=47, abstand=9.0, brennweite=128)


@szene("u20_2")
def u20_2():
    s = laden("auswahl", GEMISCHT)
    for i in range(6):
        liegt(s, i, (i % 2 - 0.5) * 107.0, (1 - i // 2) * 107.0)
    z.mitte(5, 1.6)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=355)


@szene("u20_3")
def u20_3():
    s = laden("auswahl", WG)
    schale(s, T(-34, 44, 0) @ R("Z", 6), [2, 3, 4, 5])
    liegt(s, 0, 64, -30, -10)
    liegt(s, 1, -34, -70, 12)
    z.mitte(15, 1.3)
    st.kamera((10, -10, 6), azim=-10, elev=47, abstand=9.0, brennweite=128)


@szene("leer_u20k", 1240, 460)
def leer_u20k():
    """Die Schale für sechs von vorn, ohne Aufschrift; für vier und acht zieht die Seite das Bild in die Höhe (js/auswahl.js)."""
    z.ohne_boden()
    teile = laden("auswahl", "Schale | | Weiß\n" + (motive()[0] + "\n") * 6)[0]["halter"]
    hoch = max(V[:, 2].max() for V, F, f in teile)
    setze(teile, T(0, -hoch / 2, 0) @ R("X", -90), "Jadeweiss")
    licht_oben(1.5)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=132)
    return dict(punkte={"null": (0, 0, 0), "x50": (50, 0, 0)})


# ---------------------------------------------------------------- Mondphasen in Schwarz-Weiß, gestellt wie die blauen (szenen.py, us_haupt und us_alle)
@szene("u03_3")
def u03_3():
    s = laden("mondphasen_schwarz", "")
    schale(s, T(-34, 44, 0) @ R("Z", 6), [2, 0, 1, 3, 4, 5])
    liegt(s, 6, 64, -30, -10)
    liegt(s, 7, -34, -70, 12)
    z.mitte(15, 1.3)
    st.kamera((10, -10, 6), azim=-10, elev=47, abstand=9.0, brennweite=128)


@szene("u03_4")
def u03_4():
    s, i = laden("mondphasen_schwarz", ""), 0
    for reihe, k in enumerate([3, 2, 3]):
        for spalte in range(k):
            liegt(s, i, (spalte - (k - 1) / 2) * 107.0, (1 - reihe) * 107.0)
            i += 1
    z.mitte(5, 1.6)
    st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=355)


def kacheln(proben=None, klein=1.0, aus=None, nur=()):
    """Je Motiv ein Bild von oben, durchsichtig, 112 × 112 mm (KACHEL in auslage_daten.py): out/motive/<Nummer>.png"""
    import time
    ziel = os.path.join(aus or z.AUS, "motive")
    os.makedirs(ziel, exist_ok=True)
    alle = [m for m in motive() if not nur or m in nur or m.split("-")[0] in nur]
    for a in range(0, len(alle), 8):
        s = laden("auswahl", "Schale | | Schwarz\n" + "\n".join(alle[a:a + 8]))
        for i, m in enumerate(alle[a:a + 8]):
            t = time.time()
            st._mats.clear()
            st.neu(int(560 * klein), int(560 * klein), proben=proben or 40)
            liegt(s, i, 0, 0)
            licht_oben(1.5)
            st.kamera((0, 0, 0), azim=0, elev=90, abstand=12.0, ortho=112)
            st.rendern(os.path.join(ziel, m + ".png"))
            print("FERTIG %s %.0f s" % (m, time.time() - t), flush=True)


if __name__ == "__main__":
    import fnmatch
    proben, klein, aus, muster, einzeln = None, 1.0, z.AUS, [], False
    for a in sys.argv[1:]:
        if a.startswith("--proben="): proben = int(a[9:])
        elif a.startswith("--klein="): klein = float(a[8:]); aus = os.path.join(HIER, "probe")
        elif a == "--kacheln": einzeln = True
        else: muster.append(a)
    os.makedirs(aus, exist_ok=True)
    if einzeln:
        kacheln(proben, klein, aus, muster)
        sys.exit()
    eigene = [n for n, f in SZENEN.items() if f[0].__module__ == "__main__"]
    for n in dict.fromkeys(n for m in muster for n in eigene if fnmatch.fnmatch(n, m)):
        try:
            z.laufen(n, proben, klein, aus)
        except Exception as e:
            import traceback
            print("FEHLER", n, e, flush=True); traceback.print_exc()
