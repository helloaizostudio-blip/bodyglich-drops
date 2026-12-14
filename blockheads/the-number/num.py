"""Blockheads "The Number" - built and rendered fully in Blender (bpy). Reuses the cast and home set from ep.py.
  python3 num.py <shot> render | python3 num.py <shot> still <frame> | python3 num.py all events
"""
import bpy, sys, os, json, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import ep as E
from ep import mat, hexc, box, empty, key, light, camera, pop, make_char, add_phone, face, pose, climb, R, F, P, Vector, START, DUR, IDS, FPS
from ep import SHOCK, CHILL, HAPPY, TIRED, RUN, RISE

EVENTS = []
SHOT = None
MOM = Vector((-3.5, -0.5, 0))
SOFT = dict(wide=1.05, lid=0.3, mouth=(2.6, 2.0))


def ev(t, k):
    EVENTS.append({'t': round(START[SHOT] + t, 3), 'k': k})


def home(night=False):
    E.set_home()
    sc = E.sc
    sc.cycles.samples = 6; sc.cycles.max_bounces = 2; sc.render.use_persistent_data = False
    if night:
        sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.03, 0.04, 0.09, 1)
        for o in bpy.data.objects:
            if o.type == 'LIGHT' and o.data.type == 'SUN':
                o.data.energy = 0.45; o.data.color = (0.45, 0.55, 1.0)
            elif o.type == 'LIGHT' and o.data.type == 'AREA':
                o.data.energy = 950; o.data.color = (1.0, 0.72, 0.45)
    E.PM['w'] = mat('popw', (1, 1, 1), 0.4, (1, 1, 1), 1.6)


def num(text, loc, t0, t1, size=1.2, col='w', sfx=None):
    """Number floating above a head from t0 to t1."""
    o = pop(text, loc, t0, size, col=col, life=t1 - t0, rise=0.0, sfx=False)
    if sfx: ev(max(t0, 0), sfx)
    return o


def mom_at(yaw=20, t=0):
    m = make_char('mom')
    m['root'].location = MOM; m['root'].rotation_euler = (0, 0, R(yaw))
    face(m, t, **SOFT)
    return m


def wave(m, d, t0=0.0):
    t = t0; s = 1
    pose(m, t0 - 0.3, armR=(0, 0, 0))
    while t < d + 0.2:
        key(m['arms'][1], 'rotation_euler', t, (0, R(-150 + 14 * s), 0)); t += 0.22; s = -s


def bob(c, d, per=0.5, amp=0.08):
    t = 0
    while t < d + per:
        key(c['hips'], 'location', t, (0, 0, 2.0)); key(c['hips'], 'location', t + per / 2, (0, 0, 2.0 + amp)); t += per


def phone_pose(z, t, look=-24):
    pose(z, t, armL=(-82, 0, -16), neck=(look, 0, 0))


# ------------------------------------------------------------------ shots
def s01():  # I can see a number above everyone's head.
    d = DUR['s01']; home(); m = mom_at(8)
    camera([(0, (-2.0, -13.5, 5.2), (-3.5, 0, 5.2)), (d, (-2.6, -10.5, 5.6), (-3.5, 0, 5.6))], lens=40)
    num('9,000', MOM + Vector((0, 0, 7.1)), 0.25, d + 1, 1.5, sfx='ching')
    face(m, 0, **SOFT); face(m, 0.5, wide=1.15, lid=0.3, mouth=(3.2, 3.2))
    wave(m, d, 0.5); bob(m, d)


def s02():  # It's how many times I'll see them again.
    d = DUR['s02']; home(); z = make_char()
    z['root'].location = (2.5, -1.5, 0); z['root'].rotation_euler = (0, 0, R(-25))
    camera([(0, (0.2, -9.5, 5.2), (2.4, -1.5, 4.7)), (d, (0.6, -8.2, 5.1), (2.4, -1.5, 4.7))], lens=40)
    face(z, 0, **SHOCK); face(z, 1.2, **SHOCK); face(z, 1.5, wide=1.2, lid=0.25, mouth=(1.6, 1.5))
    pose(z, 0, neck=(6, 0, -14)); pose(z, 1.1, neck=(8, 0, -18)); pose(z, 1.6, neck=(0, 0, 10)); pose(z, d, neck=(0, 0, 14))


def s03():  # My mom's was nine thousand. So I relaxed.
    d = DUR['s03']; home(); m = mom_at(30); z = make_char(); add_phone(z); z['screen'].default_value = 3
    camera([(0, (-0.3, -23, 5.6), (-0.65, 0, 4.4)), (d, (-0.1, -21, 5.4), (-0.65, 0, 4.4))], lens=36)
    num('9,000', MOM + Vector((0, 0, 7.1)), -0.5, d + 1, 1.4, col='g')
    z['root'].location = (2.2, -1.2, 0)
    key(z['root'], 'rotation_euler', 0, (0, 0, R(-60))); key(z['root'], 'rotation_euler', 1.4, (0, 0, R(-60))); key(z['root'], 'rotation_euler', 2.0, (0, 0, R(40)))
    pose(z, 0, neck=(4, 0, 0)); pose(z, 1.3, neck=(4, 0, 0)); phone_pose(z, 1.9); phone_pose(z, d)
    face(z, 0, **HAPPY); face(z, 1.4, **HAPPY); face(z, 1.9, **CHILL)
    bob(m, d); pose(m, 0, armL=(-40, 0, 20), armR=(-40, 0, -20))


def s04():  # Every night, she said good night.
    d = DUR['s04']; home(True); m = mom_at(55)
    camera([(0, (-0.8, -18, 5.6), (-0.7, 0, 5.0)), (d, (-0.5, -16.5, 5.6), (-0.5, 0, 5.2))], lens=32)
    num('9,000', MOM + Vector((0, 0, 7.1)), -0.5, d + 1, 1.3, col='g')
    pose(m, 0, neck=(14, 0, 0)); wave(m, d, 0.0); bob(m, d)
    z = make_char(); add_phone(z); z['screen'].default_value = 5
    climb(z, -0.2, d + 0.4, 0, 4, arms=False, hop=0.15, y=0.5); phone_pose(z, 0)


def s05():  # Every night, I didn't look up from my phone.
    d = DUR['s05']; home(True); m = mom_at(60)
    camera([(0, (17.5, -4.2, 12.6), (6.0, 0, 6.0)), (d, (16.5, -3.8, 12.2), (5.5, 0, 5.6))], lens=27)
    z = make_char(); add_phone(z); z['screen'].default_value = 5
    climb(z, -0.2, d + 0.3, 5, 4, arms=False, hop=0.15); phone_pose(z, 0, -28)
    light('POINT', (0, -1.6, 4.2), 250, (0.3, 1, 0.5), parent=z['root'])
    wave(m, d, 0.0)
    seq = [('9,000', 'g'), ('4,000', 'r'), ('700', 'r'), ('12', 'r')]
    for k, (txt, col) in enumerate(seq):
        t0 = -0.5 if k == 0 else 0.45 + (k - 1) * 0.72
        t1 = 0.45 + k * 0.72 if k < 3 else d + 1
        num(txt, MOM + Vector((0, 0, 8.0)), t0, t1, 2.6, col=col, sfx='bad' if k else None)


def s06():  # Then one night, I looked.
    d = DUR['s06']; home(True); z = make_char(); add_phone(z); z['screen'].default_value = 5; i = 9
    z['root'].location = P(i)
    camera([(0, (5.0, -8.0, 9.6), P(i) + Vector((0, 0, 4.6))), (d, (6.0, -6.8, 9.8), P(i) + Vector((0, 0, 4.6)))], lens=44)
    key(z['root'], 'rotation_euler', 0, (0, 0, R(90))); key(z['root'], 'rotation_euler', 0.7, (0, 0, R(90))); key(z['root'], 'rotation_euler', 1.5, (0, 0, R(-50)))
    phone_pose(z, 0); phone_pose(z, 0.7); pose(z, 1.4, armL=(-20, 0, 0), neck=(-14, 0, 0)); pose(z, d, armL=(-10, 0, 0), neck=(-18, 0, 0))
    face(z, 0, **CHILL); face(z, 1.35, **CHILL); face(z, 1.6, **SHOCK)
    ev(0.0, 'hush')


def s07():  # Her number said one.
    d = DUR['s07']; home(True); m = mom_at(62)
    camera([(0, P(9) + Vector((0.5, -1.6, 6.4)), MOM + Vector((0, 0, 5.4))), (d, P(6) + Vector((0, -1.4, 6.0)), MOM + Vector((0, 0, 5.8)))], lens=44)
    num('1', MOM + Vector((0, 0, 7.6)), 0.12, d + 1, 3.0, col='r')
    light('POINT', MOM + Vector((0, -1.5, 8)), 700, (1, 0.1, 0.1))
    pose(m, 0, neck=(16, 0, 0)); wave(m, d, 0.0); bob(m, d, 0.7, 0.05)
    ev(0.1, 'boom'); ev(0.9, 'heart'); ev(1.7, 'heart')


def s08():  # I dropped my phone, and ran.
    d = DUR['s08']; home(True); m = mom_at(62); z = make_char()
    camera([(0, (12.5, -21, 9.5), (11.5, 0, 9.0)), (0.3, (12.3, -21, 9.4), (11.3, 0, 8.9)), (d, (1.6, -18.5, 5.4), (0.0, 0, 4.7))], lens=34)
    num('1', MOM + Vector((0, 0, 7.6)), -0.5, d + 1, 2.2, col='r')
    face(z, 0, **SHOCK); pose(z, 0, neck=(-8, 0, 0))
    n = 9; t0, t1 = 0.25, d + 0.25; dt = (t1 - t0) / n
    key(z['root'], 'rotation_euler', 0, (0, 0, R(270))); key(z['root'], 'location', 0, P(9))
    for k in range(n):
        a, mid, b = t0 + k * dt, t0 + (k + 0.5) * dt, t0 + (k + 1) * dt
        p0, p1 = P(9 - k), P(8 - k)
        key(z['root'], 'location', a, p0); key(z['root'], 'location', mid, (p0 + p1) / 2 + Vector((0, 0, 0.45))); key(z['root'], 'location', b, p1)
        s = 1 if k % 2 else -1
        for L, q in ((z['legs'][0], s), (z['legs'][1], -s)):
            key(L, 'rotation_euler', a, (0, 0, 0)); key(L, 'rotation_euler', mid, (R(-45 * q), 0, 0)); key(L, 'rotation_euler', b, (0, 0, 0))
        for A, q in ((z['arms'][0], -s), (z['arms'][1], s)):
            key(A, 'rotation_euler', a, (0, 0, 0)); key(A, 'rotation_euler', mid, (R(-60 * q), 0, 0)); key(A, 'rotation_euler', b, (0, 0, 0))
    ph = box('phone', (0.62, 0.1, 1.1), (0, 0, 0), mat('pb', (0.012, 0.012, 0.014), 0.4), bevel=0.04)
    box('scr', (0.54, 0.02, 1.0), (0, -0.06, 0), mat('scr', (0.02, 0.02, 0.02), 0.2, (0.1, 1, 0.35), 4), ph, bevel=0)
    a = P(9) + Vector((0, -1.3, 3.6)); b = P(8) + Vector((0.3, -1.5, 0.12))
    key(ph, 'location', 0.2, a); key(ph, 'location', 0.42, (a + b) / 2 + Vector((0, 0, 0.9))); key(ph, 'location', 0.7, b)
    key(ph, 'rotation_euler', 0.2, (0, 0, R(90))); key(ph, 'rotation_euler', 0.7, (R(450), R(200), R(90))); key(ph, 'rotation_euler', 0.85, (R(450), R(180), R(90)))
    ev(0.7, 'thud'); bob(m, d, 0.7, 0.05)


def hug(d, t_in=None):
    """Mom and Zash hugging at the foot of the stairs. Returns (mom, zash)."""
    m = make_char('mom'); z = make_char()
    m['root'].location = MOM; m['root'].rotation_euler = (0, 0, R(90))
    zx = MOM + Vector((1.25, 0, 0))
    z['root'].rotation_euler = (0, 0, R(270))
    if t_in:
        key(z['root'], 'location', 0, zx + Vector((3.2, 0, 0))); key(z['root'], 'location', t_in, zx)
        pose(z, 0, armL=(-30, 0, 0), armR=(-30, 0, 0)); pose(m, 0, armL=(0, 0, 0), armR=(0, 0, 0), neck=(10, 0, 0))
        tt = t_in + 0.15
    else:
        z['root'].location = zx; tt = 0
    pose(z, tt, armL=(-78, 0, -26), armR=(-78, 0, 26), neck=(-16, 0, 0))
    pose(m, tt + 0.1, armL=(-66, 0, -30), armR=(-66, 0, 30), neck=(-8, 0, 0))
    face(z, tt, wide=0.9, lid=0.0, mouth=(1.8, 1)); face(m, tt, wide=1.0, lid=0.05, mouth=(3.0, 2.2))
    if t_in: face(z, 0, **SHOCK); face(m, 0, **SOFT)
    return m, z


def s09():  # I hugged her like it was the last time.
    d = DUR['s09']; home(True)
    camera([(0, (-1.2, -12.5, 5.0), (-2.9, 0, 4.6)), (d, (-3.6, -10.5, 5.2), (-2.9, 0, 4.9))], lens=40)
    m, z = hug(d, t_in=0.45)
    num('1', MOM + Vector((0, 0, 7.6)), -0.5, d + 1, 1.8, col='r')
    light('AREA', (-2.9, -8, 7), 900, (1.0, 0.7, 0.45), 6, (R(60), 0, 0))
    ev(0.45, 'thud'); ev(0.9, 'heart'); ev(1.7, 'heart')


def s10():  # And the number started going up.
    d = DUR['s10']; home(True)
    camera([(0, (-3.2, -10.5, 5.6), (-2.9, 0, 5.6)), (d, (-3.0, -11.5, 6.4), (-2.9, 0, 6.6))], lens=40)
    m, z = hug(d)
    light('AREA', (-2.9, -8, 7), 900, (1.0, 0.7, 0.45), 6, (R(60), 0, 0))
    seq = ['1', '2', '50', '900', '9,000']; st = (d - 0.2) / 5
    for k, txt in enumerate(seq):
        t0 = -0.5 if k == 0 else 0.2 + k * st - st
        t1 = 0.2 if k == 0 else (0.2 + k * st if k < 4 else d + 1)
        num(txt, MOM + Vector((0.6, 0, 7.7)), t0, t1, 1.9, col='r' if k == 0 else 'g', sfx='ching' if k else None)
    ev(0.0, 'back')


def s11():  # It never counted the times I'd see her.
    d = DUR['s11']; home(True)
    camera([(0, (4.6, -7.5, 0.9), (-1.5, 0, 3.4)), (d, (3.8, -8.3, 1.1), (-1.8, 0, 3.6))], lens=30)
    m, z = hug(d)
    num('9,000', MOM + Vector((0.6, 0, 7.7)), -0.5, d + 1, 1.7, col='g')
    light('AREA', (-2.9, -8, 7), 900, (1.0, 0.7, 0.45), 6, (R(60), 0, 0))
    ph = box('phone', (0.62, 1.1, 0.1), (2.6, -4.2, 0.08), mat('pb', (0.012, 0.012, 0.014), 0.4), bevel=0.04, rot=(0, 0, R(25)))
    scr = mat('scr', (0.02, 0.02, 0.02), 0.2, (0.1, 1, 0.35), 4)
    box('scr', (0.54, 1.0, 0.02), (0, 0, 0.06), scr, ph, bevel=0)
    es = scr.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    es.default_value = 4; es.keyframe_insert('default_value', frame=F(1.1)); es.default_value = 0.0; es.keyframe_insert('default_value', frame=F(1.3))


def s12():  # It counted the times I'd actually look.
    d = DUR['s12']; home(True); m = make_char('mom'); z = make_char()
    m['root'].location = MOM; m['root'].rotation_euler = (0, 0, R(50))
    z['root'].location = MOM + Vector((3.2, -0.3, 0)); z['root'].rotation_euler = (0, 0, R(-55))
    camera([(0, (-1.6, -13, 5.6), (-1.9, 0, 5.7)), (d, (-1.8, -11.5, 5.8), (-1.9, 0, 5.9))], lens=42)
    light('AREA', (-1.9, -8, 7), 900, (1.0, 0.7, 0.45), 6, (R(60), 0, 0))
    face(m, 0, wide=1.15, lid=0.3, mouth=(3.2, 3.2)); face(z, 0, **HAPPY)
    pose(z, 0, neck=(2, 0, -22)); pose(m, 0, neck=(2, 0, 16), armL=(-40, 0, 20), armR=(-40, 0, -20))
    bob(m, d, 0.6, 0.06); bob(z, d, 0.7, 0.05)
    num('9,000', MOM + Vector((1.6, 0, 7.7)), -0.5, 1.15, 1.2, col='g')
    num('9,001', MOM + Vector((1.6, 0, 7.7)), 1.15, d + 1, 1.3, col='g', sfx='ching')
    ev(d - 0.5, 'boom')


SHOTS = {k: v for k, v in globals().items() if len(k) == 3 and k[0] == 's' and k[1:].isdigit()}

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
        sc = E.sc; n = round(DUR[which] * FPS)
        step = int(os.environ.get('BH_STEP', '1'))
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
            sc.frame_start, sc.frame_end, sc.frame_step = 1, n, step
            bpy.ops.render.render(animation=True)
