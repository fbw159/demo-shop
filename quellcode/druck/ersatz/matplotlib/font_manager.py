import os

import _schrift


def laden(datei):
    """Schrift anmelden, Rückgabe: ihr Name."""
    n = os.path.basename(str(datei))
    if not _schrift.da(n):
        with open(datei, "rb") as f:
            _schrift.laden(n, f.read())
    return n


class FontProperties:
    def __init__(self, fname=None, **_):
        self.name = laden(fname)
