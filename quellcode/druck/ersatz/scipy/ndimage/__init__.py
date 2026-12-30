import numpy as np


def distance_transform_edt(frei):
    """Abstand jeder freien Zelle zur nächsten belegten (0 = belegt), in Zellen."""
    n, m = frei.shape
    # je Spalte der Abstand zur nächsten belegten Zelle
    gross = float(n + m)
    d = np.where(frei, gross, 0.0)
    for i in range(1, n):
        d[i] = np.minimum(d[i], d[i - 1] + 1)
    for i in range(n - 2, -1, -1):
        d[i] = np.minimum(d[i], d[i + 1] + 1)
    d2, aus, x = d * d, np.full((n, m), np.inf), np.arange(m, dtype=float)
    for k in range(m):                                       # und dann über die Spalten
        aus = np.minimum(aus, d2[:, k:k + 1] + (x - k) ** 2)
    return np.sqrt(aus)


def minimum_filter(a, size, mode="constant", cval=0.0, origin=(0, 0)):
    """Kleinster Wert im Fenster [i, i + size) – so benutzt es turm.suchen(): origin = -(size // 2)."""
    wy, wx = size
    assert tuple(origin) == (-(wy // 2), -(wx // 2)) and mode == "constant"

    def eine(b, w):                                          # entlang der letzten Achse
        n = b.shape[1]
        p = np.concatenate((b, np.full((b.shape[0], w), cval)), axis=1)
        breit = 1
        while breit * 2 <= w:
            p[:, :-breit] = np.minimum(p[:, :-breit], p[:, breit:])
            breit *= 2
        rest = w - breit
        return np.minimum(p[:, :n], p[:, rest:rest + n]) if rest else p[:, :n]
    return eine(eine(a, wx).T, wy).T
