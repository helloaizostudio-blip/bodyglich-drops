"""Blockheads rig v2 (Blender, Cycles CPU).

Jointed block characters (elbows, knees, neck, spine), anime faces with six
expressions, walk/run cycles, snappy pose-to-pose keys, camera push-ins and
shakes, a dressed living-room set with window light.

Units: metres, Z up. A character faces -Y. 'L' joints are on +X, 'R' on -X.
"""
import math
import os
import random

import bpy
import bmesh  # noqa: E402 (needs bpy first)
from mathutils import Matrix, Vector

FPS = 24
sc = None
LAST = {}
FONT = None
FONT_PATH = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
D = math.radians


def hexc(h):
    h = h.lstrip('#')
    return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))


def mix(a, b, f):
    return tuple(a[i] * (1 - f) + b[i] * f for i in range(3))


# ---------------------------------------------------------------- scene
def reset(world=(0.55, 0.7, 1.0), wstr=0.35):
    global sc, FONT
    LAST.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    r = sc.render
    r.engine = 'CYCLES'
    cy = sc.cycles
    cy.samples = int(os.environ.get('BH_SAMPLES', 8))
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.04
    cy.use_denoising = True
    cy.max_bounces = int(os.environ.get('BH_BOUNCES', 3))
    cy.diffuse_bounces = min(2, cy.max_bounces)
    cy.glossy_bounces = 2
    cy.caustics_reflective = cy.caustics_refractive = False
    r.use_persistent_data = False
    r.use_motion_blur = not os.environ.get('BH_NOBLUR')
    r.motion_blur_shutter = 0.4
    pct = int(os.environ.get('BH_RES', 100))
    r.resolution_x, r.resolution_y, r.resolution_percentage = 720, 1280, pct
    r.fps = FPS
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Punchy'
        sc.view_settings.exposure = 0.45
    except Exception:
        sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*world, 1)
    bg.inputs['Strength'].default_value = wstr
    try:
        FONT = bpy.data.fonts.load(FONT_PATH)
    except Exception:
        FONT = None
    random.seed(7)


# ---------------------------------------------------------------- materials
def mat(name, col, rough=0.6, emit=None, estr=0.0, bump=0.0, bscale=60.0, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = estr
    if bump and not os.environ.get('BH_NOBUMP'):
        tc = nt.nodes.new('ShaderNodeTexCoord')
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = bscale
        n.inputs['Detail'].default_value = 1.5
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def wood_mat(name, c1, c2, scale=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.45
    tc = nt.nodes.new('ShaderNodeTexCoord')
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.inputs['Color1'].default_value = (*c1, 1)
    br.inputs['Color2'].default_value = (*c2, 1)
    br.inputs['Mortar'].default_value = (*mix(c1, (0, 0, 0), 0.6), 1)
    br.inputs['Scale'].default_value = scale
    br.inputs['Mortar Size'].default_value = 0.006
    br.inputs['Brick Width'].default_value = 2.2
    br.inputs['Row Height'].default_value = 0.28
    nt.links.new(tc.outputs['Object'], br.inputs['Vector'])
    nt.links.new(br.outputs['Color'], b.inputs['Base Color'])
    return m


# ---------------------------------------------------------------- objects
def _link(o, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    if parent is not None:
        o.parent = parent
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    return _link(bpy.data.objects.new(name, None), parent, loc)


def box(name, size, m, parent=None, loc=(0, 0, 0), off=(0, 0, 0), bevel=0.05, rot=(0, 0, 0),
        taper=1.0, seg=3):
    """Rounded block. `off` shifts the mesh from the pivot. taper<1 narrows the top."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        s = taper if v.co.z > 0 else 1.0
        v.co = Vector((v.co.x * size[0] * s + off[0], v.co.y * size[1] * s + off[1],
                       v.co.z * size[2] + off[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = min(bevel, min(size) * 0.49); b.segments = seg
        o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return _link(o, parent, loc, rot)


def flat(name, pts, m, parent, loc=(0, 0, 0), faces=None):
    """Flat decal in the XZ plane (faces -Y). pts = [(x, z), ...]."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x, 0, z) for x, z in pts], [], faces or [list(range(len(pts)))])
    me.materials.append(m)
    me.update()
    if me.polygons[0].normal.y > 0:
        me.flip_normals()
    return _link(bpy.data.objects.new(name, me), parent, loc)


def disc(name, rx, rz, m, parent, loc=(0, 0, 0), n=28, a0=0, a1=360):
    pts = [(rx * math.cos(D(a0 + (a1 - a0) * i / n)), rz * math.sin(D(a0 + (a1 - a0) * i / n)))
           for i in range(n + (0 if a1 - a0 >= 360 else 1))]
    return flat(name, pts, m, parent, loc)


def arc(name, rx, rz, a0, a1, th, m, parent, loc=(0, 0, 0), n=14):
    pts, faces = [], []
    for i in range(n + 1):
        a = D(a0 + (a1 - a0) * i / n)
        w = th * (0.45 + 0.55 * math.sin(math.pi * i / n))  # tapered ends
        pts.append(((rx - w / 2) * math.cos(a), (rz - w / 2) * math.sin(a)))
        pts.append(((rx + w / 2) * math.cos(a), (rz + w / 2) * math.sin(a)))
    for i in range(n):
        faces.append([2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2])
    return flat(name, pts, m, parent, loc, faces)


def spikes(name, items, m, parent, loc=(0, 0, 0)):
    """items = [(base_pos, direction, radius, length)] -> one mesh of 4-sided spikes."""
    bm = bmesh.new()
    for pos, d, r, L in items:
        q = Vector(d).normalized().to_track_quat('Z', 'Y')
        M = Matrix.Translation(Vector(pos) + Vector(d).normalized() * L / 2) @ q.to_matrix().to_4x4() \
            @ Matrix.Rotation(random.uniform(0, 1.5), 4, 'Z')
        bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=r, radius2=r * 0.05, depth=L, matrix=M)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(m)
    return _link(bpy.data.objects.new(name, me), parent, loc)


def text(body, m, loc, size=0.5, parent=None):
    fc = bpy.data.curves.new('t', 'FONT'); fc.body = body
    fc.align_x = 'CENTER'; fc.align_y = 'CENTER'; fc.size = size; fc.extrude = 0.03
    fc.bevel_depth = 0.008
    if FONT: fc.font = FONT
    fc.materials.append(m)
    return _link(bpy.data.objects.new('txt', fc), parent, loc, (D(90), 0, 0))


def light(kind, loc, energy, col=(1, 1, 1), size=3, target=None, parent=None, spot=45):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = col
    if kind == 'AREA': d.size = size
    elif kind == 'POINT': d.shadow_soft_size = size
    elif kind == 'SUN': d.angle = D(size)
    elif kind == 'SPOT': d.spot_size = D(spot); d.spot_blend = 0.6; d.shadow_soft_size = size
    o = _link(bpy.data.objects.new('L', d), parent, loc)
    if target is not None:
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


# ---------------------------------------------------------------- keys
def K(o, path, t, val, hold=3, interp='BEZIER'):
    """Key `path` at frame t. Holds the previous value until t-hold, so moves are
    snappy pose-to-pose instead of long floaty drifts. hold=0 = continuous."""
    pe = bpy.context.preferences.edit
    pe.keyframe_new_interpolation_type = interp
    k = (o.name, path)
    prev = LAST.get(k)
    if prev is not None and hold > 0 and t - hold > prev[0]:
        setattr(o, path, prev[1]); o.keyframe_insert(path, frame=t - hold)
    setattr(o, path, val); o.keyframe_insert(path, frame=t)
    LAST[k] = (t, val)
    pe.keyframe_new_interpolation_type = 'BEZIER'


def rot(o, t, deg, hold=3):
    K(o, 'rotation_euler', t, tuple(D(a) for a in deg), hold)


def show(o, t, on=True, s=1.0):
    K(o, 'scale', t, (s, s, s) if on else (0.001, 0.001, 0.001), 1, 'CONSTANT')


def pop_in(o, t, s=1.0, over=1.35):
    K(o, 'scale', t - 1, (0.001,) * 3, 0)
    K(o, 'scale', t + 2, (s * over,) * 3, 0)
    K(o, 'scale', t + 5, (s * 0.94,) * 3, 0)
    K(o, 'scale', t + 7, (s,) * 3, 0)


# ---------------------------------------------------------------- character
LOOKS = {
    'zash': dict(skin='#ecd0b0', top='#d9a23a', pants='#3b5a80', shoe='#f2f2f2', sole='#9aa0a8',
                 hair='#2e1d14', eye='#6b3d22', hairstyle='messy', outfit='hoodie', scale=0.93),
    'mom': dict(skin='#f0d6ba', top='#b5545c', pants='#f0d6ba', shoe='#4a2f22', sole='#2a1a12',
                hair='#6a4028', eye='#5a3420', hairstyle='long', outfit='cardigan', scale=1.0,
                skirt='#6f7890'),
}

EXPR = {
    #            lid   eye   iris  browz  browrot  mouth     blush closed
    'default': (0.00, 1.00, 1.00, 0.000, 0, 'smile', 0, 0),
    'soft':    (0.12, 1.00, 1.00, 0.000, 6, 'smile', 1, 0),
    'happy':   (0.00, 1.00, 1.00, 0.015, 4, 'open', 1, 1),
    'sad':     (0.36, 1.00, 1.00, -0.005, 20, 'frown', 0, 0),
    'shocked': (0.00, 1.20, 0.60, 0.050, 6, 'o', 0, 0),
    'angry':   (0.30, 1.00, 0.90, -0.035, -22, 'flat', 0, 0),
    'smug':    (0.45, 1.00, 1.00, 0.010, -6, 'smile', 0, 0),
    'focus':   (0.32, 1.00, 1.00, -0.010, -4, 'flat', 0, 0),
}


class Char:
    pass


def make_char(look='zash', loc=(0, 0, 0), yaw=0):
    L = LOOKS[look]
    c = Char(); c.look = look; c.j = {}; c.f = {}
    n = look
    skin = mat(n + 'skin', hexc(L['skin']), 0.55)
    top = mat(n + 'top', hexc(L['top']), 0.85, bump=0.25, bscale=90)
    top2 = mat(n + 'top2', mix(hexc(L['top']), (0, 0, 0), 0.22), 0.85, bump=0.25, bscale=90)
    pants = mat(n + 'pants', hexc(L['pants']), 0.8, bump=0.2, bscale=140)
    shoe = mat(n + 'shoe', hexc(L['shoe']), 0.4)
    sole = mat(n + 'sole', hexc(L['sole']), 0.6)
    hair = mat(n + 'hair', hexc(L['hair']), 0.42)
    white = mat(n + 'white', (0.9, 0.9, 0.9), 0.7, bump=0.15, bscale=120)

    c.root = empty(n + '_root', loc); c.root.rotation_euler = (0, 0, D(yaw))
    s = L['scale']; c.root.scale = (s, s, s); c.s = s
    j = c.j
    j['hips'] = empty(n + '_hips', (0, 0, 0.84), c.root)
    j['spine'] = empty(n + '_spine', (0, 0, 0), j['hips'])
    girl = L['outfit'] == 'cardigan'
    # legs
    legm = skin if girl else pants
    for sd, x in (('L', 0.19), ('R', -0.19)):
        h = j['hip' + sd] = empty(n + '_hip' + sd, (x, 0, 0), j['hips'])
        box('thigh', (0.36, 0.36, 0.44), legm, h, off=(0, 0, -0.23), bevel=0.06)
        k = j['kn' + sd] = empty(n + '_kn' + sd, (0, 0, -0.40), h)
        box('shin', (0.355, 0.355, 0.36), legm, k, off=(0, 0, -0.15), bevel=0.06)
        if not girl:
            box('cuff', (0.375, 0.375, 0.07), pants, k, off=(0, 0, -0.30), bevel=0.02)
        box('shoe', (0.37, 0.50, 0.13), shoe, k, off=(0, -0.06, -0.365), bevel=0.05)
        box('sole', (0.38, 0.51, 0.04), sole, k, off=(0, -0.06, -0.425), bevel=0.012)
    box('pelvis', (0.75, 0.38, 0.2), legm if not girl else mat(n + 'sk', hexc(L['skirt']), 0.8, bump=0.2),
        j['hips'], off=(0, 0, 0.02), bevel=0.06)
    if girl:
        box('skirt', (0.90, 0.56, 0.46), mat(n + 'skirt', hexc(L['skirt']), 0.85, bump=0.3, bscale=100),
            j['hips'], off=(0, 0, -0.14), bevel=0.05, taper=0.86)
    # torso
    sp = j['spine']
    box('torso', (0.78, 0.40, 0.78), top, sp, off=(0, 0, 0.39), bevel=0.07)
    if L['outfit'] == 'hoodie':
        box('hem', (0.80, 0.47, 0.12), top2, sp, off=(0, 0, 0.05), bevel=0.03)
        box('pocket', (0.44, 0.04, 0.20), top2, sp, off=(0, -0.20, 0.24), bevel=0.02)
        box('hood', (0.62, 0.28, 0.26), top, sp, off=(0, 0.17, 0.76), bevel=0.1)
        box('collar', (0.50, 0.14, 0.10), top2, sp, off=(0, -0.13, 0.775), bevel=0.04)
        for x in (-0.075, 0.075):
            box('string', (0.022, 0.022, 0.24), white, sp, off=(x, -0.212, 0.60), bevel=0.008)
            box('tip', (0.03, 0.03, 0.04), sole, sp, off=(x, -0.212, 0.47), bevel=0.008)
    else:
        box('inner', (0.26, 0.03, 0.75), white, sp, off=(0, -0.19, 0.39), bevel=0.01)
        box('hem', (0.80, 0.42, 0.07), top2, sp, off=(0, 0, 0.035), bevel=0.02)
        gold = mat(n + 'gold', (0.9, 0.62, 0.15), 0.3, metal=0.9)
        for z in (0.2, 0.36, 0.52):
            box('btn', (0.045, 0.03, 0.045), white, sp, off=(0.165, -0.205, z), bevel=0.02)
    # arms
    for sd, x in (('L', 0.54), ('R', -0.54)):
        sh = j['sh' + sd] = empty(n + '_sh' + sd, (x, 0, 0.68), sp)
        box('uarm', (0.30, 0.31, 0.42), top, sh, off=(0, 0, -0.13), bevel=0.06)
        el = j['el' + sd] = empty(n + '_el' + sd, (0, 0, -0.30), sh)
        box('farm', (0.295, 0.305, 0.30), top, el, off=(0, 0, -0.12), bevel=0.06)
        box('cuff', (0.31, 0.32, 0.07), top2, el, off=(0, 0, -0.255), bevel=0.02)
        box('hand', (0.26, 0.27, 0.15), skin, el, off=(0, 0, -0.355), bevel=0.06)
        box('thumb', (0.07, 0.1, 0.09), skin, el, off=(0, -0.15, -0.34), bevel=0.03)
        c.j['hand' + sd] = el
    # head
    nk = j['neck'] = empty(n + '_neck', (0, 0, 0.78), sp)
    box('neckm', (0.26, 0.24, 0.12), skin, nk, off=(0, 0, 0.02), bevel=0.04)
    hd = j['head'] = empty(n + '_head', (0, 0, 0.38), nk)
    HW, HD, HH = 0.72, 0.64, 0.62
    box('headm', (HW, HD, HH), skin, hd, bevel=0.13, seg=5)
    for x in (-HW / 2, HW / 2):
        box('ear', (0.07, 0.12, 0.15), skin, hd, off=(x, 0.02, -0.03), bevel=0.03)
    # hair
    top_z = HH / 2
    if L['hairstyle'] == 'messy':
        box('cap', (HW + 0.05, HD + 0.05, 0.26), hair, hd, off=(0, 0.01, top_z - 0.06), bevel=0.1, seg=4)
        box('back', (HW + 0.04, 0.24, 0.50), hair, hd, off=(0, HD / 2 - 0.09, 0.02), bevel=0.09)
        it = []
        for i in range(34):  # crown
            a = random.uniform(0, 6.28); rr = random.uniform(0.05, 0.36)
            p = (rr * math.cos(a), rr * math.sin(a) * 0.85, top_z + 0.02)
            d = (math.cos(a) * 0.9, math.sin(a) * 0.8 - 0.25, random.uniform(0.35, 1.0))
            it.append((p, d, random.uniform(0.07, 0.11), random.uniform(0.2, 0.36)))
        for i in range(9):  # fringe
            x = -0.34 + i * 0.085 + random.uniform(-0.015, 0.015)
            it.append(((x, -HD / 2 + 0.02, top_z - 0.03), (random.uniform(-0.35, 0.35) + x * 0.6, -0.22, -1),
                       random.uniform(0.06, 0.085), random.uniform(0.09, 0.15) - abs(x) * 0.03))
        for sx in (-1, 1):  # sides
            for i in range(5):
                it.append(((sx * (HW / 2 + 0.01), -0.22 + i * 0.12, top_z - 0.05),
                           (sx * 0.25, random.uniform(-0.2, 0.2), -1), 0.075, random.uniform(0.2, 0.34)))
        for i in range(8):  # back
            it.append(((-0.3 + i * 0.086, HD / 2 + 0.03, -0.1), (random.uniform(-0.3, 0.3), 0.3, -1), 0.08, 0.26))
        spikes('spk', it, hair, hd)
    else:
        box('cap', (HW + 0.06, HD + 0.06, 0.28), hair, hd, off=(0, 0.01, top_z - 0.07), bevel=0.11, seg=4)
        box('back', (HW + 0.06, 0.24, 0.98), hair, hd, off=(0, HD / 2 - 0.07, -0.22), bevel=0.09)
        for sx in (-1, 1):
            box('side', (0.12, 0.42, 0.84), hair, hd, off=(sx * (HW / 2 + 0.01), 0.1, -0.16), bevel=0.05)
        it = []
        for i in range(10):
            x = -0.33 + i * 0.073
            it.append(((x, -HD / 2 + 0.02, top_z - 0.02), (0.25 + x * 0.3, -0.2, -1), 0.075,
                       0.12 + 0.03 * math.sin(i * 1.7)))
        spikes('bang', it, hair, hd)
        gold = mat(n + 'gold2', (0.95, 0.65, 0.12), 0.3, metal=0.9)
        for x in (-HW / 2 - 0.03, HW / 2 + 0.03):
            box('earring', (0.05, 0.05, 0.05), gold, hd, off=(x, -0.02, -0.14), bevel=0.02)
    _face(c, L, skin, hair, -HD / 2)
    expr(c, 1, 'default', 0)
    return c


def _face(c, L, skin, hair, fy):
    n = c.look; hd = c.j['head']; f = c.f
    dark = mat(n + 'fdark', (0.03, 0.02, 0.02), 0.6)
    wht = mat(n + 'fwht', (0.95, 0.95, 0.95), 0.5, emit=(1, 1, 1), estr=0.45)
    iris = mat(n + 'firis', hexc(L['eye']), 0.4)
    hl = mat(n + 'fhl', (1, 1, 1), 0.3, emit=(1, 1, 1), estr=1.2)
    mouth_in = mat(n + 'fmin', (0.25, 0.04, 0.05), 0.6)
    tongue = mat(n + 'ftong', (0.9, 0.35, 0.38), 0.6)
    blush = mat(n + 'fblush', mix(hexc(L['skin']), (0.95, 0.25, 0.3), 0.35), 0.6)
    e = 0.0035
    f['eyes'] = []; f['lids'] = []; f['iris'] = []; f['closed'] = []; f['brows'] = []
    EZ = 0.02
    for sx in (-1, 1):
        g = empty('eye', (sx * 0.155, fy - e, EZ), hd)
        disc('eo', 0.097, 0.118, dark, g, (0, -e, 0))
        disc('ew', 0.085, 0.106, wht, g, (0, -2 * e, 0))
        ig = empty('iris', (0, -3 * e, -0.008), g)
        disc('ii', 0.064, 0.078, iris, ig)
        disc('ip', 0.036, 0.046, dark, ig, (0, -e, 0))
        disc('h1', 0.022, 0.024, hl, ig, (0.024, -2 * e, 0.034))
        disc('h2', 0.010, 0.011, hl, ig, (-0.026, -2 * e, -0.030))
        lidm = flat('lidm', [(-0.112, -1), (0.112, -1), (0.112, 0.012), (-0.112, 0.012)], skin, g, (0, -6 * e, 0.12))
        lidm.scale = (1, 1, 0.001)
        lid = flat('lash', [(-0.108, -0.012), (0.108, -0.012), (0.116, 0.012), (-0.116, 0.012)], dark, g, (0, -7 * e, 0.112))
        lid['m'] = lidm.name
        cl = arc('closed', 0.085, 0.07, 15, 165, 0.03, dark, hd, (sx * 0.155, fy - 2 * e, EZ - 0.02))
        br = box('brow', (0.15, 0.012, 0.034), hair, hd, loc=(sx * 0.155, fy - 0.03, EZ + 0.16), bevel=0.005)
        f['eyes'].append(g); f['lids'].append(lid); f['iris'].append(ig)
        f['closed'].append(cl); f['brows'].append((br, sx, EZ + 0.16))
    MZ = -0.165
    f['mouths'] = {
        'smile': arc('m_smile', 0.07, 0.05, 205, 335, 0.022, dark, hd, (0, fy - 2 * e, MZ + 0.045)),
        'frown': arc('m_frown', 0.06, 0.04, 25, 155, 0.022, dark, hd, (0, fy - 2 * e, MZ - 0.035)),
        'flat': flat('m_flat', [(-0.04, -0.009), (0.04, -0.009), (0.04, 0.009), (-0.04, 0.009)], dark, hd,
                     (0, fy - 2 * e, MZ)),
    }
    o = empty('m_o', (0, fy - 2 * e, MZ), hd)
    disc('mo1', 0.042, 0.055, dark, o); disc('mo2', 0.028, 0.04, mouth_in, o, (0, -e, 0))
    f['mouths']['o'] = o
    op = empty('m_open', (0, fy - 2 * e, MZ + 0.03), hd)
    disc('op1', 0.085, 0.085, dark, op, a0=180, a1=360)
    disc('op2', 0.07, 0.07, mouth_in, op, (0, -e, -0.006), a0=180, a1=360)
    disc('op3', 0.04, 0.03, tongue, op, (0, -2 * e, -0.05))
    f['mouths']['open'] = op
    f['blush'] = [disc('blush', 0.06, 0.035, blush, hd, (sx * 0.24, fy - e, -0.09)) for sx in (-1, 1)]
    f['tear'] = None


def expr(c, t, name, hold=2):
    lid, es, isz, bz, brot, mouth, blush, closed = EXPR[name]
    f = c.f
    for i, g in enumerate(f['eyes']):
        if closed:
            show(g, t, False); show(f['closed'][i], t, True)
        else:
            show(f['closed'][i], t, False)
            K(g, 'scale', t, (es, 1, es), 0, 'CONSTANT')
        _lid(f['lids'][i], t, lid, hold)
        K(f['iris'][i], 'scale', t, (isz, 1, isz), hold)
    for br, sx, z0 in f['brows']:
        K(br, 'location', t, (br.location.x, br.location.y, z0 + bz), hold)
        rot(br, t, (0, sx * brot, 0), hold)
    for k, m in f['mouths'].items():
        show(m, t, k == mouth)
    for b in f['blush']:
        show(b, t, bool(blush))
    c.expr = name


def _lid(lash, t, v, hold):
    """v = 0 open .. 1 closed. Moves the lash line and stretches the skin lid above it."""
    K(lash, 'location', t, (0, lash.location.y, 0.112 - v * 0.215), hold)
    K(bpy.data.objects[lash['m']], 'scale', t, (1, 1, max(0.001, v * 0.215 + 0.008)), hold)
    lash['v'] = v


def blink(c, t):
    for lid in c.f['lids']:
        v = lid.get('v', 0.0)
        _lid(lid, t, v, 0); _lid(lid, t + 2, 1.0, 0); _lid(lid, t + 5, v, 0)


def gaze(c, t, x=0.0, z=0.0, hold=2):
    for ig in c.f['iris']:
        K(ig, 'location', t, (x, ig.location.y, -0.008 + z), hold)


def pose(c, t, hold=3, **kw):
    """pose(c, t, shL=(x, y, z), elL=..., neck=..., spine=..., hipL=..., knL=...) in degrees."""
    for k, v in kw.items():
        rot(c.j[k], t, v, hold)


def place(c, t, loc=None, yaw=None, hold=3, interp='BEZIER'):
    if loc is not None:
        K(c.root, 'location', t, tuple(loc), hold, interp)
    if yaw is not None:
        K(c.root, 'rotation_euler', t, (0, 0, D(yaw)), hold)


def squash(c, t, amt=0.12, n=3):
    """Squash-and-stretch hit on the whole body at frame t."""
    s = c.s
    K(c.root, 'scale', t - 2, (s, s, s), 0)
    K(c.root, 'scale', t, (s * (1 + amt), s * (1 + amt), s * (1 - amt)), 0)
    K(c.root, 'scale', t + n, (s * (1 - amt * 0.4), s * (1 - amt * 0.4), s * (1 + amt * 0.5)), 0)
    K(c.root, 'scale', t + 2 * n + 1, (s, s, s), 0)


def walk(c, t0, t1, p0, p1, yaw, run=False, arms='LR', cycle=None, phase0=0.0):
    """Walk or run from p0 to p1 with knees, elbows, bob, lean and counter-twist."""
    p0, p1 = Vector(p0), Vector(p1)
    dist = (p1 - p0).length
    A = 46 if run else 30
    stride = 4 * 0.84 * c.s * math.sin(D(A)) * (1.25 if run else 1.0)
    if cycle is None:
        cycle = max(8, (t1 - t0) * stride / max(dist, 0.01))
    place(c, t0, p0, yaw, 0, 'LINEAR'); place(c, t1, p1, yaw, 0, 'LINEAR')
    step = 1 if run else 2
    t = t0
    while t <= t1:
        ph = phase0 + 2 * math.pi * (t - t0) / cycle
        for sd, o in (('L', 0), ('R', math.pi)):
            s_, c_ = math.sin(ph + o), math.cos(ph + o)
            rot(c.j['hip' + sd], t, (-A * s_ - (8 if run else 0), 0, 0), 0)
            rot(c.j['kn' + sd], t, ((95 if run else 62) * max(0, c_) ** 1.2 + 6, 0, 0), 0)
            if sd in arms:
                sgn = -1 if sd == 'L' else 1
                rot(c.j['sh' + sd], t, (A * (1.0 if run else 0.8) * s_, sgn * 5, 0), 0)
                rot(c.j['el' + sd], t, (-(80 if run else 22) - 18 * max(0, -s_), 0, 0), 0)
        bob = -(0.07 if run else 0.045) * abs(math.sin(ph)) + (0.05 if run else 0)
        K(c.j['hips'], 'location', t, (0, 0, 0.84 + bob), 0)
        rot(c.j['hips'], t, (0, 0, -7 * math.sin(ph)), 0)
        rot(c.j['spine'], t, (-(16 if run else 4), 0, 12 * math.sin(ph)), 0)
        t += step


def stand(c, t, hold=3, arms=True):
    """Settle into a relaxed standing pose."""
    for sd in 'LR':
        rot(c.j['hip' + sd], t, (0, 0, 0), hold); rot(c.j['kn' + sd], t, (0, 0, 0), hold)
        if arms:
            sgn = -1 if sd == 'L' else 1
            rot(c.j['sh' + sd], t, (0, sgn * 5, 0), hold); rot(c.j['el' + sd], t, (-8, 0, 0), hold)
    K(c.j['hips'], 'location', t, (0, 0, 0.84), hold)
    rot(c.j['hips'], t, (0, 0, 0), hold); rot(c.j['spine'], t, (0, 0, 0), hold)


def add_phone(c, side='R'):
    el = c.j['el' + side]
    body = mat('phb', (0.02, 0.02, 0.025), 0.3)
    scr = mat('phs', (0.5, 0.8, 1.0), 0.2, emit=(0.55, 0.8, 1.0), estr=2.5)
    ph = empty('phone', (0, -0.12, -0.42), el)
    box('pb', (0.19, 0.34, 0.025), body, ph, bevel=0.012)
    box('ps', (0.165, 0.31, 0.006), scr, ph, off=(0, 0, 0.015), bevel=0)
    light('POINT', (0, 0, 0.25), 6, (0.6, 0.8, 1.0), 0.08, parent=ph)
    return ph


# ---------------------------------------------------------------- camera
def camera(keys, lens=40, focus=None, fstop=2.8, hold=0):
    """keys = [(frame, cam_loc, target_loc), ...]. Returns (cam, target, shake_empty)."""
    cd = bpy.data.cameras.new('cam'); cd.lens = lens; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36
    shk = empty('shake')
    cam = _link(bpy.data.objects.new('cam', cd), shk)
    sc.camera = cam
    tgt = empty('tgt')
    con = cam.constraints.new('TRACK_TO'); con.target = tgt
    con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    for t, cl, tl in keys:
        K(cam, 'location', t, tuple(cl), hold); K(tgt, 'location', t, tuple(tl), hold)
    if focus is not None:
        cd.dof.use_dof = True; cd.dof.focus_object = focus; cd.dof.aperture_fstop = fstop
    return cam, tgt, shk


def shake(shk, t, amp=0.08, dur=10, seed=1):
    """Decaying camera shake starting at frame t (for hits and reveals)."""
    rnd = random.Random(seed)
    K(shk, 'location', t - 1, (0, 0, 0), 0)
    for i in range(dur):
        a = amp * (1 - i / dur) ** 1.5
        K(shk, 'location', t + i, (rnd.uniform(-a, a), rnd.uniform(-a, a) * 0.3, rnd.uniform(-a, a)), 0)
    K(shk, 'location', t + dur, (0, 0, 0), 0)


# ---------------------------------------------------------------- set
def living_room(mood='day'):
    wall = mat('wall', hexc('#e9d9c2'), 0.9, bump=0.05, bscale=200)
    wain = mat('wain', hexc('#f4efe6'), 0.6)
    floor = wood_mat('floor', hexc('#a8703f'), hexc('#8f5a30'))
    trim = mat('trim', hexc('#fbf8f2'), 0.5)
    WY, H = 3.2, 3.3
    box('floor', (14, 14, 0.2), floor, loc=(0, 0, -0.1), bevel=0)
    box('ceil', (14, 14, 0.2), wall, loc=(0, 0, H + 0.1), bevel=0)
    # back wall with a window opening (x -1.1..0.7, z 1.05..2.55)
    x0, x1, z0, z1 = -1.1, 0.7, 1.05, 2.55
    box('w1', (7 + x0, 0.2, H), wall, loc=((x0 - 7) / 2, WY, H / 2), bevel=0)
    box('w2', (7 - x1, 0.2, H), wall, loc=((x1 + 7) / 2, WY, H / 2), bevel=0)
    box('w3', (x1 - x0, 0.2, z0), wall, loc=((x0 + x1) / 2, WY, z0 / 2), bevel=0)
    box('w4', (x1 - x0, 0.2, H - z1), wall, loc=((x0 + x1) / 2, WY, (H + z1) / 2), bevel=0)
    box('lw', (0.2, 14, H), wall, loc=(-4.2, 0, H / 2), bevel=0)
    box('rw', (0.2, 14, H), wall, loc=(4.2, 0, H / 2), bevel=0)
    box('base', (8.4, 0.06, 0.16), trim, loc=(0, WY - 0.12, 0.08), bevel=0.01)
    cx = (x0 + x1) / 2
    for nm, sz, lc in (('ft', (x1 - x0 + 0.24, 0.3, 0.1), (cx, WY - 0.02, z1 + 0.05)),
                       ('fb', (x1 - x0 + 0.34, 0.4, 0.1), (cx, WY - 0.06, z0 - 0.05)),
                       ('fl', (0.1, 0.3, z1 - z0), (x0 - 0.05, WY - 0.02, (z0 + z1) / 2)),
                       ('fr', (0.1, 0.3, z1 - z0), (x1 + 0.05, WY - 0.02, (z0 + z1) / 2)),
                       ('mv', (0.05, 0.08, z1 - z0), (cx, WY, (z0 + z1) / 2)),
                       ('mh', (x1 - x0, 0.08, 0.05), (cx, WY, (z0 + z1) / 2))):
        box(nm, sz, trim, loc=lc, bevel=0.015)
    sky = mat('sky', (0.6, 0.8, 1.0), 1.0, emit=(1.0, 0.86, 0.66) if mood == 'day' else (0.5, 0.6, 1.0), estr=5.0)
    box('sky', (8, 0.1, 6), sky, loc=(cx, WY + 2.5, 2), bevel=0)
    cur = mat('curtain', hexc('#d98a5a'), 0.9, bump=0.5, bscale=25)
    for x in (x0 - 0.3, x1 + 0.3):
        for i in range(3):
            box('cur', (0.16, 0.14, 2.1), cur, loc=(x + (i - 1) * 0.13, WY - 0.2 - (i % 2) * 0.05, 1.75), bevel=0.06)
    box('rod', (x1 - x0 + 1.4, 0.05, 0.05), mat('rod', hexc('#5a3a22'), 0.4), loc=(cx, WY - 0.22, 2.84), bevel=0.02)
    # sofa (right)
    sofa = mat('sofa', hexc('#3f7f78'), 0.9, bump=0.35, bscale=70)
    sofa2 = mat('sofa2', hexc('#4c948c'), 0.9, bump=0.35, bscale=70)
    sx = 2.35
    box('sbase', (2.1, 0.95, 0.42), sofa, loc=(sx, WY - 0.75, 0.3), bevel=0.1)
    box('sback', (2.1, 0.3, 0.95), sofa, loc=(sx, WY - 0.3, 0.62), bevel=0.12)
    for x in (-1.1, 1.1):
        box('sarm', (0.3, 0.95, 0.7), sofa, loc=(sx + x, WY - 0.75, 0.42), bevel=0.12)
    for x in (-0.48, 0.48):
        box('scush', (0.9, 0.8, 0.2), sofa2, loc=(sx + x, WY - 0.8, 0.58), bevel=0.09)
    box('pillow', (0.45, 0.2, 0.42), mat('pil', hexc('#e6b84a'), 0.9, bump=0.3), loc=(sx - 0.6, WY - 0.6, 0.9),
        bevel=0.1, rot=(D(-15), 0, D(8)))
    for i in range(4):
        box('sleg', (0.08, 0.08, 0.12), mat('sleg%d' % i, hexc('#5a3a22')), bevel=0.02,
            loc=(sx + (-0.95 if i % 2 else 0.95), WY - (0.4 if i < 2 else 1.1), 0.05))
    # rug
    box('rug', (3.4, 2.6, 0.03), mat('rug', hexc('#c9534a'), 1.0, bump=0.6, bscale=120), loc=(0.2, 0.9, 0.015), bevel=0.01)
    box('rug2', (3.0, 2.2, 0.032), mat('rug2', hexc('#e8cfa6'), 1.0, bump=0.6, bscale=120), loc=(0.2, 0.9, 0.016), bevel=0.01)
    box('rug3', (2.7, 1.9, 0.034), mat('rug3', hexc('#c9534a'), 1.0, bump=0.6, bscale=120), loc=(0.2, 0.9, 0.017), bevel=0.01)
    # plant (left of window)
    pot = mat('pot', hexc('#e8e2d6'), 0.4)
    leaf = mat('leaf', hexc('#2f8a4a'), 0.5)
    px = -2.5
    box('pot', (0.5, 0.5, 0.5), pot, loc=(px, WY - 0.6, 0.25), bevel=0.08, taper=1.25)
    it = []
    for i in range(22):
        a = random.uniform(0, 6.28); up = random.uniform(0.5, 1.6)
        it.append(((px + 0.08 * math.cos(a), WY - 0.6 + 0.08 * math.sin(a), 0.5),
                   (math.cos(a) * 0.6, math.sin(a) * 0.6, up), random.uniform(0.09, 0.14), random.uniform(0.6, 1.25)))
    spikes('leaves', it, leaf, None)
    # floor lamp
    brass = mat('brass', (0.8, 0.6, 0.25), 0.35, metal=0.8)
    lx = 3.75
    box('lbase', (0.36, 0.36, 0.05), brass, loc=(lx, WY - 1.9, 0.025), bevel=0.02)
    box('lpole', (0.045, 0.045, 1.7), brass, loc=(lx, WY - 1.9, 0.87), bevel=0.02)
    shade = mat('shade', (1, 0.85, 0.6), 0.8, emit=(1.0, 0.72, 0.38), estr=4.0)
    box('lshade', (0.5, 0.5, 0.42), shade, loc=(lx, WY - 1.9, 1.85), bevel=0.06, taper=0.7)
    light('POINT', (lx, WY - 1.9, 1.7), 90, (1.0, 0.7, 0.4), 0.2)
    # pictures
    frm = mat('frame', hexc('#3a2a1e'), 0.4)
    for (x, z, w, h, col) in ((2.0, 2.15, 0.6, 0.8, '#e6b84a'), (2.8, 2.25, 0.5, 0.5, '#5b8fd9'),
                              (-2.5, 2.3, 0.7, 0.5, '#d96a5b'), (-3.4, 1.9, 0.45, 0.6, '#7fbf8a')):
        box('pf', (w + 0.1, 0.05, h + 0.1), frm, loc=(x, WY - 0.12, z), bevel=0.015)
        box('pp', (w, 0.02, h), mat('pic' + col, hexc(col), 0.7), loc=(x, WY - 0.15, z), bevel=0)
        box('pm', (w * 0.5, 0.02, h * 0.5), mat('picm' + col, hexc('#f6efe2'), 0.7), loc=(x, WY - 0.165, z), bevel=0)
    # shelf with books (left wall side)
    shelf = mat('shelf', hexc('#7a4f2e'), 0.5)
    box('shelf', (1.3, 0.3, 0.06), shelf, loc=(-3.2, WY - 0.25, 1.35), bevel=0.015)
    cols = ['#d9534a', '#e6b84a', '#3f7f78', '#5b8fd9', '#8a5bd9', '#f2f2f2', '#2f8a4a']
    x = -3.75
    for i in range(9):
        w = random.uniform(0.06, 0.11); h = random.uniform(0.28, 0.42)
        box('book', (w, 0.22, h), mat('bk%d' % i, hexc(cols[i % 7]), 0.6), loc=(x + w / 2, WY - 0.25, 1.38 + h / 2), bevel=0.008)
        x += w + 0.006
    # lights: warm sun through the window (rim/back light), soft key and cool fill from camera side
    sun = light('SUN', (cx, WY + 4, 5), 7.0 if mood == 'day' else 2.0, (1.0, 0.82, 0.6), 1.5,
                target=(cx + 0.5, WY - 3.2, 0))
    light('AREA', (-3.0, -4.5, 3.0), 420, (0.82, 0.9, 1.0), 5, target=(0, 1, 1.3))
    light('AREA', (3.2, -3.5, 2.9), 380, (1.0, 0.9, 0.78), 4, target=(0, 1, 1.3))
    return dict(win=(cx, WY, (z0 + z1) / 2))


def rim(target, loc, energy=300, col=(1.0, 0.85, 0.65), size=1.5):
    return light('AREA', loc, energy, col, size, target=target)


def number(body, col, loc, size=0.42, glow=1.0):
    m = mat('num' + body, col, 0.4, emit=col, estr=glow)
    return text(body, m, loc, size)


def render(tag, f0, f1, out, still=None):
    sc.frame_start, sc.frame_end = f0, f1
    sc.render.image_settings.file_format = 'PNG'
    if still is not None:
        for f in still:
            sc.frame_set(f)
            sc.render.filepath = f'{out}/still_{tag}_{f:04d}.png'
            bpy.ops.render.render(write_still=True)
        return
    sc.render.use_overwrite = False
    sc.render.filepath = f'{out}/f_'
    bpy.ops.render.render(animation=True)
