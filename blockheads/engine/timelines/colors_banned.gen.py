#!/usr/bin/env python3
"""Generates timelines/colors_banned.json for the episode "In This World, COLORS Are Banned".
Shot slots come from ../ep_colors/schedule.json (audio is fixed), lip-sync from ../ep_colors/talk.json.
Run:  python3 timelines/colors_banned.gen.py
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.join(HERE, '..', '..', 'ep_colors')
sched = {l['n']: l for l in json.load(open(os.path.join(EP, 'schedule.json')))}
talkj = json.load(open(os.path.join(EP, 'talk.json')))
T0 = lambda n: sched[n]['t0']
T1 = lambda n: sched[n]['t1']
VO = lambda n: sched[n]['vo']
VE = lambda n: sched[n]['vo_end']

actors, props, shots, faces, pops, spreads, fx, bursts, lights, tints, flashes, shakes = {}, [], [], [], [], [], [], [], [], [], [], []

def actor(id, **kw):
    a = actors.setdefault(id, {'id': id, 'actions': []})
    for k, v in kw.items():
        if k == 'actions': a['actions'] += v
        else: a[k] = v
    return a
def act(id, **kw): actors[id]['actions'].append(kw)
def place(id, t, pos, facing): act(id, type='place', t=t, pos=pos, facing=facing)
def face(id, t0, expr, t1=None):
    f = {'actor': id, 't0': t0, 'expr': expr}
    if t1 is not None: f['t1'] = t1
    faces.append(f)
def shot(t0, t1, **kw): shots.append({'t0': t0, 't1': t1, **kw})
def pop(target, t0, t1, frm, to, ease='inOutSine'): pops.append({'target': target, 't0': t0, 't1': t1, 'from': frm, 'to': to, 'ease': ease})
def prop(**kw): props.append(kw); return kw
SHIFT = [0, 0.07]   # keep faces in the upper half (captions sit at ~55-65% height)

# ------------------------------------------------------------------ cast
actor('zash', pos=[0, 0, 60], facing=0, expr='neutral', noSpread=True,
      show=[[T0(4), T1(30)]])
actor('leo', pos=[0, 0, 60], facing=0, expr='neutral', show=[[T0(9), T1(30)]])
actor('mom', pos=[-8.3, 0, -1.3], facing=90, expr='scared', show=[[T0(6), T1(6)]])
actor('dad', pos=[1.0, 0, -4.0], facing=90, expr='teary', show=[[T0(7), T1(8)]])
actor('mayor', pos=[-18, 0, -24], facing=60, expr='grin', noSpread=True, show=[[T0(19), 110.8]])
actor('man', look={'preset': 'scarfman'}, pos=[-1.5, 0, -14], facing=0, expr='neutral', pop=True, show=[[T0(2), T1(3)]])
actor('townA', look={'preset': 'bg', 'seed': 4}, pos=[-8.0, 0.35, -30], facing=0, show=[[0, T1(3)]])
actor('townB', look={'preset': 'bg', 'seed': 9}, pos=[8.0, 0.35, 10], facing=180, show=[[0, T1(3)]])
KIDS = ['k%d' % i for i in range(1, 11)]
for i, k in enumerate(KIDS):
    actor(k, look={'preset': 'kid'}, pos=[0, 0, 80], facing=180, expr='blank', show=[[T0(9), T1(14)]])
# k1,k2 come along on the chase / into the tower / ending
for k in ['k1', 'k2']:
    actors[k]['show'] = [[T0(9), 110.8], [T1(26), T1(30)]]

# ------------------------------------------------------------------ sets
sets = [
    {'t': 0, 'id': 'street', 'params': {'seed': 7}, 'fog': [45, 230]},
    {'t': T0(4), 'id': 'bedroom', 'skyColors': {'top': '#08112a', 'mid': '#142048', 'horizon': '#26345c'},
     'look': {'exposure': 1.3, 'vignette': 0.45}, 'light': {'sunI': 0.75, 'hemiI': 0.75}, 'fogColor': '#1a2238', 'fog': [60, 300]},
    {'t': T0(9), 'id': 'classroom', 'params': {'board': ['RULE 1:', 'NO COLOURS']}, 'look': {'exposure': 1.2}},
    {'t': T0(15), 'id': 'street', 'params': {'seed': 7}, 'fog': [45, 230]},
    {'t': T0(18), 'id': 'towerHall', 'params': {'shatterT': 109.5}, 'look': {'exposure': 1.15, 'vignette': 0.45}, 'fogColor': '#1c1a28'},
    {'t': 110.8, 'id': 'street', 'params': {'seed': 7}, 'fog': [80, 520]},
]

# ------------------------------------------------------------------ global props
STREET_WIN = [[0, T0(4)], [T0(15), T0(18)], [110.8, T1(30)]]
prop(id='tower', type='tower', pos=[0, -2, -200], scale=1.0, show=STREET_WIN)
prop(id='towerB', type='tower', pos=[2, -16, -150], scale=0.75, show=[[T0(4), T0(9)]])
D1 = prop(id='d1', type='drone', pos=[5, 12, -6], rot=[0, -30, 0], params={'pitch': 45, 'scan': 0, 'beam': True, 'beamShow': [[0, 0.01]]},
     show=[[0, T1(3)], [T0(15), T0(18)], [110.8, T1(30)]])
D2 = prop(id='d2', type='drone', pos=[0, 9, -4], rot=[0, 0, 0], params={'pitch': 50, 'scan': 38, 'scanFreq': 1.1, 'beamLen': 16, 'beamShow': [[T0(2), T1(3)], [T0(15), T0(18)]]},
     show=[[T0(2), T1(3)], [T0(15), T0(18)], [110.8, T1(30)]])

# ================================================================== LINE 1-3  grey street
# balloon floats past, zapped at 4.0, drains + drops
prop(id='balloon', type='balloon', pop=True, params={'color': '#ff2238'}, show=[[0, T0(2)]],
     keys=[{'t': 0, 'pos': [-6.5, 1.0, 2]}, {'t': 4.0, 'pos': [-0.5, 5.5, 0], 'ease': 'inOutSine'},
           {'t': 4.35, 'pos': [-0.3, 5.6, 0], 'ease': 'outQuad'}, {'t': 5.6, 'pos': [0.4, -2.0, 0.6], 'ease': 'inQuad'}])
pop('balloon', 4.05, 4.65, 1, 0)
fx.append({'type': 'zap', 't0': 3.95, 't1': 4.45, 'from': {'ref': 'd1', 'offset': [-0.3, -0.2, 0.6]}, 'to': {'ref': 'prop:balloon', 'offset': [0, 3.2, 0]}, 'color': '#ff1a1a', 'flicker': True})
fx.append({'type': 'glow', 't0': 3.95, 't1': 4.6, 'at': {'ref': 'prop:balloon', 'offset': [0, 3.2, 0]}, 'color': '#ff3030', 'size': 4, 'intensity': 1.2, 'grow': [0.5, 1.4]})
flashes.append({'t0': 3.97, 't1': 4.3, 'amount': 0.25, 'color': [1, 0.3, 0.3]})
bursts.append({'t0': 4.05, 'origin': {'ref': 'prop:balloon', 'offset': [0, 3.2, 0]}, 'count': 40, 'speed': 5, 'colors': ['#ff2238', '#ff6070'], 'size': 0.18, 'life': 0.9, 'gravity': -6, 'floor': None})
D1['params']['aimAt'] = [[3.2, 4.6, {'ref': 'prop:balloon', 'offset': [0, 3.2, 0]}]]
D1['params']['beamShow'] = [[3.2, 3.95]]
act('townA', type='walk', t0=0, t1=T1(3), to=[-8.0, 0.35, 10])
act('townB', type='walk', t0=0, t1=T1(3), to=[8.0, 0.35, -40])
face('townA', 0, 'blank'); face('townB', 0, 'blank')
shot(T0(1), T1(1), type='dolly', **{'from': [0.6, 6.5, 32], 'to': [0.2, 5.4, 15]}, target=[0, 5.5, -40], fov=44, ease='inOutSine', shake={'amp': 0.03, 'freq': 0.4})

# line 2: low angle, drone scanning
act('man', type='walk', t0=T0(2), t1=11.0, to=[-1.0, 0, 3.0])
D2['keys'] = [{'t': T0(2), 'pos': [2.5, 9.5, -6]}, {'t': T1(3), 'pos': [0.5, 9.2, -2.5], 'ease': 'inOutSine'}]
shot(T0(2), T1(2), type='dolly', **{'from': [3.8, 0.7, 7.5], 'to': [2.4, 1.0, 4.8]}, target={'ref': 'prop:d2', 'offset': [0, 0.5, 0]}, fov=48, roll=-6, shake={'amp': 0.04, 'freq': 0.6})

# line 3: zap the man in the coloured scarf
ZAP = 11.0
D2['params']['aimAt'] = [[10.2, 12.2, 'man.chest']]
fx.append({'type': 'zap', 't0': ZAP, 't1': ZAP + 0.7, 'from': {'ref': 'prop:d2', 'offset': [0, -0.2, 0.8]}, 'to': 'man.chest', 'color': '#ff1a1a', 'flicker': True, 'width': 0.1})
fx.append({'type': 'glow', 't0': ZAP, 't1': ZAP + 0.8, 'at': 'man.chest', 'color': '#ff3030', 'size': 5, 'intensity': 1.0})
pop('man', ZAP + 0.05, ZAP + 0.65, 1, 0)
bursts.append({'t0': ZAP + 0.1, 'origin': 'man.chest', 'count': 70, 'speed': 6, 'dir': [0.2, 1, -0.3], 'spread': 0.5, 'colors': ['#ff2a6d', '#2a9df4', '#ff6fa0'], 'size': 0.2, 'life': 1.1, 'gravity': 3, 'floor': None})
flashes.append({'t0': ZAP, 't1': ZAP + 0.35, 'amount': 0.3, 'color': [1, 0.25, 0.25]})
shakes.append({'t0': ZAP, 't1': ZAP + 0.5, 'amp': 0.15, 'freq': 7})
act('man', type='flinch', t0=ZAP, t1=ZAP + 0.9)
act('man', type='lookAt', t0=10.2, t1=ZAP + 0.1, target='prop:d2')
face('man', T0(2), 'neutral'); face('man', 10.6, 'shocked'); face('man', 12.0, 'blank')
shot(T0(3), 12.4, type='pushIn', actor='man', part='face', yaw=18, pitch=6, **{'from': 12, 'to': 8.5}, aim=[0, -0.45, 0], fov=42, shift=SHIFT, shake={'amp': 0.04})
shot(12.4, T1(3), type='orbit', target={'ref': 'man.face', 'offset': [0, -0.6, 0]}, actor='man', radius=8.0, height=0.5, **{'from': 25, 'to': -5}, fov=40, shift=SHIFT)

# ================================================================== LINE 4-8  bedroom (night)
B0 = T0(4)
place('zash', B0, [-1.0, 0, 1.5], 120)
act('zash', type='walk', t0=B0 + 0.1, t1=B0 + 1.6, to=[2.5, 0, -1.6], face=90)
act('zash', type='crouch', t0=B0 + 1.6, t1=T1(4) + 0.3, depth=1.1)
act('zash', type='hold', t0=B0, t1=T1(4) - 0.6, pose='front', hand='R')
prop(id='flashlight', type='flashlight', show=[[B0, T1(4) - 0.4]], attach=[{'t0': B0, 't1': T1(4), 'actor': 'zash', 'hand': 'R', 'offset': [0, -0.1, 0.2], 'tilt': 25}])
prop(id='fltarget', type='empty', show=[[B0, T1(4)]],
     keys=[{'t': B0, 'pos': [-6, 2, -6]}, {'t': B0 + 1.6, 'pos': [3.5, 0.5, -6], 'ease': 'inOutSine'}, {'t': B0 + 3.0, 'pos': [5.2, 0.3, -2.6], 'ease': 'inOutSine'}, {'t': T1(4), 'pos': [3.6, 0.4, -1.2], 'ease': 'inOutSine'}])
fx.append({'type': 'cone', 't0': B0, 't1': T1(4) - 0.4, 'from': 'prop:flashlight', 'to': 'prop:fltarget', 'angle': 16, 'color': '#fff1c8', 'intensity': 0.35, 'lengthMul': 1.0})
lights.append({'type': 'spot', 'from': 'prop:flashlight', 'to': 'prop:fltarget', 'intensity': 160, 'angle': 18, 'penumbra': 0.6, 'distance': 30, 'color': '#fff0cc', 'show': [B0, T1(4) - 0.4]})
prop(id='dustybox', type='dustyBox', show=[[B0, T0(9)]],
     keys=[{'t': B0 + 2.6, 'pos': [5.4, 0, -2.6]}, {'t': B0 + 4.4, 'pos': [3.7, 0, -1.4], 'ease': 'inOutCubic'}])
act('zash', type='lookAt', t0=B0, t1=T1(4), target='prop:fltarget')
face('zash', B0, 'worried'); face('zash', B0 + 3.4, 'shocked'); face('zash', B0 + 4.4, 'wonder')
bursts.append({'t0': B0 + 4.3, 'origin': [3.7, 1.0, -1.4], 'count': 40, 'speed': 1.8, 'dir': [0, 1, 0], 'spread': 0.9, 'colors': ['#d8d2c4', '#b8b2a4'], 'size': 0.08, 'life': 2.0, 'gravity': -0.4, 'emissive': False, 'pop': 0})
shot(B0, T1(4), type='dolly', **{'from': [1.6, 1.5, 5.6], 'to': [2.6, 1.3, 3.6]}, target=[3.6, 1.2, -2.2], fov=52, shake={'amp': 0.03})

# line 5: glowing red crayon close-up
L5 = T0(5)
place('zash', L5, [2.6, 0, -0.6], 40)
act('zash', type='hold', t0=L5, t1=T1(8), pose='chest', hand='R', fade=0.3)
act('zash', type='lookAt', t0=L5, t1=T1(5), target='prop:crayon')
prop(id='crayon', type='crayon', pop=True, params={'color': '#ff1414'}, show=[[L5, T1(8)], [T0(10), T1(10)], [T0(23), T1(24)]],
     attach=[{'t0': L5, 't1': T1(8), 'actor': 'zash', 'hand': 'R', 'offset': [0, 0.05, 0.12], 'tilt': -15},
             {'t0': T0(10), 't1': T1(10), 'actor': 'zash', 'hand': 'R', 'offset': [0, 0.05, 0.1], 'upright': False, 'rot': [90, 0, 0]},
             {'t0': T0(23), 't1': T1(24), 'actor': 'zash', 'hand': 'R', 'offset': [0, 0.05, 0.1], 'upright': False, 'rot': [90, 0, 0]}])
fx.append({'type': 'glow', 't0': L5, 't1': T1(8), 'at': {'ref': 'prop:crayon', 'offset': [0, 0.6, 0]}, 'color': '#ff2020', 'size': 2.6, 'intensity': 0.9, 'pulse': 0.8, 'fadeIn': 0.6})
lights.append({'type': 'point', 'pos': {'ref': 'prop:crayon', 'offset': [0, 0.8, 0.4]}, 'intensity': 12, 'distance': 8, 'color': '#ff6060', 'show': [L5, T1(8)]})
bursts.append({'t0': 21.75, 'origin': {'ref': 'prop:crayon', 'offset': [0, 0.85, 0]}, 'count': 50, 'speed': 2.6, 'colors': ['#ff1a1a', '#ff7070', '#ffd0d0'], 'size': 0.07, 'life': 1.2, 'gravity': -1, 'floor': None})
fx.append({'type': 'glow', 't0': 21.7, 't1': 22.6, 'at': {'ref': 'prop:crayon', 'offset': [0, 0.85, 0]}, 'color': '#ff4040', 'size': 1.0, 'intensity': 1.6, 'grow': [0.3, 2.4]})
face('zash', L5, 'wonder'); face('zash', 22.3, 'happy', T1(5))
shot(L5, T1(5), type='pushIn', actor='zash', part='face', yaw=-6, pitch=4, **{'from': 6.4, 'to': 5.0}, aim=[0, -0.9, 0], fov=40, shift=SHIFT, shake={'amp': 0.02})

# line 6: whip pan to mom at the door
L6 = T0(6)
act('zash', type='lookAt', t0=L6 + 0.2, t1=T1(6), target='mom')
face('zash', L6, 'scared', T1(6))
act('mom', type='gesture', style='stop', t0=25.0, t1=T1(6) + 0.2, hand='R')
act('mom', type='walk', t0=L6 + 0.1, t1=L6 + 1.0, to=[-7.0, 0, -1.2], face=95)
face('mom', L6, 'scared'); face('mom', 24.9, 'angry', 25.6); face('mom', 25.6, 'scared')
lights.append({'type': 'point', 'pos': [-11.5, 6, -1.5], 'intensity': 30, 'distance': 18, 'color': '#ffe2a8', 'show': [L6, T1(6)]})
shot(L6, L6 + 0.38, type='whip', pos=[1.2, 3.9, 3.4], **{'from': 'zash.face', 'to': {'ref': 'mom.face', 'offset': [0, -0.6, 0]}}, fov=44)
shot(L6 + 0.38, T1(6), type='pushIn', actor='mom', part='face', yaw=22, pitch=-4, **{'from': 9.5, 'to': 7.4}, aim=[0, -0.3, 0], fov=42, shift=SHIFT, shake={'amp': 0.035})

# line 7-8: dad kneels by zash, warm lamp
L7 = T0(7)
place('zash', L7, [4.6, 0, -4.2], -90)
act('zash', type='sit', t0=L7, t1=T1(8) + 0.3, seatY=2.5, fade=0.01)
act('zash', type='lookAt', t0=L7, t1=T1(8), target='dad')
face('zash', L7, 'sad')
act('dad', type='crouch', t0=L7 - 0.5, t1=T1(8) + 0.3, depth=1.15)
act('dad', type='lookAt', t0=L7, t1=33.0, target='zash')
act('dad', type='lookAt', t0=33.0, t1=T1(8), target=[0, 9, -40])
act('dad', type='point', t0=31.7, t1=33.4, target='prop:crayon', hand='L')
face('dad', L7, 'teary'); face('dad', 29.0, 'sadsmile', 31.4); face('dad', 31.4, 'sad')
prop(id='lamp', type='lamp', pos=[2.4, 2.2, -7.4], show=[[B0, T0(9)]])
pop('lamp', L7 - 0.2, L7 + 1.2, 0, 0.75)
fx.append({'type': 'glow', 't0': L7, 't1': T1(8), 'at': [2.4, 3.9, -7.3], 'color': '#ffb050', 'size': 5, 'intensity': 0.55, 'fadeIn': 0.5})
lights.append({'type': 'point', 'pos': [2.4, 4.5, -6.6], 'intensity': 45, 'distance': 16, 'color': '#ffc070', 'show': [L7, T1(8)]})
tints.append({'t0': L7, 't1': T1(8), 'color': [1.0, 0.82, 0.6], 'amount': 0.12, 'fadeIn': 0.4, 'fadeOut': 0.2})
shot(L7, T1(7), type='dolly', **{'from': [-3.6, 4.6, 4.6], 'to': [-2.4, 4.3, 3.0]}, target=[2.6, 3.4, -4.2], fov=46, shake={'amp': 0.02})
# line 8: dad CU then push toward the window / tower
L8 = T0(8)
shot(L8, 33.0, type='dolly', **{'from': [4.4, 4.8, -8.5], 'to': [4.0, 4.6, -7.9]}, target=[2.4, 2.7, -3.0], fov=58, shift=SHIFT)
shot(33.0, T1(8), type='dolly', **{'from': [-0.5, 5.2, 3.0], 'to': [0.2, 5.8, -5.6]}, targetFrom=[0, 7, -40], targetTo=[1, 14, -60], fov=46, ease='inOutSine', shake={'amp': 0.02})

# ================================================================== LINE 9-14  classroom
C0 = T0(9)
# desk spots (from sets.js): x = col*8.5, bench z = -14+11+row*5.5+0.6
def bench(col, row, side): return [col * 8.5 + side * 1.5, 0, -14 + 11 + row * 5.5 + 0.6]
seats = [('k1', (-1, 0, -1)), ('k2', (-1, 0, 1)), ('zash', (0, 0, -1)), ('leo', (0, 0, 1)), ('k3', (1, 0, -1)), ('k4', (1, 0, 1)),
         ('k5', (-1, 1, -1)), ('k6', (-1, 1, 1)), ('k7', (0, 1, -1)), ('k8', (0, 1, 1)), ('k9', (1, 1, -1)), ('k10', (1, 1, 1))]
SEAT_END = {'zash': T0(10), 'leo': T0(11)}
for who, (c, r, s) in seats:
    place(who, C0, bench(c, r, s), 180)
    end = SEAT_END.get(who, 55.1)
    act(who, type='sit', t0=C0, t1=end, seatY=1.55, fade=0.01 if who in SEAT_END else 0.2)
    if who.startswith('k'): face(who, C0, 'blank')
face('zash', C0, 'sad'); face('leo', C0, 'blank')
shot(C0, T1(9), type='pan', pos=[0, 7.8, -11.5], **{'from': [-9, 2.2, 2.0], 'to': [7, 2.2, 2.0]}, fov=52, ease='inOutSine', shake={'amp': 0.02})

# line 10: crayon flower on the wall
L10 = T0(10)
FL = [10.0, 3.2, -13.75]
place('zash', L10, [11.6, 0, -12.1], 200)
prop(id='flowerDraw', type='drawnFlower', pos=FL, params={'grow': [41.2, 45.0]}, show=[[L10, T1(14)]])
prop(id='drawtip', type='empty', show=[[L10, T1(10)]],
     keys=[{'t': 41.2, 'pos': [FL[0], FL[1], FL[2]]}, {'t': 42.3, 'pos': [FL[0], FL[1] + 1.8, FL[2]]}, {'t': 42.8, 'pos': [FL[0] - 0.4, FL[1] + 0.6, FL[2]]},
           {'t': 43.1, 'pos': [FL[0] + 0.4, FL[1] + 1.0, FL[2]]}, {'t': 43.5, 'pos': [FL[0] + 0.4, FL[1] + 2.4, FL[2]]}, {'t': 44.0, 'pos': [FL[0] - 0.4, FL[1] + 2.4, FL[2]]},
           {'t': 44.5, 'pos': [FL[0], FL[1] + 1.6, FL[2]]}, {'t': 45.0, 'pos': [FL[0], FL[1] + 1.95, FL[2]]}, {'t': 46.0, 'pos': [FL[0] + 0.3, FL[1] + 1.2, FL[2] + 1.0]}])
act('zash', type='point', t0=L10 + 0.4, t1=45.4, target='prop:drawtip', hand='R', fade=0.4)
act('zash', type='lookAt', t0=L10, t1=T1(10), target='prop:drawtip')
face('zash', L10, 'determined'); face('zash', 44.6, 'happy')
fx.append({'type': 'glow', 't0': 41.2, 't1': 45.2, 'at': 'prop:drawtip', 'color': '#ff3030', 'size': 0.9, 'intensity': 1.3, 'pulse': 3})
bursts.append({'t0': 45.0, 'origin': [FL[0], FL[1] + 1.95, FL[2] + 0.3], 'count': 45, 'speed': 3, 'dir': [0, 0.3, 1], 'spread': 0.8, 'colors': ['#ff1a2d', '#ffd21a', '#2fbf4a'], 'size': 0.09, 'life': 1.3, 'gravity': -2, 'floor': None})
shot(L10, 43.4, type='dolly', **{'from': [6.6, 4.6, -7.4], 'to': [7.8, 4.7, -9.2]}, target=[10.2, 4.4, -13.7], fov=44, shake={'amp': 0.02})
shot(43.4, T1(10), type='pushIn', target=[FL[0], FL[1] + 1.5, FL[2]], actor='zash', yaw=150, pitch=4, **{'from': 4.0, 'to': 2.8}, fov=42, ease='inOutSine')

# line 11: Leo's face, red glow
L11 = T0(11)
place('leo', L11, [7.2, 0, -9.6], 145)
act('leo', type='lookAt', t0=L11, t1=T1(12), target='prop:flowerDraw')
act('zash', type='lookAt', t0=L11, t1=T1(12), target='leo')
place('zash', L11, [11.4, 0, -11.2], -120)
face('leo', L11, 'shocked'); face('leo', 46.3, 'wonder'); face('leo', 47.6, 'happy')
fx.append({'type': 'glow', 't0': L11, 't1': T1(11), 'at': {'ref': 'leo.face', 'offset': [0.6, -0.3, -0.7]}, 'color': '#ff2a2a', 'size': 3.4, 'intensity': 0.45, 'pulse': 0.7})
shot(L11, T1(11), type='pushIn', actor='leo', part='face', yaw=62, pitch=2, **{'from': 3.6, 'to': 2.9}, aim=[0, -0.5, 0], fov=44, shift=SHIFT, shake={'amp': 0.02})

# line 12: montage of grey kids cracking smiles
L12 = T0(12)
cuts = [(L12, 50.85, 'k3'), (50.85, 52.3, 'k8'), (52.3, T1(12), 'k5')]
for i, (a, b, k) in enumerate(cuts):
    face(k, a + 0.45, 'happy')
    shot(a, b, type='pushIn', actor=k, part='face', yaw=[14, -16, 10][i], pitch=3, **{'from': 4.3, 'to': 3.4}, aim=[0, -0.5, 0], fov=42, shift=SHIFT, ease='outCubic')
for k in KIDS: face(k, 52.6, 'happy', 54.9)
tints.append({'t0': L12, 't1': T1(12), 'color': [1.0, 0.78, 0.5], 'amount': 0.2})
fx.append({'type': 'glow', 't0': L12, 't1': T1(12), 'at': [FL[0], FL[1] + 2, FL[2] + 0.4], 'color': '#ff4030', 'size': 8, 'intensity': 0.35})

# line 13: alarm, drone bursts through the window
L13 = T0(13)
prop(id='alarm', type='alarmLight', pos=[0, 10.6, -13.6], rot=[90, 0, 0], show=[[C0, T1(14)]], beamSpeed=12)
tints.append({'t0': 54.5, 't1': T1(14), 'color': [1.0, 0.08, 0.08], 'amount': 0.42, 'pulse': 2.0, 'fadeIn': 0.1})
prop(id='d3', type='drone', show=[[L13, T1(14)]], params={'pitch': 25, 'beamShow': [[55.7, T1(14)]], 'scan': 30, 'scanFreq': 2.5},
     keys=[{'t': L13, 'pos': [-26, 6.8, 2], 'rot': [0, 90, 0]}, {'t': 55.1, 'pos': [-17, 6.8, 2]}, {'t': 55.7, 'pos': [-8.5, 7.2, 2.5], 'ease': 'outCubic'},
           {'t': T1(14), 'pos': [-5, 7.6, 3], 'rot': [0, 100, 0]}])
bursts.append({'t0': 55.15, 'origin': [-14.8, 6.5, 2], 'count': 140, 'speed': 11, 'dir': [1, 0.15, 0], 'spread': 0.45, 'colors': ['#dfe8ef', '#b9c6d0', '#ffffff'], 'size': 0.3, 'life': 1.6, 'pop': 0, 'emissive': False, 'shape': 'shard'})
flashes.append({'t0': 55.12, 't1': 55.4, 'amount': 0.5})
shakes.append({'t0': 55.1, 't1': 56.3, 'amp': 0.35, 'freq': 6})
for who, _ in seats:
    act(who, type='flinch', t0=55.2, t1=56.2)
    if who.startswith('k'): face(who, 55.2, 'scared')
face('zash', 55.2, 'scared'); face('leo', 55.2, 'scared')
place('zash', L13, [3.5, 0, -6.0], 180); place('leo', L13, [5.6, 0, -6.4], -150)
shot(L13, 55.0, type='static', pos=[9, 7.5, 11.5], target=[-4, 4.5, -2], fov=50, shake={'amp': 0.04})
shot(55.0, T1(13), type='dolly', **{'from': [7, 6.5, 10.5], 'to': [5.5, 6.0, 9.0]}, target=[-12, 6.5, 2], fov=46, roll=-8)

# line 14: RUN! low handheld, kids running
L14 = T0(14)
face('leo', L14, 'angry'); face('leo', 58.6, 'scared')
act('leo', type='gesture', style='beckon', t0=L14 + 0.2, t1=58.8, hand='L')
act('leo', type='run', t0=58.7, t1=T1(14) + 0.2, to=[13, 0, 7])
for i, k in enumerate(KIDS):
    c, r, s = dict(seats)[k]
    act(k, type='run', t0=57.5 + 0.1 * (i % 4), t1=T1(14), to=[13.5 - (i % 3), 0, 8 + (i % 2)])
act('zash', type='run', t0=58.2, t1=T1(14), to=[12, 0, 6])
shot(L14, T1(14), type='pushIn', actor='leo', part='face', yaw=-12, pitch=-22, **{'from': 5.2, 'to': 3.6}, aim=[0, -0.3, 0], fov=50, shift=[0, 0.05], shake={'amp': 0.14, 'freq': 1.6}, rollFrom=-6, rollTo=6)

# ================================================================== LINE 15-17  chase through the grey city
L15 = T0(15)
runners = [('zash', -1.0, 0), ('leo', 1.4, 0.8), ('k1', -2.6, 2.6), ('k2', 2.6, 3.4)]
for who, x, lag in runners:
    place(who, L15, [x, 0, -22 - lag], 0)
    act(who, type='run', t0=L15, t1=T1(15), to=[x * 0.8, 0, 28 - lag])
    face(who, L15, 'scared')
props_d1 = next(p for p in props if p['id'] == 'd1')
props_d2 = next(p for p in props if p['id'] == 'd2')
props_d1['keys'] = [{'t': 0, 'pos': [5, 12, -6], 'rot': [0, -30, 0]}, {'t': T1(3), 'pos': [5, 12, -6], 'rot': [0, -30, 0]},
                    {'t': L15, 'pos': [-3, 7, -36], 'rot': [0, 0, 0]}, {'t': T1(15), 'pos': [-2, 7.5, 16], 'ease': 'linear'},
                    {'t': T0(17), 'pos': [3, 9, 18], 'rot': [0, 180, 0]}, {'t': T1(17), 'pos': [2, 9, -34], 'ease': 'linear'},
                    {'t': 110.8, 'pos': [6, 16, -10], 'rot': [0, -40, 0]}, {'t': T1(29), 'pos': [8, 15, -20], 'rot': [0, -60, 0]},
                    {'t': T0(30), 'pos': [3.2, 6.8, 0.5], 'rot': [0, 90, 0]}, {'t': 129.9, 'rot': [0, -26, 0], 'ease': 'inOutCubic'}, {'t': T1(30), 'pos': [3.0, 6.9, 0.6], 'rot': [0, -26, 0]}]
props_d1['params']['beamShow'] = [[3.2, 3.95], [L15, T0(16)], [T0(17), T1(17)]]
props_d1['params']['aimAt'] = props_d1['params']['aimAt'] + [[L15, T0(16), 'zash.chest'], [T0(17), T1(17), 'leo.chest'], [129.6, T1(30), 'zash.face']]
props_d2['keys'] = props_d2['keys'] + [{'t': L15, 'pos': [4, 8, -40], 'rot': [0, 0, 0]}, {'t': T1(15), 'pos': [3, 8.5, 12], 'ease': 'linear'},
                                       {'t': T0(17), 'pos': [-4, 10, 22], 'rot': [0, 180, 0]}, {'t': T1(17), 'pos': [-3, 10, -30], 'ease': 'linear'},
                                       {'t': 110.8, 'pos': [-8, 18, -30], 'rot': [0, 30, 0]}, {'t': T1(30), 'pos': [-10, 18, -44]}]
props_d2['params']['aimAt'] = props_d2['params']['aimAt'] + [[L15, T0(16), 'leo.chest'], [T0(17), T1(17), 'zash.chest']]
props_d2['params']['beamShow'] = [[T0(2), T1(3)], [L15, T0(16)], [T0(17), T1(17)]]
shot(L15, 61.6, type='follow', actor='zash', offset=[1.8, 2.6, 10.5], look=[0.8, 2.6, 0], fov=46, roll=-11, shake={'amp': 0.12, 'freq': 1.4})
shot(61.6, T1(15), type='follow', actor='leo', offset=[-4.5, 1.2, 6.0], look=[0, 3.0, -4], fov=50, roll=9, shake={'amp': 0.14, 'freq': 1.6})

# line 16: speed ramp past walls that burst into colour (scene-time; see warp below)
L16 = T0(16)
place('zash', L16, [-8.0, 0.35, 32], 180)
act('zash', type='run', t0=L16, t1=T1(16), to=[-8.0, 0.35, -14])
face('zash', L16, 'determined'); face('zash', 66.0, 'happy')
for who, x in [('leo', -4.5), ('k1', -2.5), ('k2', -5.5)]:
    place(who, L16, [x, 0, 37], 180)
    act(who, type='run', t0=L16, t1=T1(16), to=[x, 0, -8])
WALLS = [(20.0, 3, '#ff2a6d'), (8.0, 5, '#1ec8ff'), (-4.0, 8, '#ffb000')]
v16 = 46.0 / (T1(16) - L16 - 0.3)
for i, (zc, seed, col) in enumerate(WALLS):
    prop(id='mural%d' % i, type='muralWall', pos=[-9.6, 0.35, zc], rot=[0, 90, 0], params={'length': 11, 'height': 5.2, 'seed': seed}, show=[[L16, T1(17)]])
    tt = L16 + 0.15 + (32 - zc) / v16
    act('zash', type='point', t0=tt - 0.55, t1=tt + 0.35, target=[-9.4, 2.6, zc - 1.5], hand='L', fade=0.15)
    pop('mural%d' % i, tt - 0.05, tt + 0.3, 0, 1, 'outCubic')
    prop(id='splat%d' % i, type='splat', pos=[-9.12, 2.8, zc - 0.5], rot=[0, 90, 0], params={'colors': [col, '#ffffff'], 'size': 1.6, 'seed': seed},
         show=[[tt - 0.02, T1(17)]], pop=True, keys=[{'t': tt - 0.02, 'scale': 0.01}, {'t': tt + 0.3, 'scale': 1, 'ease': 'outBack'}])
    bursts.append({'t0': tt, 'origin': [-9.0, 2.8, zc - 0.5], 'count': 90, 'speed': 8, 'dir': [1, 0.4, 0.2], 'spread': 0.55, 'colors': [col, '#ffffff', '#ffe13d', '#3ddc5a'], 'size': 0.2, 'life': 1.3, 'gravity': -14})
    flashes.append({'t0': tt, 't1': tt + 0.18, 'amount': 0.12})
shot(L16, 66.0, type='follow', actor='zash', offset=[7.0, 2.0, -3.5], look=[-1.0, 2.6, -1.5], fov=48, roll=6, shake={'amp': 0.08, 'freq': 1.2})
shot(66.0, T1(16), type='follow', actor='zash', offset=[3.2, 1.0, -9.0], look=[-0.8, 2.8, 0], fov=54, roll=-10, shake={'amp': 0.1, 'freq': 1.4})

# line 17: drone POV above the kids, tower ahead
L17 = T0(17)
for who, x, lag in runners:
    place(who, L17, [x * 1.2, 0, 14 - lag * 1.4], 180)
    act(who, type='run', t0=L17, t1=T1(17) + 0.3, to=[x * 1.2, 0, -40 - lag * 1.4])
shot(L17, T1(17), type='follow', actor='zash', offset=[0.5, 11.0, 10.0], look=[0, 2.0, -9.0], fov=58, roll=4, shake={'amp': 0.07, 'freq': 0.8})
tints.append({'t0': L17, 't1': T1(17), 'color': [1.0, 0.25, 0.25], 'amount': 0.1, 'fadeIn': 0.1, 'fadeOut': 0.1})

# ================================================================== LINE 18-26  tower interior
H0 = T0(18)
crew = [('zash', -1.2), ('leo', 1.3), ('k1', -3.4), ('k2', 3.2)]
for who, x in crew:
    place(who, H0, [x, 0, 13], 180)
    face(who, H0, 'wonder')
fx.append({'type': 'glow', 't0': H0, 't1': 75.6, 'at': [0, 3.6, 12.0], 'color': '#8a6aff', 'size': 9, 'intensity': 0.22})
shot(H0, 75.6, type='dolly', **{'from': [0.2, 2.6, 6.2], 'to': [0.0, 2.9, 7.6]}, target=[0, 3.4, 13], fov=46, shift=SHIFT, shake={'amp': 0.02})
shot(75.6, T1(18), type='crane', **{'from': [0, 2.0, 22], 'to': [0, 17, 34]}, targetFrom=[0, 4, 4], targetTo=[0, 20, -27], fov=56, ease='inOutSine')

# line 19: mayor from the shadow
L19 = T0(19)
place('mayor', L19, [-20, 0, -25], 30)
act('mayor', type='walk', t0=L19 + 0.1, t1=82.2, path=[[-15, 0, -16], [-8.5, 0, -6]], face=55)
act('mayor', type='gesture', style='armsBehind', t0=L19, t1=82.4)
act('mayor', type='gesture', style='explain', t0=82.2, t1=T1(19) + 0.2, hand='R')
face('mayor', L19, 'grin')
lights.append({'type': 'spot', 'pos': [-6, 22, 2], 'to': [-8.5, 0, -6], 'intensity': 220, 'angle': 16, 'penumbra': 0.5, 'distance': 45, 'color': '#e6eeff', 'show': [L19, 110.8]})
for who, x in crew:
    place(who, L19, [x * 1.1 + 2, 0, 6], -140)
    act(who, type='lookAt', t0=L19, t1=T1(22), target='mayor')
    face(who, L19, 'scared')
shot(L19, T1(19), type='dolly', **{'from': [-3.0, 0.9, 4.0], 'to': [-4.6, 1.1, 1.6]}, target={'ref': 'mayor.face', 'offset': [0, -0.6, 0]}, fov=46, shake={'amp': 0.02})

# line 20: Zash angry, shaking
L20 = T0(20)
face('zash', L20, 'angry')
act('zash', type='tremble', t0=L20, t1=T1(20), amount=1.2)
act('zash', type='gesture', style='fists', t0=L20, t1=T1(20) + 0.2)
shot(L20, T1(20), type='pushIn', actor='zash', part='face', yaw=12, pitch=-6, **{'from': 4.6, 'to': 3.3}, aim=[0, -0.4, 0], fov=42, shift=SHIFT, shake={'amp': 0.07, 'freq': 2.5})

# line 21-22: mayor turns away, photo
PH = [-2.2, 4.6, -9.2]
prop(id='photo', type='photo', pos=PH, params={'stand': 3.1}, show=[[T0(18), 110.8]], focusY=0)
L21 = T0(21)
act('mayor', type='turn', t0=L21 + 0.1, t1=L21 + 1.0, to=150)
act('mayor', type='lookAt', t0=L21 + 0.4, t1=T1(22), target='prop:photo')
face('mayor', L21, 'sad'); face('mayor', 87.6, 'teary')
face('zash', L21, 'worried')
shot(L21, 88.4, type='orbit', target={'ref': 'mayor.face', 'offset': [0, -0.6, 0]}, actor='mayor', radius=7.0, height=0.6, **{'from': -30, 'to': -60}, fov=42, shift=SHIFT)
shot(88.4, T1(21), type='dolly', **{'from': [-4.4, 5.0, -2.6], 'to': [-2.9, 4.8, -4.6]}, targetFrom={'ref': 'mayor.face', 'offset': [0, -0.5, 0]}, targetTo=[PH[0], PH[1] + 0.3, PH[2]], fov=42, shift=SHIFT)
L22 = T0(22)
shot(L22, T1(22), type='dolly', **{'from': [-1.7, 5.0, -3.6], 'to': [-2.05, 4.9, -6.3]}, target=[PH[0], PH[1] + 0.3, PH[2]], fov=42, shift=[0, 0.06], ease='inOutSine', shake={'amp': 0.012})

# line 23: Zash walks to the photo
L23 = T0(23)
act('zash', type='walk', t0=L23 + 0.2, t1=98.2, to=[-0.3, 0, -8.4], face=262)
act('mayor', type='lookAt', t0=L23, t1=T1(24), target='zash')
face('zash', L23, 'determined')
shot(L23, T1(23), type='follow', actor='zash', offset=[4.2, 4.6, 6.0], look=[-0.8, 3.4, -2.5], fov=46, shift=[0, 0.05], shake={'amp': 0.025})

# line 24: crayon colours the photo
L24 = T0(24)
act('zash', type='point', t0=L24 + 0.2, t1=103.4, target={'ref': 'prop:photo', 'offset': [0.2, -0.3, 0]}, hand='R')
act('zash', type='lookAt', t0=L24, t1=T1(24), target='prop:photo')
face('zash', L24, 'determined'); face('zash', 102.5, 'happy')
spreads.append({'t0': 99.6, 't1': 102.8, 'origin': [PH[0], PH[1], PH[2] + 0.2], 'from': 0, 'to': 2.15, 'feather': 0.8, 'ease': 'inOutSine'})
pop('photo', 102.8, 103.2, 0, 1)
for k, tb in enumerate([100.2, 101.3, 102.6]):
    bursts.append({'t0': tb, 'origin': [PH[0], PH[1], PH[2] + 0.3], 'count': 50, 'speed': 2.4, 'dir': [0, 0.2, 1], 'spread': 0.9, 'colors': 'rainbow', 'size': 0.07, 'life': 1.6, 'gravity': -0.8, 'floor': None, 'seed': k})
fx.append({'type': 'glow', 't0': 99.6, 't1': T1(24), 'at': [PH[0], PH[1], PH[2] + 0.4], 'color': '#ffd0a0', 'size': 5.5, 'intensity': 0.3, 'fadeIn': 1.5})
shot(L24, T1(24), type='dolly', **{'from': [-3.9, 4.9, -5.0], 'to': [-3.1, 4.8, -6.4]}, target=[PH[0] + 0.1, PH[1] + 0.2, PH[2]], fov=44, shift=[0, 0.06], ease='inOutSine')

# line 25: mayor fills with colour, cries
L25 = T0(25)
place('mayor', L25, [-6.0, 0, -5.6], 110)
act('mayor', type='lookAt', t0=L25, t1=107.9, target='prop:photo')
pop('mayor', L25 + 0.1, L25 + 1.3, 0, 1)
face('mayor', L25, 'sadsmile'); face('mayor', 105.7, 'crying')
fx.append({'type': 'glow', 't0': L25, 't1': T1(25), 'at': {'ref': 'mayor.face', 'offset': [0.8, 0, 0]}, 'color': '#ffb070', 'size': 4, 'intensity': 0.3})
shot(L25, T1(25), type='pushIn', actor='mayor', part='face', yaw=-25, pitch=3, **{'from': 7.4, 'to': 5.2}, aim=[0, -0.3, 0], fov=42, shift=SHIFT, ease='inOutSine')

# line 26: "Let them go" + lever + explosion, then the city
L26 = T0(26)
prop(id='lever', type='lever', pos=[-12.0, 0, -9.0], rot=[0, 60, 0], show=[[T0(18), 110.8]], keys=[{'t': 0, 'arm': 40}, {'t': 108.9, 'arm': 40}, {'t': 109.45, 'arm': -50, 'ease': 'inCubic'}])
act('mayor', type='walk', t0=L26, t1=L26 + 0.9, to=[-9.8, 0, -7.4], face=-60)
act('mayor', type='point', t0=L26 + 0.9, t1=110.2, target={'ref': 'prop:lever', 'offset': [0, 5.6, 0]}, hand='R')
face('mayor', L26, 'crying'); face('mayor', 108.5, 'determined'); face('mayor', 109.6, 'shocked')
SH = 109.5
for k, (ox, oy) in enumerate([(-14, 20), (0, 12), (12, 24), (0, 30), (-24, 10), (24, 14)]):
    bursts.append({'t0': SH + k * 0.04, 'origin': [ox, oy, -26.5], 'count': 260, 'speed': 22, 'dir': [0, 0.3, 1], 'spread': 0.75, 'colors': 'rainbow', 'size': 0.5, 'life': 2.2, 'gravity': -12, 'seed': 10 + k})
flashes.append({'t0': SH, 't1': SH + 0.6, 'amount': 0.85})
shakes.append({'t0': SH, 't1': 111.2, 'amp': 0.5, 'freq': 7})
spreads.append({'t0': SH + 0.05, 't1': 110.8, 'origin': [0, 20, -27], 'from': 0, 'to': 120, 'feather': 10, 'ease': 'outQuad'})
for who in ['leo', 'k1', 'k2']: face(who, SH, 'shocked')
face('zash', SH, 'wonder')
shot(L26, 109.15, type='pushIn', actor='mayor', part='face', yaw=-10, pitch=-14, **{'from': 6.2, 'to': 5.0}, aim=[0, -0.4, 0], fov=46, shift=SHIFT)
shot(109.15, 110.8, type='dolly', **{'from': [0, 3.5, 24], 'to': [0, 5.0, 19]}, target=[0, 16, -27], fov=58)
# outside: colour explodes from the tower over the city
spreads.append({'t0': 110.85, 't1': 113.2, 'origin': [0, 30, -200], 'from': 0, 'to': 470, 'feather': 25, 'ease': 'inQuad'})
pop('sky', 111.2, 113.8, 0, 1, 'inOutSine')
flashes.append({'t0': 110.8, 't1': 111.3, 'amount': 0.7})
flashes.append({'t0': 112.3, 't1': 112.7, 'amount': 0.3})
bursts.append({'t0': 110.9, 'origin': [0, 150, -200], 'count': 300, 'speed': 60, 'spread': 1.0, 'colors': 'rainbow', 'size': 2.2, 'life': 3.0, 'gravity': -10, 'floor': None})
shot(110.8, T1(26), type='crane', **{'from': [2, 14, 70], 'to': [0, 22, 46]}, targetFrom=[0, 50, -200], targetTo=[0, 60, -200], fov=52, ease='outCubic', shake={'amp': 0.1, 'freq': 1.5})

# ================================================================== LINE 27-30  full-colour city, Zash still grey
E0 = 110.8
place('zash', E0, [0, 0, 6], 0)
place('leo', E0, [3.2, 0, 3.0], -30)
place('k1', E0, [-3.4, 0, 1.5], 20); place('k2', E0, [5.5, 0, 0], -50)
for who in ['leo', 'k1', 'k2']:
    face(who, E0, 'happy')
    act(who, type='gesture', style='cheer', t0=T0(27), t1=T1(27))
act('leo', type='jump', t0=115.6, t1=116.6, height=1.4)
act('k1', type='jump', t0=116.2, t1=117.2, height=1.2)
L27 = T0(27)
shot(L27, T1(27), type='keys', fov=56, keys=[{'t': L27, 'pos': [38, 46, 44], 'target': [0, 6, -30]}, {'t': T1(27), 'pos': [-18, 30, 30], 'target': [0, 4, -10], 'ease': 'inOutSine'}])
bursts.append({'t0': L27, 'origin': [0, 40, -10], 'count': 200, 'speed': 10, 'spread': 1.0, 'colors': 'rainbow', 'size': 0.6, 'life': 5.0, 'gravity': -3, 'floor': None, 'drag': 0.3})

# line 28: Zash looks at his hands, still grey
L28 = T0(28)
prop(id='stub', type='crayonStub', pop=True, show=[[L28, T1(30)]], attach=[{'t0': L28, 't1': T1(30), 'actor': 'zash', 'hand': 'R', 'offset': [0, 0.0, 0.15]}])
act('zash', type='gesture', style='lookHands', t0=L28 + 0.2, t1=123.9, fade=0.5)
face('zash', L28, 'neutral'); face('zash', 121.0, 'sad')
for who in ['leo', 'k1', 'k2']: act(who, type='lookAt', t0=L28, t1=T1(30), target='zash')
shot(L28, T1(28), type='dolly', **{'from': [0.8, 3.0, 13.2], 'to': [0.5, 3.0, 11.6]}, target=[0, 2.3, 6.2], fov=50, ease='inOutSine')

# line 29: grey Zash smiling at the colour
L29 = T0(29)
act('zash', type='lookAt', t0=L29, t1=126.0, target=[-8, 8, -20])
act('zash', type='lookAt', t0=126.0, t1=T1(29), target=[8, 9, -20])
face('zash', L29, 'sadsmile'); face('zash', 125.8, 'happy')
bursts.append({'t0': L29, 'origin': [0, 14, 0], 'count': 140, 'speed': 4, 'spread': 1.0, 'colors': 'rainbow', 'size': 0.18, 'life': 4.0, 'gravity': -1.6, 'floor': None, 'drag': 0.5})
shot(L29, T1(29), type='pushIn', actor='zash', part='face', yaw=14, pitch=3, **{'from': 6.4, 'to': 4.2}, aim=[0, -0.5, 0], fov=42, shift=SHIFT, ease='inOutSine')

# line 30: the drone turns its red eye on him
L30 = T0(30)
act('zash', type='lookAt', t0=L30 + 0.6, t1=T1(30), target='prop:d1')
face('zash', L30, 'happy'); face('zash', 129.4, 'shocked')
fx.append({'type': 'glow', 't0': 130.2, 't1': T1(30), 'at': {'ref': 'prop:d1', 'offset': [-0.3, -0.15, 0.8]}, 'color': '#ff1010', 'size': 2.4, 'intensity': 1.2, 'pulse': 1.2})
shot(L30, 129.9, type='overShoulder', actor='zash', look='d1', side='R', dist=3.4, offset=1.4, height=0.4, fov=46)
shot(129.9, T1(30), type='dolly', **{'from': [0.9, 4.9, 4.4], 'to': [2.55, 6.55, 1.6]}, target={'ref': 'prop:d1', 'offset': [-0.36, -0.2, 0.75]}, fov=40, ease='inOutCubic')

# ------------------------------------------------------------------ talk (lip sync)
talk = []
for t in talkj:
    if t.get('actor'):
        talk.append({'actor': t['actor'], 't0': t['t0'], 't1': t['t1'], 'amp': t['amp'], 'ampFps': t.get('ampFps', 30)})

tl = {
    'title': 'Blockheads - In This World, COLORS Are Banned', 'duration': 132.8, 'fps': 30,
    'look': {'exposure': 1.05, 'grain': 0.035, 'vignette': 0.35, 'bloom': 1.0, 'sat': 1.35, 'greyContrast': 1.05, 'greyLift': 0.02},
    'sky': {'top': '#2a7fe0', 'mid': '#7cc0ff', 'horizon': '#ffe2b0'},
    'motionBlur': 0.6,
    # speed ramp on line 16: [output time, scene time]
    'warp': [[0, 0], [T0(16), T0(16)], [65.6, 64.9], [67.0, 67.6], [T1(16), T1(16)], [132.8, 132.8]],
    'sets': sets, 'actors': list(actors.values()), 'props': props, 'faces': faces, 'talk': talk,
    'colourPop': pops, 'spread': spreads, 'fx': fx, 'bursts': bursts, 'lights': lights, 'tints': tints,
    'flashes': flashes, 'shakes': shakes, 'shots': shots,
}
out = os.path.join(HERE, 'colors_banned.json')
json.dump(tl, open(out, 'w'), indent=1)
print('wrote', out, len(shots), 'shots', len(tl['actors']), 'actors', len(props), 'props')
