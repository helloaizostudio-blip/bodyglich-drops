import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2])); sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from engine import *; from _cards import build
from PIL import ImageDraw
ep = Episode(Path(__file__).parent, ("EINSTEIN DIDN'T", 'FAIL MATHS'), accent=(255, 210, 90))
def grade(p, t, T, top=True):
    d = ImageDraw.Draw(p)
    d.rounded_rectangle([340, 220, 740, 600], radius=20, fill=(250, 245, 230))
    for i, (s, g) in enumerate([('MATHS', '6'), ('PHYSICS', '6'), ('FRENCH', '3')]):
        Kit.text(p, s, (460, 290 + i * 100), size=40, fill=(40, 40, 50), kind='800')
        Kit.text(p, g, (660, 290 + i * 100), size=56, fill=(30, 140, 60) if g == '6' else (200, 60, 50), kind='900')
build(ep, [
 (0, 'point', dict(pill='THE FAILED-MATHS MYTH', pill_size=38, stamp='FAKE', stamp_word=('fail', 0))),
 (1, 'smug', dict(big="IT'S FAKE", big_size=100, color=RED)),
 (2, 'excited', dict(big='AGE 15', big_word=('fifteen', 2), sub='SELF-TAUGHT CALCULUS', sub_word=('calculus', 2))),
 (3, 'thinking', dict(big='1935', big_word=('nineteen', 3), sub='HE LAUGHED IT OFF', sub_word=('laughed', 3))),
 (4, 'point', dict(big='"I MASTERED CALCULUS"', big_size=70, color=(255, 210, 90))),
 (5, 'skeptic', dict(big='SO WHERE FROM?', big_size=90)),
 (6, 'thinking', dict(icon=grade, pill='SWISS SCHOOL GRADES', pill_size=38)),
 (7, 'shocked', dict(icon=grade, pill='6 = TOP MARK', pill_size=40)),
 (8, 'facepalm', dict(stamp='LOOKED LIKE FAILS', stamp_size=96, stamp_word=('failures', 8))),
 (9, 'smug', dict(big="FAILING ISN'T GENIUS", big_size=80, color=RED)),
 (10, 'skeptic', dict(big='A TEACHER TOLD YOU?', big_y=330, big_size=78, color=GREEN, sub='COMMENT BELOW', sub_word=('comment', 10))),
])
ep.cli()
