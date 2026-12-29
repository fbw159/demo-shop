# -*- coding: utf-8 -*-
"""
auslage_daten.py – schreibt daten/auslage.json: Maße für die Schallplatten mit eigenen Titeln (U19) und die Motive für das selbst zusammengestellte
Set (U20). Alles kommt aus denselben Skripten wie die Druckdateien (platten.py und auswahl.py); was der Shop annimmt, nehmen auch sie an.
Nach jeder Änderung dort neu laufen lassen, danach node bauen.mjs:

    python werkzeuge/auslage_daten.py <Ordner mit platten.py>     (OneDrive: F_Modelle zur Prüfung/Untersetzer/Quellcode)
"""
import json
import os
import sys

HIER = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) < 2:
    sys.exit("Aufruf: python werkzeuge/auslage_daten.py <Ordner mit platten.py>")
Q = os.path.abspath(sys.argv[1])
sys.path.insert(0, Q)
import platten as p  # noqa: E402

k = p.halter(("", "Rot"), ["Schwarz", "Rot"])
b = {t.name: t.mesh.bounding_box() for t in k.parts}
platte = dict(etikett=p.u04.R_ETIKETT, aussen=p.AUSSEN, innen=p.INNEN, cap=p.CAP, schoen=p.SCHOEN, winkel=p.WINKEL, summe=p.SUMME, loch=p.u04.R_LOCH, versal=p.u04.VERSAL,
              mitte=p.MITTE, kiste=dict(text="KALTE PLATTEN", breit=p.KISTE_BREIT, cap=p.KISTE_CAP, klein=p.KISTE_KLEIN, breite=round(b["Kiste"][3] - b["Kiste"][0], 2),
                                        fuss=round(b["Fuss"][3] - b["Fuss"][0], 2), boden=k.innen[2], vorn=27.0, hinten=k.innen[3]))


# ---- Motive für das selbst zusammengestellte Set. Was es an Sets nicht gibt, bleibt weg
import auswahl as a  # noqa: E402
sets, namen = [], {}
for nr, (thema, l) in a.MOTIVE.items():
    try:
        us = a.satz(nr)
    except ValueError:
        print(f"Set {nr} fehlt, {thema} kommt nicht in die Auswahl")
        continue
    assert len(us) == len(l), f"Set {nr}: {len(us)} Motive, aber {len(l)} Namen in auswahl.MOTIVE"
    print(nr, thema, " · ".join(f"{o.titel} = {n}" for (o, _), n in zip(us, l)))
    sets.append(dict(nr=nr, name=thema, motive=[f"{nr}-{i}" for i in a.REIHENFOLGE.get(nr, range(1, len(l) + 1))]))
    namen.update({f"{nr}-{i + 1}": n for i, n in enumerate(l)})
h = a.halter(("", "Schwarz"), 1, 6)
b = h.parts[0].mesh.bounding_box()
schale = dict(breit=a.SCHRIFT_BREIT, cap=a.SCHRIFT_CAP, klein=a.SCHRIFT_KLEIN, breite=round(b[3] - b[0], 2), boden=h.innen[2], dicke=p.unt.D, luft=round(h.innen[3] - 6 * p.unt.D, 2),
              licht=round(b[5] - b[2], 2))
farben = {n: p.palfil(f).color for n, f in (p.FARBEN | a.SCHALE).items()}
daten = dict(farben=farben, platte=platte, auswahl=dict(kachel=112, namen=namen, sets=sets, schale=schale))
ziel = os.path.join(HIER, "..", "daten", "auslage.json")
with open(ziel, "w", encoding="utf-8", newline="\n") as f:
    json.dump(daten, f, ensure_ascii=False, separators=(",", ":"))
print(f"auslage.json: {os.path.getsize(ziel) / 1024:.1f} kB, {len(namen)} Motive aus {len(sets)} Sets")
