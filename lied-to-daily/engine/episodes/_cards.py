"""Shared card-style shots for quick debate episodes. shot spec:
(line, pose, dict(pill=, big=, big_word=, stamp=, stamp_word=, color=, icon=fn))"""
from engine import *

def build(ep, specs):
    K = Kit
    for n, (li, pose, d) in enumerate(specs):
        def draw(p, t, T, d=d, n=n, li=li):
            (None if getattr(ep, 'v2', None) else (K.stars(p, seed=n) if n % 2 else K.bg(p)))
            if d.get('icon'): d['icon'](p, t, T)
            if d.get('pill'): K.pill(p, d['pill'], (540, 110), bg=(30, 30, 36), size=d.get('pill_size', 40), scale=pop(t, 0.08))
            if d.get('big'):
                at = ep.w(d['big_word'][0], d['big_word'][1]) if d.get('big_word') else ep.line(li) + 0.1
                K.big_number(p, d['big'], (540, d.get('big_y', 430)), size=d.get('big_size', 104), fill=d.get('color', YELLOW), scale=pop(T, at))
            if d.get('sub'):
                at = ep.w(d['sub_word'][0], d['sub_word'][1]) if d.get('sub_word') else ep.line(li) + 0.3
                K.pill(p, d['sub'], (540, 620), bg=(20, 20, 30), size=36, scale=pop(T, at))
            if d.get('stamp'):
                at = ep.w(d['stamp_word'][0], d['stamp_word'][1]) if d.get('stamp_word') else ep.line(li) + 0.2
                K.stamp(p, d['stamp'], (540, d.get('stamp_y', 420)), color=d.get('stamp_color', RED), size=d.get('stamp_size', 130), angle=-9, scale=pop(T, at, 0.25))
        ep.shot(ep.line(li) if li else 0.0, pose, draw)
        if d.get('stamp'):
            ep.sound(ep.w(d['stamp_word'][0], d['stamp_word'][1]) if d.get('stamp_word') else ep.line(li) + 0.2, 'thud')
