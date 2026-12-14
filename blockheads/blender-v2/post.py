"""Assemble the test clip: frames -> 1080x1920, captions, code-made SFX, music.
Usage: python3 post.py <frames_root> <music.mp3> <out.mp4>"""
import os, subprocess, sys, wave
import numpy as np

ROOT, MUSIC, OUT = sys.argv[1:4]
FPS, SR = 24, 44100
SHOTS = [('s1', 1, 52), ('s2', 53, 100), ('s3', 101, 140), ('s4', 141, 172), ('s5', 173, 230)]
DUR = 230 / FPS
W = '&HFFFFFF&'; R = '&H3030FF&'; G = '&H50FF30&'
# (start frame, end frame, [(word, colour)])
CAPS = [(4, 26, [('I NEVER', W)]), (27, 52, [('LOOKED UP', W)]),
        (58, 73, [('UNTIL', W)]), (74, 100, [('TODAY', R)]),
        (103, 120, [('HER NUMBER', W)]), (121, 140, [('WAS ', W), ('1', R)]),
        (143, 155, [('SO I', W)]), (156, 172, [('HUGGED HER', W)]),
        (178, 199, [('AND IT', W)]), (200, 230, [('WENT ', W), ('UP', G)])]


def ts(f):
    t = (f - 1) / FPS
    return '%d:%02d:%05.2f' % (t // 3600, t // 60 % 60, t % 60)


def ass(path):
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: C,Inter ExtraBold,104,&H00FFFFFF,&H00101010,&H96000000,1,1,9,3,5,40,40,0

[Events]
Format: Layer, Start, End, Style, Text
"""
    with open(path, 'w') as f:
        f.write(head)
        for a, b, words in CAPS:
            body = ''.join('{\\c%s}%s' % (c, w) for w, c in words)
            f.write('Dialogue: 0,%s,%s,C,{\\pos(540,1330)\\fscx80\\fscy80\\t(0,60,\\fscx108\\fscy108)\\t(60,120,\\fscx100\\fscy100)}%s\n'
                    % (ts(a), ts(b + 1), body))


def env(n, a=0.005, d=4.0):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-d * t)


def sfx(path):
    rng = np.random.default_rng(3)
    buf = np.zeros(int(DUR * SR) + SR)

    def put(f, x, g=1.0):
        i = int((f - 1) / FPS * SR); buf[i:i + len(x)] += x[:len(buf) - i] * g

    def whoosh(d=0.28):
        n = int(d * SR); x = rng.standard_normal(n)
        k = np.hanning(n)
        y = np.cumsum(x); y -= np.linspace(y[0], y[-1], n)
        hp = x - np.convolve(x, np.ones(40) / 40, 'same')
        return (hp * 0.5 + y / np.abs(y).max() * 0.2) * k

    def thump(f0=95, d=0.5):
        n = int(d * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * (f0 * t + 30 * (1 - np.exp(-t * 18)) / 18 * 3)) * env(n, 0.003, 9) \
            + rng.standard_normal(n) * env(n, 0.001, 45) * 0.4

    def ding(f, d=0.7):
        n = int(d * SR); t = np.arange(n) / SR
        return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.01 * t) + 0.25 * np.sin(2 * np.pi * f * 3.0 * t)) * env(n, 0.002, 6)

    def steps(f):
        n = int(0.08 * SR)
        return rng.standard_normal(n) * env(n, 0.001, 60)

    for _, a, _b in SHOTS[1:]:
        put(a - 2, whoosh(), 0.5)
    for f in range(8, 52, 7):
        put(f, steps(f), 0.18)
    for f in range(143, 156, 3):
        put(f, steps(f), 0.3)
    put(74, thump(), 0.9); put(74, ding(196, 1.2), 0.25)          # shock
    put(156, thump(80, 0.6), 1.0)                                  # hug impact
    for i, f in enumerate((200, 209, 217, 224)):
        put(f, ding(880 * 2 ** (i * 2 / 12)), 0.35)                 # number ticks up
    buf = np.tanh(buf * 0.9)
    with wave.open(path, 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((buf[:int(DUR * SR)] * 30000).astype(np.int16).tobytes())


tmp = os.path.dirname(OUT) or '.'
lst = f'{tmp}/frames.txt'
with open(lst, 'w') as f:
    for s, a, b in SHOTS:
        for i in range(a, b + 1):
            f.write(f"file '{ROOT}/{s}/f_{i:04d}.png'\nduration {1 / FPS:.6f}\n")
ass(f'{tmp}/caps.ass'); sfx(f'{tmp}/sfx.wav')
vf = (f"scale=1080:1920:flags=lanczos,unsharp=5:5:0.5,eq=saturation=1.12:contrast=1.04,"
      f"vignette=PI/6,ass={tmp}/caps.ass,format=yuv420p")
af = (f"[1:a]atrim=0:{DUR},volume=0.55,afade=t=in:d=0.3,afade=t=out:st={DUR - 1.2}:d=1.2[m];"
      f"[2:a]volume=1.0[s];[m][s]amix=inputs=2:normalize=0,alimiter=limit=0.95[a]")
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-r', str(FPS), '-i', lst,
                       '-i', MUSIC, '-i', f'{tmp}/sfx.wav', '-filter_complex', f"[0:v]{vf}[v];{af}",
                       '-map', '[v]', '-map', '[a]', '-r', str(FPS), '-c:v', 'libx264', '-crf', '20', '-preset', 'slow',
                       '-c:a', 'aac', '-b:a', '128k', '-t', f'{DUR}', '-movflags', '+faststart', OUT])
print('wrote', OUT)
