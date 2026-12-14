"""Blockheads episode "STAIRS Pay You" - built and rendered fully in Blender (bpy), no laptop.
  python3 ep.py <shot> render            render all frames of a shot to fr/<shot>/ (resumable)
  python3 ep.py <shot> still <frame>     one PNG to stills/
  python3 ep.py all events               write events.json (pop / sfx times) without rendering
"""
import bpy, sys, math, random, json, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(f'{HERE}/voice/timeline.json'))
IDS = [s['id'] for s in TL]
START = {s['id']: s['start'] for s in TL}
START['s01'] = 0.0
END_T = TL[-1]['end'] + 0.7
DUR = {sid: (START[IDS[i + 1]] if i + 1 < len(IDS) else END_T) - START[sid] for i, sid in enumerate(IDS)}
FPS = 24
R = math.radians
RUN, RISE = 1.4, 0.7
EVENTS = []
SHOT = None
sc = None


def F(t):
    return 1 + t * FPS


def P(i):
    return Vector((i * RUN, 0, i * RISE))


def hexc(h):
    h = h.lstrip('#')
    return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))


def reset(world):
    global sc, FONT
    FONT = None; PM.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 12
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    sc.render.use_persistent_data = not os.environ.get('BH_NOPERSIST')
    sc.render.resolution_x, sc.render.resolution_y = 720, 1280
    sc.render.fps = FPS
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'Medium High Contrast'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (*world, 1)
    random.seed(11)


def mat(name, col, rough=0.6, emit=None, estr=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = estr
    return m


def fade_mat(name, col, void, d0, d1, rough=0.7):
    """Colour that fades into the void colour with distance from camera (cheap fake fog)."""
    m = mat(name, col, rough); nt = m.node_tree
    out = nt.nodes['Material Output']; b = nt.nodes['Principled BSDF']
    cd = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = d0; mr.inputs['From Max'].default_value = d1
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*void, 1)
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(cd.outputs['View Z Depth'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], mx.inputs['Fac'])
    nt.links.new(b.outputs['BSDF'], mx.inputs[1]); nt.links.new(em.outputs['Emission'], mx.inputs[2])
    nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
    return m


def box(name, size, loc, m, parent=None, bevel=0.06, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.location = loc; o.rotation_euler = rot; o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = 2
    if parent: o.parent = parent
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc
    if parent: e.parent = parent
    return e


def key(o, prop, t, val, linear=False):
    pe = bpy.context.preferences.edit
    pe.keyframe_new_interpolation_type = 'LINEAR' if linear else 'BEZIER'
    setattr(o, prop, val); o.keyframe_insert(prop, frame=F(t))
    pe.keyframe_new_interpolation_type = 'BEZIER'


def light(kind, loc, energy, col, size=4, rot=(0, 0, 0), parent=None):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = col
    if kind == 'AREA': d.size = size
    elif kind == 'POINT': d.shadow_soft_size = 0.5
    o = bpy.data.objects.new('L', d); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    if parent: o.parent = parent
    return o


def camera(keys, lens=38, parent=None):
    """keys = [(t, cam_loc, target_loc), ...]"""
    cd = bpy.data.cameras.new('cam'); cd.lens = lens; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    tgt = empty('tgt')
    if parent: cam.parent = parent; tgt.parent = parent
    c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    for t, cl, tl in keys:
        key(cam, 'location', t, cl); key(tgt, 'location', t, tl)
    return cam


FONT = None
PM = {}


def pop(text, loc, t, size=1.0, col='g', life=1.3, rise=1.0, parent=None, sfx=True):
    global FONT
    if FONT is None:
        FONT = bpy.data.fonts.load('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf')
    if sfx: EVENTS.append({'t': round(START[SHOT] + t, 3), 'k': 'ching' if col == 'g' else 'bad'})
    if sc is None: return
    k = col
    if k not in PM:
        PM[k] = mat('pop' + col, (0.02, 0.8, 0.12), 0.4, (0.02, 1, 0.12), 1.8) if col == 'g' else \
            mat('pop' + col, (1, 0.03, 0.03), 0.4, (1, 0.03, 0.03), 2.2)
    cu = bpy.data.curves.new(text, 'FONT'); cu.body = text; cu.font = FONT
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = 0.07; cu.size = size
    o = bpy.data.objects.new(text, cu); sc.collection.objects.link(o); o.data.materials.append(PM[k])
    if parent: o.parent = parent
    c = o.constraints.new('TRACK_TO'); c.target = sc.camera; c.track_axis = 'TRACK_Z'; c.up_axis = 'UP_Y'
    loc = Vector(loc)
    key(o, 'scale', t - 0.04, (0, 0, 0)); key(o, 'scale', t + 0.16, (1.35,) * 3); key(o, 'scale', t + 0.3, (1, 1, 1))
    key(o, 'location', t, loc); key(o, 'location', t + life, loc + Vector((0, 0, rise)))
    key(o, 'scale', t + life - 0.2, (1, 1, 1)); key(o, 'scale', t + life, (0, 0, 0))
    return o


# ------------------------------------------------------------------ characters
def make_char(look='zash'):
    c = {}
    zash, mom, mon = look == 'zash', look == 'mom', look == 'monster'
    black = mat('black', (0.012, 0.012, 0.014), 0.55)
    white = mat('white', (0.9, 0.9, 0.9), 0.5)
    eyew = mat('eyew', (1, 1, 1), 0.3, (1, 1, 1), 0.6)
    if zash:
        skin = mat('skin', hexc('#e2bd9c'), 0.7)
        hairm = mat('hair', (0.008, 0.008, 0.01), 0.35)
        top = mat('jacket', (0.2, 0.2, 0.2), 0.9); nt = top.node_tree
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 14; n.inputs['Detail'].default_value = 8
        cr = nt.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].position = 0.38; cr.color_ramp.elements[0].color = (0.015, 0.015, 0.018, 1)
        cr.color_ramp.elements[1].position = 0.7; cr.color_ramp.elements[1].color = (0.42, 0.42, 0.45, 1)
        nt.links.new(n.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
        pants = mat('pants', (0.012, 0.012, 0.014), 0.7); nt = pants.node_tree
        v = nt.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 3.2
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, 1.6, 0.45)
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 5
        mx = nt.nodes.new('ShaderNodeMixRGB'); mx.inputs['Fac'].default_value = 0.22
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], mx.inputs['Color1'])
        nt.links.new(nz.outputs['Color'], mx.inputs['Color2']); nt.links.new(mx.outputs['Color'], v.inputs['Vector'])
        cr = nt.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].position = 0.0; cr.color_ramp.elements[0].color = (0.85, 0.85, 0.85, 1)
        cr.color_ramp.elements[1].position = 0.02; cr.color_ramp.elements[1].color = (0.012, 0.012, 0.014, 1)
        nt.links.new(v.outputs['Distance'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
        shoe = white
    elif mom:
        skin = mat('mskin', hexc('#ecc7a8'), 0.7)
        hairm = mat('mhair', hexc('#4a2a18'), 0.4)
        top = mat('cardigan', hexc('#b5545c'), 0.85)
        pants = mat('skirt', hexc('#3b3550'), 0.8)
        shoe = mat('mshoe', hexc('#6a3a2a'), 0.5)
    else:
        skin = top = pants = shoe = hairm = mat('mon', (0.004, 0.004, 0.006), 0.25)

    root = empty('root'); hips = empty('hips', (0, 0, 2.0), root)
    box('torso', (2, 1, 2), (0, 0, 1.0), top, hips)
    if zash:
        box('zip', (0.08, 0.05, 1.9), (0, -0.5, 1.0), black, hips, bevel=0)
        box('collar', (1.5, 1.1, 0.35), (0, 0, 2.05), black, hips, bevel=0.1)
    if mom:
        box('shirt', (0.7, 0.05, 1.9), (0, -0.5, 1.0), white, hips, bevel=0)
    legs, arms = [], []
    al = 2.6 if mon else 1.6
    for sx in (-1, 1):
        p = empty('leg', (0.5 * sx, 0, 0.0), hips)
        box('legm', (0.98, 1.05, 1.75), (0, 0, -0.9), pants, p, bevel=0.08)
        box('shoe', (1.02, 1.35, 0.4), (0, -0.14, -1.8), shoe, p, bevel=0.1)
        legs.append(p)
        a = empty('arm', (1.5 * sx, 0, 1.75), hips)
        box('armm', (0.98, 0.98, al), (0, 0, -al / 2 + 0.25), top, a, bevel=0.08)
        box('hand', (0.9, 0.9, 0.42), (0, 0, -al + 0.1), skin, a, bevel=0.1)
        arms.append(a)
    neck = empty('neck', (0, 0, 2.05), hips)
    box('head', (1.5, 1.4, 1.35), (0, 0, 0.75), skin, neck, bevel=0.22)
    c.update(root=root, hips=hips, legs=legs, arms=arms, neck=neck, eyes=[], mouth=None)
    if mon:
        red = mat('red', (1, 0, 0), 0.3, (1, 0.02, 0.02), 30)
        for sx in (-1, 1):
            box('reye', (0.34, 0.06, 0.16), (0.36 * sx, -0.71, 0.7), red, neck, bevel=0, rot=(0, R(-14 * sx), 0))
        return c
    if zash:
        box('hoodback', (1.9, 0.5, 1.75), (0, 0.72, 0.8), black, neck, bevel=0.2)
        box('hoodtop', (1.9, 1.2, 0.4), (0, 0.3, 1.6), black, neck, bevel=0.18)
        for sx in (-1, 1):
            box('hoodside', (0.3, 1.0, 1.7), (0.86 * sx, 0.4, 0.8), black, neck, bevel=0.14)
        for i in range(9):
            ln = random.uniform(0.3, 0.5)
            box('fr', (0.2, 0.12, ln), (-0.68 + i * 0.17, -0.74, 1.46 - ln / 2), hairm, neck, bevel=0.03, rot=(R(-6), R(random.uniform(-28, 28)), 0))
        for i in range(8):
            box('tuft', (0.28, 0.28, 0.6), (random.uniform(-0.6, 0.6), random.uniform(-0.75, -0.35), 1.52), hairm, neck, bevel=0.05,
                rot=(R(random.uniform(-70, -25)), R(random.uniform(-40, 40)), 0))
        for sx in (-1, 1):
            box('sideh', (0.16, 0.3, 0.95), (0.72 * sx, -0.62, 0.85), hairm, neck, bevel=0.04, rot=(0, R(6 * sx), 0))
    else:  # mom: long hair + earrings
        box('hairtop', (1.66, 1.56, 0.45), (0, 0.02, 1.36), hairm, neck, bevel=0.18)
        box('hairback', (1.7, 0.5, 2.3), (0, 0.6, 0.35), hairm, neck, bevel=0.2)
        for sx in (-1, 1):
            box('hairside', (0.22, 1.0, 1.9), (0.78 * sx, 0.1, 0.5), hairm, neck, bevel=0.1)
            box('ear', (0.1, 0.14, 0.26), (0.9 * sx, -0.45, 0.3), mat('gold', hexc('#e8b830'), 0.25), neck, bevel=0.04)
        box('fringe', (1.5, 0.12, 0.42), (0.18, -0.72, 1.2), hairm, neck, bevel=0.05, rot=(0, R(-12), 0))
    for sx in (-1, 1):
        e = empty('eye', (0.36 * sx, -0.71, 0.66), neck)
        box('eyeb', (0.3, 0.03, 0.26), (0, 0, 0), black, e, bevel=0)
        box('eyehl', (0.09, 0.035, 0.09), (-0.07, -0.005, 0.06), eyew, e, bevel=0)
        lid = box('lid', (0.34, 0.04, 0.14), (0, -0.01, 0.12 if zash else 0.3), skin, e, bevel=0)
        if mom: box('lash', (0.36, 0.035, 0.05), (0, -0.004, 0.15), black, e, bevel=0)
        c['eyes'].append((e, lid))
        if zash:
            gx = 0.36 * sx
            for (w_, h_, dx, dz) in [(0.56, 0.06, 0, 0.23), (0.56, 0.06, 0, -0.23), (0.06, 0.52, -0.25, 0), (0.06, 0.52, 0.25, 0)]:
                box('gl', (w_, 0.05, h_), (gx + dx, -0.77, 0.66 + dz), black, neck, bevel=0)
    if zash: box('bridge', (0.2, 0.05, 0.06), (0, -0.77, 0.7), black, neck, bevel=0)
    c['mouth'] = box('mouth', (0.2, 0.03, 0.05), (0, -0.715, 0.24), mat('mouth', hexc('#c4423f') if mom else (0.15, 0.03, 0.03)), neck, bevel=0)
    if mom: c['mouth'].scale = (2.2, 1, 1.6)
    fl = light('POINT', (0, -5.5, 4.6), 600, (1.0, 0.95, 0.9), parent=root); fl.data.shadow_soft_size = 2.0
    return c


def add_phone(c, col=(0.1, 1, 0.35)):
    black = mat('pb', (0.012, 0.012, 0.014), 0.4)
    scr = mat('screen', (0.02, 0.02, 0.02), 0.2, col, 0.05)
    ph = box('phone', (0.62, 0.1, 1.1), (0, -0.52, -1.5), black, c['arms'][0], bevel=0.04)
    box('scr', (0.54, 0.02, 1.0), (0, -0.06, 0), scr, ph, bevel=0)
    c['phone'] = ph; c['screen'] = scr.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    return ph


def face(c, t, wide=1.0, lid=0.12, mouth=(1, 1)):
    for e, l in c['eyes']:
        key(e, 'scale', t, (1 + (wide - 1) * 0.5, 1, wide)); key(l, 'location', t, (0, -0.01, lid))
    key(c['mouth'], 'scale', t, (mouth[0], 1, mouth[1]))


SHOCK = dict(wide=1.5, lid=0.32, mouth=(1.3, 5))
CHILL = dict(wide=1.0, lid=0.12, mouth=(1, 1))
HAPPY = dict(wide=1.2, lid=0.3, mouth=(2.6, 2.5))
TIRED = dict(wide=0.8, lid=0.06, mouth=(1.6, 3))


def pose(c, t, armL=(0, 0, 0), armR=(0, 0, 0), neck=(0, 0, 0), legL=None, legR=None):
    key(c['arms'][0], 'rotation_euler', t, tuple(R(a) for a in armL))
    key(c['arms'][1], 'rotation_euler', t, tuple(R(a) for a in armR))
    key(c['neck'], 'rotation_euler', t, tuple(R(a) for a in neck))
    if legL is not None: key(c['legs'][0], 'rotation_euler', t, (R(legL), 0, 0))
    if legR is not None: key(c['legs'][1], 'rotation_euler', t, (R(legR), 0, 0))


def climb(c, t0, t1, i0, n, arms=True, hop=0.3, yaw=90, rig=None, y=0.0):
    """n steps up the stairs between t0 and t1, starting on step i0. Returns end step."""
    d = (t1 - t0) / n
    key(c['root'], 'rotation_euler', t0, (0, 0, R(yaw)))
    off = Vector((0, y, 0))
    for k in range(n):
        a, m, b = t0 + k * d, t0 + (k + 0.5) * d, t0 + (k + 1) * d
        p0, p1 = P(i0 + k) + off, P(i0 + k + 1) + off
        key(c['root'], 'location', a, p0); key(c['root'], 'location', m, (p0 + p1) / 2 + Vector((0, 0, hop + RISE * 0.45)))
        key(c['root'], 'location', b, p1)
        L, O = c['legs'][k % 2], c['legs'][(k + 1) % 2]
        key(L, 'rotation_euler', a, (0, 0, 0)); key(L, 'rotation_euler', m, (R(-55), 0, 0)); key(L, 'rotation_euler', b, (0, 0, 0))
        key(O, 'rotation_euler', a, (0, 0, 0)); key(O, 'rotation_euler', m, (R(22), 0, 0)); key(O, 'rotation_euler', b, (0, 0, 0))
        if arms:
            for j, A in enumerate(c['arms']):
                s = 1 if (j + k) % 2 else -1
                key(A, 'rotation_euler', a, (0, 0, 0)); key(A, 'rotation_euler', m, (R(40 * s), 0, 0)); key(A, 'rotation_euler', b, (0, 0, 0))
    if rig is not None:
        key(rig, 'location', t0, P(i0) + off, linear=True); key(rig, 'location', t1, P(i0 + n) + off, linear=True)
    return i0 + n


# ------------------------------------------------------------------ sets
def stairs(lo, hi, m, edge=None, solid=False, width=4.0):
    out = {}
    for i in range(lo, hi):
        if solid:
            o = box('step', (RUN, width, i * RISE), (i * RUN, 0, i * RISE / 2), m, bevel=0.03)
        else:
            o = box('step', (RUN * 1.02, width, RISE), (i * RUN, 0, i * RISE - RISE / 2), m, bevel=0.04)
        if edge: box('edge', (0.08, width + 0.02, 0.08), (-RUN / 2, 0, RISE / 2 - 0.02), edge, o, bevel=0)
        out[i] = o
    return out


def set_home():
    reset(hexc('#3a2c22'))
    wood = mat('wood', hexc('#9a6a44'), 0.5)
    box('floor', (60, 40, 0.2), (0, 0, -0.1), mat('floor', hexc('#b98a5e'), 0.45), bevel=0)
    box('wall', (60, 0.3, 30), (0, 2.2, 15), mat('wall', hexc('#e9d3ac'), 0.9), bevel=0)
    stairs(1, 15, wood, solid=True)
    box('landing', (8, 4, 14 * RISE), (14 * RUN + 3.3, 0, 7 * RISE), wood, bevel=0.03)
    box('door', (2.2, 0.15, 4.6), (14 * RUN + 3.2, 2.05, 14 * RISE + 2.3), mat('door', hexc('#6b4630'), 0.5), bevel=0.04)
    box('rail', (22, 0.14, 0.16), (9.5, 1.98, 3.2 + 4.75), mat('rail', hexc('#5a3a26'), 0.4), bevel=0.03, rot=(0, -math.atan2(RISE, RUN), 0))
    cols = ['#d9534f', '#3f8fb5', '#e8b830', '#5fae6a']
    for i in range(4):
        x = 2.5 + i * 4.2
        box('pic', (1.5, 0.08, 1.9), (x, 2.02, x * RISE / RUN + 6.4), mat('pic', hexc(cols[i]), 0.6), bevel=0.03)
        box('picf', (1.8, 0.06, 2.2), (x, 2.06, x * RISE / RUN + 6.4), mat('picf', (0.9, 0.9, 0.85), 0.6), bevel=0.03)
    box('rug', (5, 3.4, 0.06), (-3.5, -0.2, 0.03), mat('rug', hexc('#b5545c'), 0.95), bevel=0.02)
    box('plantpot', (1.1, 1.1, 1.2), (-6.5, 1.3, 0.6), mat('pot', hexc('#c9703c'), 0.7), bevel=0.1)
    box('plant', (1.6, 1.6, 2.2), (-6.5, 1.3, 2.3), mat('plant', hexc('#3f8a4a'), 0.8), bevel=0.3)
    light('SUN', (0, 0, 20), 1.1, (1.0, 0.9, 0.78), rot=(R(48), 0, R(28)))
    light('AREA', (6, -14, 10), 1300, (1.0, 0.85, 0.7), 12, (R(62), 0, R(10)))


SKY = hexc('#3b2a5c')


def set_school(top=170):
    reset(SKY)
    box('ground', (400, 400, 0.2), (0, 0, -0.1), fade_mat('grass', hexc('#2f5238'), SKY, 40, 160), bevel=0)
    brick = fade_mat('brick', hexc('#a2503e'), SKY, 60, 200)
    box('school', (60, 10, 16), (0, 34, 8), brick, bevel=0.1)
    win = mat('win', (1, 0.8, 0.4), 0.3, (1, 0.75, 0.35), 1.6)
    for r in range(3):
        for k in range(8):
            box('w', (3, 0.1, 2.4), (-24 + k * 6.8, 28.96, 3.4 + r * 4.6), win, bevel=0)
    for k in range(6):  # trees
        x, y = random.uniform(-60, 60), random.uniform(42, 70)
        box('trunk', (1, 1, 4), (x, y, 2), fade_mat('trunk', hexc('#4a3024'), SKY, 40, 160), bevel=0.1)
        box('leaf', (5, 5, 5), (x, y, 6), fade_mat('leaf', hexc('#2a5a3a'), SKY, 40, 160), bevel=0.6)
    stone = fade_mat('stone', hexc('#b9bccb'), SKY, 25, 190)
    edge = mat('edge', (0.1, 1, 0.5), 0.4, (0.1, 1, 0.45), 2.5)
    st = stairs(1, top, stone, edge)
    light('SUN', (0, 0, 20), 2.4, (1.0, 0.55, 0.3), rot=(R(72), 0, R(-70)))
    light('SUN', (0, 0, 20), 0.8, (0.5, 0.5, 1.0), rot=(R(40), 0, R(40)))
    return st


VOID = (0.004, 0.006, 0.02)


def set_void(lo, hi, follow=None):
    reset(VOID)
    stone = fade_mat('stone', hexc('#9a9eb8'), VOID, 18, 70)
    edge = mat('edge', (0.1, 1, 0.5), 0.4, (0.1, 1, 0.45), 3)
    st = stairs(lo, hi, stone, edge)
    rig = empty('rig')
    light('AREA', (5, -9, 11), 4200, (0.75, 0.82, 1.0), 9, (R(48), 0, R(20)), rig)
    light('AREA', (-6, 6, 8), 1500, (0.5, 0.4, 1.0), 6, (R(-50), 0, R(-140)), rig)
    star = mat('star', (1, 1, 1), 0.5, (0.8, 0.85, 1), 4)
    for k in range(70):
        s = random.uniform(0.08, 0.2)
        box('star', (s, s, s), (lo * RUN + random.uniform(-40, 140), random.uniform(25, 60), lo * RISE + random.uniform(-30, 90)), star, bevel=0)
    return st, rig


# ------------------------------------------------------------------ shots
def s01():  # In this world, stairs PAY you.
    d = DUR['s01']; set_home(); z = make_char(); rig = empty('rig')
    camera([(0, (11, -5.5, 5.5), (1.6, 0, 3.4)), (d, (13.5, -5.5, 7), (4.4, 0, 4.8))])
    face(z, 0, **CHILL); pose(z, 0, neck=(-10, 0, 0))
    climb(z, 0.0, d + 0.1, 0, 4, rig=rig)
    for k in range(4):
        pop('+$1', P(k + 1) + Vector((0, -0.6, 6.1)), 0.3 + k * (d / 4), 1.1, life=0.6)
    face(z, 0.5, **CHILL); face(z, 0.8, **SHOCK); pose(z, 0.5, neck=(-10, 0, 0)); pose(z, 0.9, neck=(8, 0, -20))


def s02():  # One dollar. Every single step.  (feet close-up)
    d = DUR['s02']; set_home(); z = make_char()
    camera([(0, (5.2, -7.5, 2.6), (6.0, 0, 3.3)), (d, (8.0, -7.5, 4.0), (8.8, 0, 4.7))], lens=45)
    climb(z, -0.1, d + 0.2, 3, 4)
    for k in range(4):
        pop('+$1', P(k + 4) + Vector((0.4, -2.2, 1.0)), 0.2 + k * ((d + 0.3) / 4), 0.6, life=0.6, rise=0.7)


def s03():  # I ran up to my room ten times. Easy money.
    d = DUR['s03']; set_home(); z = make_char()
    camera([(0, (9, -21, 6.5), (9, 0, 5.8)), (d, (9.5, -19, 6.5), (9.5, 0, 5.8))])
    face(z, 0, **HAPPY)
    climb(z, 0.0, 1.15, 0, 14, hop=0.15)
    key(z['root'], 'location', 1.18, P(0)); climb(z, 1.2, 2.3, 0, 14, hop=0.15)
    key(z['root'], 'location', 2.33, P(0)); climb(z, 2.35, d + 0.6, 0, 14, hop=0.15)
    for k in range(9):
        pop('+$1', (2 + (k * 5.3) % 16, -2.2, 6.5 + ((k * 5.3) % 16) * 0.5), 0.15 + k * 0.3, 2.0, life=0.7, sfx=(k % 2 == 0))


def s04():  # Mom thought I was exercising.
    d = DUR['s04']; set_home(); m = make_char('mom'); z = make_char()
    m['root'].location = (-3.5, -0.5, 0); m['root'].rotation_euler = (0, 0, R(35))
    camera([(0, (1.5, -9.0, 4.6), (-3.0, 0, 3.9)), (d, (1.2, -8.2, 4.6), (-3.0, 0, 4.0))])
    pose(m, 0, armL=(-20, 0, 12), armR=(-20, 0, -12), neck=(12, 0, 0))
    pose(m, 0.5, armL=(-55, 0, 25), armR=(-55, 0, -25), neck=(16, 0, 6))   # hands together, proud
    pose(m, d, armL=(-58, 0, 25), armR=(-58, 0, -25), neck=(18, 0, -6))
    face(m, 0, wide=1.0, lid=0.3, mouth=(2.2, 1.6)); face(m, 0.5, wide=1.15, lid=0.3, mouth=(3.2, 3.2))
    for k in range(5):
        key(m['hips'], 'location', k * 0.45, (0, 0, 2.0)); key(m['hips'], 'location', k * 0.45 + 0.22, (0, 0, 2.1))
    climb(z, 0.0, d + 0.3, 3, 9, hop=0.2, y=0.6)
    for k in range(3):
        pop('+$1', P(5 + k * 3) + Vector((0, -1.0, 6)), 0.3 + k * 0.6, 0.9, life=0.7)


def s05():  # Then I found a staircase behind the school.
    d = DUR['s05']; set_school(60); z = make_char()
    z['root'].rotation_euler = (0, 0, R(90)); face(z, 0, **CHILL)
    camera([(0, (-26, -8, 4.5), (0, 0, 7)), (d, (-22, -7, 4.2), (2, 0, 9))], lens=30)
    n = 6
    for k in range(n + 1):
        t = k * (d * 0.75 / n); s = 1 if k % 2 else -1
        key(z['root'], 'location', t, (-14 + k * 1.3, 0, 0), linear=True)
        if k == n: s = 0
        pose(z, t, armL=(28 * s, 0, 0), armR=(-28 * s, 0, 0), neck=(4, 0, 0), legL=-30 * s, legR=30 * s)
    pose(z, d, neck=(26, 0, 0), legL=0, legR=0)


def s06():  # No building. Just stairs. Going up.
    d = DUR['s06']; set_school(170); z = make_char()
    z['root'].location = (-3, 0, 0); z['root'].rotation_euler = (0, 0, R(90))
    pose(z, 0, neck=(24, 0, 0)); pose(z, d, neck=(34, 0, 0)); face(z, 0, wide=1.3, lid=0.32, mouth=(1.2, 3))
    camera([(0, (-20, -3.5, 6.0), (8, 0, 9)), (d, (-23, -3.5, 5.0), (14, 0, 21))], lens=24)


def s07():  # Every step here paid a HUNDRED.
    d = DUR['s07']; set_school(60); z = make_char(); rig = empty('rig')
    camera([(0, (10, -4.5, 5.6), (0.8, 0, 3.6)), (d, (12, -4.5, 6.8), (3.4, 0, 4.9))])
    face(z, 0, wide=1.3, lid=0.32, mouth=(1.2, 3)); pose(z, 0, neck=(6, 0, 0))
    climb(z, 0.15, d + 0.1, 0, 3)
    face(z, 0.5, wide=1.3, lid=0.32, mouth=(1.2, 3)); face(z, 0.75, **SHOCK); pose(z, 0.5, neck=(6, 0, 0)); pose(z, 0.85, neck=(10, 0, -24))
    for k in range(3):
        pop('+$100', P(k + 1) + Vector((0, -0.6, 6.3)), 0.45 + k * ((d - 0.1) / 3), 1.0, life=0.55)


def s08():  # So I climbed. For hours.
    d = DUR['s08']; st, rig = set_void(20, 110); z = make_char()
    face(z, 0, **HAPPY)
    camera([(0, (6, -13, 5.5), (1, 0, 3.6)), (d, (8, -11, 6), (1, 0, 3.6))], parent=rig, lens=34)
    climb(z, -0.05, d + 0.1, 40, 7, hop=0.22, rig=rig)
    for k in range(6):
        pop('+$100', (random.uniform(-1, 2.5), -1.0, 6.4 + (k % 2) * 0.9), 0.1 + k * 0.33, 1.6, life=0.5, parent=rig, sfx=(k % 2 == 0))


def s09():  # Ten thousand. Fifty thousand. A MILLION.
    d = DUR['s09']; st, rig = set_void(60, 150); z = make_char()
    face(z, 0, **HAPPY); face(z, 1.6, **HAPPY); face(z, 1.9, wide=1.5, lid=0.32, mouth=(3, 5))
    camera([(0, (10, -4.5, 6.5), (0.5, 0, 4.4)), (d, (8.5, -4, 6.2), (0.5, 0, 4.6))], parent=rig)
    climb(z, -0.05, d + 0.1, 80, 8, hop=0.22, rig=rig)
    pop('$10,000', (0.5, -0.6, 7.3), 0.15, 0.85, life=0.75, rise=0.4, parent=rig)
    pop('$50,000', (0.5, -0.6, 7.3), 0.98, 0.85, life=0.75, rise=0.4, parent=rig)
    pop('$1,000,000', (0.5, -0.6, 7.3), 1.8, 0.7, life=1.2, rise=0.5, parent=rig)


def s10():  # My legs were shaking. So I stopped.
    d = DUR['s10']; st, rig = set_void(90, 180); z = make_char(); i = 120
    rig.location = P(i)
    camera([(0, (9, -4.5, 5.6), (0.3, 0, 3.4)), (d, (7.5, -4, 5.0), (0.3, 0, 3.4))], parent=rig)
    face(z, 0, **TIRED)
    climb(z, -0.1, 1.0, i - 2, 2, hop=0.12)
    pose(z, 1.0, neck=(0, 0, 0)); pose(z, 1.4, armL=(-38, 0, 0), armR=(-38, 0, 0), neck=(-28, 0, 0))   # hands on knees
    key(z['hips'], 'rotation_euler', 1.0, (0, 0, 0)); key(z['hips'], 'rotation_euler', 1.4, (R(-20), 0, 0))
    t = 1.0
    while t < d:   # shaking legs + panting
        s = 1 if int(t * 12) % 2 else -1
        key(z['legs'][0], 'rotation_euler', t, (R(-12), 0, R(5 * s))); key(z['legs'][1], 'rotation_euler', t, (R(-12), 0, R(-5 * s)))
        t += 1 / 12
    for k in range(4):
        key(z['hips'], 'location', 1.2 + k * 0.4, (0, 0, 2.0)); key(z['hips'], 'location', 1.4 + k * 0.4, (0, 0, 1.9))


def s11():  # And my phone buzzed.
    d = DUR['s11']; st, rig = set_void(90, 180); z = make_char(); i = 120; add_phone(z, (1, 0.05, 0.05))
    z['root'].location = P(i); z['root'].rotation_euler = (0, 0, R(90)); rig.location = P(i)
    pose(z, 0, armL=(-80, 0, -18), neck=(-22, 0, 0)); face(z, 0, **TIRED)
    camera([(0, (3.6, -5.2, 4.9), (0.9, -1.0, 3.6)), (d, (3.2, -4.6, 4.8), (0.9, -1.0, 3.6))], parent=rig, lens=42)
    t = 0.25
    while t < d:
        key(z['phone'], 'rotation_euler', t, (0, R(10 if int(t * 24) % 2 else -10), 0)); t += 1 / 24
    EVENTS.append({'t': round(START['s11'] + 0.25, 3), 'k': 'buzz'})
    z['screen'].default_value = 0.05; z['screen'].keyframe_insert('default_value', frame=F(0.2))
    z['screen'].default_value = 4; z['screen'].keyframe_insert('default_value', frame=F(0.35))
    L = light('POINT', (0.9, -1.6, 3.6), 0, (1, 0.1, 0.1), parent=rig)
    L.data.energy = 0; L.data.keyframe_insert('energy', frame=F(0.2)); L.data.energy = 500; L.data.keyframe_insert('energy', frame=F(0.35))
    face(z, 0.3, **TIRED); face(z, 0.6, wide=1.4, lid=0.32, mouth=(1.2, 3))


def s12():  # Minus one thousand. Every second I stood still.
    d = DUR['s12']; st, rig = set_void(90, 180); z = make_char(); i = 120; add_phone(z, (1, 0.05, 0.05))
    z['root'].location = P(i); z['root'].rotation_euler = (0, 0, R(90)); rig.location = P(i)
    z['screen'].default_value = 4
    light('POINT', (0.9, -1.6, 3.6), 500, (1, 0.1, 0.1), parent=rig)
    pose(z, 0, armL=(-80, 0, -18), neck=(-18, 0, 0)); pose(z, 0.5, armL=(-84, 0, -18), neck=(4, 0, -10))
    pose(z, d, armL=(-84, 0, -18), neck=(6, 0, 10))
    face(z, 0, **SHOCK)
    camera([(0, (9, -4.5, 5.6), (0.3, 0, 4.0)), (d, (7, -3.5, 5.4), (0.3, 0, 4.3))], parent=rig)
    for k in range(4):
        pop('-$1,000', (0.2 + (k % 2) * 0.5, -0.6, 7.3), 0.1 + k * 0.85, 0.9, col='r', life=0.75, rise=-0.6, parent=rig)


def s13():  # I turned around to go down.   (music stops)
    d = DUR['s13']; st, rig = set_void(90, 180); z = make_char(); i = 120
    z['root'].location = P(i); rig.location = P(i)
    key(z['root'], 'rotation_euler', 0.3, (0, 0, R(90))); key(z['root'], 'rotation_euler', 1.3, (0, 0, R(270)))
    pose(z, 0, neck=(4, 0, 0)); pose(z, 1.3, neck=(-14, 0, 0)); face(z, 0, **SHOCK)
    camera([(0, (9, -4.5, 5.6), (0.2, 0, 3.8)), (d, (8, -3, 6.8), (-1.0, 0, 3.4))], parent=rig)


def gone_set(i, fall_t=None):
    """Void stairs where everything below step i-1 is gone."""
    st, rig = set_void(i - 1, i + 60)
    rig.location = P(i)
    if fall_t is not None:
        stone = fade_mat('stone2', hexc('#9a9eb8'), VOID, 18, 70)
        for k in range(2, 7):
            o = box('fall', (RUN, 4, RISE), P(i - k) - Vector((0, 0, RISE / 2)), stone, bevel=0.04)
            t = fall_t + (k - 2) * 0.22
            key(o, 'location', t, o.location.copy()); key(o, 'rotation_euler', t, (0, 0, 0))
            key(o, 'location', t + 1.6, o.location + Vector((random.uniform(-2, 2), random.uniform(-2, 2), -34)))
            key(o, 'rotation_euler', t + 1.6, tuple(random.uniform(-3, 3) for _ in range(3)))
    return st, rig


def s14():  # The stairs behind me were gone.
    d = DUR['s14']; i = 120; st, rig = gone_set(i, fall_t=0.0); z = make_char()
    z['root'].location = P(i); z['root'].rotation_euler = (0, 0, R(270))
    pose(z, 0, neck=(-22, 0, 0)); pose(z, 0.8, armL=(-30, 0, -30), armR=(-30, 0, 30), neck=(-26, 0, 0))
    camera([(0, (6.5, -3.2, 9.5), (-6, 0, -3)), (d, (5.5, -2.6, 10.5), (-7, 0, -7))], parent=rig, lens=28)
    EVENTS.append({'t': round(START['s14'] + 0.1, 3), 'k': 'rumble'})


def s15():  # And something was climbing up.
    d = DUR['s15']; i = 120; st, rig = gone_set(i); z = make_char(); m = make_char('monster')
    z['root'].location = P(i); z['root'].rotation_euler = (0, 0, R(270)); pose(z, 0, neck=(-26, 0, 0))
    m['root'].scale = (1.5, 1.5, 1.9); m['root'].rotation_euler = (0, R(-20), R(90))
    key(m['root'], 'location', 0, P(i) + Vector((-30, 0, -24))); key(m['root'], 'location', d, P(i) + Vector((-15, 0, -13)))
    for k in range(8):
        s = 1 if k % 2 else -1; t = k * d / 7
        pose(m, t, armL=(-120 - 30 * s, 0, 0), armR=(-120 + 30 * s, 0, 0), neck=(30, 0, 0), legL=30 * s, legR=-30 * s)
    light('POINT', (0, -3, 6), 900, (1, 0.05, 0.05), parent=m['root'])
    camera([(0, (5.5, -2.6, 10.5), (-7, 0, -7)), (d, (-1.5, -1.5, 5.5), (-14, 0, -10))], parent=rig, lens=28)
    EVENTS.append({'t': round(START['s15'] + 0.1, 3), 'k': 'growl'})


def s16():  # The stairs never paid me to climb. They paid me to never stop.
    d = DUR['s16']; i = 120
    st, rig = set_void(i - 1, i + 60); z = make_char(); m = make_char('monster')
    stone = fade_mat('stone2', hexc('#9a9eb8'), VOID, 18, 70)
    camera([(0, (10.5, -5.5, 8), (-1.2, 0, 2.6)), (d - 0.5, (9.5, -5, 7.5), (-1.6, 0, 2.4)), (d, (3, -4, 3.5), (-5, 0, 1))], parent=rig)
    face(z, 0, **SHOCK)
    n = 16; end = climb(z, 0.0, d + 0.2, i, n, hop=0.2, rig=rig)
    dt = (d + 0.2) / n
    for k in range(-1, n):       # steps crumble right behind him
        o = st[i + k]; t = (k + 2.4) * dt
        key(o, 'location', t, o.location.copy()); key(o, 'location', t + 1.3, o.location + Vector((0, 0, -30)))
        key(o, 'rotation_euler', t, (0, 0, 0)); key(o, 'rotation_euler', t + 1.3, tuple(random.uniform(-2, 2) for _ in range(3)))
    m['root'].parent = rig; m['root'].scale = (1.5, 1.5, 1.9); m['root'].rotation_euler = (0, R(-20), R(90))
    key(m['root'], 'location', 0, (-13, 0.4, -9)); key(m['root'], 'location', d - 0.5, (-6.5, 0.4, -5.0)); key(m['root'], 'location', d, (-3.6, 0.2, -3.0))
    for k in range(16):
        s = 1 if k % 2 else -1; t = k * d / 15
        pose(m, t, armL=(-125 - 35 * s, 0, 0), armR=(-125 + 35 * s, 0, 0), neck=(30, 0, 0), legL=30 * s, legR=-30 * s)
    light('POINT', (0, -3, 6), 1200, (1, 0.05, 0.05), parent=m['root'])
    for k in range(5):
        pop('+$100', (0.3, -0.6, 6.9), 0.3 + k * 0.75, 0.9, life=0.5, parent=rig, sfx=False)
    EVENTS.append({'t': round(START['s16'] + d - 0.45, 3), 'k': 'boom'})


SHOTS = {f.__name__: f for f in (s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16)}

if __name__ == '__main__':
    which, mode = sys.argv[1], sys.argv[2]
    if mode == 'events':
        for sid in IDS:
            SHOT = sid; SHOTS[sid]()
        json.dump({'events': sorted(EVENTS, key=lambda e: e['t']), 'start': START, 'dur': DUR, 'fps': FPS,
                   'frames': {s: round(DUR[s] * FPS) for s in IDS}}, open(f'{HERE}/events.json', 'w'), indent=1)
        print(json.dumps({s: round(DUR[s] * FPS) for s in IDS}), sum(round(DUR[s] * FPS) for s in IDS))
    else:
        SHOT = which; SHOTS[which]()
        n = round(DUR[which] * FPS)
        if mode == 'still':
            f = int(sys.argv[3]); sc.frame_set(f)
            os.makedirs(f'{HERE}/stills', exist_ok=True)
            sc.render.filepath = f'{HERE}/stills/{which}_{f:03d}.png'
            bpy.ops.render.render(write_still=True)
        else:
            os.makedirs(f'{HERE}/fr/{which}', exist_ok=True)
            sc.render.image_settings.file_format = 'PNG'
            sc.render.use_overwrite = False
            sc.render.filepath = f'{HERE}/fr/{which}/f_'
            sc.frame_start, sc.frame_end = 1, n
            bpy.ops.render.render(animation=True)
