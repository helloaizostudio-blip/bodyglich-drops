import sys
import engine3 as X
from engine3 import *
from engine3 import _n
X.init('lem2')
I = lambda n: os.path.join(ROOT, 'img', f'{n}.png')
def img(n, **kw):
    def f(t, u): return vignette(kb(I(n), u, **kw))
    return f
def staged(t, u):
    fr = vignette(kb(I(0), u + 2, punch=True, gray=1.0, dark=0.15))
    stamp(fr, W / 2, 700, 'STAGED', 170, RED + (255,), t - Wd('staged'))
    return fr
def pushed(t, u):
    fr = vignette(kb(I(0), u + 1, zoom=(1.15, 1.3), pan=(0.5, 0.5)))
    pill(fr, W / 2, 620, 'PUSHED BY THE CREW', 64, bgc=RED + (255,), k=popk(t, Wd('pushed')))
    return fr
def oscar(t, u):
    fr = vignette(kb(I(1), u)); pill(fr, W / 2, 330, 'WON AN OSCAR (1959)', 58, k=popk(t, Wd('oscar')))
    return fr
def crates(t, u):
    fr = vignette(kb(I(3), u)); pill(fr, W / 2, 330, 'BOUGHT, THEN SHIPPED IN', 56, k=popk(t, Wd('bought')))
    return fr
def turn(t, u):
    fr = vignette(kb(I(4), u, zoom=(1.05, 1.15))); pill(fr, W / 2, 330, 'FAKE MIGRATION', 60, bgc=RED + (255,), k=popk(t, Wd('fake')))
    return fr
def real(t, u):
    fr = vignette(kb(I(5), u)); stamp(fr, W / 2, 560, 'NEVER', 150, GRN + (255,), t - Wd('ever'), rot=8)
    return fr
def fin(t, u): return share(t, u, I(5))
c = lambda w, n=1: Wd(w, n) - 0.08
SHOTS = [(0, img(0, zoom=(1.0, 1.15), pan=(0.4, 0.3))), (c('lemmings'), img(0, zoom=(1.2, 1.32), pan=(-0.3, 0.2))), (c('it'), oscar), (c('but'), staged),
         (c('the', 2), img(2)), (c('bought'), crates), (c('ran'), turn), (c('then'), pushed), (c('real'), real), (c('and'), img(6)), (c('send'), fin)]
X.run(SHOTS, sys.argv, thuds=[Wd('staged'), Wd('pushed'), Wd('ever')], pops=[Wd('oscar'), Wd('bought'), Wd('fake'), Wd('send')],
      flashes=[Wd('but'), Wd('real')], key=1, cap_kw=dict(hot={'staged', 'oscar', 'never', 'ever', 'fake', 'pushed'}))
