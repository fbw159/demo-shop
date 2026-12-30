import numpy as np


class coo_matrix:
    def __init__(self, daten, shape=None):
        self.werte, (self.i, self.j) = daten
        self.shape = shape
