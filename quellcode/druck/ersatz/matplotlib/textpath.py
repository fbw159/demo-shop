import numpy as np
import _schrift


class _Kasten:
    def __init__(self, k):
        self.x0, self.y0, self.x1, self.y1 = k
        self.width, self.height = self.x1 - self.x0, self.y1 - self.y0


class TextPath:
    """Zeile in einem Zug, Ursprung 0/0, Schriftgröße 2000 (so ruft geo.py sie auf)."""

    def __init__(self, xy, s, size=None, prop=None, **_):
        assert size == 2000.0 and tuple(xy) == (0, 0), "nur für geo.py"
        self.name, self.s = prop.name, s

    def get_extents(self):
        return _Kasten(_schrift.kasten(self.name, self.s).to_py())

    def to_polygons(self, closed_only=True):
        r = _schrift.ringe(self.name, self.s)
        p, n = np.frombuffer(r.punkte.to_bytes(), np.float64).reshape(-1, 2), np.frombuffer(r.laengen.to_bytes(), np.int32)
        return [np.vstack((q, q[:1])) for q in np.split(p, np.cumsum(n)[:-1])] if len(n) else []
