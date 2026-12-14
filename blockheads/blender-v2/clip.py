"""Quality test clip (9.6 s): Zash sees Mom's number and hugs her.
Usage: python3 clip.py <s1..s5> [still f,f,..]   env BH_RES, BH_SAMPLES"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bh2
from bh2 import *

OUT = os.environ.get('BH_OUT', './out')
RED = (0.9, 0.02, 0.02); GREEN = (0.03, 0.85, 0.2)
MOM = (-0.75, 2.0, 0)


def s1():  # f1-52: Zash walks in on his phone, Mom small by the window with a red 1
    living_room()
    z = make_char('zash'); m = make_char('mom', MOM, yaw=-90)
    add_phone(z)
    expr(z, 1, 'focus', 0); gaze(z, 1, 0, -0.03, 0)
    expr(m, 1, 'sad', 0)
    pose(m, 1, 0, neck=(10, 0, 0), spine=(4, 0, 0), shL=(-22, -4, 0), elL=(-60, 0, 40), shR=(-22, 4, 0), elR=(-60, 0, -40))
    walk(z, 1, 52, (0.75, 2.2, 0), (0.45, -1.7, 0), 0, arms='L')
    pose(z, 1, 0, shR=(-38, 6, 0), elR=(-78, 0, 0), neck=(20, 0, 0))
    for t in range(1, 53, 6):
        pose(z, t, 0, neck=(20 + (t % 12) * 0.25, 0, (t % 12 - 6) * 0.4))
    n = number('1', RED, (MOM[0], MOM[1], 2.85), 0.5)
    for t in range(1, 60, 12):
        K(n, 'location', t, (MOM[0], MOM[1], 2.85), 0); K(n, 'location', t + 6, (MOM[0], MOM[1], 2.93), 0)
    cam, tgt, shk = camera([(1, (-0.2, -4.6, 1.2), (0.0, 1.5, 1.4)), (52, (-0.3, -6.3, 1.3), (0.1, -0.5, 1.3))],
                           lens=46, focus=z.j['head'], fstop=2.0)
    rim(z.j['head'].matrix_world.translation, (2.5, 3.0, 3.0), 250)
    return 1, 52


def s2():  # f53-100: close-up, he glances up from the phone, turns, shock + push-in + shake
    living_room()
    P = (0.45, -1.7, 0)
    z = make_char('zash', P); add_phone(z)
    stand(z, 53, 0, arms=False)
    pose(z, 53, 0, shR=(-38, 6, 0), elR=(-78, 0, 0), shL=(0, -5, 0), elL=(-8, 0, 0), neck=(20, 0, 0))
    expr(z, 53, 'focus', 0); gaze(z, 53, 0, -0.03, 0)
    # anticipation: eyes flick first, then head, then body
    gaze(z, 60, 0.03, 0.0, 2)
    blink(z, 62)
    pose(z, 66, 3, neck=(4, 0, -22))
    expr(z, 66, 'default', 2)
    gaze(z, 67, 0, 0, 2)
    place(z, 53, P, 0, 0); place(z, 70, P, -20, 4); pose(z, 70, 4, spine=(0, 0, -8))
    # the hit
    T = 74
    expr(z, T, 'shocked', 2)
    pose(z, T, 2, neck=(-10, 0, -20), spine=(-7, 0, -8), shR=(-10, 14, 0), elR=(-30, 0, 0), shL=(-6, -16, 0), elL=(-35, 0, 0))
    squash(z, T, 0.07)
    pose(z, T + 6, 0, neck=(-4, 0, -20), spine=(-3, 0, -8))
    gaze(z, 90, 0.004, 0.004, 2); gaze(z, 94, -0.004, 0, 2)
    hd = (P[0], P[1], 1.86)
    cam, tgt, shk = camera([(53, (-0.75, -4.75, 1.7), (P[0], P[1], 1.62))], lens=55, focus=z.j['head'], fstop=1.8)
    K(cam, 'location', 73, (-0.9, -4.6, 1.74), 0); K(tgt, 'location', 73, hd, 0)
    K(cam, 'location', 78, (-1.05, -3.75, 1.84), 0)  # fast push-in on the shock
    K(cam, 'location', 100, (-1.0, -3.6, 1.85), 0)  # slow creep
    shake(shk, T, 0.05, 9)
    rim(hd, (2.2, 0.8, 2.9), 420)
    return 53, 100


def s3():  # f101-140: Mom close-up by the window, lifts her head, sad then soft smile, red 1
    living_room()
    m = make_char('mom', MOM, yaw=-90)
    expr(m, 101, 'sad', 0)
    pose(m, 101, 0, neck=(18, 0, 0), spine=(6, 0, 0), shL=(-22, -4, 0), elL=(-60, 0, 40), shR=(-22, 4, 0), elR=(-60, 0, -40))
    gaze(m, 101, 0, -0.03, 0)
    pose(m, 112, 5, neck=(2, 0, 34), spine=(2, 0, 10))
    gaze(m, 110, -0.02, 0, 2)
    blink(m, 113)
    gaze(m, 118, 0, 0, 2)
    expr(m, 122, 'soft', 3)
    pose(m, 124, 3, neck=(-2, 6, 36))
    blink(m, 132)
    hp = (MOM[0], MOM[1], 2.02)
    n = number('1', RED, (MOM[0], MOM[1], 2.76), 0.42)
    n.rotation_euler = (D(90), 0, D(-40))
    for t in range(95, 150, 12):
        K(n, 'location', t, (MOM[0], MOM[1], 2.76), 0); K(n, 'location', t + 6, (MOM[0], MOM[1], 2.82), 0)
    cam, tgt, shk = camera([(101, (-3.2, -0.3, 2.0), (MOM[0], MOM[1], 2.18)), (140, (-2.85, 0.05, 2.02), (MOM[0], MOM[1], 2.2))],
                           lens=55, focus=m.j['head'], fstop=2.0)
    light('AREA', (-3.2, 0.2, 2.6), 160, (1.0, 0.92, 0.85), 2.5, target=hp)
    return 101, 140


HUG_M = (-0.45, 1.3, 0); HUG_Z = (0.06, 1.42, 0)


def hug_pose(z, m, t, hold=3):
    pose(z, t, hold, shL=(-78, 22, 0), elL=(0, -62, 0), shR=(-72, -22, 0), elR=(0, 62, 0),
         spine=(-9, 0, 0), neck=(6, -14, -12))
    pose(m, t + 4, 4, shL=(-62, 26, 0), elL=(0, -66, 0), shR=(-66, -26, 0), elR=(0, 66, 0),
         spine=(-7, 0, 0), neck=(8, -12, -10))


def s4():  # f141-172: side view, Zash runs in and hugs her; impact squash + shake
    living_room()
    m = make_char('mom', HUG_M, yaw=90)
    z = make_char('zash', (3.0, 1.42, 0), yaw=-90)
    expr(m, 141, 'soft', 0); expr(z, 141, 'happy', 0)
    pose(m, 141, 0, shL=(-25, -30, 0), elL=(-50, 0, 0), shR=(-25, 30, 0), elR=(-50, 0, 0), neck=(-4, 0, 0))
    T = 156
    walk(z, 141, T, (2.3, 1.42, 0), HUG_Z, -90, run=True)
    stand(z, T + 2, 2, arms=False)
    pose(z, T - 3, 0, shL=(-70, -40, 0), elL=(-20, 0, 0), shR=(-70, 40, 0), elR=(-20, 0, 0))
    hug_pose(z, m, T + 1, 3)
    expr(m, T, 'shocked', 1)
    squash(z, T, 0.10); squash(m, T + 1, 0.08)
    # Mom rocks back from the hit then settles into it
    place(m, T, HUG_M, 90, 0); place(m, T + 3, (HUG_M[0] - 0.16, HUG_M[1], 0), 90, 0); place(m, T + 9, (HUG_M[0] - 0.05, HUG_M[1], 0), 90, 0)
    place(z, T + 3, (HUG_Z[0] - 0.14, HUG_Z[1], 0), None, 0); place(z, T + 9, (HUG_Z[0] - 0.04, HUG_Z[1], 0), None, 0)
    pose(m, T + 3, 0, spine=(10, 0, 0)); pose(m, T + 10, 0, spine=(-7, 0, 0))
    expr(m, T + 11, 'happy', 2)
    n = number('1', RED, (HUG_M[0], HUG_M[1], 2.85), 0.45)
    c = (-0.2, 1.36, 1.45)
    cam, tgt, shk = camera([(141, (0.9, -3.4, 1.3), (0.55, 1.36, 1.4)), (T, (0.1, -3.2, 1.35), c), (172, (-0.1, -2.8, 1.4), c)],
                           lens=50, focus=m.j['spine'], fstop=2.8)
    shake(shk, T, 0.09, 10, seed=4)
    return 141, 172


def s5():  # f173-230: over his shoulder on Mom's face: surprise melts, eyes close; 1 ticks up green
    living_room()
    hm = (HUG_M[0] - 0.05, HUG_M[1], 0); hz = (HUG_Z[0] - 0.04, HUG_Z[1], 0)
    m = make_char('mom', hm, yaw=90); z = make_char('zash', hz, yaw=-90)
    stand(z, 173, 0, arms=False); stand(m, 173, 0, arms=False)
    pose(z, 173, 0, shL=(-78, 22, 0), elL=(0, -62, 0), shR=(-72, -22, 0), elR=(0, 62, 0), spine=(-9, 0, 0), neck=(6, -14, -12))
    pose(m, 173, 0, shL=(-62, 26, 0), elL=(0, -66, 0), shR=(-66, -26, 0), elR=(0, 66, 0), spine=(-7, 0, 0), neck=(8, -12, -10))
    expr(z, 173, 'happy', 0)
    expr(m, 173, 'shocked', 0)
    expr(m, 184, 'soft', 3); blink(m, 186)
    pose(m, 190, 4, neck=(12, -16, -12), elL=(0, -74, 0), elR=(0, 74, 0))  # squeezes tighter
    pose(z, 192, 4, neck=(8, -16, -14))
    expr(m, 196, 'happy', 2)
    # gentle sway
    for i, t in enumerate(range(198, 236, 9)):
        a = 2.5 if i % 2 else -2.5
        K(m.root, 'rotation_euler', t, (0, D(a), D(90)), 0); K(z.root, 'rotation_euler', t, (0, D(-a), D(-90)), 0)
    hp = (hm[0], hm[1], 2.0)
    nz = 2.78
    seq = [('1', RED, 173), ('2', GREEN, 200), ('3', GREEN, 209), ('4', GREEN, 217), ('5', GREEN, 224)]
    objs = []
    for body, col, t in seq:
        o = number(body, col, (hm[0] + 0.05, hm[1], nz), 0.42, glow=1.0)
        o.rotation_euler = (D(90), 0, D(48))
        objs.append((o, t))
    for i, (o, t) in enumerate(objs):
        if i == 0:
            show(o, 173, True)
        else:
            show(o, 172, False); pop_in(o, t)
            show(objs[i - 1][0], t, False)
    cam, tgt, shk = camera([(173, (2.5, -0.95, 1.95), (hm[0] - 0.02, hm[1], 2.15)), (230, (1.95, -0.45, 2.0), (hm[0] - 0.02, hm[1], 2.2))],
                           lens=50, focus=m.j['head'], fstop=2.0)
    for (o, t) in objs[1:]:
        shake(shk, t, 0.018, 5, seed=t)
    light('AREA', (2.6, -0.6, 2.5), 140, (1.0, 0.9, 0.8), 2.5, target=hp)
    return 173, 230


if __name__ == '__main__':
    which = sys.argv[1]
    reset()
    f0, f1 = globals()[which]()
    os.makedirs(f'{OUT}/{which}', exist_ok=True)
    if len(sys.argv) > 3 and sys.argv[2] == 'still':
        render(which, f0, f1, f'{OUT}/stills', still=[int(x) for x in sys.argv[3].split(',')])
    else:
        render(which, f0, f1, f'{OUT}/{which}')
