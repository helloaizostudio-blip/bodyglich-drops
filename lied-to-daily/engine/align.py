"""Forced-align known text to audio with pocketsphinx. Usage: align.py audio.mp3 "text" out.json"""
import sys, json, re, subprocess, os
from pocketsphinx import Decoder
def norm(w):
    w = w.lower().replace('’', "'"); w = re.sub(r"[^a-z0-9'\-]", '', w); return w
NUM = {}
def align(audio, text):
    pcm = subprocess.run(['ffmpeg','-v','error','-i',audio,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
    toks = text.split()
    d0 = Decoder(samprate=16000)
    spoken = []; mapidx = []
    for i, tk in enumerate(toks):
        for part in norm(tk).split('-'):
            if not part: continue
            if d0.lookup_word(part) is None:
                if part.endswith("'s") and d0.lookup_word(part[:-2]): part = part[:-2]
                else: print('OOV', part, file=sys.stderr); continue
            spoken.append(part); mapidx.append(i)
    d = Decoder(samprate=16000, bestpath=False)
    d.set_align_text(' '.join(spoken))
    d.start_utt(); d.process_raw(pcm, full_utt=True); d.end_utt()
    segs = [(s.word, s.start_frame/100, (s.end_frame+1)/100) for s in d.seg() if not s.word.startswith('<') and s.word not in ('(NULL)',)]
    segs = [s for s in segs if not s[0].startswith('[')]
    assert len(segs) == len(spoken), (len(segs), len(spoken))
    out = [None]*len(toks)
    for (w, a, b), i in zip(segs, mapidx):
        out[i] = {'text': toks[i], 'type':'word', 'start': a if out[i] is None else out[i]['start'], 'end': b}
    # fill OOV tokens by interpolation
    for i in range(len(out)):
        if out[i] is None:
            prev = out[i-1]['end'] if i and out[i-1] else 0
            nxt = next((o['start'] for o in out[i+1:] if o), prev+0.3)
            out[i] = {'text': toks[i], 'type':'word', 'start': prev, 'end': nxt}
    return out
if __name__ == '__main__':
    w = align(sys.argv[1], sys.argv[2]); json.dump({'words': w}, open(sys.argv[3], 'w'))
