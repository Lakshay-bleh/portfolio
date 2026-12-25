"""The Exchange: an original hand-built switchboard, modelled in Blender.

  blender -b --factory-startup -P tools/model.py -- <texture dir> <out dir> [--poster]

Exports exchange.glb (Draco, ambient occlusion baked into vertex colours on the GPU)
and, with --poster, a Cycles still used as the no-WebGL fallback.
"""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:]
TEX, OUT = Path(argv[0]), Path(argv[1])
POSTER = '--poster' in argv
OUT.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Everything below is written in "site space": x right, y up, z towards the viewer.
def P(x, y, z):
    return Vector((x, -z, y))

# ---------------------------------------------------------------- materials
MATS = {
    # name: (colour, roughness, metallic, texture)
    'walnut': ((0.30, 0.16, 0.08), 0.42, 0.0, 'wood.png'),
    'enamel': ((0.012, 0.075, 0.052), 0.26, 0.0, None),
    'brass': ((0.62, 0.40, 0.13), 0.30, 1.0, None),
    'copper': ((0.55, 0.17, 0.06), 0.34, 1.0, None),
    'bakelite': ((0.009, 0.007, 0.006), 0.30, 0.0, None),
    'cream': ((0.78, 0.69, 0.52), 0.55, 0.0, None),
    'verm': ((0.76, 0.064, 0.012), 0.33, 0.0, None),
    'labels': ((1, 1, 1), 0.55, 0.0, 'labels.png'),
    'glass': ((0.9, 0.93, 0.92), 0.03, 0.0, None),
    'filament': ((1.0, 0.25, 0.03), 0.5, 0.0, None),
    'lamp': ((0.9, 0.55, 0.2), 0.25, 0.0, None),
}

def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    colour, rough, metal, tex = MATS[name.split('.')[0]]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colour, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if tex:
        t = nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(str(TEX / tex))
        links.new(t.outputs['Color'], b.inputs['Base Color'])
    if name == 'glass':
        b.inputs['Transmission Weight'].default_value = 0.96
        b.inputs['IOR'].default_value = 1.2
    if name == 'filament':
        b.inputs['Emission Color'].default_value = (*colour, 1)
        b.inputs['Emission Strength'].default_value = 7
    if name == 'lamp':
        b.inputs['Emission Color'].default_value = (*colour, 1)
        b.inputs['Emission Strength'].default_value = 0.4
    return m

# ---------------------------------------------------------------- layers
def empty(name):
    o = bpy.data.objects.new(name, None)
    scene.collection.objects.link(o)
    return o

LAYERS = {k: empty(k) for k in ('L_interface', 'L_apis', 'L_agents', 'L_infra')}
STATIC = {}  # (layer, material) -> objects to merge
NAMED = {}   # layer -> objects that stay separate for interaction

def finish(obj, layer, mat, name=None):
    obj.data.materials.clear()
    obj.data.materials.append(material(mat))
    obj.parent = LAYERS[layer]
    if name:
        obj.name = name
        NAMED.setdefault(layer, []).append(obj)
    else:
        STATIC.setdefault((layer, mat), []).append(obj)
    return obj

def mesh_obj(name, bm, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(40))
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return o

def cube_uv(bm, scale):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        axis = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][axis]
        for loop in f.loops:
            loop[uv].uv = (loop.vert.co[a] * scale, loop.vert.co[b] * scale)

def box(w, h, d, bevel=0.025, step=0.09, uv=None):
    """A bevelled box, finely divided so ambient occlusion can live on its vertices."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges, offset=min(bevel, min(w, h, d) * 0.4), segments=2, affect='EDGES', profile=0.5)
    for _ in range(7):
        long = [e for e in bm.edges if e.calc_length() > step]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    bm.normal_update()
    if uv:
        cube_uv(bm, uv)
    return mesh_obj('box', bm)

def add_box(layer, mat, pos, size, rot=None, parent_matrix=None, name=None, **kw):
    if mat == 'walnut':
        kw.setdefault('uv', 0.45)
    o = box(*size, **kw)
    place(o, pos, rot, parent_matrix)
    return finish(o, layer, mat, name)

def place(o, pos, rot=None, frame=None):
    m = Matrix.Translation(P(*pos))
    if rot:
        m = m @ rot
    o.matrix_world = (frame @ m) if frame else m

def lathe(profile, seg=28):
    """Revolve [(radius, height)] around the local up axis."""
    bm = bmesh.new()
    rings = [[bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for a in (i / seg * math.tau for i in range(seg))] for r, h in profile]
    for low, high in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((low[i], low[j], high[j], high[i]))
    bm.normal_update()
    return mesh_obj('lathe', bm)

def cyl(r, h, bevel=0.012, seg=28):
    b = min(bevel, r * 0.4, h * 0.4)
    return lathe([(0.001, 0), (r - b, 0), (r, b), (r, h - b), (r - b, h), (0.001, h)], seg)

def torus(R, r, seg=28, sec=10):
    bm = bmesh.new()
    rings = []
    for i in range(seg):
        a = i / seg * math.tau
        rings.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for b in (j / sec * math.tau for j in range(sec))])
    for i in range(seg):
        for j in range(sec):
            bm.faces.new((rings[i][j], rings[(i + 1) % seg][j], rings[(i + 1) % seg][(j + 1) % sec], rings[i][(j + 1) % sec]))
    bm.normal_update()
    return mesh_obj('torus', bm)

FRONT = Matrix.Rotation(math.pi / 2, 4, 'X')  # turn an "up" primitive to face the viewer

def add(o, layer, mat, pos, rot=None, frame=None, name=None):
    place(o, pos, rot, frame)
    return finish(o, layer, mat, name)

def tube(layer, mat, pts, radius, name=None):
    cu = bpy.data.curves.new('wire', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.resolution_u = 16
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = P(*p)
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('wire', cu)
    scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    for p in me.polygons:
        p.use_smooth = True
    m = bpy.data.objects.new('wire', me)
    scene.collection.objects.link(m)
    return finish(m, layer, mat, name)

def decal(layer, pos, w, h, region, rot=None, frame=None, name=None, round_=False):
    """A flat plate showing a rectangle (x, y, w, h in pixels) of the 1024px label atlas."""
    rx, ry, rw, rh = region
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    if round_:
        pts = [(math.cos(i / 48 * math.tau) * w / 2, math.sin(i / 48 * math.tau) * h / 2) for i in range(48)]
    else:
        pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    face = bm.faces.new([bm.verts.new((x, 0, y)) for x, y in pts])
    for loop in face.loops:
        x, y = loop.vert.co.x / w + 0.5, loop.vert.co.z / h + 0.5
        loop[uv].uv = ((rx + x * rw) / 1024, 1 - (ry + (1 - y) * rh) / 1024)
    bm.normal_update()
    if face.normal.y > 0:
        face.normal_flip()
    return add(mesh_obj('decal', bm, smooth=False), layer, 'labels', pos, rot, frame, name)

# ================================================================ INFRASTRUCTURE: cabinet and power
for sx in (-1.56, 1.56):
    add_box('L_infra', 'walnut', (sx, 0.05, 0), (0.16, 2.86, 1.0), bevel=0.04)
    add_box('L_infra', 'brass', (sx, 0.05, 0.505), (0.035, 2.7, 0.012), bevel=0.004, step=0.3)
add_box('L_infra', 'walnut', (0, -1.47, 0.05), (3.46, 0.2, 1.22), bevel=0.05)
add_box('L_infra', 'walnut', (0, 1.56, 0), (3.42, 0.16, 1.14), bevel=0.05)
add_box('L_infra', 'walnut', (0, 1.69, -0.02), (3.04, 0.1, 0.98), bevel=0.04)
add_box('L_infra', 'walnut', (0, 0.05, -0.47), (2.98, 2.86, 0.06), bevel=0.008, step=0.12)
for sx in (-1.45, 1.45):
    for sz in (-0.38, 0.48):
        add(lathe([(0.001, 0), (0.075, 0), (0.1, 0.03), (0.06, 0.09), (0.09, 0.13)]), 'L_infra', 'brass', (sx, -1.7, sz))
# transformer, capacitors, loom
add_box('L_infra', 'bakelite', (-0.85, -1.13, -0.2), (0.62, 0.42, 0.42), bevel=0.05)
for i in range(7):
    add(torus(0.24, 0.022), 'L_infra', 'copper', (-1.06 + i * 0.07, -1.13, -0.2), Matrix.Rotation(math.pi / 2, 4, 'Y'))
for i, x in enumerate((0.15, 0.42, 0.69, 0.96)):
    add(cyl(0.1, 0.34 + 0.06 * (i % 2)), 'L_infra', 'cream' if i % 2 else 'verm', (x, -1.36, -0.22))
    add(cyl(0.045, 0.05), 'L_infra', 'brass', (x, -1.02 + 0.06 * (i % 2), -0.22))
for i, mat in enumerate(('bakelite', 'verm', 'cream', 'bakelite', 'brass')):
    o = i * 0.055
    tube('L_infra', mat, [(-0.6 + o, -1.0, -0.3), (-1.3 + o, -0.3, -0.38), (-1.25 + o, 0.9, -0.4), (-0.3, 1.25 - o, -0.38), (0.9 + o, 1.1 - o, -0.4), (1.3 - o, 0.2, -0.36), (0.6 + o, -1.0, -0.3)], 0.022)

# ================================================================ AI AGENTS: valves and relays
add_box('L_agents', 'bakelite', (0, 0.3, -0.2), (2.8, 1.86, 0.06), bevel=0.015, step=0.11)
for r, y in enumerate((0.62, -0.18)):
    for c, x in enumerate((-1.05, -0.35, 0.35, 1.05)):
        add(cyl(0.12, 0.09), 'L_agents', 'brass', (x, y - 0.09, -0.01))
        add(lathe([(0.098, 0), (0.105, 0.2), (0.1, 0.32), (0.075, 0.39), (0.04, 0.425), (0.012, 0.44), (0.008, 0.47)]), 'L_agents', 'glass', (x, y, -0.01))
        coil = [(x + 0.032 * math.cos(t * 1.7), y + 0.05 + t * 0.011, -0.01 + 0.032 * math.sin(t * 1.7)) for t in range(22)]
        tube('L_agents', 'filament', coil, 0.0055)
        for dx in (-0.045, 0.045):
            tube('L_agents', 'brass', [(x + dx, y, -0.01), (x + dx, y + 0.31, -0.01)], 0.006)
for i in range(10):
    x = -1.17 + i * 0.26
    add(cyl(0.075, 0.17), 'L_agents', 'copper', (x, -0.52, -0.08))
    add(cyl(0.085, 0.035), 'L_agents', 'bakelite', (x, -0.355, -0.08))
    add(cyl(0.085, 0.035), 'L_agents', 'bakelite', (x, -0.55, -0.08))
    tube('L_agents', 'verm' if i % 3 == 0 else 'cream', [(x, -0.33, -0.08), (x + 0.1, -0.24, -0.14), (-1.05 + (i % 4) * 0.7, 0.0, -0.13)], 0.009)
for x in (-1.3, 1.3):
    for y in (-0.55, 1.15):
        add(cyl(0.035, 0.03), 'L_agents', 'brass', (x, y, -0.17), FRONT)

# ================================================================ APIs: the jack field
add_box('L_apis', 'enamel', (0, 0.31, 0.29), (2.92, 1.78, 0.09), bevel=0.02, step=0.085)
for y, h in ((1.235, 0.045), (-0.615, 0.045)):
    add_box('L_apis', 'brass', (0, y, 0.33), (2.98, h, 0.08), bevel=0.012)
for x in (-1.47, 1.47):
    add_box('L_apis', 'brass', (x, 0.31, 0.33), (0.045, 1.9, 0.08), bevel=0.012)
JX, JY = (-1.02, -0.34, 0.34, 1.02), (0.83, 0.3, -0.23)
for i in range(12):
    x, y = JX[i % 4], JY[i // 4]
    add(torus(0.082, 0.027), 'L_apis', 'brass', (x, y, 0.345), FRONT)
    add(cyl(0.062, 0.022), 'L_apis', 'bakelite', (x, y, 0.33), FRONT)
    add(torus(0.036, 0.008), 'L_apis', 'copper', (x, y, 0.355), FRONT)
    add(torus(0.046, 0.011, 20, 8), 'L_apis', 'brass', (x, y + 0.178, 0.345), FRONT)
    dome = lathe([(0.04, 0), (0.038, 0.018), (0.028, 0.034), (0.012, 0.043), (0.001, 0.045)], 20)
    lamp = add(dome, 'L_apis', 'lamp', (x, y + 0.178, 0.34), FRONT, name=f'lamp_{i}')
    add_box('L_apis', 'brass', (x, y - 0.17, 0.343), (0.47, 0.135, 0.02), bevel=0.006, step=0.2)
    decal('L_apis', (x, y - 0.17, 0.3545), 0.44, 0.11, ((i % 4) * 256, (i // 4) * 64, 256, 64))
for x in (-1.38, 1.38):
    for y in (-0.52, 1.14):
        add(cyl(0.028, 0.025), 'L_apis', 'brass', (x, y, 0.33), FRONT)

# ================================================================ INTERFACE: nameplate, meter, key shelf, dial, handset
add_box('L_interface', 'brass', (-0.38, 1.375, 0.43), (2.06, 0.225, 0.04), bevel=0.012)
decal('L_interface', (-0.38, 1.375, 0.4525), 1.98, 0.19, (20, 196, 728, 92))
add_box('L_interface', 'brass', (1.08, 1.385, 0.44), (0.5, 0.3, 0.08), bevel=0.03)
decal('L_interface', (1.08, 1.385, 0.4815), 0.43, 0.25, (774, 196, 244, 184))
needle = box(0.012, 0.17, 0.008, bevel=0, step=1)
needle.data.transform(Matrix.Translation((0, 0, 0.085)))
add(needle, 'L_interface', 'verm', (1.08, 1.29, 0.492), name='needle')

# the sloping key shelf has its own frame: u across, v towards the viewer, n up out of the wood
TILT = math.radians(22)
SHELF = Matrix.Translation(P(0, -0.92, 0.82)) @ Matrix.Rotation(TILT, 4, 'X')
def on_shelf(u, n, v):
    return (u, n, v)
add_box('L_interface', 'walnut', (0, -0.03, 0), (2.94, 0.1, 0.78), parent_matrix=SHELF, bevel=0.03)
add_box('L_interface', 'brass', (0, -0.03, 0.4), (2.94, 0.065, 0.028), parent_matrix=SHELF, bevel=0.01)
add_box('L_interface', 'walnut', (0, -1.22, 0.62), (2.94, 0.3, 0.1), bevel=0.025)
decal('L_interface', (0, -1.22, 0.672), 0.62, 0.155, (20, 196, 728, 92))
# cord sockets along the back of the shelf
for u in (-0.3, 0.0, 0.3):
    add(cyl(0.07, 0.035), 'L_interface', 'brass', (u, 0.02, -0.22), frame=SHELF)
    add(cyl(0.045, 0.012), 'L_interface', 'bakelite', (u, 0.052, -0.22), frame=SHELF)
# four toggle keys
for i, u in enumerate((-0.36, -0.12, 0.12, 0.36)):
    add_box('L_interface', 'brass', (u, 0.028, 0.13), (0.15, 0.022, 0.24), parent_matrix=SHELF, bevel=0.008)
    stem = lathe([(0.022, 0), (0.017, 0.15), (0.014, 0.16)], 16)
    knob = lathe([(0.001, 0.13), (0.033, 0.145), (0.042, 0.175), (0.033, 0.208), (0.001, 0.222)], 18)
    bm = bmesh.new()
    bm.from_mesh(stem.data)
    bm.from_mesh(knob.data)
    bm.to_mesh(stem.data)
    bm.free()
    bpy.data.objects.remove(knob)
    add(stem, 'L_interface', 'verm' if i % 2 == 0 else 'cream', (u, 0.035, 0.13), frame=SHELF, name=f'key_{i}')
# rotary dial: brass bed, printed face, black finger wheel with ten holes
DU, DV = 0.98, 0.04
add(cyl(0.355, 0.045, seg=48), 'L_interface', 'brass', (DU, 0.015, DV), frame=SHELF)
decal('L_interface', (DU, 0.0615, DV), 0.66, 0.66, (0, 384, 512, 512), rot=Matrix.Rotation(-math.pi / 2, 4, 'X'), frame=SHELF, round_=True)
wheel = bmesh.new()
def merge(o, at):
    o.data.transform(Matrix.Translation(at))
    wheel.from_mesh(o.data)
    bpy.data.objects.remove(o)
merge(torus(0.305, 0.022, 56, 10), (0, 0, 0))
merge(torus(0.135, 0.024, 40, 10), (0, 0, 0))
for i in range(10):
    a = math.radians(30 - i * 30)
    merge(torus(0.047, 0.0125, 24, 8), (math.cos(a) * 0.222, math.sin(a) * 0.222, 0))
for i in range(10):
    a = math.radians(15 - i * 30)
    spoke = box(0.16, 0.016, 0.02, bevel=0.004, step=1)
    spoke.data.transform(Matrix.Rotation(a, 4, 'Z'))
    merge(spoke, (math.cos(a) * 0.222, math.sin(a) * 0.222, 0))
merge(cyl(0.11, 0.045), (0, 0, -0.025))
add(mesh_obj('dial', wheel), 'L_interface', 'bakelite', (DU, 0.095, DV), frame=SHELF, name='dial')
add(cyl(0.05, 0.02), 'L_interface', 'cream', (DU, 0.115, DV), frame=SHELF)
add_box('L_interface', 'brass', (DU + 0.3, 0.11, DV + 0.17), (0.045, 0.02, 0.15), rot=Matrix.Rotation(math.radians(60), 4, 'Z'), parent_matrix=SHELF, bevel=0.008)
# handset resting in its cradle
HU = -1.04
def shelf_pt(u, n, v):
    w = SHELF @ P(u, n, v)
    return (w.x, w.z, -w.y)
for u in (HU - 0.25, HU + 0.25):
    tube('L_interface', 'brass', [shelf_pt(u, 0.0, 0.02), shelf_pt(u, 0.16, 0.02)], 0.022)
    add(torus(0.05, 0.016, 20, 8), 'L_interface', 'brass', (u, 0.18, 0.02), rot=Matrix.Rotation(math.pi / 2, 4, 'Y'), frame=SHELF)
    add(cyl(0.085, 0.03), 'L_interface', 'brass', (u, 0.02, 0.02), frame=SHELF)
tube('L_interface', 'bakelite', [shelf_pt(HU - 0.34, 0.15, 0.02), shelf_pt(HU - 0.2, 0.25, 0.02), shelf_pt(HU, 0.28, 0.02), shelf_pt(HU + 0.2, 0.25, 0.02), shelf_pt(HU + 0.34, 0.15, 0.02)], 0.052, name='handset')
for u, nm in ((HU - 0.35, 'handset_ear'), (HU + 0.35, 'handset_mouth')):
    add(lathe([(0.001, 0), (0.11, 0), (0.118, 0.028), (0.08, 0.055), (0.058, 0.115), (0.001, 0.125)]), 'L_interface', 'bakelite', (u, 0.065, 0.02), frame=SHELF, name=nm)

# ---------------------------------------------------------------- merge static meshes per layer and material
bpy.context.view_layer.update()

def apply_world(o):
    """Bake the transform into the vertices, keeping the layer parent."""
    m = o.matrix_world.copy()
    o.data.transform(m)
    o.matrix_world = Matrix.Identity(4)

merged = []
for (layer, mat), objs in STATIC.items():
    bm = bmesh.new()
    if any(o.data.uv_layers for o in objs):
        bm.loops.layers.uv.new('UVMap')
    for o in objs:
        apply_world(o)
        for uvl in o.data.uv_layers:
            uvl.name = 'UVMap'
        if not o.data.uv_layers and mat in ('walnut', 'labels'):
            o.data.uv_layers.new(name='UVMap')
        bm.from_mesh(o.data)
    for o in objs:
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new(f'{layer}_{mat}')
    bm.to_mesh(me)
    bm.free()
    me.set_sharp_from_angle(angle=math.radians(40))
    me.materials.append(material(mat))
    o = bpy.data.objects.new(f'{layer}_{mat}', me)
    scene.collection.objects.link(o)
    o.parent = LAYERS[layer]
    merged.append((layer, o))
parts = merged + [(layer, o) for layer, objs in NAMED.items() for o in objs]

# ---------------------------------------------------------------- bake ambient occlusion on the GPU
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == kind
        if any(d.use for d in prefs.devices):
            scene.cycles.device = 'GPU'
            print('baking on', kind)
            break
    except TypeError:
        pass
world = bpy.data.worlds.new('w')
scene.world = world
world.light_settings.distance = 0.45
scene.cycles.samples = 96
scene.render.bake.target = 'VERTEX_COLORS'
for layer in LAYERS:
    for other, o in parts:
        o.hide_render = other != layer
    bpy.ops.object.select_all(action='DESELECT')
    mine = [o for l, o in parts if l == layer]
    for o in mine:
        attr = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        o.data.color_attributes.active_color = attr
        o.select_set(True)
    bpy.context.view_layer.objects.active = mine[0]
    bpy.ops.object.bake(type='AO')
for _, o in parts:
    o.hide_render = False
    # lift the darkest creases so the web lighting never goes muddy
    data = o.data.color_attributes['Col'].data
    buf = [0.0] * (len(data) * 4)
    data.foreach_get('color', buf)
    for i in range(0, len(buf), 4):
        v = 0.22 + 0.78 * buf[i]
        if o.data.materials[0].name in ('filament', 'glass', 'lamp'):
            v = 1.0
        buf[i] = buf[i + 1] = buf[i + 2] = v
    data.foreach_set('color', buf)

bpy.ops.export_scene.gltf(
    filepath=str(OUT / 'exchange.glb'), export_format='GLB', export_yup=True,
    export_image_format='NONE', export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
    export_normals=True, export_texcoords=True,
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    export_draco_position_quantization=14, export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12, export_draco_color_quantization=8,
)

# ---------------------------------------------------------------- poster: a proper path-traced still
if POSTER:
    def cord(mat, a, b, sag):
        ax, ay, az = a
        bx, by, bz = b
        mid = ((ax + bx) / 2, min(ay, by) - sag + abs(ay - by) * 0.3, max(az, bz) + 0.42)
        tube('L_apis', mat, [a, (ax, ay + 0.12, az + 0.18), mid, (bx, by - 0.05, bz + 0.26), b], 0.028)
        add(cyl(0.046, 0.17), 'L_apis', 'brass', (bx, by, bz - 0.01), FRONT)
        add(cyl(0.056, 0.1), 'L_apis', mat, (bx, by, bz + 0.1), FRONT)
    cord('verm', shelf_pt(-0.3, 0.05, -0.22), (-1.02, 0.83, 0.36), 0.25)
    cord('cream', shelf_pt(0.0, 0.05, -0.22), (0.34, 0.3, 0.36), 0.2)
    cord('bakelite', shelf_pt(0.3, 0.05, -0.22), (1.02, -0.23, 0.36), 0.1)
    for i in (0, 6, 11):
        m = material('lamp.lit')
        m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 6
        bpy.data.objects[f'lamp_{i}'].data.materials[0] = m

    cam = bpy.data.cameras.new('c')
    cam.lens = 70
    cam_o = bpy.data.objects.new('c', cam)
    scene.collection.objects.link(cam_o)
    cam_o.location = P(-2.9, 1.7, 8.2)
    cam_o.rotation_euler = (P(0, -0.04, 0) - cam_o.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam_o
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.85, 0.76, 0.62, 1)
    bg.inputs['Strength'].default_value = 0.55
    for pos, energy, size, colour in (((-4, 4, 5), 260, 2.5, (1, 0.9, 0.76)), ((5, 1.5, 3), 90, 3, (0.82, 0.88, 1)), ((2, 4, -3), 180, 2, (1, 0.72, 0.5))):
        l = bpy.data.lights.new('a', 'AREA')
        l.energy, l.size, l.color = energy, size, colour
        o = bpy.data.objects.new('a', l)
        scene.collection.objects.link(o)
        o.location = P(*pos)
        o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=30, location=P(0, -1.71, 0))
    bpy.context.object.is_shadow_catcher = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 1400
    scene.cycles.samples = 220
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.render.filepath = str(OUT / 'poster.png')
    bpy.ops.render.render(write_still=True)
