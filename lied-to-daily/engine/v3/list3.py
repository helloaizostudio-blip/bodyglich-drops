import sys
import engine3 as X
from engine3 import *
from engine3 import _n
X.init('list3')
I = lambda n: os.path.join(ROOT, 'img', f'{n}.png')
def badge(fr, t, n, t0):
    k = popk(t, t0, 0.2)
    if k <= 0: return
    L = Image.new('RGBA', (300, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.ellipse([10, 10, 290, 290], fill=YEL + (255,), outline=(15, 15, 15), width=10)
    d.text((150, 155), f'#{n}', font=F900(140), fill=(15, 15, 15), anchor='mm')
    s = k * (1.25 - 0.25 * min(1, (t - t0) / 0.4)); L = L.resize((max(1, int(300 * s)), max(1, int(300 * s))), Image.BICUBIC)
    fr.alpha_composite(L, (int(W / 2 - L.width / 2), int(520 - L.height / 2)))
def myth(fr, t, a, b):
    if a - 0.05 <= t < b: pill(fr, W / 2, 790, 'MYTH', 62, bgc=RED + (255,), k=popk(t, a))
def scene(n, num=None, t_num=None, extra=None, **kw):
    def f(t, u):
        fr = vignette(kb(I(n), u, **kw))
        if num: badge(fr, t, num, t_num)
        if extra: extra(fr, t)
        return fr
    return f
def intro(t, u):
    fr = vignette(kb(I(10), u, dark=0.25))
    pill(fr, W / 2, 520, '3 THINGS SCHOOL', 78, k=popk(t, 0.0)); pill(fr, W / 2, 650, 'GOT WRONG', 78, bgc=RED + (255,), k=popk(t, 0.35))
    return fr
def e3(fr, t):
    myth(fr, t, Wd('old'), Wd('nope')); stamp(fr, W / 2, 800, 'NOPE', 150, RED + (255,), t - Wd('nope'))
def e3b(fr, t): pill(fr, W / 2, 560, 'UNEVEN FROM DAY ONE', 62, bgc=GRN + (255,), k=popk(t, Wd('uneven')))
def e2(fr, t): myth(fr, t, Wd('sugar'), Wd('in'))
def e2b(fr, t):
    stamp(fr, W / 2, 560, 'NO EFFECT', 120, GRN + (255,), t - Wd("didn't"), rot=6)
def e2c(fr, t): pill(fr, W / 2, 560, 'IT WAS EXPECTATION', 62, bgc=(15, 15, 15, 235), k=popk(t, Wd('parents')))
def e1(fr, t): myth(fr, t, Wd('your'), Wd('they', 3))
def e1b(fr, t):
    stamp(fr, W / 2, 560, "THEY DON'T", 120, RED + (255,), t - Wd("don't"), rot=-6)
    pill(fr, W / 2, 760, 'SKIN SHRINKS BACK', 62, bgc=GRN + (255,), k=popk(t, Wd('shrinks')))
def fin(t, u): return share(t, u, I(10), bottom='WHO BELIEVED ONE')
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, intro), (c('number'), scene(11, 3, Wd('three', 2), e3)), (c('they'), scene(12, extra=e3b)),
         (c('number', 2), scene(13, 2, Wd('two'), e2)), (c('in'), scene(14, extra=e2b)), (c('but'), scene(13, extra=e2c, zoom=(1.2, 1.35))),
         (c('number', 3), scene(15, 1, Wd('one'), e1)), (c('they', 3), scene(16, extra=e1b)), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('nope'), Wd("didn't"), Wd("don't")], pops=[Wd('three', 2), Wd('two'), Wd('one'), Wd('uneven'), Wd('parents'), Wd('shrinks'), Wd('send')],
      flashes=[Wd('number'), Wd('number', 2), Wd('number', 3)], key=0, cap_kw=dict(hot={'nope', "didn't", "don't", 'uneven', 'sugar', 'hyper', 'flows'}))
