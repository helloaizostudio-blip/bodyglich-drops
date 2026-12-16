"""Post for "Not For Sale": frames -> 1080x1920 + kinetic captions (ASS) + voice + music + code-made SFX.
Usage: python3 post.py <frames_root> <music.mp3> <out.mp4> [last_frame]"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

ROOT, MUSIC, OUT = sys.argv[1:4]
FPS, SR = 24, 44100
HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = json.loads(subprocess.run([sys.executable, f'{HERE}/ep.py', 'list'], capture_output=True, text=True)
                   .stdout.strip().splitlines()[-1])
S = {n: (a, b) for n, a, b in SHOTS}
LAST = int(sys.argv[4]) if len(sys.argv) > 4 else SHOTS[-1][2]
DUR = LAST / FPS
TL = json.load(open(f'{HERE}/voice/timeline.json'))

W = '&HFFFFFF&'; R = '&H3838FF&'; G = '&H5CFF4A&'; Y = '&H30D8FF&'
KEY = {'price': G, 'wrist.': W, 'costs': G, 'buy': R, 'ninety': G, 'crore.': G, 'five': G, 'hundred': G, 'rupees.': G,
       'hundred.': G, 'twelve': G, 'lakh.': G, 'blank.': R, 'blank': R, 'worthless.': R, 'never': Y, 'laughed.': Y,
       'broken.': Y, 'black': R, 'coat': R, 'paid': G, 'whatever': R, 'owned': R, 'everyone.': R, 'except': Y, 'me.': Y,
       'error.': R, 'cheque.': G, 'tore': Y, 'half.': Y, 'mine.': Y, 'not': Y, 'for': Y, 'sale.': Y, 'friend': Y,
       'friend.': G, 'sell.': R, 'tobi.': Y}
BIG = {'blank.', 'worthless.', 'error.', 'sale.', 'half.', 'everyone.', 'crore.', 'cheque.'}


def ts(t):
    t = max(0, t)
    return '%d:%02d:%05.2f' % (t // 3600, t // 60 % 60, t % 60)


def chunks(words):
    """Group into 1-2 word captions; a sentence end or a key word closes the chunk."""
    out, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) == 2 or w[-1] in '.?,' or len(w) > 8:
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return out


def ass(path):
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: C,Inter ExtraBold,112,&H00FFFFFF,&H00101010,&H96000000,1,1,10,4,5,40,40,0
Style: E,Inter ExtraBold,92,&H00FFFFFF,&H00101010,&H96000000,1,1,10,4,5,40,40,0

[Events]
Format: Layer, Start, End, Style, Text
"""
    n = 0
    with open(path, 'w') as f:
        f.write(head)
        for s in TL:
            words = s['text'].split()
            if s['id'] == 'l23':   # CTA: two stacked lines that stay up
                t0 = s['start']
                f.write('Dialogue: 0,%s,%s,E,{\\pos(540,1250)\\fad(80,0)\\fscx70\\fscy70\\t(0,90,\\fscx106\\fscy106)\\t(90,160,\\fscx100\\fscy100)}SEND THIS TO\n' % (ts(t0), ts(DUR)))
                f.write('Dialogue: 0,%s,%s,E,{\\pos(540,1370)\\fad(80,0)\\c%s\\fscx70\\fscy70\\t(0,90,\\fscx106\\fscy106)\\t(90,160,\\fscx100\\fscy100)}THE FRIEND\n' % (ts(t0 + 0.55), ts(DUR), Y))
                f.write('Dialogue: 0,%s,%s,E,{\\pos(540,1490)\\fad(80,0)\\fscx70\\fscy70\\t(0,90,\\fscx106\\fscy106)\\t(90,160,\\fscx100\\fscy100)}YOU\'D {\\c%s}NEVER SELL\n' % (ts(t0 + 1.25), ts(DUR), R))
                continue
            tot = sum(len(w) + 1.5 for w in words)
            t = s['start']; dur = s['end'] - s['start']
            for ch in chunks(words):
                d = dur * sum(len(w) + 1.5 for w in ch) / tot
                body = ' '.join('{\\c%s}%s' % (KEY.get(w.lower(), W), w.upper().strip(',')) for w in ch)
                big = any(w.lower() in BIG for w in ch)
                sc = 124 if big else 100
                sc = min(sc, int(960 / (len(' '.join(ch)) * 0.56)))   # keep wide captions inside the frame
                ang = (-3, 3, 0)[n % 3] if big else 0
                f.write('Dialogue: 0,%s,%s,C,{\\pos(540,1340)\\frz%d\\fscx%d\\fscy%d\\t(0,70,\\fscx%d\\fscy%d)\\t(70,140,\\fscx%d\\fscy%d)}%s\n'
                        % (ts(t), ts(t + d + (0.12 if ch[-1][-1] in '.?' else 0)), ang, sc * 0.72, sc * 0.72,
                           sc * 1.1, sc * 1.1, sc, sc, body))
                t += d; n += 1


def env(n, a=0.005, d=4.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-d * t)


def sfx(path):
    rng = np.random.default_rng(3)
    buf = np.zeros(int(DUR * SR) + 2 * SR)

    def put(f, x, g=1.0):
        i = int((f - 1) / FPS * SR)
        if 0 <= i < len(buf) - len(x):
            buf[i:i + len(x)] += x * g

    def tone(f0, d, dec=6.0, harm=(1, 0.5, 0.25)):
        n = int(d * SR); t = np.arange(n) / SR
        return sum(h * np.sin(2 * np.pi * f0 * (k + 1) * (1.003 ** k) * t) for k, h in enumerate(harm)) * env(n, 0.002, dec)

    def whoosh(d=0.3):
        n = int(d * SR); x = rng.standard_normal(n)
        hp = x - np.convolve(x, np.ones(60) / 60, 'same')
        lp = np.convolve(x, np.ones(25) / 25, 'same')
        return (hp * 0.35 + lp * 1.2) * np.hanning(n)

    def thump(f0=80, d=0.6, g=1.0):
        n = int(d * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * (f0 * t + 9 * (1 - np.exp(-t * 20)))) * env(n, 0.003, 8)
                + rng.standard_normal(n) * env(n, 0.001, 50) * 0.35) * g

    def tick(f0=1800):
        n = int(0.03 * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * f0 * t) * env(n, 0.001, 120)

    def chaching(base=1318):
        return np.concatenate([tone(base, 0.09, 30) * 0.7, tone(base * 1.5, 0.6, 7)])

    def buzz(d=0.28, f0=150):
        n = int(d * SR); t = np.arange(n) / SR
        return np.sign(np.sin(2 * np.pi * f0 * t)) * 0.5 * np.minimum(1, t / 0.005) * np.minimum(1, (d - t) / 0.03)

    def rip(d=0.35):
        n = int(d * SR); x = rng.standard_normal(n)
        hp = x - np.convolve(x, np.ones(12) / 12, 'same')
        t = np.arange(n) / SR
        return hp * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 70 * t))) * np.hanning(n)

    def beat():
        return np.concatenate([thump(55, 0.16, 1.0), thump(48, 0.3, 0.7)])

    def drone(d, f0=55):
        n = int(d * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f0 * t) + 0.6 * np.sin(2 * np.pi * f0 * 1.5 * t + np.sin(t * 2))) * np.hanning(n)

    for i, (n_, a, b) in enumerate(SHOTS[1:]):                      # cuts
        put(a - 3, whoosh(), 0.5 if n_ in ('s02', 's03', 's04', 's05', 's11a', 's11b', 's12') else 0.16)
    a = S['s01'][0]
    for i in range(3):
        put(a + 4 + i * 5, chaching(1175 * 2 ** (i * 2 / 12)), 0.3); put(a + 3 + i * 5, thump(110, 0.25), 0.5)
    for n_, t0, t1 in (('s03', 5, 24), ('s04', 5, 22), ('s05', 26, 44)):
        a = S[n_][0]
        for f in range(a + t0, a + t1, 2):
            put(f, tick(1500 + 40 * (f - a - t0)), 0.22)
        put(a + t1, chaching() if n_ != 's04' else tone(180, 0.6, 5, (1, 0.6, 0.3)), 0.32)
    put(S['s04'][0] + 24, thump(60, 0.7), 0.9)
    a = S['s06'][0]
    for f in range(a + 8, a + 24, 4):
        put(f, tick(700), 0.3)
    put(a + 26, tone(196, 1.2, 3, (1, 0.3)), 0.3); put(a + 26, thump(55, 0.8), 0.7)
    a = S['s08b'][0]
    for f in (a + 22, a + 30, a + 38):
        put(f, tick(900), 0.5); put(f, thump(200, 0.08), 0.3)
    put(a + 38, tone(1046, 0.4, 8), 0.18)
    a, b = S['s09']
    put(a, drone((S['s12'][1] - a) / FPS + 0.5, 49), 0.16)
    put(a, thump(40, 1.5), 1.0)
    for f in range(a + 6, b, 13):
        put(f, thump(70, 0.25), 0.55)
    put(S['s10'][0] + 30, thump(50, 0.8), 1.0); put(S['s10'][0] + 30, buzz(0.18, 110), 0.3)
    put(S['s10'][0] + 58, thump(120, 0.15), 0.5)
    for n_ in ('s11a', 's11b'):
        put(S[n_][0] + 9, thump(50, 0.6), 1.0); put(S[n_][0] + 9, buzz(0.16, 110), 0.3)
    for i in range(3):
        put(S['s12'][0] + 4 + i * 4, thump(55 - 5 * i, 0.5), 0.8)
    a = S['s13b'][0]
    for f in range(a + 4, a + 44, 10):
        put(f, tone(2400, 0.12, 25, (1,)), 0.1)
    for i, t in enumerate((39.1, 39.58, 40.05)):
        put(int(round(t * FPS)) + 1, buzz(0.26, 140 - 12 * i), 0.5 + 0.08 * i)
    put(S['s14'][0] + 14, whoosh(0.25), 0.5); put(S['s14'][0] + 20, thump(90, 0.3), 0.6)
    put(S['s15'][0] + 8, tone(1568, 0.5, 9), 0.2)
    for f in range(S['s16'][0] + 6, S['s18'][0] + 8, 19):             # heartbeat under the betrayal
        put(f, beat(), 0.95)
    T = S['s18'][0] + 12
    put(T - 1, rip(), 1.0); put(T + 2, thump(45, 1.2), 1.1); put(T + 3, tone(523, 1.4, 3, (1, 0.5, 0.3)), 0.22)
    a = S['s19'][0]
    for f in range(a + 8, a + 26, 3):
        put(f, tick(2600), 0.3)
    put(a + 26, tone(330, 0.5, 6, (1, 0.4)), 0.3)
    put(int(round(53.6 * FPS)) + 3, tone(392, 0.5, 6, (1, 0.4)), 0.3)
    a = S['s21'][0]
    put(a + 14, thump(90, 0.4), 1.0)
    T2 = int(round(59.62 * FPS)) + 1
    for i, fq in enumerate((523, 659, 784)):
        put(T2, tone(fq, 2.2, 2.0), 0.16)
    put(T2, thump(45, 1.2), 0.9); put(T2 + 5, thump(40, 1.5), 1.1); put(T2 + 5, tone(1046, 2.0, 2.5), 0.14)
    buf = np.tanh(buf * 0.85)
    with wave.open(path, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((buf[:int(DUR * SR)] * 30000).astype(np.int16).tobytes())


tmp = os.path.dirname(os.path.abspath(OUT))
lst = f'{tmp}/frames.txt'
with open(lst, 'w') as f:
    for n_, a, b in SHOTS:
        for i in range(a, min(b, LAST) + 1):
            f.write(f"file '{os.path.abspath(ROOT)}/{n_}/f_{i:04d}.png'\nduration {1 / FPS:.6f}\n")
ass(f'{tmp}/caps.ass'); sfx(f'{tmp}/sfx.wav')
# music: full under the story, darker and lower while the man owns the school, almost gone at the betrayal
c0, c1 = (S['s09'][0] - 1) / FPS, (S['s16'][0] - 1) / FPS
c2 = (S['s18'][0] + 11) / FPS
vol = (f"0.30-0.12*clip((t-{c0})/0.4,0,1)-0.13*clip((t-{c1})/0.4,0,1)+0.33*clip((t-{c2})/0.15,0,1)")
vf = (f"scale=1080:1920:flags=lanczos,unsharp=5:5:0.6,eq=saturation=1.14:contrast=1.05,"
      f"vignette=PI/7,ass={tmp}/caps.ass,format=yuv420p")
af = (f"[1:a]aresample={SR},volume=1.7,acompressor=threshold=-18dB:ratio=3:makeup=2[vo];"
      f"[2:a]aresample={SR},volume='{vol}':eval=frame,afade=t=in:d=0.2,afade=t=out:st={DUR - 1.5}:d=1.5[m];"
      f"[3:a]volume=0.9[s];[vo][m][s]amix=inputs=3:normalize=0:duration=longest,alimiter=limit=0.95[a]")
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-r', str(FPS), '-i', lst,
                       '-i', f'{HERE}/voice/voice.wav', '-stream_loop', '-1', '-i', MUSIC, '-i', f'{tmp}/sfx.wav',
                       '-filter_complex', f"[0:v]{vf}[v];{af}", '-map', '[v]', '-map', '[a]', '-r', str(FPS),
                       '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k',
                       '-t', f'{DUR}', '-movflags', '+faststart', OUT])
print('wrote', OUT, DUR)
