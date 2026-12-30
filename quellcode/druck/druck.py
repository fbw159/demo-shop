# -*- coding: utf-8 -*-
"""
druck.py – Druckdateien zu einer Bestellung im Browser bauen (nur in der Demo, siehe README.md, „Druckdateien“).

Hier wird nichts neu gerechnet: Es laufen dieselben Skripte wie in der Werkstatt (B_Modelle/_generator, B_Modelle/Untersetzer/_generator und
F_Modelle zur Prüfung/Untersetzer/Quellcode), mit denselben Eingaben, die sonst auf dem Arbeitszettel stehen. Was es im Browser nicht gibt
(manifold3d, matplotlib, scipy …), ersetzt der Ordner ersatz/. Bilder und Einzelteile als STL entfallen.

bauen(auftrag) mit auftrag = {"art": Schlüssel aus ARTEN, "v": Fassung, "f": Eingaben, "text": Auftrag für trikots.py, platten.py und auswahl.py}
liefert {"dateien": [Pfade der .3mf], "hinweise": [Meldungen aus dem Prüfbericht]}.
"""
import contextlib
import importlib
import io
import json
import os
import shutil
import sys

WURZEL = os.environ.get("DRUCK_WURZEL", "/druck")
AUS = os.environ.get("DRUCK_AUS", "/aus")
MODELLE, UNTERSETZER = os.path.join(WURZEL, "B_Modelle", "_generator"), os.path.join(WURZEL, "B_Modelle", "Untersetzer", "_generator")
PRUEFUNG = os.path.join(WURZEL, "F_Modelle zur Prüfung", "Untersetzer", "Quellcode")
WEGE = {"modelle": [os.path.join(MODELLE, "modelle"), MODELLE], "untersetzer": [os.path.join(UNTERSETZER, "sets"), UNTERSETZER],
        "pruefung": [PRUEFUNG, UNTERSETZER, os.path.join(UNTERSETZER, "sets")]}
FARBEN = {"Weiß": "Weiss", "Rot": "RotBasic", "Türkis": "Tuerkis", "Bambusgrün": "Bambusgruen", "Sonnenblumen-Gelb": "Sonnengelb", "Jadeweiß": "Jadeweiss"}
ORDNER = "Auftrag"
_familie = None
melden = lambda text: None                                   # arbeiter.js hängt hier die Anzeige ein


def familie(name):
    """Umschalten zwischen Modellen, Untersetzern und Sets zur Prüfung: Beide Generatoren haben ihre eigene lib/."""
    global _familie
    if _familie == name:
        return
    alle, eigen = {w for l in WEGE.values() for w in l}, (WURZEL + "/B_Modelle/", WURZEL + "/F_Modelle")
    for k in [k for k, m in sys.modules.items() if (getattr(m, "__file__", None) or "").startswith(eigen)]:
        del sys.modules[k]
    sys.path[:] = WEGE[name] + [p for p in sys.path if p not in alle]
    importlib.invalidate_caches()
    _familie = name
    geo, proj, chk, b3mf = (importlib.import_module("lib." + m) for m in ("geo", "proj", "chk", "b3mf"))
    geo.write_stl = lambda *a, **k: None                     # Einzelteile und Bilder braucht hier niemand
    proj.scene = lambda *a, **k: []

    def bbox(o):                                             # dasselbe Ergebnis wie im Original, ohne die Teile erst zu vereinigen
        k = [p.mesh.bounding_box() for p in o.parts if not p.mesh.is_empty()]
        return tuple(min(x[i] for x in k) for i in (0, 1, 2)) + tuple(max(x[i] for x in k) for i in (3, 4, 5))
    b3mf.Obj.bbox = bbox
    scan = chk.layer_scan
    chk.layer_scan = lambda parts, **k: scan(parts, **{**k, "check_thin": False})
    baue = proj.build

    def build(out, slug, titel, fil, platten, **k):
        melden("Druckplatten werden zusammengestellt …")
        return baue(out, slug, titel, fil, platten, **{**k, "beauty": None, "slice_check": False})
    proj.build = build


def schriften():
    """Die Schriften liegen im Paket nur einmal, gesucht werden sie bei beiden Generatoren."""
    da = os.path.join(WURZEL, "schriften")
    for g in (MODELLE, UNTERSETZER):
        if os.path.isdir(da) and not os.path.exists(os.path.join(g, "fonts")):
            os.symlink(da, os.path.join(g, "fonts"))


def farbe(f):
    return FARBEN.get(f, f)


def lauf(modul, *argumente):
    """main() eines Skripts mit denselben Angaben wie auf der Kommandozeile."""
    m = importlib.import_module(modul)
    alt = sys.argv
    sys.argv = [modul + ".py", *argumente]
    try:
        return m.main()
    finally:
        sys.argv = alt


# ---- Modelle mit Wunschtext (B_Modelle/_generator) ---------------------------------------------------------------------
def wlan(v, f):
    familie("modelle")
    m = importlib.import_module("m10_qr_aufsteller")
    m.qr_zuruecklesen = code_pruefen
    return m.main(["--ssid", f["ssid"], "--passwort", f.get("passwort", ""), "--titel", f.get("titel") or "WLAN", "--name", ORDNER])


def code_pruefen(obj, soll):
    """Den Code aus der Druckschicht zurücklesen: in der Mitte jedes Moduls nachsehen, was dort liegt, und mit dem Soll vergleichen."""
    import numpy as np
    m = importlib.import_module("m10_qr_aufsteller")
    from lib import geo
    schicht = next(p for p in obj.parts if p.name == "Code_und_Text").mesh.slice(0.3).mirror((1, 0))
    for stufe in ("Q", "M"):
        mat = m.qr_matrix(soll, stufe)
        n = len(mat)
        ecken = [c.bounds() for c in schicht.decompose()]
        breit = [b[2] - b[0] for b in ecken if abs((b[2] - b[0]) - (b[3] - b[1])) < 0.01]      # die drei Suchmuster sind die größten Quadrate: sieben Module breit
        if not breit:
            continue
        modul = max(breit) / 7
        muster = [b for b in ecken if abs(b[2] - b[0] - 7 * modul) < 0.01 and abs(b[3] - b[1] - 7 * modul) < 0.01]
        links, oben = min(b[0] for b in muster), max(b[3] for b in muster)
        x, y = links + (np.arange(n) + 0.5) * modul, oben - (np.arange(n) + 0.5) * modul
        punkte = [[not (schicht ^ geo.rect(0.02, 0.02).translate((float(a), float(b)))).is_empty() for a in x] for b in y]
        if (np.array(punkte) == mat).all():
            return True, [("Raster", soll)], _KeinBild(), []
    return False, [("Raster", "")], _KeinBild(), []


class _KeinBild:
    def save(self, *_):
        pass


def organizer(v, f):
    familie("modelle")
    return lauf("m11_organizer", "--text", f.get("text", ""), "--ordner", ORDNER)


def namensschild(v, f):
    familie("modelle")
    return lauf("m12_namensschild", "--name", f["name"], "--zeile", f.get("zeile", ""), "--ordner", ORDNER)


def tuerschild(v, f):
    familie("modelle")
    return lauf("m13_tuerschild", "--name", f["name"], "--oben", f.get("oben", ""), "--ordner", ORDNER, *(["--ohne-loecher"] if f.get("loecher") == "ohne" else []))


def herzschale(v, f):
    familie("modelle")
    return lauf("m17_herzschale", "--text", f["text"], "--ordner", ORDNER)


def lesezeichen(v, f):
    familie("modelle")
    return lauf("m18_lesezeichen", "--namen", *[f.get(f"n{i}", "") for i in range(5)], "--ordner", ORDNER)


def kartenbox(v, f):
    familie("modelle")
    m = importlib.import_module("m21_spielkartenbox")
    m.bilder = m.pruefe_rastung = m.pruefe_karten = lambda *a, **k: None          # Führung und Rastung sind bei jedem Text gleich und längst geprüft
    return lauf("m21_spielkartenbox", "--faecher", "1" if v == "M21E" else "2", "--zeile", f.get("zeile", ""), "--ordner", ORDNER, *(["--text", f["text"]] if f.get("text") else []))


def schraubdose(v, f):
    familie("modelle")
    m = importlib.import_module("m24_schraubdose_wunsch")
    m.szenen = lambda *a, **k: None
    m.angaben = lambda x: {"gewinde": {}, "mindestmasse": m.mindest.kurz(m.mindest.messen(x["deckel"], schriften=[]))}      # das Gewinde ist bei jedem Deckel gleich
    text = f.get("motiv") == "text"
    return lauf("m24_schraubdose_wunsch", "--groesse", {"M24K": "klein", "M24M": "mittel", "M24G": "gross"}[v], "--motiv", m.NUR_TEXT if text else f["motiv"], "--oben", f.get("oben", ""), "--unten", f.get("unten", ""),
                "--dose", farbe(f["dose"]), "--motivfarbe", farbe(f["motivfarbe"]), "--ordner", ORDNER, *(["--deckel", farbe(f["deckel"])] if f.get("deckel") else []), *([] if text else ["--akzent", farbe(f["akzent"])]),
                *(["--schreibschrift"] if text and f.get("schrift") == "schreib" else []))


# ---- Untersetzer -------------------------------------------------------------------------------------------------------
def disketten(v, f):
    familie("untersetzer")
    return lauf("u17_disketten_wunschtext", *["" if v == "U17L" else f"{f.get(f'o{i}', '')}|{f.get(f'u{i}', '')}" for i in range(1, 7)], "--ordner", ORDNER)


def _set(modul):
    familie("pruefung")
    return importlib.import_module(modul)


def trikots(v, text):
    m = _set("trikots")
    schild, liste = m.lesen(text)
    farben, einzeln, nr = m.filamente(liste), m.stueck, [0]

    def stueck(*a, **k):
        nr[0] += 1
        melden(f"Trikot {nr[0]} von {len(liste)} …")
        return einzeln(*a, **k)
    m.stueck = stueck
    try:
        return m.bauen(AUS, True, ordner=ORDNER, slug="Trikots", titel=m.TITEL, schild=schild, trikots=liste, farben=farben)
    finally:
        m.stueck = einzeln


def schallplatten(v, text):
    m = _set("platten")
    einzeln, nr = m.stueck, [0]

    def stueck(*a, **k):
        nr[0] += 1
        melden(f"Platte {nr[0]} …")
        return einzeln(*a, **k)
    m.stueck = stueck
    try:
        return m.bauen(AUS, True, ordner=ORDNER, slug="Schallplatten", text=text)
    finally:
        m.stueck = einzeln


class _Satz:
    """Untersetzer eines Sets aus den fertig gerechneten Umrissen (packen.py). Gebaut wird nur, was gebraucht wird."""
    rufe = punkte = None

    def __init__(self, nr):
        import numpy as np
        self.nr = nr
        if _Satz.rufe is None:
            with open(os.path.join(WURZEL, "motive.json"), encoding="utf-8") as h:
                _Satz.rufe = json.load(h)
            f = np.load(os.path.join(WURZEL, "motive.npz"))
            _Satz.punkte = np.split(f["punkte"], np.cumsum(f["laengen"])[:-1])

    def __getitem__(self, i):
        from lib import geo, unt
        a = self.rufe.get(f"{self.nr}-{i + 1}")
        if a is None:
            raise IndexError(i)
        melden(f"Untersetzer „{a['titel']}“ …")
        form = lambda r: geo.CrossSection(self.punkte[r[0]:r[0] + r[1]])
        o = unt.untersetzer(a["name"], form(a["umriss"]), [(form(e[0]), *e[1:]) for e in a["einlagen"]], **a["k"])
        o.settings, o.titel = dict(a["settings"]), a["titel"]
        for p, s in zip(o.parts, a["teile"]):
            p.settings = dict(s)
        return o, a["filamente"]


def auswahl(v, text):
    m = _set("auswahl")
    if os.path.exists(os.path.join(WURZEL, "motive.json")):
        m.satz = _Satz
    return m.bauen(AUS, True, ordner=ORDNER, slug="Eigene_Auswahl", titel=m.TITEL, text=text)


ARTEN = {k: globals()[k] for k in ("wlan", "organizer", "namensschild", "tuerschild", "herzschale", "lesezeichen", "kartenbox", "schraubdose", "disketten", "trikots", "schallplatten", "auswahl")}
MIT_TEXT = ("trikots", "schallplatten", "auswahl")
# Was noch nicht gedruckt werden soll, die Seite sagt es am Knopf und in der Bestellung. Ist das Modell umgebaut, Zeile herausnehmen und neu packen.
WARTEN = {"kartenbox": "Diese Box noch nicht drucken, der Schiebedeckel hält noch nicht fest. Zuerst kommt die neue Passprobe."}


def bauen(auftrag):
    if isinstance(auftrag, str):
        auftrag = json.loads(auftrag)
    schriften()
    ziel = os.path.join(AUS, ORDNER)
    shutil.rmtree(ziel, ignore_errors=True)
    os.makedirs(AUS, exist_ok=True)
    os.environ["MODELLE_OUT"] = os.environ["UNTERSETZER_OUT"] = AUS
    os.environ["UNTERSETZER_SCHNELL"] = "1"
    art, text = auftrag["art"], io.StringIO()
    melden("Modell wird gebaut …")
    try:
        with contextlib.redirect_stdout(text):
            ARTEN[art](auftrag.get("v", ""), auftrag["text"] if art in MIT_TEXT else auftrag.get("f") or {})
    except (ValueError, SystemExit) as e:
        raise ValueError(str(e) or "Das Druckprogramm hat abgelehnt") from None
    dateien = sorted(os.path.join(w, d) for w, _, l in os.walk(ziel) for d in l if d.endswith(".3mf"))
    with open(os.path.join(ziel, "pruefbericht.json"), encoding="utf-8") as h:
        bericht = json.load(h)
    return {"dateien": dateien, "hinweise": bericht["issues"] + [WARTEN[a] for a in (art,) if a in WARTEN], "protokoll": text.getvalue()}
