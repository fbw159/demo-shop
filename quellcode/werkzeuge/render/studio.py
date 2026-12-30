# -*- coding: utf-8 -*-
"""
studio.py – Fotostudio für die Produktbilder der Shop-Seite (Blender/Cycles als Python-Modul).

Alle Bilder entstehen aus den echten Druckdaten: Jedes Teil bleibt in Druckposition gespeichert und wird nur über seine
Matrix in die Gebrauchslage gebracht. Dadurch sitzen Schichtlinien (0,2 mm), Linien der Deckschichten und die Struktur der
Druckplatte genau so, wie sie beim Drucken entstehen. 1 Blender-Einheit = 100 mm.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

S = 0.01                                       # mm -> Blender-Einheiten

FARBEN = {                                     # Farbwerte der Filamente (lib/palette.py)
    "Weiss": ("#FFFFFF", "matt"), "Marineblau": ("#0078BF", "matt"), "Schwarz": ("#000000", "matt"),
    "Gruen": ("#61C680", "matt"), "Rot": ("#DE4343", "matt"), "Grau": ("#9B9EA0", "matt"), "Beige": ("#E8DBB7", "matt"),
    "Dunkelbraun": ("#7D6556", "matt"), "Eisblau": ("#A3D8E1", "matt"), "Dunkelgruen": ("#68724D", "matt"),
    "Terrakotta": ("#B15533", "matt"), "Jadeweiss": ("#FFFFFF", "basic"), "RotBasic": ("#C12E1F", "basic"),
    "Kobaltblau": ("#0056B8", "basic"), "Nachtblau": ("#0A2989", "basic"), "Tuerkis": ("#00B1B7", "basic"),
    "Magenta": ("#EC008C", "basic"), "Sonnengelb": ("#FEC600", "basic"), "Bambusgruen": ("#00AE42", "basic"),
    # Untersetzer und ihre Halter: PETG Basic. Die Szenen setzen PETG davor, weil manche Namen auch bei PLA vorkommen
    "PETG Weiss": ("#FFFFFF", "petg"), "PETG Schwarz": ("#000000", "petg"), "PETG Grau": ("#7F7E83", "petg"), "PETG Rot": ("#D6001C", "petg"),
    "PETG Dunkelblau": ("#001489", "petg"), "PETG Hellblau": ("#0086D6", "petg"), "PETG Gelb": ("#FFB81C", "petg"), "PETG Gruen": ("#009639", "petg"),
}


def lin(hexwert):
    """sRGB-Hexwert -> lineare Farbe. Reines Weiß und Schwarz gibt es bei Kunststoff nicht: auf 0,80 und 0,012 begrenzt."""
    c = [int(hexwert[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    if min(c) > 0.9:
        return (0.80, 0.80, 0.79)
    if max(c) < 0.02:
        return (0.014, 0.0145, 0.016)
    return tuple(min(0.82, max(0.006, x)) for x in c)


# ---------------------------------------------------------------------------
# Szene
# ---------------------------------------------------------------------------
def neu(breite, hoehe, proben=32, grund=None, wandtiefe=5.0, umgebung=0.55, denoise=True, boden="#D5DFE4"):
    transparent = grund is None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    cy = sc.cycles
    cy.device = "CPU"
    cy.samples = proben
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.06
    cy.adaptive_min_samples = 10
    cy.use_denoising = denoise
    if denoise:
        cy.denoiser = "OPENIMAGEDENOISE"
        cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        cy.denoising_prefilter = "ACCURATE"
    cy.max_bounces = 4
    cy.diffuse_bounces = 2
    cy.glossy_bounces = 2
    cy.transmission_bounces = 4
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_indirect = 6
    cy.filter_width = 1.2
    sc.render.resolution_x, sc.render.resolution_y = breite, hoehe
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    sc.render.image_settings.color_depth = "8"
    sc.render.image_settings.compression = 15
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.0
    sc.render.dither_intensity = 1.0
    w = bpy.data.worlds.new("W")
    sc.world = w
    w.use_nodes = True
    bgn = w.node_tree.nodes.get("Background")
    bgn.inputs[0].default_value = (0.93, 0.965, 1.0, 1)
    bgn.inputs[1].default_value = umgebung
    if transparent:
        if boden:
            boden_schattenfaenger(boden)
    elif grund:
        hintergrund(grund, wandtiefe)
    return sc


def hintergrund(farbe, tiefe=5.0, r=2.2, hoehe=9.0, breite=26.0):
    """Hohlkehle: Boden, Rundung, Wand in einem Stück."""
    prof = [(-14.0, 0.0), (tiefe, 0.0)]
    n = 24
    prof += [(tiefe + r * math.sin(math.pi / 2 * i / n), r - r * math.cos(math.pi / 2 * i / n)) for i in range(1, n + 1)]
    prof += [(tiefe + r, hoehe)]
    V, F = [], []
    for y, z in prof:
        V += [(-breite, y, z), (breite, y, z)]
    for i in range(len(prof) - 1):
        F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    me = bpy.data.meshes.new("hg")
    me.from_pydata(V, [], F)
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new("hg", me)
    bpy.context.collection.objects.link(ob)
    m = bpy.data.materials.new("hg")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(farbe), 1)
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Specular IOR Level"].default_value = 0.08
    me.materials.append(m)
    return ob


def boden_schattenfaenger(farbe="#D5DFE4"):
    me = bpy.data.meshes.new("sf")
    me.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)])
    ob = bpy.data.objects.new("sf", me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(glatt(farbe, 0.95, 0.05, name="boden"))
    ob.is_shadow_catcher = True
    return ob


def flaechenlicht(pos, ziel, groesse, watt, farbe=(1, 1, 1), hoehe=None, sichtbar=False):
    l = bpy.data.lights.new("L", "AREA")
    l.shape = "RECTANGLE"
    l.size = groesse
    l.size_y = hoehe or groesse
    l.energy = watt
    l.color = farbe
    ob = bpy.data.objects.new("L", l)
    ob.location = pos
    d = Vector(ziel) - Vector(pos)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = sichtbar
    bpy.context.collection.objects.link(ob)
    return ob


def licht(mitte=(0, 0, 0.4), r=1.0, staerke=1.0, kontrast=1.0):
    """Drei weiche Lichter: groß von links oben, schwach von rechts, Kante von hinten. r = Größe des Motivs."""
    m = Vector(mitte)
    k = r * r * staerke
    flaechenlicht(m + Vector((-3.0, -2.6, 3.4)) * r, m, 2.3 * r, 235 * k, (1.0, 0.985, 0.96))
    flaechenlicht(m + Vector((3.6, -2.4, 1.5)) * r, m, 3.0 * r, 66 * k / kontrast, (0.93, 0.965, 1.0))
    flaechenlicht(m + Vector((2.2, 3.2, 3.0)) * r, m, 3.0 * r, 48 * k, (1.0, 1.0, 1.0))


def kamera(blick, azim=-28, elev=16, abstand=10.0, brennweite=85, ortho=None, schaerfe=None, blende=None, versatz=(0, 0)):
    """blick = Punkt in mm, auf den die Kamera zeigt; azim 0 = von vorn (-Y), positiv = nach rechts."""
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("C")
    ob = bpy.data.objects.new("C", cam)
    bpy.context.collection.objects.link(ob)
    sc.camera = ob
    b = Vector(blick) * S
    a, e = math.radians(azim), math.radians(elev)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    ob.location = b + d * abstand
    if elev > 89.5:
        ob.rotation_euler = (0, 0, a)
    elif elev < -89.5:
        ob.rotation_euler = (math.pi, 0, a)
    else:
        ob.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    cam.lens = brennweite
    cam.sensor_width = 36
    cam.sensor_fit = "AUTO"
    cam.shift_x, cam.shift_y = versatz
    cam.clip_start, cam.clip_end = 0.01, 200
    if ortho:
        cam.type = "ORTHO"
        cam.ortho_scale = ortho * S
    if blende:
        cam.dof.use_dof = True
        cam.dof.aperture_fstop = blende
        cam.dof.focus_distance = schaerfe * S if schaerfe else abstand
    return ob


# ---------------------------------------------------------------------------
# Material
# ---------------------------------------------------------------------------
_mats = {}


def filament(name, schicht=0.2, struktur=1.0, leuchtet=None, hell=None, flach=True, schein=0.0):
    """
    Filamentfarbe mit Schichtlinien. struktur = Stärke der Schichtlinien (0 = glatt), flach = Linien der Deckschicht und
    Korn der Druckplatte auf waagerechten Flächen. schein = Durchscheinen (Jadeweiß).
    """
    key = (name, schicht, struktur, leuchtet, hell, flach, schein)
    if key in _mats and _mats[key].name in bpy.data.materials:
        return _mats[key]
    hexwert, art = FARBEN[name] if name in FARBEN else (name, "matt")
    m = bpy.data.materials.new(name.strip("#"))
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    farbe = list(lin(hexwert))
    if hell:
        farbe = [min(0.9, x * hell) for x in farbe]
    b.inputs["Base Color"].default_value = (*farbe, 1)
    b.inputs["Roughness"].default_value = {"matt": 0.62, "petg": 0.5}.get(art, 0.42)
    b.inputs["Specular IOR Level"].default_value = {"matt": 0.32, "petg": 0.4}.get(art, 0.45)
    if schein:
        b.inputs["Subsurface Weight"].default_value = schein
        b.inputs["Subsurface Radius"].default_value = (0.05, 0.045, 0.04)
        b.inputs["Subsurface Scale"].default_value = 0.6
    if struktur > 0:
        tc = N.new("ShaderNodeTexCoord")
        sep = N.new("ShaderNodeSeparateXYZ")
        L.new(tc.outputs["Object"], sep.inputs[0])
        # Schichtlinien: runde Raupen, eine je Schicht (|sin|-Profil über z)
        mz = N.new("ShaderNodeMath"); mz.operation = "MULTIPLY"; mz.inputs[1].default_value = math.pi / schicht
        L.new(sep.outputs["Z"], mz.inputs[0])
        sn = N.new("ShaderNodeMath"); sn.operation = "SINE"; L.new(mz.outputs[0], sn.inputs[0])
        ab = N.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"; L.new(sn.outputs[0], ab.inputs[0])
        pw = N.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 0.6; L.new(ab.outputs[0], pw.inputs[0])
        bump = N.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = min(1.0, 0.75 * struktur)
        bump.inputs["Distance"].default_value = 0.020        # mm (Objektkoordinaten sind mm, siehe teil())
        L.new(pw.outputs[0], bump.inputs["Height"])
        letzte = bump
        if flach:
            # Waagerechte Flächen: 45°-Bahnen der Deckschicht, 0,42 mm breit
            ad = N.new("ShaderNodeMath"); ad.operation = "ADD"
            L.new(sep.outputs["X"], ad.inputs[0]); L.new(sep.outputs["Y"], ad.inputs[1])
            mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = math.pi / (0.42 * math.sqrt(2))
            L.new(ad.outputs[0], mu.inputs[0])
            s2 = N.new("ShaderNodeMath"); s2.operation = "SINE"; L.new(mu.outputs[0], s2.inputs[0])
            a2 = N.new("ShaderNodeMath"); a2.operation = "ABSOLUTE"; L.new(s2.outputs[0], a2.inputs[0])
            p2 = N.new("ShaderNodeMath"); p2.operation = "POWER"; p2.inputs[1].default_value = 0.4; L.new(a2.outputs[0], p2.inputs[0])
            # nur dort, wo die Fläche im Druck waagerecht lag
            geo = N.new("ShaderNodeNewGeometry")
            vt = N.new("ShaderNodeVectorTransform"); vt.vector_type = "NORMAL"; vt.convert_from = "WORLD"; vt.convert_to = "OBJECT"
            L.new(geo.outputs["True Normal"], vt.inputs[0])
            nm = N.new("ShaderNodeVectorMath"); nm.operation = "NORMALIZE"; L.new(vt.outputs[0], nm.inputs[0])
            sn2 = N.new("ShaderNodeSeparateXYZ"); L.new(nm.outputs[0], sn2.inputs[0])
            az = N.new("ShaderNodeMath"); az.operation = "GREATER_THAN"; az.inputs[1].default_value = 0.985
            L.new(sn2.outputs["Z"], az.inputs[0])
            ml = N.new("ShaderNodeMath"); ml.operation = "MULTIPLY"; L.new(p2.outputs[0], ml.inputs[0]); L.new(az.outputs[0], ml.inputs[1])
            b2 = N.new("ShaderNodeBump"); b2.inputs["Strength"].default_value = min(1.0, 0.30 * struktur); b2.inputs["Distance"].default_value = 0.012
            L.new(ml.outputs[0], b2.inputs["Height"]); L.new(bump.outputs[0], b2.inputs["Normal"])
            # Unterseite: feines Korn der strukturierten Druckplatte
            nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.9; nz.inputs["Detail"].default_value = 2.0
            L.new(tc.outputs["Object"], nz.inputs["Vector"])
            au = N.new("ShaderNodeMath"); au.operation = "LESS_THAN"; au.inputs[1].default_value = -0.985
            L.new(sn2.outputs["Z"], au.inputs[0])
            mk = N.new("ShaderNodeMath"); mk.operation = "MULTIPLY"; L.new(nz.outputs[0], mk.inputs[0]); L.new(au.outputs[0], mk.inputs[1])
            b3 = N.new("ShaderNodeBump"); b3.inputs["Strength"].default_value = min(1.0, 0.45 * struktur); b3.inputs["Distance"].default_value = 0.06
            L.new(mk.outputs[0], b3.inputs["Height"]); L.new(b2.outputs[0], b3.inputs["Normal"])
            letzte = b3
        L.new(letzte.outputs[0], b.inputs["Normal"])
    if leuchtet:
        b.inputs["Emission Color"].default_value = (*lin(leuchtet[0]), 1)
        b.inputs["Emission Strength"].default_value = leuchtet[1]
    _mats[key] = m
    return m


def glatt(farbe, rau=0.5, spec=0.4, metall=0.0, name="glatt"):
    """Einfaches Material für Requisiten (Teelicht, Tisch, Karte)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*(lin(farbe) if isinstance(farbe, str) else farbe), 1)
    b.inputs["Roughness"].default_value = rau
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Metallic"].default_value = metall
    return m


def bildflaeche(pfad, staerke=0.8, glanz=0.12, name="bild"):
    """Leuchtende Bildfläche (Handybildschirm): UV aus einem Rechteck."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(pfad, check_existing=True)
    b.inputs["Base Color"].default_value = (0.01, 0.01, 0.012, 1)
    b.inputs["Roughness"].default_value = 0.25
    b.inputs["Specular IOR Level"].default_value = glanz
    nt.links.new(t.outputs[0], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = staerke
    return m


def bildplatte(b, h, r, material, matrix, name="bild"):
    """Rechteck b × h mit runden Ecken in der xy-Ebene, UV 0…1 (Bild aufrecht, y nach oben)."""
    from shapely.geometry import box as sbox
    p = sbox(-b / 2 + r, -h / 2 + r, b / 2 - r, h / 2 - r).buffer(r, 24) if r else sbox(-b / 2, -h / 2, b / 2, h / 2)
    pts = list(p.exterior.coords)[:-1]
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x, y, 0) for x, y in pts], [], [tuple(range(len(pts)))])
    if me.polygons[0].normal.z < 0:
        me.flip_normals()
    uv = me.uv_layers.new(name="uv")
    for l in me.loops:
        v = me.vertices[l.vertex_index].co
        uv.data[l.index].uv = (v.x / b + 0.5, v.y / h + 0.5)
    me.materials.append(material)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.matrix_world = Matrix.Scale(S, 4) @ matrix
    return ob


def leuchtend(farbe, staerke):
    m = bpy.data.materials.new("licht")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value = (*farbe, 1)
    e.inputs[1].default_value = staerke
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


# ---------------------------------------------------------------------------
# Körper
# ---------------------------------------------------------------------------
def netz(V, F, material, matrix=None, name="teil", winkel=32.0):
    """V, F in mm und Druckposition; matrix (4x4, mm) bringt das Teil in die Gebrauchslage."""
    me = bpy.data.meshes.new(name)
    V = np.asarray(V, dtype=np.float32)
    F = np.asarray(F, dtype=np.int32)
    me.vertices.add(len(V))
    me.vertices.foreach_set("co", V.ravel())
    me.loops.add(len(F) * 3)
    me.loops.foreach_set("vertex_index", F.ravel())
    me.polygons.add(len(F))
    me.polygons.foreach_set("loop_start", np.arange(0, len(F) * 3, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.validate()
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), dtype=bool))
    me.set_sharp_from_angle(angle=math.radians(winkel))
    me.materials.append(material)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    M = Matrix(matrix.tolist()) if isinstance(matrix, np.ndarray) else (matrix or Matrix.Identity(4))
    ob.matrix_world = Matrix.Scale(S, 4) @ M
    return ob


_stl_cache = {}


def stl(pfad):
    import trimesh
    if pfad not in _stl_cache:
        m = trimesh.load(pfad)
        m.merge_vertices()
        _stl_cache[pfad] = (np.asarray(m.vertices, dtype=np.float32), np.asarray(m.faces, dtype=np.int32))
    return _stl_cache[pfad]


def T(x=0, y=0, z=0):
    return Matrix.Translation((x, y, z))


def R(achse, grad):
    return Matrix.Rotation(math.radians(grad), 4, achse)


def runde_box(b, t, h, r, material, matrix=None, name="box", fase=1.0):
    """Quader mit abgerundeten senkrechten Kanten und kleiner Fase (für Requisiten)."""
    import trimesh
    from shapely.geometry import box as sbox
    p = sbox(-b / 2 + r, -t / 2 + r, b / 2 - r, t / 2 - r).buffer(r, 24)
    m = trimesh.creation.extrude_polygon(p, h)
    ob = netz(m.vertices, m.faces, material, matrix, name)
    if fase:
        mod = ob.modifiers.new("f", "BEVEL")
        mod.width = fase
        mod.segments = 3
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(40)
    return ob


def rendern(pfad):
    sc = bpy.context.scene
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    sc.render.filepath = pfad
    # Blender schreibt Fortschritt nach stdout: unterdrücken
    bpy.ops.render.render(write_still=True)
    return pfad


def bildpunkt(p_mm, breite, hoehe):
    """Punkt in mm (Szene) -> Pixel im Bild (für die Maßskala)."""
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    v = world_to_camera_view(sc, sc.camera, Vector(p_mm) * S)
    return v.x * breite, (1 - v.y) * hoehe
