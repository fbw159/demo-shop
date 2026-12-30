import _schrift
from matplotlib.font_manager import laden


class _Zeichen:
    def __init__(self, name):
        self.name = name

    def get(self, code, sonst=None):
        return chr(code) if _schrift.vorschub(self.name, chr(code)) >= 0 else sonst

    def __getitem__(self, code):
        z = self.get(code)
        if z is None:
            raise KeyError(code)
        return z


class _Vorschub:
    def __init__(self, name):
        self.name = name

    def __getitem__(self, ch):
        return _schrift.vorschub(self.name, ch), 0


class TTFont:
    def __init__(self, datei, **_):
        self.name = laden(datei)

    def getBestCmap(self):
        return _Zeichen(self.name)

    def __getitem__(self, tafel):
        assert tafel == "hmtx"
        return _Vorschub(self.name)
