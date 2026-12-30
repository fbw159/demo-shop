import numpy as np


def connected_components(m, directed=False):
    """Zusammenhängende Gruppen: (Anzahl, Nummer je Punkt), nummeriert in der Reihenfolge des ersten Punkts."""
    n = m.shape[0]
    nr = np.arange(n)
    i, j = np.asarray(m.i, int), np.asarray(m.j, int)
    while len(i):
        neu = nr.copy()
        np.minimum.at(neu, i, nr[j])
        np.minimum.at(neu, j, nr[i])
        neu = neu[neu]
        if (neu == nr).all():
            break
        nr = neu
    _, erste, wer = np.unique(nr, return_index=True, return_inverse=True)
    rang = np.empty(len(erste), int)
    rang[np.argsort(erste)] = np.arange(len(erste))
    return len(erste), rang[wer]
