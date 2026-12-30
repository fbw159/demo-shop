import numpy as np


class cKDTree:
    """Punktsuche über die sortierte x-Koordinate, reicht für einige Tausend Punkte."""

    def __init__(self, p):
        self.p = np.asarray(p, float)
        self.folge = np.argsort(self.p[:, 0], kind="stable")
        self.s = self.p[self.folge]

    def _paare(self, q, r):
        """Alle (Nummer der Anfrage, Nummer des Punkts) mit Abstand bis r."""
        q, r = np.asarray(q, float), np.broadcast_to(np.asarray(r, float), (len(q),))
        a, b = np.searchsorted(self.s[:, 0], q[:, 0] - r, "left"), np.searchsorted(self.s[:, 0], q[:, 0] + r, "right")
        aus_q, aus_p, start = [], [], 0
        while start < len(q):                                # in Blöcken, damit der Speicher reicht
            n = np.cumsum((b - a)[start:])
            ende = start + max(1, int(np.searchsorted(n, 400000, "right")))
            k = (b - a)[start:ende]
            wer = np.repeat(np.arange(start, ende), k)
            wo = np.arange(int(k.sum())) - np.repeat(np.cumsum(k) - k, k) + np.repeat(a[start:ende], k)
            d = self.s[wo] - q[wer]
            gut = (d * d).sum(1) <= r[wer] ** 2
            aus_q.append(wer[gut])
            aus_p.append(self.folge[wo[gut]])
            start = ende
        return np.concatenate(aus_q), np.concatenate(aus_p)

    def query_pairs(self, r, output_type="ndarray"):
        i, j = self._paare(self.p, r)
        m = i < j
        return np.column_stack((i[m], j[m]))

    def query_ball_point(self, q, r):
        i, j = self._paare(q, r)
        n = np.bincount(i, minlength=len(q))
        return np.split(j, np.cumsum(n)[:-1])
