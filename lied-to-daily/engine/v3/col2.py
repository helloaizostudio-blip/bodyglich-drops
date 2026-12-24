import sys, math
import engine3 as X
from engine3 import *
from engine3 import _n
X.init('col2')
PAL = [(230, 40, 60), (20, 20, 25), (255, 210, 0), (30, 90, 230), (20, 20, 25), (120, 40, 200), (230, 40, 60), (20, 20, 25), (20, 160, 90), (255, 210, 0), (20, 20, 25), (230, 40, 60)]
def phrases():
    out, cur = [], []
    for w in X.S['words']:
        cur.append(w)
        if w['text'][-1] in '.?!' or len(cur) == 5: out.append(cur); cur = []
    if cur: out.append(cur)
    return out
PH = phrases()
HOT = {'lied', 'columbus', "didn't", 'round', 'greeks', 'two', 'thousand', 'stick', 'shadow', 'wrong', 'tiny', 'asia', "hadn't", 'planet'}
def layout(ws, f, maxw=940):
    lines, cur = [], []
    for w in ws:
        test = cur + [w]
        if cur and text_w(' '.join(x['text'].upper().strip('.,?!') for x in test), f) > maxw: lines.append(cur); cur = [w]
        else: cur = test
    if cur: lines.append(cur)
    return lines
def kinetic(t, u):
    pi = max(i for i, p in enumerate(PH) if p[0]['start'] - 0.05 <= t) if t >= PH[0][0]['start'] - 0.05 else 0
    ph = PH[pi]; bgc = PAL[pi % len(PAL)]
    pul = 1 + 0.02 * math.sin(t * 8)
    fr = Image.new('RGBA', (W, H), bgc + (255,)); d = ImageDraw.Draw(fr)
    for j in range(-6, 14):  # diagonal stripes for texture
        x = j * 160 + (t * 60) % 160; d.polygon([(x, 0), (x + 60, 0), (x - 600, H), (x - 660, H)], fill=mix(bgc, (0, 0, 0), 0.12) + (255,))
    light = sum(bgc) > 500; fg = (15, 15, 15) if light else (255, 255, 255); hotc = (230, 30, 50) if light else YEL
    sz = 170; f = F900(sz); lines = layout(ph, f)
    while len(lines) > 3: sz -= 14; f = F900(sz); lines = layout(ph, f)
    y0 = 860 - (len(lines) - 1) * sz * 0.6
    for li, line in enumerate(lines):
        toks = [w['text'].upper().strip('.,?!') for w in line]; tw = text_w(' '.join(toks), f); x = W / 2 - tw / 2
        for tok, w in zip(toks, line):
            k = popk(t, w['start'] - 0.04, 0.14)
            if k > 0:
                col = hotc if _n(w['text']) in HOT else fg
                ww = text_w(tok, f); L = Image.new('RGBA', (int(ww + 40), int(sz * 1.5)), (0, 0, 0, 0))
                ImageDraw.Draw(L).text((20, sz * 0.75), tok, font=f, fill=col, anchor='lm', stroke_width=6 if not light else 0, stroke_fill=(0, 0, 0))
                s = k * pul; L = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.BICUBIC)
                fr.alpha_composite(L, (int(x + ww / 2 - L.width / 2), int(y0 + li * sz * 1.2 - L.height / 2)))
            x += text_w(tok + ' ', f)
    # props
    if Wd('earth') - 0.1 <= t < Wd('greeks') - 0.1 or Wd('planet') - 0.1 <= t < Wd('stick') - 0.1 or Wd('earth', 2) - 0.1 <= t < Wd("that's") - 0.1:
        R = 260 if t < Wd('earth', 2) else int(260 * (1 - 0.6 * ease((t - Wd('tiny')) / 0.4)) // 10 * 10)
        earth(fr, W / 2, 1420, max(60, R))
    if Wd('two') - 0.1 <= t < Wd('one') - 0.1:
        k = popk(t, Wd('two')); n = int(2000 * ease((t - Wd('two')) / 0.8))
        if k > 0: d.text((W / 2, 1400), f'{n:,}', font=F900(int(230 * k) + 1), fill=hotc, anchor='mm', stroke_width=8, stroke_fill=(0, 0, 0))
    if Wd('stick') - 0.1 <= t < Wd('and', 2) - 0.1:
        d.line([(W / 2, 1250), (W / 2, 1560)], fill=fg, width=22)
        q = ease((t - Wd('shadow')) / 0.4); d.polygon([(W / 2, 1560), (W / 2 - 300 * q, 1560), (W / 2, 1530)], fill=(140, 140, 150, 255))
        d.ellipse([W / 2 + 220, 1150, W / 2 + 360, 1290], fill=YEL)
    if Wd('asia') - 0.1 <= t < Wd('send') - 0.1:
        pill(fr, W / 2, 1450, 'HE WAS IN THE AMERICAS', 60, bgc=(0, 0, 0, 230), k=popk(t, Wd("hadn't")))
    return fr
def fin(t, u): return share(t, u, None)
SHOTS = [(0, kinetic), (Wd('send') - 0.06, fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('lied'), Wd("didn't"), Wd('wrong'), Wd("hadn't")], pops=[w['start'] for w in X.S['words'][::2]],
      flashes=[Wd('greeks'), Wd('columbus', 2)], key=2, cap=False)
