"""Blockheads episode "Not For Sale" (65 s, 23 shots). Rig: bh3 (on top of bh2).
Usage: python3 ep.py <shot index|name> [still]     env BH_RES, BH_SAMPLES, BH_OUT
       python3 ep.py list"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import bh2
import bh3
from bh3 import *

OUT = os.environ.get('BH_OUT', './out')
CUTS = [0, 3.44, 5.92, 7.79, 10.14, 12.88, 14.99, 17.24, 19.62, 22.75, 26.29, 29.75, 30.80, 31.93, 34.2, 37.1,
        40.8, 42.38, 45.27, 47.84, 49.93, 51.92, 54.96, 57.02, 61.5, 65.2]


def F(t):
    return int(round(t * FPS)) + 1


DASH = '- - -'


def scene(mood='day', door_open=False, exposure=0.25):
    bh2.reset(world=(0.5, 0.6, 0.8), wstr=0.15)
    bh2.sc.view_settings.exposure = exposure
    return hallway(mood, door_open)


def wrist(c, t, hold=4, up=True):
    if up:
        pose(c, t, hold, shL=(-35, -10, 0), elL=(-115, 0, 0))
    else:
        pose(c, t, hold, shL=(0, -5, 0), elL=(-8, 0, 0))


def cam(keys, lens=45, focus=None, fstop=3.2):
    return camera(keys, lens=lens, focus=focus.j['head'] if focus else None, fstop=fstop, hold=0)


def bounce(c, t0, t1, loc, amp=0.06, per=6):
    t = t0; i = 0
    while t <= t1:
        K(c.root, 'location', t, (loc[0], loc[1], loc[2] + (amp if i % 2 else 0)), 0); t += per // 2; i += 1


def head_z(c):
    return 2.0 * c.s


# ------------------------------------------------------------------ shots
def s01(a, b):  # hook: three wrists shoot up, three prices pop
    scene()
    cs = [make_char('mia', (-0.82, 3, 0)), make_char('brick', (0, 3.25, 0)), make_char('tobi', (0.82, 3, 0))]
    data = [('smug', '₹90 Cr'), ('smug', '₹500'), ('happy', '₹12 L')]
    for i, (c, (e, txt)) in enumerate(zip(cs, data)):
        stand(c, a, 0); expr(c, a, e, 0); alive(c, a, b, i)
        t = a + 3 + i * 5
        wrist(c, t, 3); squash(c, t, 0.08)
        h = Holo(c.j['head'], off=((0.1, 0, -0.14)[i], -0.1, (0.6, 0.78, 0.82)[i]), size=0.135)
        h.set(t + 1, txt, GREEN)
        led(c, a, GREY); led(c, t, GREEN)
    cm, tg, sh = cam([(a, (0, -2.6, 0.9), (0, 3, 1.3)), (a + 16, (0, -1.2, 1.4), (0, 3, 1.62)),
                      (b, (0, -0.9, 1.45), (0, 3, 1.66))], lens=30, focus=cs[1], fstop=4)
    for i in range(3):
        shake(sh, a + 4 + i * 5, 0.025, 5, i)
    whip_out(cm, tg, b + 1)
    rim((0, 3, 1.6), (2.0, 5.5, 3.0), 300)


def s02(a, b):  # Zash to camera: "what it costs to buy you"
    scene()
    z = make_char('zash', (0, 1.6, 0))
    m = make_char('mia', (-1.2, 6.5, 0), 20); bk = make_char('brick', (1.1, 7.2, 0), -20)
    for c in (m, bk):
        stand(c, a, 0); wrist(c, a, 0); led(c, a, GREEN)
    stand(z, a, 0); expr(z, a, 'smug', 0); alive(z, a, b, 3)
    pose(z, a, 0, shL=(-15, -22, 0), elL=(-95, 0, 0), shR=(-15, 22, 0), elR=(-95, 0, 0), neck=(0, 0, 0))
    pose(z, a + 14, 4, shL=(-25, -30, 0), elL=(-70, 0, 0), shR=(-25, 30, 0), elR=(-70, 0, 0), neck=(4, 0, 6))
    expr(z, a + 30, 'default', 2)
    pose(z, a + 34, 4, shL=(0, -5, 0), elL=(-8, 0, 0), shR=(-60, 10, 0), elR=(-60, 0, 0), neck=(-3, 0, -5))  # points at you
    squash(z, a + 34, 0.05)
    cm, tg, sh = cam([(a, (0.25, -1.9, 1.6), (0, 1.6, 1.55)), (b, (0.1, -1.4, 1.62), (0, 1.6, 1.6))], lens=45, focus=z, fstop=2.2)
    whip_in(cm, tg, a)
    rim((0, 1.6, 1.8), (-1.8, 4, 3.0), 260)


def solo(a, b, who, e0, roll, post, x=-0.25, extra=None):
    """Single character raises the wrist and the price counts up."""
    scene()
    c = make_char(who, (x, 2.6, 0))
    stand(c, a, 0); expr(c, a, e0, 0); alive(c, a, b, 5)
    wrist(c, a + 3, 3); squash(c, a + 3, 0.06)
    led(c, a, GREEN)
    h = Holo(c.j['wrL'], off=(0.2, -0.25, 0.48), size=0.13)
    roll(h)
    hz = head_z(c)
    cm, tg, sh = cam([(a, (0.2, -0.9, hz - 0.35), (0.2, 2.6, hz - 0.28)), (b, (0.2, -0.45, hz - 0.3), (0.2, 2.6, hz - 0.25))],
                     lens=42, focus=c, fstop=2.8)
    post(c, h, cm, tg, sh)
    rim((x, 2.6, hz), (-2.0, 5, 3.0), 280)
    return c


def s03(a, b):  # Mia: ninety crore
    def roll(h):
        h.roll(a + 5, a + 24, lambda v: '₹%d Cr' % v, 1, 90, GREEN)

    def post(c, h, cm, tg, sh):
        pose(c, a + 8, 4, neck=(-6, 0, 14)); expr(c, a + 24, 'happy', 2); squash(c, a + 24, 0.05)
        shake(sh, a + 24, 0.03, 6)
        whip_in(cm, tg, a); whip_out(cm, tg, b + 1)
    solo(a, b, 'mia', 'smug', roll, post)


def s04(a, b):  # Brick: five hundred
    def roll(h):
        h.roll(a + 5, a + 22, lambda v: inr(v), 90000, 500, GREEN)

    def post(c, h, cm, tg, sh):
        pose(c, a + 24, 2, neck=(14, 0, 18)); expr(c, a + 24, 'shocked', 1); squash(c, a + 24, 0.1)
        shake(sh, a + 24, 0.05, 8)
        expr(c, a + 38, 'angry', 2); pose(c, a + 38, 3, neck=(-2, 0, 0), spine=(6, 0, 0))
        whip_in(cm, tg, a); whip_out(cm, tg, b + 1)
    solo(a, b, 'brick', 'smug', roll, post)


def s05(a, b):  # Tobi: twelve lakh
    def roll(h):
        h.roll(a + 26, a + 44, lambda v: '₹%d L' % v, 1, 12, GREEN)

    def post(c, h, cm, tg, sh):
        pose(c, a + 6, 3, shR=(-30, 25, 0), elR=(-100, 0, 0))
        bounce(c, a + 44, b, (-0.25, 2.6, 0), 0.07, 8)
        pose(c, a + 44, 3, shR=(-120, 20, 0), elR=(-30, 0, 0), neck=(-8, 0, 0)); shake(sh, a + 44, 0.03, 6)
        whip_in(cm, tg, a)
    solo(a, b, 'tobi', 'happy', roll, post)


def s06(a, b):  # Zash: blank
    scene(exposure=0.05)
    z = make_char('zash', (-0.25, 2.6, 0))
    stand(z, a, 0); expr(z, a, 'default', 0); alive(z, a, b, 2)
    wrist(z, a + 4, 5)
    h = Holo(z.j['wrL'], off=(0.2, -0.25, 0.48), size=0.13)
    for i, t in enumerate(range(a + 8, a + 24, 4)):
        h.set(t, '.' * (i % 3 + 1), GREY, pop=False)
    h.set(a + 26, DASH, GREY); led(z, a, GREY, 1.0)
    pose(z, a + 12, 4, neck=(8, 0, 22)); gaze(z, a + 12, 0.03, -0.01)
    expr(z, a + 28, 'sad', 3); pose(z, a + 34, 6, neck=(16, 0, 14), spine=(6, 0, 0))
    hz = head_z(z)
    cm, tg, sh = cam([(a, (0.2, -1.1, hz - 0.3), (0.2, 2.6, hz - 0.28)), (b, (0.22, -0.2, hz - 0.2), (0.2, 2.6, hz - 0.2))],
                     lens=42, focus=z, fstop=2.4)
    rim((0, 2.6, hz), (-2.0, 5, 3.0), 200, (0.7, 0.8, 1.0))


def s07(a, b):  # the whole school laughs
    scene()
    z = make_char('zash', (-0.42, 1.5, 0))
    stand(z, a, 0); expr(z, a, 'sad', 0); alive(z, a, b, 1)
    pose(z, a, 0, neck=(18, 0, -6), spine=(8, 0, 0), shL=(4, -3, 0), shR=(4, 3, 0))
    pose(z, a + 30, 10, neck=(24, 0, -10))
    led(z, a, GREY, 1.0)
    for i, (who, p, yaw) in enumerate((('mia', (0.55, 3.7, 0), -8), ('brick', (1.3, 4.1, 0), -12), ('grimm', (1.95, 5.4, 0), -18))):
        c = make_char(who, p, yaw)
        stand(c, a, 0); expr(c, a, 'happy' if who != 'grimm' else 'smug', 0); led(c, a, GREEN)
        pose(c, a, 0, shR=(-78, 8, 0), elR=(-6, 0, 0), spine=(-6, 0, 0), neck=(-6, 0, 0))
        if who != 'grimm':
            bounce(c, a + i * 2, b, p, 0.07, 6)
            for t in range(a, b, 6):
                pose(c, t, 0, spine=(-8, 0, 0)); pose(c, t + 3, 0, spine=(2, 0, 0))
    cm, tg, sh = cam([(a, (0.1, -2.0, 1.5), (0.1, 2.6, 1.42)), (b, (0.05, -1.5, 1.5), (0.08, 2.6, 1.42))], lens=40, focus=z, fstop=3.0)
    rim((-0.5, 1.5, 1.8), (-2.2, 3.5, 3.0), 240)


def s08a(a, b):  # only Tobi never laughed
    scene()
    t_ = make_char('tobi', (0.15, 2.2, 0), 18)
    bk = make_char('brick', (-1.3, 5.6, 0), 0); expr(bk, a, 'happy', 0); bounce(bk, a, b, (-1.3, 5.6, 0), 0.07, 6)
    stand(t_, a, 0); expr(t_, a, 'sad', 0); alive(t_, a, b, 4); led(t_, a, GREEN)
    gaze(t_, a, -0.03, -0.005, 0)
    pose(t_, a, 0, neck=(4, 0, 12))
    expr(t_, a + 26, 'focus', 3); pose(t_, a + 26, 6, neck=(0, 0, 4), spine=(4, 0, 0))
    hz = head_z(t_)
    cam([(a, (-0.5, -0.6, hz - 0.1), (0.15, 2.2, hz - 0.08)), (b, (-0.4, -0.2, hz - 0.05), (0.15, 2.2, hz - 0.05))], lens=55, focus=t_, fstop=2.0)
    rim((0.15, 2.2, hz), (2.2, 4.5, 3.0), 280)


def s08b(a, b):  # "bro, maybe your tag is broken"
    scene()
    z = make_char('zash', (-0.47, 2.4, 0), 22); t_ = make_char('tobi', (0.5, 2.45, 0), -24)
    for c in (z, t_):
        stand(c, a, 0); alive(c, a, b, 6)
    expr(z, a, 'sad', 0); expr(t_, a, 'default', 0); led(z, a, GREY, 1.0); led(t_, a, GREEN)
    pose(z, a, 0, neck=(14, 0, 0)); wrist(z, a + 8, 5)
    h = Holo(z.j['wrL'], off=(0.02, -0.2, 0.42), size=0.11)
    h.set(a, DASH, GREY, pop=False)
    pose(t_, a + 12, 5, shR=(-52, 12, 0), elR=(-58, 0, 0), neck=(10, 0, -8))
    for i, t in enumerate((a + 22, a + 30, a + 38)):  # tap tap tap
        pose(t_, t, 0, elR=(-42, 0, 0)); pose(t_, t + 3, 0, elR=(-62, 0, 0))
        h.set(t, DASH if i < 2 else '?', GREY if i < 2 else GOLD)
        squash(z, t, 0.03)
    expr(t_, a + 40, 'happy', 2); pose(t_, a + 44, 4, neck=(-2, 0, -14))
    expr(z, a + 50, 'soft', 3); pose(z, a + 50, 5, neck=(2, 0, 12))
    cm, tg, sh = cam([(a, (0.0, -2.2, 1.5), (0.02, 2.4, 1.5)), (b, (0.0, -1.5, 1.55), (0.02, 2.4, 1.55))], lens=45, focus=z, fstop=3.5)
    for t in (a + 22, a + 30, a + 38):
        shake(sh, t, 0.015, 4)
    rim((0, 2.4, 1.8), (-2.0, 5, 3.0), 260)


def s09(a, b):  # the man in the black coat walks in
    scene('cold', True, exposure=-0.6)
    v = make_char('vale', (0, 13.5, 0)); v.noblink = True
    expr(v, a, 'smug', 0)
    walk(v, a, b + 6, (0, 13.6, 0), (0, 7.6, 0), 0, cycle=26)
    cm, tg, sh = cam([(a, (0.5, 3.6, 0.35), (0, 9, 1.9)), (b, (0.3, 2.2, 0.45), (0, 8, 1.8))], lens=38)
    light('AREA', (0, 15.5, 2.4), 700, (0.85, 0.92, 1.0), 1.6, target=(0, 6, 1.0))
    for t in range(a + 6, b, 13):
        shake(sh, t, 0.02, 5, t)


def s10(a, b):  # he pays Brick, Brick obeys
    scene('cold', exposure=0.45)
    v = make_char('vale', (-0.8, 2.5, 0), 48); bk = make_char('brick', (0.6, 2.9, 0), -30)
    v.noblink = True
    for c in (v, bk):
        stand(c, a, 0); alive(c, a, b, 7)
    expr(v, a, 'smug', 0); expr(bk, a, 'angry', 0); led(bk, a, GREEN)
    note = mat('note', hexc('#7fd08a'), 0.6, emit=hexc('#7fd08a'), estr=0.3)
    n1 = box('note', (0.26, 0.02, 0.13), note, v.j['elL'], off=(0, -0.06, -0.47), bevel=0.01)
    pose(v, a + 8, 5, shL=(-62, -6, 0), elL=(-30, 0, 0))
    h = Holo(bk.j['head'], off=(0.05, -0.1, 0.6), size=0.13)
    h.set(a, '₹500', GREEN, pop=False)
    wrist(bk, a, 0)
    expr(bk, a + 14, 'shocked', 2); pose(bk, a + 20, 4, shR=(-60, 6, 0), elR=(-35, 0, 0))
    T = a + 30
    show(n1, T, False)
    h.set(T, 'SOLD', RED); led(bk, T, RED)
    expr(bk, T + 2, 'focus', 1); squash(bk, T, 0.08)
    pose(v, T + 8, 5, shL=(0, -5, 0), elL=(-8, 0, 0))
    # "did whatever he said": Vale flicks a finger, Brick snaps to attention and salutes
    T2 = a + 52
    pose(v, T2, 3, shR=(-70, 10, 0), elR=(-20, 0, 0)); pose(v, T2 + 12, 4, shR=(0, 5, 0), elR=(-8, 0, 0))
    place(bk, a, (0.6, 2.9, 0), -30, 0); place(bk, T2 + 6, (0.6, 2.9, 0), -8, 3)
    pose(bk, T2 + 6, 3, shL=(0, -5, 0), elL=(-8, 0, 0), shR=(-100, 40, 0), elR=(-120, 0, 0), spine=(-3, 0, 0), neck=(-4, 0, 0))
    squash(bk, T2 + 6, 0.05)
    cm, tg, sh = cam([(a, (0.3, -2.3, 1.8), (0.0, 2.65, 1.72)), (b, (0.4, -1.7, 1.85), (0.1, 2.65, 1.8))], lens=42, focus=bk, fstop=3.5)
    shake(sh, T, 0.05, 8)
    rim((0, 2.6, 2), (2.2, 5, 3.0), 320, (1.0, 0.3, 0.25))


def sold(a, b, who, txt, e0, win=True, wout=True, x=-0.08):
    scene('cold', exposure=0.15)
    c = make_char(who, (x, 2.6, 0))
    stand(c, a, 0); expr(c, a, e0, 0); alive(c, a, b, 8); wrist(c, a, 0); led(c, a, GREEN)
    h = Holo(c.j['wrL'], off=(0.2, -0.25, 0.48), size=0.13)
    h.set(a, txt, GREEN, pop=False)
    T = a + 9
    h.set(T, 'SOLD', RED); led(c, T, RED); expr(c, T, 'shocked', 1); squash(c, T, 0.09); expr(c, T + 7, 'focus', 2)
    hz = head_z(c)
    cm, tg, sh = cam([(a, (0.2, -0.8, hz - 0.33), (0.2, 2.6, hz - 0.27)), (b, (0.2, -0.5, hz - 0.3), (0.2, 2.6, hz - 0.25))],
                     lens=42, focus=c, fstop=2.8)
    shake(sh, T, 0.05, 7)
    if win:
        whip_in(cm, tg, a)
    if wout:
        whip_out(cm, tg, b + 1)
    rim((0, 2.6, hz), (2.2, 5, 3.0), 320, (1.0, 0.3, 0.25))


def s11a(a, b):
    sold(a, b, 'grimm', '₹2 L', 'angry', x=-0.05)


def s11b(a, b):
    sold(a, b, 'mia', '₹90 Cr', 'smug', wout=False)


def s12(a, b):  # by lunch he owned everyone
    scene('cold', exposure=0.1)
    v = make_char('vale', (0, 2.9, 0)); v.noblink = True
    stand(v, a, 0); expr(v, a, 'smug', 0); alive(v, a, b, 1)
    pose(v, a, 0, shL=(-10, -30, 0), elL=(-20, 0, 0), shR=(-10, 30, 0), elR=(-20, 0, 0), neck=(-6, 0, 0))
    for i, (who, p) in enumerate((('brick', (-0.95, 4.2, 0)), ('mia', (0.95, 4.2, 0)), ('grimm', (-1.75, 5.5, 0)), ('tobi', (1.9, 9.0, 0)))):
        c = make_char(who, p)
        stand(c, a, 0)
        if who == 'tobi':
            expr(c, a, 'shocked', 0); led(c, a, GREEN); continue
        c.noblink = True
        expr(c, a, 'focus', 0); led(c, a, RED)
        h = Holo(c.j['head'], off=(0, 0, 0.62), size=0.12)
        h.set(a + 4 + i * 4, 'SOLD', RED)
    cm, tg, sh = cam([(a, (0.0, -0.6, 0.6), (0, 3.2, 1.75)), (b, (0.0, -1.7, 0.5), (0, 3.2, 1.8))], lens=34, focus=v, fstop=4)
    for i in range(3):
        shake(sh, a + 4 + i * 4, 0.03, 5, i)
    rim((0, 3, 2.2), (0, 7, 3.2), 500, (1.0, 0.25, 0.2), 2.5)


def s13(a, b):  # everyone except me
    scene('cold', exposure=0.2)
    z = make_char('zash', (-0.1, 2.9, 0), 6)
    v = make_char('vale', (1.0, 0.5, 0), 172)
    stand(v, a, 0); stand(z, a, 0); alive(z, a, b, 3); led(z, a, GREY, 1.0)
    expr(z, a, 'focus', 0)
    pose(z, a, 0, neck=(-8, 0, 6))
    T = a + 30
    wrist(z, T, 4); squash(z, T, 0.05); expr(z, T + 2, 'smug', 2)
    h = Holo(z.j['head'], off=(0.0, -0.1, 0.6), size=0.13)
    h.set(T + 3, DASH, GREY)
    hz = head_z(z)
    cam([(a, (0.05, -0.75, 1.95), (-0.02, 2.9, hz - 0.2)), (b, (0.12, -0.35, 1.95), (0.02, 2.9, hz - 0.15))], lens=42, focus=z, fstop=2.2)
    rim((0, 2.9, hz), (-2.0, 5.5, 3.0), 300, (1.0, 0.85, 0.6))


def s13b(a, b):  # scanned three times: ERROR ERROR ERROR
    scene('cold', exposure=0.2)
    z = make_char('zash', (-0.35, 2.6, 0), 0)
    stand(z, a, 0); alive(z, a, b, 3); led(z, a, GREY, 1.0); expr(z, a, 'smug', 0)
    wrist(z, a, 0)
    bpy.context.view_layer.update()
    p = z.j['wrL'].matrix_world.translation.copy()
    v = make_char('vale', (p.x + 1.42, p.y - 0.12, 0), -90)
    stand(v, a, 0)
    ang = -math.degrees(math.asin(max(-1, min(1, (p.z + 0.1 - 1.52 * v.s) / (0.66 * v.s))))) - 90
    pose(v, a, 0, shR=(ang, 0, 0), elR=(-4, 0, 0))
    sm = mat('scanner', (0.02, 0.02, 0.025), 0.3)
    box('scan', (0.2, 0.16, 0.26), sm, v.j['elR'], off=(0, 0, -0.52), bevel=0.03)
    beam = box('beam', (0.16, 0.12, 0.02), mat('beam', RED, 0.3, emit=RED, estr=6), v.j['elR'], off=(0, 0, -0.66), bevel=0.005)
    h = Holo(z.j['wrL'], off=(0.25, -0.25, 0.42), size=0.13)
    h.set(a, DASH, GREY, pop=False)
    cm, tg, sh = cam([(a, (p.x - 0.05, -1.4, p.z + 0.2), (p.x - 0.02, 2.6, p.z + 0.2)),
                      (b, (p.x - 0.05, -1.0, p.z + 0.24), (p.x - 0.02, 2.6, p.z + 0.24))], lens=45, focus=z, fstop=3.2)
    for t in range(a + 4, a + 44, 10):  # scanning strokes
        pose(v, t, 0, shR=(ang - 6, 0, 0)); pose(v, t + 5, 0, shR=(ang + 6, 0, 0))
    for i, t in enumerate((F(39.1), F(39.58), F(40.05))):
        h.set(t, 'ERROR', RED, scale=1.0 + 0.12 * i); shake(sh, t, 0.04 + 0.015 * i, 6, i); squash(z, t, 0.03)
        show(beam, t, True, 1.4); show(beam, t + 4, True, 1.0)
    expr(z, F(39.1), 'happy', 2)
    rim((0, 2.6, 1.8), (-2.0, 5.5, 3.0), 300, (1.0, 0.85, 0.6))


def s14(a, b):  # so he went to Tobi
    scene('cold', exposure=0.15)
    v = make_char('vale', (-0.75, 2.7, 0), 10); v.noblink = True
    t_ = make_char('tobi', (1.0, 3.0, 0), -22)
    stand(v, a, 0); stand(t_, a, 0); alive(t_, a, b, 2); led(t_, a, GREEN)
    expr(v, a, 'angry', 0); expr(t_, a, 'default', 0)
    pose(v, a + 8, 4, neck=(0, 0, 34)); expr(v, a + 10, 'smug', 2); gaze(v, a + 8, 0.03, 0)
    expr(t_, a + 20, 'shocked', 1); pose(t_, a + 20, 2, spine=(-8, 0, 0), neck=(-6, 0, 0)); squash(t_, a + 20, 0.07)
    cm, tg, sh = cam([(a, (-0.55, -1.1, 2.1), (-0.72, 2.7, 2.14)), (a + 13, (-0.5, -1.0, 2.1), (-0.72, 2.7, 2.14)),
                      (a + 18, (0.75, -0.3, 1.85), (1.0, 3.0, 1.85)), (b, (0.8, 0.0, 1.85), (1.0, 3.0, 1.86))], lens=50)
    shake(sh, a + 20, 0.03, 6)
    rim((1, 3, 1.9), (2.3, 5.5, 3.0), 300, (1.0, 0.3, 0.25))


def cheque(parent_target, off, size=1.0):
    """White cheque with a green amount that follows a hand and faces the camera."""
    h = empty('chq'); con = h.constraints.new('COPY_LOCATION'); con.target = parent_target
    o = empty('chq_o', off, h)
    paper = mat('paper', (0.92, 0.9, 0.84), 0.6, emit=(0.92, 0.9, 0.84), estr=0.25)
    ink = mat('ink', (0.02, 0.45, 0.12), 0.5, emit=(0.02, 0.6, 0.15), estr=0.6)
    box('cq', (0.5 * size, 0.012, 0.23 * size), paper, o, bevel=0.006)
    box('cql', (0.44 * size, 0.014, 0.012 * size), mat('cqline', (0.3, 0.3, 0.35), 0.6), o, off=(0, -0.002, -0.07 * size), bevel=0)
    text('₹12,00,000', ink, (0, -0.012, 0.015 * size), 0.075 * size, o)
    return o


def s15(a, b):  # "Twelve lakh. Just bring me your friend."
    scene('cold', exposure=0.15)
    v = make_char('vale', (-0.15, 2.6, 0), 8); v.noblink = True
    stand(v, a, 0); expr(v, a, 'smug', 0); alive(v, a, b, 5, 0.6)
    pose(v, a, 0, shL=(-20, -8, 0), elL=(-60, 0, 0))
    pose(v, a + 8, 5, shL=(-38, -8, 0), elL=(-112, 0, 0), neck=(4, 0, -6))
    q = cheque(v.j['wrL'], (-0.02, -0.35, 0.22), 1.5)
    pop_in(q, a + 8)
    for t in range(a + 20, b, 12):
        rot(q, t, (0, 0, 4), 0); rot(q, t + 6, (0, 0, -4), 0)
    hz = head_z(v)
    cm, tg, sh = cam([(a, (0.25, -1.0, hz - 0.35), (0.2, 2.6, hz - 0.3)), (b, (0.3, -0.1, hz - 0.36), (0.28, 2.6, hz - 0.36))],
                     lens=45, focus=v, fstop=3.5)
    rim((0, 2.6, hz), (2.2, 5.5, 3.0), 380, (1.0, 0.3, 0.25))


def s16(a, b):  # and Tobi took the cheque
    scene('cold', exposure=0.0)
    t_ = make_char('tobi', (0.2, 2.3, 0), -10); z = make_char('zash', (-0.95, 5.4, 0), 10)
    stand(t_, a, 0); stand(z, a, 0); alive(t_, a, b, 2); led(t_, a, GREEN); led(z, a, GREY, 1.0)
    expr(t_, a, 'sad', 0); expr(z, a, 'shocked', 0)
    pose(t_, a, 0, shR=(-40, 10, 0), elR=(-100, 0, 0), neck=(16, 0, -10)); gaze(t_, a, -0.02, -0.03, 0)
    q = cheque(t_.j['wrR'], (0.2, -0.3, 0.16), 1.1)
    pop_in(q, a + 4)
    expr(z, a + 30, 'sad', 4); pose(z, a + 30, 8, neck=(16, 0, 0), spine=(6, 0, 0))
    pose(t_, a + 40, 8, neck=(6, 0, -24)); gaze(t_, a + 40, -0.03, 0, 3)
    hz = head_z(t_)
    cam([(a, (0.5, -1.2, hz - 0.2), (-0.05, 2.3, hz - 0.25)), (b, (0.4, -0.8, hz - 0.15), (-0.05, 2.3, hz - 0.2))], lens=45, focus=t_, fstop=2.2)
    rim((0.2, 2.3, hz), (2.4, 4.5, 3.0), 260, (0.6, 0.75, 1.0))


def s17(a, b):  # he walked right up to me
    scene('cold', exposure=0.05)
    z = make_char('zash', (0.85, 0.6, 0), 170); t_ = make_char('tobi', (-0.2, 6.2, 0))
    stand(z, a, 0); led(t_, a, GREEN); expr(t_, a, 'focus', 0)
    walk(t_, a, b - 6, (-0.3, 6.4, 0), (-0.2, 2.7, 0), 0, arms='L', cycle=20)
    pose(t_, a, 0, shR=(-40, 10, 0), elR=(-100, 0, 0))
    stand(t_, b - 2, 3, arms=False)
    cheque(t_.j['wrR'], (0.05, -0.28, 0.16), 0.9)
    v = make_char('vale', (-1.4, 8.5, 0), 10); v.noblink = True; expr(v, a, 'smug', 0)
    cam([(a, (-0.05, -1.5, 1.85), (-0.05, 4.5, 1.6)), (b, (0.0, -1.3, 1.85), (0.0, 2.7, 1.7))], lens=42, focus=t_, fstop=2.6)
    rim((0, 4, 1.9), (-2.2, 7, 3.0), 320, (0.6, 0.75, 1.0))


def s18(a, b):  # and tore it in half
    scene('day', exposure=0.2)
    t_ = make_char('tobi', (0, 2.6, 0))
    stand(t_, a, 0); alive(t_, a, b, 2); led(t_, a, GREEN); expr(t_, a, 'focus', 0)
    pose(t_, a, 0, shL=(-48, 24, 0), elL=(-82, 0, 0), shR=(-48, -24, 0), elR=(-82, 0, 0), neck=(8, 0, 0))
    paper = mat('paper', (0.92, 0.9, 0.84), 0.6, emit=(0.92, 0.9, 0.84), estr=0.3)
    ink = mat('ink', (0.02, 0.45, 0.12), 0.5, emit=(0.02, 0.6, 0.15), estr=0.6)
    z0 = 1.42 * t_.s; y0 = 2.6 - 0.62
    halves = []
    for sx, body in ((-1, '₹12,0'), (1, '0,000')):
        e = empty('half', (sx * 0.125, y0, z0))
        box('h', (0.25, 0.012, 0.23), paper, e, bevel=0.004)
        text(body, ink, (0, -0.012, 0.01), 0.07, e)
        halves.append((e, sx))
    T = a + 12
    for e, sx in halves:
        K(e, 'location', T - 1, (sx * 0.125, y0, z0), 0)
        K(e, 'location', T + 3, (sx * 0.5, y0 - 0.05, z0 + 0.12), 0)
        K(e, 'location', b, (sx * 0.95, y0 + 0.1, z0 - 0.75), 0)
        K(e, 'rotation_euler', T - 1, (0, 0, 0), 0)
        K(e, 'rotation_euler', T + 3, (0, D(sx * 25), D(sx * 10)), 0)
        K(e, 'rotation_euler', b, (D(40), D(sx * 160), D(sx * 50)), 0)
    pose(t_, T - 4, 3, shL=(-50, 20, 0), shR=(-50, -20, 0), spine=(4, 0, 0))   # anticipation
    pose(t_, T + 3, 0, shL=(-55, -40, 0), elL=(-60, 0, 0), shR=(-55, 40, 0), elR=(-60, 0, 0), spine=(-6, 0, 0), neck=(-6, 0, 0))
    squash(t_, T, 0.1); expr(t_, T + 1, 'happy', 1)
    fl = light('POINT', (0, 1.4, 1.6), 0, (1, 0.95, 0.8), 0.3)
    for t, e_ in ((T - 1, 0), (T, 1400), (T + 5, 0)):
        fl.data.energy = e_; fl.data.keyframe_insert('energy', frame=t)
    hz = head_z(t_)
    cm, tg, sh = cam([(a, (0.0, -0.9, 1.5), (0, 2.6, 1.5)), (T, (0.0, -0.55, 1.5), (0, 2.6, 1.5)), (T + 4, (0.0, -1.5, 1.55), (0, 2.6, 1.55)),
                      (b, (0.0, -1.7, 1.55), (0, 2.6, 1.58))], lens=40, focus=t_, fstop=3.5)
    shake(sh, T, 0.08, 10)
    rim((0, 2.6, hz), (-2.0, 5, 3.0), 300)


def s19(a, b):  # his wrist went blank, just like mine
    scene('day')
    z = make_char('zash', (-0.5, 2.6, 0), 10); t_ = make_char('tobi', (0.42, 2.6, 0), -6)
    for c in (z, t_):
        stand(c, a, 0); alive(c, a, b, 9)
    expr(t_, a, 'happy', 0); expr(z, a, 'shocked', 0); led(z, a, GREY, 1.0); led(t_, a, GREEN)
    wrist(t_, a, 0)
    h = Holo(t_.j['wrL'], off=(-0.05, -0.25, 0.46), size=0.12)
    h.set(a, '₹12 L', GREEN, pop=False)
    for i, t in enumerate(range(a + 8, a + 26, 3)):   # flicker out
        K(h.o, 'scale', t, (0.001,) * 3 if i % 2 == 0 else (1, 1, 1), 0, 'CONSTANT')
    T = a + 26
    K(h.o, 'scale', T, (1, 1, 1), 0, 'CONSTANT'); h.set(T, DASH, GREY); led(t_, T, GREY, 1.0)
    pose(z, a + 6, 4, neck=(6, 0, 20)); gaze(z, a + 6, 0.03, -0.01)
    T2 = F(53.6)
    wrist(z, T2, 4); squash(z, T2, 0.05)
    h2 = Holo(z.j['wrL'], off=(0.0, -0.3, -0.3), size=0.12)
    h2.set(T2 + 2, DASH, GREY)
    expr(z, T2 + 6, 'soft', 3); pose(z, T2 + 8, 5, neck=(0, 0, 14)); pose(t_, T2 + 4, 5, neck=(0, 0, -14))
    cm, tg, sh = cam([(a, (0.45, -0.9, 1.6), (0.45, 2.6, 1.62)), (T2 - 8, (0.42, -0.6, 1.62), (0.42, 2.6, 1.64)),
                      (T2 + 2, (0.05, -1.9, 1.55), (0.05, 2.6, 1.58)), (b, (0.05, -1.7, 1.56), (0.05, 2.6, 1.6))], lens=42, focus=t_, fstop=3.5)
    shake(sh, T, 0.04, 6)
    rim((0, 2.6, 1.9), (-2.0, 5, 3.0), 300)


def s20(a, b):  # that's when I finally got it
    scene('day')
    z = make_char('zash', (-0.05, 2.4, 0), -6)
    v = make_char('vale', (0.9, 9.5, 0), 180); v.noblink = True
    walk(v, a, b + 10, (0.9, 8.0, 0), (0.6, 11.5, 0), 180, cycle=24)
    stand(z, a, 0); alive(z, a, b, 3); led(z, a, GREY, 1.0)
    expr(z, a, 'shocked', 0); pose(z, a, 0, neck=(10, 0, 16)); gaze(z, a, 0.02, -0.02, 0)
    pose(z, a + 18, 6, neck=(-4, 0, 0)); gaze(z, a + 18, 0, 0, 3); expr(z, a + 22, 'soft', 3)
    expr(z, a + 38, 'happy', 2)
    hz = head_z(z)
    cam([(a, (-0.35, -0.9, hz - 0.1), (-0.03, 2.4, hz - 0.06)), (b, (-0.2, 0.2, hz - 0.03), (-0.03, 2.4, hz - 0.02))], lens=52, focus=z, fstop=2.0)
    rim((0, 2.4, hz), (2.2, 4.8, 3.0), 380)


def s21(a, b):  # blank never meant worthless. It meant NOT FOR SALE
    scene('day', door_open=True, exposure=0.3)
    z = make_char('zash', (-0.52, 2.8, 0), 14); t_ = make_char('tobi', (0.52, 2.8, 0), -14)
    for c in (z, t_):
        stand(c, a, 0); alive(c, a, b, 11); expr(c, a, 'soft', 0); led(c, a, GREY, 1.0)
    T = a + 14
    pose(z, T - 5, 3, shL=(-20, 20, 0), elL=(-110, 0, 0))                      # wind-up
    pose(t_, T - 5, 3, shR=(-20, -20, 0), elR=(-110, 0, 0))
    pose(z, T, 0, shL=(-68, 30, 0), elL=(-22, 0, 0), spine=(4, 0, -8))          # fist bump
    pose(t_, T, 0, shR=(-68, -30, 0), elR=(-22, 0, 0), spine=(4, 0, 8))
    squash(z, T, 0.06); squash(t_, T, 0.06)
    expr(z, T, 'happy', 1); expr(t_, T, 'happy', 1)
    T2 = F(59.62)
    hb = empty('mid', (0.0, 2.6, 2.62))
    h1 = Holo(hb, off=(0, 0, 0.2), size=0.25); h2 = Holo(hb, off=(0, 0, -0.26), size=0.4)
    h1.set(T2, 'NOT FOR', GOLD, glow=1.3); h2.set(T2 + 5, 'SALE', GOLD, glow=1.3)
    led(z, T2, GOLD); led(t_, T2, GOLD)
    for c in (z, t_):
        pose(c, T2 + 5, 3, neck=(-14, 0, 0)); expr(c, T2 + 30, 'smug', 3)
    pose(z, T2 + 24, 6, shL=(0, -5, 0), elL=(-8, 0, 0), spine=(0, 0, 0)); pose(t_, T2 + 24, 6, shR=(0, 5, 0), elR=(-8, 0, 0), spine=(0, 0, 0))
    cm, tg, sh = cam([(a, (0.0, -0.6, 1.25), (0, 2.8, 1.55)), (T2 - 3, (0.0, -0.9, 1.2), (0, 2.8, 1.6)),
                      (T2 + 4, (0.0, -1.5, 0.95), (0, 2.8, 1.95)), (b, (0.0, -1.75, 0.9), (0, 2.8, 1.98))], lens=34, focus=z, fstop=4.5)
    shake(sh, T, 0.06, 8); shake(sh, T2, 0.05, 7, 2); shake(sh, T2 + 5, 0.07, 9, 3)
    rim((0, 2.8, 1.9), (0, 6.5, 3.2), 520, (1.0, 0.8, 0.5), 2.5)


def s22(a, b):  # walking away into the light
    scene('day', door_open=True, exposure=0.3)
    z = make_char('zash', (-0.42, 3, 0), 180); t_ = make_char('tobi', (0.42, 3, 0), 180)
    for c in (z, t_):
        led(c, a, GOLD)
    walk(z, a, b + 8, (-0.42, 2.6, 0), (-0.42, 8.0, 0), 180, cycle=24)
    walk(t_, a, b + 8, (0.42, 2.4, 0), (0.42, 7.8, 0), 180, cycle=24, phase0=1.6, arms='L')
    pose(t_, a, 0, shR=(-10, -70, 0), elR=(-70, 0, -30))
    for t in range(a + 20, a + 60, 10):
        pose(t_, t, 0, shR=(-150, -20, 0), elR=(-30, 0, 0)); pose(t_, t + 5, 0, shR=(-150, 20, 0), elR=(-40, 0, 0))
    cam([(a, (0.0, -0.4, 0.7), (0, 4, 1.4)), (b, (0.0, -1.0, 1.7), (0, 7, 1.5))], lens=36)
    light('AREA', (0, 15.2, 2.4), 3200, (1.0, 0.85, 0.6), 1.6, target=(0, 6, 1.0))


SHOTS = [s01, s02, s03, s04, s05, s06, s07, s08a, s08b, s09, s10, s11a, s11b, s12, s13, s13b, s14, s15, s16, s17,
         s18, s19, s20, s21, s22]
assert len(SHOTS) == len(CUTS) - 1

if __name__ == '__main__':
    arg = sys.argv[1]
    if arg == 'list':
        print(json.dumps([(f.__name__, F(CUTS[i]), F(CUTS[i + 1]) - 1) for i, f in enumerate(SHOTS)]))
        sys.exit()
    i = int(arg) if arg.isdigit() else [f.__name__ for f in SHOTS].index(arg)
    a, b = F(CUTS[i]), F(CUTS[i + 1]) - 1
    name = SHOTS[i].__name__
    SHOTS[i](a, b)
    if len(sys.argv) > 2:
        fr = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else [(a + b) // 2]
        fr = [a + f if f < 2000 and len(sys.argv) > 3 and sys.argv[2] == 'rel' else f for f in fr]
        bh2.render(name, a, b, OUT, still=fr)
    else:
        os.makedirs(f'{OUT}/{name}', exist_ok=True)
        bh2.render(name, a, b, f'{OUT}/{name}')
