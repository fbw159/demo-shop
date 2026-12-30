# -*- coding: utf-8 -*-
"""
Ersatz für das Python-Paket manifold3d im Browser: dieselben Namen und Vorgaben, gerechnet wird in manifold-3d (JavaScript, gleiche
Version 4.0). Nur was die Modellprogramme brauchen. Flächen und Netze wandern als Zahlenfelder hin und her, nicht als Listen.
"""
import enum

import numpy as np
import _manifold as _m          # in arbeiter.js angemeldet


class JoinType(enum.Enum):
    Square, Round, Miter, Bevel = "Square", "Round", "Miter", "Bevel"


class OpType(enum.Enum):
    Add, Subtract, Intersect = "union", "difference", "intersection"


class Error(enum.Enum):
    NoError = "NoError"
    Other = "Other"


def _feld(js, typ):
    """Typisiertes Feld aus JavaScript -> eigenes numpy-Feld."""
    return np.frombuffer(js.to_bytes(), dtype=typ)


def _ringe(contours):
    """Eine Liste von n×2-Feldern (oder ein einzelnes) -> (alle Punkte flach, Längen)."""
    if isinstance(contours, np.ndarray) and contours.ndim == 2:
        contours = [contours]
    p = [np.ascontiguousarray(c, dtype=np.float64).reshape(-1, 2) for c in contours]
    if len(p) and all(len(c) == 1 for c in p):           # eine Liste von Punkten ist ein Umriss
        p = [np.vstack(p)]
    n = np.array([len(c) for c in p], dtype=np.int32)
    return (np.vstack(p) if p else np.zeros((0, 2))).ravel(), n


class CrossSection:
    __slots__ = ("_c", "_p")

    def __init__(self, contours=None, _c=None):
        self._p = None
        if _c is None:
            f, n = _ringe(contours if contours is not None else [])
            _c = _m.cs(f, n, 0)
        self._c = _c

    def __del__(self):
        try:
            self._c.delete()
        except Exception:
            pass

    def __copy__(self):
        return self.translate((0.0, 0.0))

    def __deepcopy__(self, memo):
        return self.translate((0.0, 0.0))

    # Formen
    @staticmethod
    def square(size, center=False):
        return CrossSection(_c=_m.quadrat(float(size[0]), float(size[1]), bool(center)))

    @staticmethod
    def circle(radius, quality=None):
        return CrossSection(_c=_m.CrossSection.circle(float(radius), int(quality or 0)))

    @staticmethod
    def non_zero(contours):
        return CrossSection(_c=_m.cs(*_ringe(contours), 1))

    @staticmethod
    def even_odd(contours):
        return CrossSection(_c=_m.cs(*_ringe(contours), 2))

    # Verknüpfen
    def __add__(self, o):
        return CrossSection(_c=self._c.add(o._c))

    def __sub__(self, o):
        return CrossSection(_c=self._c.subtract(o._c))

    def __xor__(self, o):
        return CrossSection(_c=self._c.intersect(o._c))

    @staticmethod
    def batch_boolean(teile, op):
        l = _m.liste()
        for t in teile:
            l.push(t._c)
        return CrossSection(_c=_m.viele2(l, op.value))

    @staticmethod
    def batch_hull(teile):
        l = _m.liste()
        for t in teile:
            l.push(t._c)
        return CrossSection(_c=_m.huelle2(l))

    def hull(self):
        return CrossSection(_c=self._c.hull())

    # Verschieben und Verformen
    def translate(self, v):
        return CrossSection(_c=self._c.translate(float(v[0]), float(v[1])))

    def rotate(self, degrees):
        return CrossSection(_c=self._c.rotate(float(degrees)))

    def scale(self, v):
        x, y = (v, v) if np.isscalar(v) else v
        return CrossSection(_c=_m.skaliert2(self._c, float(x), float(y)))

    def mirror(self, normal):
        return CrossSection(_c=_m.gespiegelt2(self._c, float(normal[0]), float(normal[1])))

    def transform(self, m):
        m = np.asarray(m, float)
        return CrossSection(_c=_m.verformt2(self._c, *[float(m[i, j]) for j in range(3) for i in range(2)]))

    def offset(self, delta, join_type=JoinType.Round, miter_limit=2.0, quality=None):
        return CrossSection(_c=self._c.offset(float(delta), join_type.value, float(miter_limit), int(quality or 0)))

    def simplify(self, tolerance=0.0):
        return CrossSection(_c=self._c.simplify(float(tolerance)))

    # Auskunft
    def area(self):
        return self._c.area()

    def is_empty(self):
        return self._c.isEmpty()

    def num_vert(self):
        return self._c.numVert()

    def num_contour(self):
        return self._c.numContour()

    def bounds(self):
        return tuple(_m.kasten2(self._c).to_py())

    def decompose(self):
        return [CrossSection(_c=c) for c in self._c.decompose()]

    def to_polygons(self):
        if self._p is None:
            r = _m.ringe(self._c)
            p, n = _feld(r.punkte, np.float64).reshape(-1, 2), _feld(r.laengen, np.int32)
            self._p = np.split(p, np.cumsum(n)[:-1]) if len(n) else []
        return [q.copy() for q in self._p]

    def extrude(self, height, n_divisions=0, twist_degrees=0.0, scale_top=(1.0, 1.0)):
        return Manifold.extrude(self, height, n_divisions, twist_degrees, scale_top)

    def revolve(self, quality=None, revolve_degrees=360.0):
        return Manifold.revolve(self, quality, revolve_degrees)


class Mesh:
    def __init__(self, vert_properties, tri_verts, **_):
        self.vert_properties = np.ascontiguousarray(vert_properties, dtype=np.float32)
        self.tri_verts = np.ascontiguousarray(tri_verts, dtype=np.uint32)


class Manifold:
    __slots__ = ("_c",)

    def __init__(self, mesh=None, _c=None):
        if _c is None:
            _c = _m.leer() if mesh is None else _m.koerper(mesh.vert_properties.ravel(), mesh.tri_verts.ravel(), int(mesh.vert_properties.shape[1]))
        self._c = _c

    def __del__(self):
        try:
            self._c.delete()
        except Exception:
            pass

    def __copy__(self):
        return self.translate((0.0, 0.0, 0.0))

    def __deepcopy__(self, memo):
        return self.translate((0.0, 0.0, 0.0))

    # Formen
    @staticmethod
    def extrude(cross_section, height, n_divisions=0, twist_degrees=0.0, scale_top=(1.0, 1.0)):
        return Manifold(_c=_m.gezogen(cross_section._c, float(height), int(n_divisions), float(twist_degrees), float(scale_top[0]), float(scale_top[1])))

    @staticmethod
    def revolve(cross_section, quality=None, revolve_degrees=360.0):
        return Manifold(_c=_m.gedreht(cross_section._c, int(quality or 0), float(revolve_degrees)))

    @staticmethod
    def cube(size=(1.0, 1.0, 1.0), center=False):
        return Manifold(_c=_m.wuerfel(float(size[0]), float(size[1]), float(size[2]), bool(center)))

    @staticmethod
    def cylinder(height, radius_low, radius_high=-1.0, quality=None, center=False):
        return Manifold(_c=_m.Manifold.cylinder(float(height), float(radius_low), float(radius_high), int(quality or 0), bool(center)))

    @staticmethod
    def sphere(radius, quality=None):
        return Manifold(_c=_m.Manifold.sphere(float(radius), int(quality or 0)))

    # Verknüpfen
    def __add__(self, o):
        return Manifold(_c=self._c.add(o._c))

    def __sub__(self, o):
        return Manifold(_c=self._c.subtract(o._c))

    def __xor__(self, o):
        return Manifold(_c=self._c.intersect(o._c))

    @staticmethod
    def batch_boolean(teile, op):
        l = _m.liste()
        for t in teile:
            l.push(t._c)
        return Manifold(_c=_m.viele3(l, op.value))

    @staticmethod
    def batch_hull(teile):
        l = _m.liste()
        for t in teile:
            l.push(t._c)
        return Manifold(_c=_m.huelle3(l))

    def hull(self):
        return Manifold(_c=self._c.hull())

    def split(self, cutter):
        a, b = self._c.split(cutter._c)
        return Manifold(_c=a), Manifold(_c=b)

    def split_by_plane(self, normal, origin_offset):
        a, b = _m.geteilt(self._c, float(normal[0]), float(normal[1]), float(normal[2]), float(origin_offset))
        return Manifold(_c=a), Manifold(_c=b)

    def trim_by_plane(self, normal, origin_offset):
        return Manifold(_c=_m.beschnitten(self._c, float(normal[0]), float(normal[1]), float(normal[2]), float(origin_offset)))

    # Verschieben und Verformen
    def translate(self, v):
        return Manifold(_c=self._c.translate(float(v[0]), float(v[1]), float(v[2])))

    def rotate(self, v):
        return Manifold(_c=self._c.rotate(float(v[0]), float(v[1]), float(v[2])))

    def scale(self, v):
        x, y, z = (v, v, v) if np.isscalar(v) else v
        return Manifold(_c=_m.skaliert3(self._c, float(x), float(y), float(z)))

    def mirror(self, normal):
        return Manifold(_c=_m.gespiegelt3(self._c, float(normal[0]), float(normal[1]), float(normal[2])))

    def transform(self, m):
        m = np.asarray(m, float)
        return Manifold(_c=_m.verformt3(self._c, *[float(m[i, j]) for j in range(4) for i in range(3)]))

    def simplify(self, tolerance=0.0):
        return Manifold(_c=self._c.simplify(float(tolerance)))

    def as_original(self):
        return Manifold(_c=self._c.asOriginal())

    # Auskunft
    def is_empty(self):
        return self._c.isEmpty()

    def status(self):
        s = self._c.status()
        return Error.NoError if s == "NoError" else Error.Other

    def volume(self):
        return self._c.volume()

    def surface_area(self):
        return self._c.surfaceArea()

    def genus(self):
        return self._c.genus()

    def num_tri(self):
        return self._c.numTri()

    def num_vert(self):
        return self._c.numVert()

    def original_id(self):
        return self._c.originalID()

    def bounding_box(self):
        return tuple(_m.kasten3(self._c).to_py())

    def min_gap(self, other, search_length):
        return self._c.minGap(other._c, float(search_length))

    def decompose(self):
        return [Manifold(_c=c) for c in self._c.decompose()]

    def slice(self, height=0.0):
        return CrossSection(_c=self._c.slice(float(height)))

    def project(self):
        return CrossSection(_c=self._c.project())

    def to_mesh(self):
        r = _m.netz(self._c)
        return Mesh(_feld(r.punkte, np.float32).reshape(-1, r.breit), _feld(r.dreiecke, np.uint32).reshape(-1, 3))
