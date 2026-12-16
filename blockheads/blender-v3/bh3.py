"""Blockheads rig v3 (Blender, Cycles CPU). Builds on bh2.

New in v3: sculpted hair made of smooth rounded locks (no cones), strand-shaded
hair material, six cast looks (zash, tobi, mia, brick, vale, grimm), idle
breathing and blinks, wrist price tags with floating holograms, a school
hallway set with two lighting moods, whip-pan helpers.
"""
import math
import random

import bpy
import bmesh
from mathutils import Matrix, Vector

import bh2
from bh2 import (D, K, box, camera, disc, empty, expr, blink, gaze, hexc, light, mat, mix, place,
                 pose, pop_in, rot, shake, show, squash, stand, text, walk, flat, rim)

FPS = 24
GREEN = (0.05, 0.95, 0.25)
RED = (1.0, 0.05, 0.04)
GREY = (0.55, 0.58, 0.62)
GOLD = (1.0, 0.72, 0.12)

LOOKS = {
    'zash': dict(skin='#ecd0b0', top='#d9a23a', trim='#c08d2c', pants='#3b5a80', shoe='#f2f2f2', sole='#9aa0a8',
                 hair='#3a2418', eye='#6b3d22', hairstyle='anime', outfit='hoodie', scale=0.93),
    'tobi': dict(skin='#8a5635', top='#3f7a3a', trim='#e8a33a', pants='#3a3a40', shoe='#f4f4f0', sole='#8a8a90',
                 hair='#17120f', eye='#2a1a10', hairstyle='afro', outfit='bomber', scale=0.95, inner='#f4f4f0'),
    'mia': dict(skin='#c68a5e', top='#2f8f8a', trim='#267772', pants='#7b5aa6', shoe='#e05a5a', sole='#b84545',
                hair='#1b1414', eye='#3a2418', hairstyle='ponytail', outfit='open', scale=0.9, inner='#9b8ee0',
                skirt='#7b5aa6', legs='skin'),
    'brick': dict(skin='#e2b48a', top='#1b1b1f', trim='#101012', pants='#5b6340', shoe='#e8e8e8', sole='#8a8a90',
                  hair='#6b4a2e', eye='#3a2a1a', hairstyle='backcap', outfit='tee', scale=1.02, sleeves='short',
                  cap='#c0392b'),
    'vale': dict(skin='#d8b08c', top='#34343c', trim='#24242a', pants='#1a1a1e', shoe='#0a0a0a', sole='#050505',
                 hair='#2a2a2e', eye='#6a8a6a', hairstyle='slick', outfit='coat', scale=1.13, inner='#121216',
                 gloves='#0e0e10'),
    'grimm': dict(skin='#efe6dd', top='#f3f3f3', trim='#e0e0e0', pants='#2a2a30', shoe='#111111', sole='#050505',
                  hair='#16161a', eye='#2a2a2a', hairstyle='bun', outfit='blouse', scale=1.04, skirt='#2a2a30',
                  legs='#2a2a30'),
}


def hair_mat(name, col):
    """Glossy hair with fine strand bumps and a soft colour streak."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.36
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (60, 60, 4)
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.0; n.inputs['Detail'].default_value = 2.0
    ramp = nt.nodes.new('ShaderNodeMixRGB')
    ramp.inputs['Color1'].default_value = (*mix(col, (0, 0, 0), 0.25), 1)
    ramp.inputs['Color2'].default_value = (*mix(col, (1, 0.8, 0.6), 0.07), 1)
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m


def locks(name, items, m, parent, level=2):
    """Smooth rounded hair locks. items = [(root_pos, direction, width, depth, length, tip)].
    Each lock is a tapered block, subdivided into a soft teardrop."""
    bm = bmesh.new()
    for pos, d, w, dp, L, tip in items:
        d = Vector(d).normalized()
        q = d.to_track_quat('Z', 'Y')
        M = Matrix.Translation(Vector(pos)) @ q.to_matrix().to_4x4()
        r = bmesh.ops.create_cube(bm, size=1.0)
        for v in r['verts']:
            top = v.co.z > 0
            s = tip if top else 1.0
            v.co = M @ Vector((v.co.x * w * s, v.co.y * dp * s, (v.co.z + 0.5) * L - 0.04))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = level; s.render_levels = level
    return bh2._link(o, parent)


def blobs(name, items, m, parent):
    """Soft spheres merged into one mesh (afro, bun). items = [(pos, radius)]."""
    bm = bmesh.new()
    for pos, r in items:
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(Vector(pos)))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(m)
    return bh2._link(bpy.data.objects.new(name, me), parent)


class Char:
    pass


def make_char(look='zash', loc=(0, 0, 0), yaw=0):
    L = LOOKS[look]
    c = Char(); c.look = look; c.j = {}; c.f = {}
    n = look
    rnd = random.Random(hash(look) % 1000)
    skin = mat(n + 'skin', hexc(L['skin']), 0.5)
    top = mat(n + 'top', hexc(L['top']), 0.85, bump=0.25, bscale=90)
    top2 = mat(n + 'top2', hexc(L['trim']), 0.8, bump=0.25, bscale=90)
    pants = mat(n + 'pants', hexc(L['pants']), 0.8, bump=0.2, bscale=140)
    shoe = mat(n + 'shoe', hexc(L['shoe']), 0.4)
    sole = mat(n + 'sole', hexc(L['sole']), 0.6)
    hair = hair_mat(n + 'hair', hexc(L['hair']))
    white = mat(n + 'white', (0.9, 0.9, 0.9), 0.7, bump=0.15, bscale=120)
    inner = mat(n + 'inner', hexc(L.get('inner', '#f2efe6')), 0.8, bump=0.15, bscale=120)
    outfit = L['outfit']

    c.root = empty(n + '_root', loc); c.root.rotation_euler = (0, 0, D(yaw))
    s = L['scale']; c.root.scale = (s, s, s); c.s = s
    j = c.j
    j['hips'] = empty(n + '_hips', (0, 0, 0.84), c.root)
    j['spine'] = empty(n + '_spine', (0, 0, 0), j['hips'])
    skirt = 'skirt' in L
    lg = L.get('legs', 'pants')
    legm = pants if lg == 'pants' else skin if lg == 'skin' else mat(n + 'tights', hexc(lg), 0.6)
    for sd, x in (('L', 0.19), ('R', -0.19)):
        h = j['hip' + sd] = empty(n + '_hip' + sd, (x, 0, 0), j['hips'])
        box('thigh', (0.36, 0.36, 0.44), legm, h, off=(0, 0, -0.23), bevel=0.06)
        k = j['kn' + sd] = empty(n + '_kn' + sd, (0, 0, -0.40), h)
        box('shin', (0.355, 0.355, 0.36), legm, k, off=(0, 0, -0.15), bevel=0.06)
        if not skirt:
            box('cuff', (0.375, 0.375, 0.07), pants, k, off=(0, 0, -0.30), bevel=0.02)
        elif lg == 'skin':
            box('sock', (0.365, 0.365, 0.1), white, k, off=(0, 0, -0.27), bevel=0.02)
        box('shoe', (0.37, 0.50, 0.13), shoe, k, off=(0, -0.06, -0.365), bevel=0.05)
        box('sole', (0.38, 0.51, 0.04), sole, k, off=(0, -0.06, -0.425), bevel=0.012)
    if skirt:
        sk = mat(n + 'skirt', hexc(L['skirt']), 0.85, bump=0.3, bscale=100)
        box('pelvis', (0.75, 0.38, 0.2), sk, j['hips'], off=(0, 0, 0.02), bevel=0.06)
        box('skirt', (0.90, 0.56, 0.46), sk, j['hips'], off=(0, 0, -0.14), bevel=0.05, taper=0.86)
    else:
        box('pelvis', (0.75, 0.38, 0.2), pants, j['hips'], off=(0, 0, 0.02), bevel=0.06)
    sp = j['spine']
    box('torso', (0.78, 0.40, 0.78), top, sp, off=(0, 0, 0.39), bevel=0.07)
    if outfit == 'hoodie':
        box('hem', (0.80, 0.47, 0.12), top2, sp, off=(0, 0, 0.05), bevel=0.03)
        box('pocket', (0.44, 0.04, 0.20), top2, sp, off=(0, -0.20, 0.24), bevel=0.02)
        box('hood', (0.62, 0.28, 0.26), top, sp, off=(0, 0.17, 0.76), bevel=0.1)
        box('collar', (0.50, 0.14, 0.10), top2, sp, off=(0, -0.13, 0.775), bevel=0.04)
        for x in (-0.075, 0.075):
            box('string', (0.022, 0.022, 0.24), white, sp, off=(x, -0.212, 0.60), bevel=0.008)
            box('tip', (0.03, 0.03, 0.04), sole, sp, off=(x, -0.212, 0.47), bevel=0.008)
    elif outfit == 'bomber':
        box('hem', (0.80, 0.44, 0.10), top2, sp, off=(0, 0, 0.04), bevel=0.03)
        box('zip', (0.05, 0.03, 0.70), white, sp, off=(0, -0.195, 0.42), bevel=0.01)
        box('collar', (0.52, 0.30, 0.09), top2, sp, off=(0, -0.03, 0.78), bevel=0.04)
        hp = mat(n + 'hp', (0.02, 0.02, 0.022), 0.35)
        for x in (-0.3, 0.3):
            box('hpcup', (0.1, 0.2, 0.2), hp, sp, off=(x, -0.08, 0.86), bevel=0.05)
        box('hpband', (0.6, 0.06, 0.05), hp, sp, off=(0, 0.14, 0.86), bevel=0.02)
    elif outfit == 'open':
        box('inner', (0.34, 0.03, 0.74), inner, sp, off=(0, -0.19, 0.40), bevel=0.01)
        box('heart', (0.16, 0.02, 0.14), white, sp, off=(0, -0.205, 0.46), bevel=0.05)
        box('hem', (0.80, 0.42, 0.06), top2, sp, off=(0, 0, 0.03), bevel=0.02)
        for x in (-0.19, 0.19):
            box('lapel', (0.05, 0.03, 0.74), top2, sp, off=(x, -0.2, 0.40), bevel=0.01)
    elif outfit == 'tee':
        bolt = mat(n + 'bolt', hexc('#ffcf4a'), 0.6)
        box('bolt1', (0.1, 0.02, 0.2), bolt, sp, off=(0.02, -0.2, 0.5), bevel=0.01, rot=(0, D(20), 0))
        box('bolt2', (0.1, 0.02, 0.2), bolt, sp, off=(-0.02, -0.2, 0.36), bevel=0.01, rot=(0, D(20), 0))
        box('neckline', (0.34, 0.2, 0.05), top2, sp, off=(0, -0.05, 0.775), bevel=0.02)
    elif outfit == 'coat':
        box('inner', (0.26, 0.03, 0.5), inner, sp, off=(0, -0.19, 0.52), bevel=0.01)
        for x in (-0.16, 0.16):
            box('lapel', (0.1, 0.035, 0.46), top2, sp, off=(x, -0.2, 0.54), bevel=0.015, rot=(0, D(-12 if x > 0 else 12), 0))
        box('tail', (0.84, 0.46, 0.62), top, j['hips'], off=(0, 0.0, -0.22), bevel=0.06, taper=1.08)
        btn = mat(n + 'btn', (0.5, 0.5, 0.54), 0.3, metal=0.8)
        for z in (0.12, 0.26):
            box('btn', (0.05, 0.03, 0.05), btn, sp, off=(0.08, -0.205, z), bevel=0.02)
        box('psq', (0.12, 0.02, 0.05), mat(n + 'psq', hexc('#8a1a2c'), 0.7), sp, off=(0.22, -0.205, 0.55), bevel=0.01)
        box('collar', (0.6, 0.34, 0.1), top2, sp, off=(0, 0.02, 0.78), bevel=0.04)
    elif outfit == 'blouse':
        box('ruffle', (0.2, 0.04, 0.5), white, sp, off=(0, -0.2, 0.5), bevel=0.02)
        box('brooch', (0.08, 0.03, 0.08), mat(n + 'br', hexc('#5a2f4f'), 0.3), sp, off=(0, -0.22, 0.72), bevel=0.03)
    short = L.get('sleeves') == 'short'
    handm = mat(n + 'glove', hexc(L['gloves']), 0.5) if 'gloves' in L else skin
    band = mat(n + 'band', (0.03, 0.03, 0.035), 0.3)
    for sd, x in (('L', 0.54), ('R', -0.54)):
        sh = j['sh' + sd] = empty(n + '_sh' + sd, (x, 0, 0.68), sp)
        box('uarm', (0.30, 0.31, 0.42), top, sh, off=(0, 0, -0.13), bevel=0.06)
        el = j['el' + sd] = empty(n + '_el' + sd, (0, 0, -0.30), sh)
        box('farm', (0.295, 0.305, 0.30), skin if short else top, el, off=(0, 0, -0.12), bevel=0.06)
        if not short:
            box('cuff', (0.31, 0.32, 0.07), top2, el, off=(0, 0, -0.255), bevel=0.02)
        box('hand', (0.26, 0.27, 0.15), handm, el, off=(0, 0, -0.355), bevel=0.06)
        box('thumb', (0.07, 0.1, 0.09), handm, el, off=(0, -0.15, -0.34), bevel=0.03)
        j['hand' + sd] = el
        j['wr' + sd] = empty(n + '_wr' + sd, (0, 0, -0.3), el)
        if sd == 'L':  # price band on the left wrist
            box('band', (0.325, 0.335, 0.075), band, el, off=(0, 0, -0.2), bevel=0.02)
            c.led = box('led', (0.335, 0.345, 0.03), mat(n + 'led', GREY, 0.3, emit=GREY, estr=1.5), el,
                        off=(0, 0, -0.2), bevel=0.01)
    nk = j['neck'] = empty(n + '_neck', (0, 0, 0.78), sp)
    box('neckm', (0.26, 0.24, 0.12), skin, nk, off=(0, 0, 0.02), bevel=0.04)
    idle = j['idle'] = empty(n + '_idle', (0, 0, 0.38), nk)
    hd = j['head'] = empty(n + '_head', (0, 0, 0), idle)
    HW, HD, HH = 0.72, 0.64, 0.62
    box('headm', (HW, HD, HH), skin, hd, bevel=0.14, seg=6)
    for x in (-HW / 2, HW / 2):
        box('ear', (0.07, 0.12, 0.15), skin, hd, off=(x, 0.02, -0.03), bevel=0.03)
    box('nose', (0.05, 0.04, 0.045), mat(n + 'nose', mix(hexc(L['skin']), (0.8, 0.3, 0.25), 0.12), 0.5), hd,
        off=(0, -HD / 2 - 0.008, -0.075), bevel=0.02)
    tz = HH / 2
    fy = -HD / 2
    hs = L['hairstyle']
    U = rnd.uniform
    if hs == 'anime':
        box('cap', (HW + 0.07, HD + 0.07, 0.30), hair, hd, off=(0, 0.02, tz - 0.07), bevel=0.13, seg=5)
        box('back', (HW + 0.06, 0.26, 0.52), hair, hd, off=(0, HD / 2 - 0.08, 0.02), bevel=0.11, seg=4)
        it = []
        # side-swept fringe: wide, blunt, overlapping clumps over the forehead
        for i, x in enumerate((-0.27, -0.09, 0.09, 0.27)):
            ln = (0.2, 0.26, 0.24, 0.19)[i]
            it.append(((x - 0.03, fy + 0.02, tz + 0.03), (0.3 + x * 0.2, -0.1, -1), 0.3, 0.13, ln, 0.6))
        # layered top: big soft clumps lying outward from the crown
        for i in range(8):
            a = i * 2 * math.pi / 8 + 0.3
            it.append(((0.08 * math.cos(a) + 0.02, 0.08 * math.sin(a), tz + 0.08),
                       (math.cos(a) + 0.2, math.sin(a) * 0.9 - 0.1, U(0.08, 0.22)), 0.34, 0.2, U(0.36, 0.43), 0.55))
        for a in (0.9, 3.9):  # two soft lifted tufts so it is tousled, not flat
            it.append(((0.14 * math.cos(a), 0.12 * math.sin(a), tz + 0.12),
                       (math.cos(a) * 0.8 + 0.3, math.sin(a) * 0.5, 0.75), 0.24, 0.17, 0.22, 0.5))
        for sx in (-1, 1):  # sideburn clumps
            it.append(((sx * (HW / 2 + 0.015), -0.17, tz - 0.0), (sx * 0.05, -0.08, -1), 0.11, 0.24, 0.36, 0.55))
            it.append(((sx * (HW / 2 + 0.02), 0.05, tz - 0.0), (sx * 0.08, 0.05, -1), 0.11, 0.26, 0.42, 0.55))
        for i in range(4):  # nape
            x = -0.27 + i * 0.18
            it.append(((x, HD / 2 + 0.03, 0.02), (x * 0.2, 0.2, -1), 0.22, 0.14, U(0.32, 0.38), 0.55))
        locks('locks', it, hair, hd)
    elif hs == 'afro':
        box('cap', (HW + 0.05, HD + 0.05, 0.24), hair, hd, off=(0, 0.02, tz - 0.06), bevel=0.1, seg=4)
        it = []
        for i in range(70):
            a = U(0, 6.283); el_ = U(0.05, 1.5)
            R = 0.36
            p = (R * math.cos(a) * math.cos(el_) * 1.12, R * math.sin(a) * math.cos(el_) * 1.02 + 0.05,
                 tz + 0.05 + R * 0.72 * math.sin(el_))
            if p[1] < fy + 0.04 and p[2] < tz + 0.06:
                continue
            it.append((p, U(0.11, 0.16)))
        o = blobs('afro', it, mat(n + 'afro', hexc(L['hair']), 0.75, bump=0.6, bscale=55), hd)
        box('hband', (HW + 0.07, HD + 0.07, 0.07), mat(n + 'hb', (0.01, 0.01, 0.012), 0.4), hd, off=(0, 0.01, tz - 0.03), bevel=0.03)
    elif hs == 'ponytail':
        box('cap', (HW + 0.07, HD + 0.07, 0.30), hair, hd, off=(0, 0.02, tz - 0.07), bevel=0.13, seg=5)
        box('back', (HW + 0.06, 0.24, 0.5), hair, hd, off=(0, HD / 2 - 0.08, 0.03), bevel=0.11, seg=4)
        it = []
        for i in range(7):  # neat bangs
            x = -0.3 + i * 0.1
            it.append(((x, fy, tz + 0.0), (0.1 - abs(x) * 0.1, -0.12, -1), 0.15, 0.1, 0.17 + 0.02 * math.cos(i * 2.1), 0.65))
        for sx in (-1, 1):
            it.append(((sx * (HW / 2 + 0.015), -0.18, tz - 0.02), (sx * 0.06, -0.1, -1), 0.1, 0.16, 0.42, 0.25))
        it.append(((0, HD / 2 + 0.05, tz - 0.02), (0, 0.9, 0.45), 0.2, 0.2, 0.3, 0.8))       # ponytail base
        it.append(((0, HD / 2 + 0.3, tz + 0.08), (0, 0.45, -1), 0.27, 0.24, 0.62, 0.2))     # ponytail fall
        locks('locks', it, hair, hd)
        box('tie', (0.2, 0.1, 0.2), mat(n + 'tie', hexc('#ff6fa5'), 0.5), hd, off=(0, HD / 2 + 0.22, tz + 0.1), bevel=0.04)
        gold = mat(n + 'gold', (0.95, 0.65, 0.12), 0.3, metal=0.9)
        for x in (-HW / 2 - 0.03, HW / 2 + 0.03):
            box('earring', (0.06, 0.06, 0.06), gold, hd, off=(x, -0.02, -0.15), bevel=0.025)
    elif hs == 'backcap':
        box('buzz', (HW + 0.03, HD + 0.03, 0.3), mat(n + 'buzz', hexc(L['hair']), 0.9, bump=0.8, bscale=300), hd,
            off=(0, 0.01, tz - 0.12), bevel=0.1, seg=4)
        cap = mat(n + 'cap', hexc(L['cap']), 0.75, bump=0.3, bscale=120)
        box('capc', (HW + 0.09, HD + 0.09, 0.26), cap, hd, off=(0, 0.02, tz - 0.03), bevel=0.12, seg=5)
        box('brim', (0.5, 0.34, 0.04), cap, hd, off=(0, HD / 2 + 0.18, tz - 0.12), bevel=0.02)
        box('strap', (0.3, 0.03, 0.09), mat(n + 'strap', (0.9, 0.9, 0.9), 0.6), hd, off=(0, fy - 0.045, tz - 0.08), bevel=0.02)
    elif hs == 'slick':
        box('cap', (HW + 0.05, HD + 0.06, 0.26), hair, hd, off=(0, 0.02, tz - 0.07), bevel=0.11, seg=5)
        box('back', (HW + 0.04, 0.2, 0.4), hair, hd, off=(0, HD / 2 - 0.07, 0.06), bevel=0.09, seg=4)
        it = []
        for i in range(6):  # combed straight back
            x = -0.27 + i * 0.108
            it.append(((x, fy + 0.02, tz + 0.02), (x * 0.15, 1, 0.16), 0.15, 0.1, 0.62, 0.55))
        locks('locks', it, hair, hd)
        gt = mat(n + 'goatee', hexc('#8a8a90'), 0.8, bump=0.6, bscale=250)
        box('goatee', (0.2, 0.05, 0.12), gt, hd, off=(0, fy - 0.012, -0.265), bevel=0.03)
    elif hs == 'bun':
        box('cap', (HW + 0.06, HD + 0.06, 0.28), hair, hd, off=(0, 0.02, tz - 0.07), bevel=0.12, seg=5)
        box('back', (HW + 0.05, 0.22, 0.44), hair, hd, off=(0, HD / 2 - 0.07, 0.05), bevel=0.1, seg=4)
        blobs('bun', [((0, 0.12, tz + 0.2), 0.19)], hair, hd)
        gl = mat(n + 'glass', (0.02, 0.02, 0.02), 0.3)
        for sx in (-1, 1):
            for nm, sz, of in (('t', (0.24, 0.02, 0.025), (0, 0, 0.13)), ('b', (0.24, 0.02, 0.025), (0, 0, -0.12)),
                               ('l', (0.025, 0.02, 0.27), (-0.12, 0, 0)), ('r', (0.025, 0.02, 0.27), (0.12, 0, 0))):
                box('g' + nm, sz, gl, hd, off=(sx * 0.155 + of[0], fy - 0.03, 0.02 + of[2]), bevel=0.008)
        box('gbr', (0.08, 0.02, 0.02), gl, hd, off=(0, fy - 0.03, 0.04), bevel=0.006)
    bh2._face(c, L, skin, mat(n + 'brow', mix(hexc(L['hair']), (0, 0, 0), 0.2), 0.6), fy)
    expr(c, 1, 'default', 0)
    return c


def alive(c, t0, t1, seed=0, amt=1.0):
    """Idle life between t0 and t1: breathing bob, tiny head drift, random blinks."""
    rnd = random.Random(seed + hash(c.look) % 97)
    ph = rnd.uniform(0, 6.28)
    idle = c.j['idle']
    t = t0
    while t <= t1 + 4:
        a = ph + (t - t0) * 0.19
        K(idle, 'rotation_euler', t, (D(1.6 * amt * math.sin(a)), D(1.2 * amt * math.sin(a * 0.7 + 1)),
                                      D(2.2 * amt * math.sin(a * 0.53 + 2))), 0)
        K(idle, 'location', t, (0, 0, 0.38 + 0.006 * amt * math.sin(a * 1.3)), 0)
        t += 4
    t = t0 + rnd.randint(8, 30)
    while t < t1 - 6:
        if getattr(c, 'noblink', False):
            break
        blink(c, t); t += rnd.randint(28, 60)


def led(c, t, col, strength=4.0):
    """Change the wrist band colour from frame t on (snaps, no fade)."""
    m = c.led.data.materials[0]
    b = m.node_tree.nodes['Principled BSDF']
    prev = getattr(c, 'ledprev', None)
    steps = ([(t - 1, prev[0], prev[1])] if prev and t > 1 else []) + [(t, col, strength)]
    for tt, cc, ss in steps:
        for inp in ('Emission Color', 'Base Color'):
            b.inputs[inp].default_value = (*cc, 1)
            b.inputs[inp].keyframe_insert('default_value', frame=tt)
        b.inputs['Emission Strength'].default_value = ss
        b.inputs['Emission Strength'].keyframe_insert('default_value', frame=tt)
    c.ledprev = (col, strength)


def _vis(g, t, on):
    for o in [g] + list(g.children_recursive):
        o.hide_render = not on
        o.keyframe_insert('hide_render', frame=t)


class Holo:
    """Floating price hologram that follows a joint but always faces the camera side."""

    def __init__(self, target, off=(0, 0, 0.42), size=0.2, yaw=0):
        self.h = empty('holo')
        con = self.h.constraints.new('COPY_LOCATION'); con.target = target
        self.o = empty('holo_o', off, self.h)
        self.o.rotation_euler = (0, 0, D(yaw))
        self.size = size; self.items = []; self.n = 0

    def set(self, t, body, col, pop=True, glow=1.6, scale=1.0):
        """From frame t show `body` (hides whatever was showing)."""
        for g in self.items:   # swap by render visibility: motion blur cannot smear it
            _vis(g, t, False)
        self.n += 1
        g = empty('hg%d' % self.n, (0, 0, 0), self.o)
        if body:
            sz = self.size * scale
            m = mat('holo%d_%s' % (self.n, body), col, 0.4, emit=col, estr=glow)
            tx = text(body, m, (0, -0.02, 0), sz, g)
            tx.data.bevel_depth = 0.0015; tx.data.extrude = 0.006
            w = max(0.3, len(body) * sz * 0.7 + sz * 0.7)
            pm = mat('plate%d' % self.n, (0.01, 0.012, 0.02), 0.25)
            box('plate', (w, 0.03, sz * 1.5), pm, g, off=(0, 0.02, 0), bevel=0.012)
            box('edge', (w + 0.03, 0.02, sz * 1.5 + 0.03), m, g, off=(0, 0.035, 0), bevel=0.012)
        _vis(g, 0, False); _vis(g, t, True)
        if pop:
            pop_in(g, t)
        self.items.append(g)
        return g

    def roll(self, t0, t1, fmt, v0, v1, col, final=None, step=2):
        """Count from v0 to v1 between t0 and t1 (eased), then pop the final text."""
        t = t0
        first = True
        while t < t1:
            f = (t - t0) / max(1, t1 - t0)
            v = v0 + (v1 - v0) * (f ** 2.2)
            self.set(t, fmt(v), col, pop=first)
            first = False
            t += step
        self.set(t1, final or fmt(v1), col, pop=True)


def inr(v):
    """Indian digit grouping: 1200000 -> ₹12,00,000."""
    s = str(int(round(v)))
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:]); head = head[:-2]
        if head:
            parts.insert(0, head)
        s = ','.join(parts + [tail])
    return '₹' + s


def whip_in(cam, tgt, t, d=(-2.5, 0, 0), n=4):
    """Camera arrives with a fast pan over the first n frames (motion blur sells the cut)."""
    lt = tuple(tgt.location)
    K(tgt, 'location', t, (lt[0] + d[0], lt[1] + d[1], lt[2] + d[2]), 0)
    K(tgt, 'location', t + n, lt, 0)


def whip_out(cam, tgt, t, d=(2.5, 0, 0), n=4):
    """Camera leaves with a fast pan over the last n frames before t."""
    bpy.context.scene.frame_set(t - n)
    bpy.context.view_layer.update()
    lt = tuple(tgt.location)
    for i in range(n + 1):
        f = (i / n) ** 2
        K(tgt, 'location', t - n + i, (lt[0] + d[0] * f, lt[1] + d[1] * f, lt[2] + d[2] * f), 0, 'LINEAR')


# ---------------------------------------------------------------- set
def hallway(mood='day', door_open=False):
    """School corridor along +Y. x in -2.6..2.6, y in -9..16, 3.4 m high."""
    cold = mood == 'cold'
    W, H, Y0, Y1 = 2.6, 3.4, -9.0, 16.0
    wall = mat('wall', hexc('#e8dcc4' if not cold else '#aab0bd'), 0.9, bump=0.05, bscale=200)
    wall2 = mat('wall2', hexc('#5f8fb0' if not cold else '#4a5a72'), 0.8)
    trim = mat('trim', hexc('#f6f1e6'), 0.5)
    # floor: glossy checker tiles
    fm = bpy.data.materials.new('floor'); fm.use_nodes = True
    nt = fm.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 0.22
    tc = nt.nodes.new('ShaderNodeTexCoord'); ch = nt.nodes.new('ShaderNodeTexChecker')
    ch.inputs['Scale'].default_value = 1.25
    ch.inputs['Color1'].default_value = (*hexc('#d8cdb8'), 1); ch.inputs['Color2'].default_value = (*hexc('#b9ab92'), 1)
    nt.links.new(tc.outputs['Object'], ch.inputs['Vector']); nt.links.new(ch.outputs['Color'], b.inputs['Base Color'])
    L_ = Y1 - Y0; cy = (Y0 + Y1) / 2
    box('floor', (2 * W, L_, 0.2), fm, loc=(0, cy, -0.1), bevel=0)
    box('ceil', (2 * W, L_, 0.2), wall, loc=(0, cy, H + 0.1), bevel=0)
    for sx in (-1, 1):
        box('wall', (0.2, L_, H), wall, loc=(sx * (W + 0.1), cy, H / 2), bevel=0)
        box('stripe', (0.03, L_, 0.5), wall2, loc=(sx * (W - 0.005), cy, 2.45), bevel=0)
        box('skirting', (0.05, L_, 0.12), trim, loc=(sx * (W - 0.02), cy, 0.06), bevel=0.01)
    box('endwall', (2 * W, 0.2, H), wall, loc=(0, Y0 - 0.1, H / 2), bevel=0)
    # far wall with a double door
    dw, dh = 1.9, 2.5
    box('fw1', (W - dw / 2, 0.2, H), wall, loc=(-(W + dw / 2) / 2, Y1, H / 2), bevel=0)
    box('fw2', (W - dw / 2, 0.2, H), wall, loc=((W + dw / 2) / 2, Y1, H / 2), bevel=0)
    box('fw3', (dw, 0.2, H - dh), wall, loc=(0, Y1, (H + dh) / 2), bevel=0)
    glow = mat('outside', (1, 1, 1), 1.0, emit=(1.0, 0.9, 0.75) if not cold else (0.75, 0.85, 1.0), estr=14.0 if door_open else 5.0)
    box('outside', (6, 0.1, 5), glow, loc=(0, Y1 + 2.2, 2), bevel=0)
    doorm = mat('door', hexc('#8a3f32' if not cold else '#5a3038'), 0.5)
    for sx in (-1, 1):
        ang = D(100) * sx if door_open else 0
        piv = empty('dpiv', (sx * dw / 2, Y1 - 0.08, 0)); piv.rotation_euler = (0, 0, -ang)
        box('dleaf', (dw / 2 - 0.02, 0.07, dh), doorm, piv, off=(-sx * dw / 4, 0, dh / 2), bevel=0.02)
        box('dwin', (0.42, 0.09, 0.7), glow if not door_open else doorm, piv, off=(-sx * dw / 4, 0, 1.75), bevel=0.02)
        box('dbar', (0.5, 0.12, 0.06), mat('bar%d' % sx, (0.7, 0.7, 0.72), 0.3, metal=0.9), piv, off=(-sx * dw / 4, -0.03, 1.05), bevel=0.02)
    box('exit', (0.6, 0.06, 0.22), mat('exit', (0.1, 0.9, 0.3), 0.4, emit=(0.1, 1.0, 0.3), estr=3.0), loc=(0, Y1 - 0.14, dh + 0.3), bevel=0.02)
    # lockers both sides
    cols = ['#3f7fbf', '#3a72ad'] if not cold else ['#3a5578', '#34506f']
    lm = [mat('lock%d' % i, hexc(cc), 0.38, metal=0.35) for i, cc in enumerate(cols)]
    dark = mat('lvent', (0.03, 0.04, 0.06), 0.5)
    steel = mat('steel', (0.75, 0.75, 0.78), 0.3, metal=0.9)
    y = Y0 + 0.6; i = 0
    while y < Y1 - 1.2:
        for sx in (-1, 1):
            x = sx * (W - 0.24)
            box('lk', (0.46, 0.58, 2.0), lm[i % 2], loc=(x, y, 1.0), bevel=0.02)
            box('lv', (0.02, 0.34, 0.16), dark, loc=(x - sx * 0.235, y, 1.62), bevel=0.005)
            box('lh', (0.04, 0.05, 0.16), steel, loc=(x - sx * 0.245, y + 0.18, 1.05), bevel=0.01)
        y += 0.6; i += 1
    box('ltopL', (0.5, L_ - 1.6, 0.06), steel, loc=(-(W - 0.24), cy - 0.2, 2.03), bevel=0.01)
    box('ltopR', (0.5, L_ - 1.6, 0.06), steel, loc=((W - 0.24), cy - 0.2, 2.03), bevel=0.01)
    # posters and notice board above the lockers
    pc = ['#e6b84a', '#d9534a', '#7fbf8a', '#f2f2f2', '#8a5bd9', '#e98a3a']
    rnd = random.Random(4)
    for k in range(14):
        sx = -1 if k % 2 else 1
        yy = Y0 + 1.5 + k * 1.7
        w_, h_ = rnd.uniform(0.5, 0.9), rnd.uniform(0.45, 0.7)
        box('poster', (0.02, w_, h_), mat('post%d' % k, hexc(pc[k % 6]), 0.7), loc=(sx * (W - 0.012), yy, 2.75), bevel=0)
        box('pin', (0.025, w_ * 0.6, h_ * 0.18), mat('postb%d' % k, hexc('#2a2a30'), 0.7), loc=(sx * (W - 0.022), yy, 2.8), bevel=0)
    # ceiling light panels
    e = (1.0, 0.95, 0.85) if not cold else (0.6, 0.72, 1.0)
    pan = mat('panel', (1, 1, 1), 0.5, emit=e, estr=3.0 if not cold else 1.4)
    for yy in range(-7, 16, 3):
        box('panel', (1.2, 0.5, 0.04), pan, loc=(0, yy, H - 0.02), bevel=0.01)
    for yy in (-6, 0, 6, 12):
        light('AREA', (0, yy, H - 0.15), 190 if not cold else 70, e, 2.4, target=(0, yy, 0))
    if not cold:   # warm low sun raking in from high windows on the left
        light('SUN', (-6, -4, 6), 3.6, (1.0, 0.8, 0.55), 2.0, target=(1.5, 3, 0.5))
        light('AREA', (0, -6.5, 2.4), 110, (0.85, 0.92, 1.0), 4, target=(0, 2, 1.3))
    else:
        light('AREA', (0, -6.5, 2.4), 60, (0.6, 0.7, 1.0), 4, target=(0, 2, 1.3))
        light('AREA', (0, Y1 - 1.5, 2.6), 900, (0.8, 0.88, 1.0), 2.0, target=(0, 4, 1.0))
    return dict(W=W, H=H, door=(0, Y1, 0))
