# -*- coding: utf-8 -*-
"""
packen.py – stellt zusammen, was der Browser zum Bauen der Druckdateien braucht (Aufruf über packen.mjs):
die Modellprogramme aus B_Modelle und F_Modelle zur Prüfung, ihre Schriften, die Ersatzbausteine aus ersatz/ und die Motive für „Ihre Auswahl“.

    python packen.py <Ordner mit B_Modelle und F_Modelle zur Prüfung> <Ziel.zip>

Die Motive rechnen die Skripte der Sets hier einmal fertig (Umrisse der Farbeinlagen), im Browser entsteht daraus nur noch der Untersetzer.
Braucht dieselben Pakete wie der Modellgenerator (B_Modelle/_generator/requirements.txt).
"""
import io
import json
import os
import sys
import zipfile

import numpy as np

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL, ZIEL = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
G, U, P = "B_Modelle/_generator", "B_Modelle/Untersetzer/_generator", "F_Modelle zur Prüfung/Untersetzer/Quellcode"
DATEIEN = [f"{g}/lib/{n}" for g in (G, U) for n in sorted(os.listdir(os.path.join(WURZEL, g, "lib"))) if n.endswith(".py")] + \
    [f"{G}/modelle/{n}.py" for n in ("_pfad", "m08_schraubdose", "m10_qr_aufsteller", "m11_organizer", "m12_namensschild", "m13_tuerschild", "m17_herzschale", "m18_lesezeichen", "m21_spielkartenbox", "m24_schraubdose_wunsch", "dosenmotive", "maritim")] + \
    [f"{U}/sets/{n}.py" for n in ("_pfad", "u04_schallplatten", "u08_disketten", "u17_disketten_wunschtext")] + \
    [f"{P}/{n}.py" for n in ("malen", "trikots", "kabine", "platten", "auswahl")] + [f"{P}/schriften/Trikotschrift-Bold.ttf"]
SCHRIFTEN = ("FiraSans-Bold", "FiraSans-ExtraBold", "Pacifico-Regular", "ArchivoBlack-Regular",
             "Lesezeichen-Rund", "Lesezeichen-Klassisch", "Lesezeichen-Hand", "Lesezeichen-Schreib", "Lesezeichen-Comic")      # nur einmal, druck.py legt sie für beide Generatoren bereit


def motive():
    """Alle Motive aus auswahl.py: {Kennung: Aufruf von unt.untersetzer() mit Umrissen}, die Punkte dazu in einem Feld."""
    sys.path[:0] = [os.path.join(WURZEL, P)]
    import auswahl
    from lib import geo, unt
    echt, punkte, laengen = unt.untersetzer, [], []

    def lege(cs):
        r = [np.asarray(q, np.float32) for q in cs.to_polygons()]
        punkte.extend(r)
        laengen.extend(len(q) for q in r)
        return [len(laengen) - len(r), len(r)]

    def merken(name, umriss, einlagen, **k):
        o = echt(name, umriss, einlagen, **k)
        # wie dort: Was am Rand abgeschnitten, verdeckt oder ein Krümel ist, kommt nicht als Einlage an
        feld, belegt, fertig, flach = umriss.offset(-k.get("rand", unt.RAND), geo.JoinType.Round, 2.0, 48), geo.CrossSection(), [], [c for c, _ in o.flach]
        for e in einlagen:
            c = geo.clean2(geo.clean2((e[0] ^ feld) - belegt).simplify(0.01), 0.5)
            if not c.is_empty():
                belegt = belegt + c
                fertig.append((flach[len(fertig)], *e[1:]))
        assert len(fertig) == len(flach)
        o.ruf = (name, umriss, fertig, k)
        return o
    unt.untersetzer = merken
    aus = {}
    for nr, (_, namen) in auswahl.MOTIVE.items():
        l = auswahl.satz(nr)
        if len(l) != len(namen):
            raise SystemExit(f"Set {nr}: {len(l)} Motive, erwartet {len(namen)}")
        for i, (o, fil) in enumerate(l, start=1):
            name, umriss, einlagen, k = o.ruf
            aus[f"{nr}-{i}"] = dict(name=o.name, umriss=lege(umriss), einlagen=[[lege(e[0]), *e[1:]] for e in einlagen], k=k, titel=o.titel, filamente=fil, settings=o.settings, teile=[p.settings for p in o.parts])
            # Gegenprobe mit den gerundeten Umrissen
            p = lambda ref: geo.CrossSection(punkte[ref[0]:ref[0] + ref[1]])
            a = aus[f"{nr}-{i}"]
            neu = echt(a["name"], p(a["umriss"]), [(p(e[0]), *e[1:]) for e in a["einlagen"]], **k)
            ab = max(abs(x.mesh.volume() - y.mesh.volume()) for x, y in zip(o.parts, neu.parts)) if [x.name for x in o.parts] == [x.name for x in neu.parts] else 1e9
            if ab > 0.05:
                raise SystemExit(f"Motiv {nr}-{i} entsteht aus den Umrissen nicht genauso ({ab:.3f} mm³)")
    print(f"{len(aus)} Motive, {len(laengen)} Umrisse, {sum(laengen)} Punkte")
    f = io.BytesIO()
    np.savez(f, punkte=np.vstack(punkte), laengen=np.array(laengen, np.int32))
    return json.dumps(aus, ensure_ascii=False), f.getvalue()


def main():
    text, felder = motive()
    with zipfile.ZipFile(ZIEL, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        def dazu(name, inhalt):
            i = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))                 # feste Zeit: Gleicher Inhalt ergibt dieselbe Datei
            i.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(i, inhalt)
        for d in DATEIEN:
            q = os.path.join(WURZEL, *d.split("/"))
            if not os.path.exists(q) and d.endswith("__init__.py"):
                dazu(d, "")
                continue
            dazu(d, open(q, "rb").read())
        for n in SCHRIFTEN:
            dazu(f"schriften/{n}.ttf", open(os.path.join(WURZEL, *G.split("/"), "fonts", n + ".ttf"), "rb").read())
        for w, _, l in sorted(os.walk(os.path.join(HIER, "ersatz"))):
            for d in sorted(l):
                if d.endswith(".py"):
                    dazu("ersatz/" + os.path.relpath(os.path.join(w, d), os.path.join(HIER, "ersatz")).replace(os.sep, "/"), open(os.path.join(w, d), "rb").read())
        dazu("ersatz/druck.py", open(os.path.join(HIER, "druck.py"), "rb").read())
        dazu("motive.json", text)
        dazu("motive.npz", felder)
    print(f"{ZIEL}: {os.path.getsize(ZIEL) / 1048576:.1f} MB")


if __name__ == "__main__":
    main()
