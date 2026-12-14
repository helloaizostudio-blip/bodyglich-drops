"""Post: frames -> video + captions (ASS) + voice + music + synth SFX + end card.  python3 post.py out.mp4"""
import json, os, sys, subprocess, shutil, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); os.chdir(H)
ev = json.load(open('events.json')); TL = json.load(open('voice/timeline.json'))
FPS = ev['fps']; IDS = [s['id'] for s in TL]
out = sys.argv[1]
ENDCARD = 2.2

CAPS = {
 's01': ["I CAN SEE", "A {g}NUMBER", "ABOVE EVERYONE'S", "HEAD"],
 's02': ["IT'S HOW MANY", "TIMES", "I'LL SEE THEM", "{r}AGAIN"],
 's03': ["MY MOM'S WAS", "{g}NINE THOUSAND", "SO I RELAXED"],
 's04': ["EVERY NIGHT", "SHE SAID", "GOOD NIGHT"],
 's05': ["EVERY NIGHT", "I DIDN'T", "LOOK UP", "FROM MY {r}PHONE"],
 's06': ["THEN ONE NIGHT", "I LOOKED"],
 's07': ["HER NUMBER", "SAID {r}ONE"],
 's08': ["I DROPPED", "MY PHONE", "AND {r}RAN"],
 's09': ["I HUGGED HER", "LIKE IT WAS", "THE {r}LAST TIME"],
 's10': ["AND THE NUMBER", "STARTED", "{g}GOING UP"],
 's11': ["IT NEVER COUNTED", "THE TIMES", "I'D SEE HER"],
 's12': ["IT COUNTED", "THE TIMES", "I'D ACTUALLY", "{g}LOOK"],
}
COL = {'g': '&H5AFF2B&', 'r': '&H3030FF&', 'w': '&HFFFFFF&'}


def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def ass():
    L = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "", "[V4+ Styles]",
         "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
         "Style: C,Inter ExtraBold,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,8,3,5,40,40,0,1",
         "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    for s in TL:
        chunks = CAPS[s['id']]; n = [len(c.replace('{g}', '').replace('{r}', '')) + 2 for c in chunks]
        t = s['start']; dur = s['end'] - s['start']
        for c, k in zip(chunks, n):
            e = t + dur * k / sum(n)
            txt = c
            for key in 'gr':
                if '{' + key + '}' in txt:
                    a, b = txt.split('{' + key + '}')
                    txt = a + '{\\c' + COL[key] + '\\fscx112\\fscy112}' + b
            pop = '{\\pos(540,1330)\\fscx80\\fscy80\\t(0,70,\\fscx100\\fscy100)}'
            L.append(f"Dialogue: 0,{ts(t)},{ts(max(e, t + 0.2))},C,,0,0,0,,{pop}{txt}")
            t = e
    open('caps.ass', 'w').write('\n'.join(L))


SR = 44100


def env(n, a=0.005, d=6.0):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-d * t)


def tone(f, dur, d=6.0, harm=(1, 0.4, 0.2)):
    t = np.arange(int(dur * SR)) / SR
    return sum(h * np.sin(2 * np.pi * f * (i + 1) * t) for i, h in enumerate(harm)) * env(len(t), d=d)


def sfx(kind):
    rng = np.random.default_rng(3)
    if kind == 'ching':
        a = tone(1318, 0.5, 9); b = tone(1976, 0.6, 7)
        y = np.zeros(int(0.7 * SR)); y[:len(a)] += a * 0.5; o = int(0.07 * SR); y[o:o + len(b)] += b * 0.5
        return y * 0.35
    if kind == 'bad':
        t = np.arange(int(0.45 * SR)) / SR; f = 420 - 500 * t
        return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * env(len(t), d=5) * 0.22
    if kind == 'buzz':
        t = np.arange(int(1.2 * SR)) / SR
        return np.sin(2 * np.pi * 155 * t) * (np.sin(2 * np.pi * 2.2 * t) > -0.3) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * t)) * 0.4
    if kind == 'rumble':
        n = int(2.2 * SR); x = rng.standard_normal(n); k = np.ones(400) / 400
        return np.convolve(x, k, 'same') * np.hanning(n) * 9
    if kind == 'growl':
        t = np.arange(int(2.0 * SR)) / SR; f = 52 + 10 * np.sin(2 * np.pi * 0.7 * t)
        s = 2 * ((np.cumsum(f) / SR) % 1) - 1
        return s * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.hanning(len(t)) * 0.5
    if kind == 'heart':
        t = np.arange(int(0.5 * SR)) / SR
        one = np.sin(2 * np.pi * (70 - 40 * t) * t) * np.exp(-22 * t)
        y = one.copy(); o = int(0.2 * SR); y[o:] += 0.7 * one[:len(one) - o]
        return y * 0.9
    if kind == 'thud':
        t = np.arange(int(0.3 * SR)) / SR
        return (np.sin(2 * np.pi * 90 * t) + rng.standard_normal(len(t)) * 0.3 * np.exp(-40 * t)) * np.exp(-18 * t) * 0.6
    if kind in ('hush', 'back'):
        return np.zeros(10)
    if kind == 'boom':
        t = np.arange(int(2.4 * SR)) / SR; f = 30 + 70 * np.exp(-5 * t)
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-1.6 * t)
        nz = rng.standard_normal(len(t)) * np.exp(-14 * t) * 0.5
        return np.clip((b + nz) * 1.5, -1, 1) * 0.9


def audio(total):
    n = int(total * SR); mix = np.zeros(n)
    for e in ev['events']:
        y = sfx(e['k']); a = int(e['t'] * SR); b = min(n, a + len(y))
        if b > a: mix[a:b] += y[:b - a]
    ta, tb = ev['start']['s06'], ev['start']['s10']
    a = int(ta * SR); b = int(tb * SR); t = np.arange(b - a) / SR
    dr = (np.sin(2 * np.pi * 49 * t) + 0.6 * np.sin(2 * np.pi * 73.5 * t + 1)) * np.minimum(t / 2, 1) * np.minimum((t[-1] - t) / 0.4, 1) * 0.12
    mix[a:b] += dr
    sf.write('sfx.wav', np.clip(mix, -1, 1), SR)
    return ta, tb


def main():
    ass()
    shutil.rmtree('all', ignore_errors=True); os.makedirs('all')
    k = 0
    for s in IDS:
        for i in range(1, ev['frames'][s] + 1):
            p = f'{H}/fr/{s}/f_{i:04d}.png'
            if not os.path.exists(p): continue
            k += 1; os.symlink(p, f'all/f_{k:05d}.png')
    vid = k / FPS; total = vid + ENDCARD
    ta, tb = audio(total)
    F = '/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf'
    vf = (f"[0:v]scale=1080:1920:flags=lanczos,ass=caps.ass:fontsdir=/usr/share/fonts/opentype/inter,format=yuv420p[v0];"
          f"color=c=black:s=1080x1920:r={FPS}:d={ENDCARD},"
          f"drawtext=fontfile={F}:text='LOOK UP':fontcolor=0x2BFF5A:fontsize=150:x=(w-text_w)/2:y=740,"
          f"drawtext=fontfile={F}:text='SEND THIS TO':fontcolor=white:fontsize=78:x=(w-text_w)/2:y=950,"
          f"drawtext=fontfile={F}:text='YOUR MOM':fontcolor=white:fontsize=110:x=(w-text_w)/2:y=1050,"
          f"drawtext=fontfile={F}:text='BLOCKHEADS':fontcolor=0x888888:fontsize=44:x=(w-text_w)/2:y=1500,format=yuv420p[v1];"
          f"[v0][v1]concat=n=2:v=1:a=0[v];"
          f"[1:a]aresample={SR},volume=1.5[vo];"
          f"[2:a]aresample={SR},volume='0.16-0.135*clip((t-{ta})/0.25,0,1)+0.135*clip((t-{tb})/0.6,0,1)':eval=frame,afade=t=out:st={total - 1.5}:d=1.5[mu];"
          f"[3:a]volume=1.0[fx];[vo][mu][fx]amix=inputs=3:normalize=0:duration=longest,alimiter=limit=0.95,apad[a]")
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(FPS), '-i', 'all/f_%05d.png', '-i', 'voice/voice.wav',
           '-stream_loop', '-1', '-i', 'music.mp3', '-i', 'sfx.wav', '-filter_complex', vf, '-map', '[v]', '-map', '[a]',
           '-t', f'{total:.3f}', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k',
           '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True)
    print('frames', k, 'video', vid, 'total', total)


main()
