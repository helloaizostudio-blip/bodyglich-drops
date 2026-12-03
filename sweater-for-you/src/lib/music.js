// A tiny, original music-box lullaby synthesised live with the Web Audio API
// (no audio file, no copyright worries). If /music.mp3 exists, that plays instead.

const BPM = 74;
const BEAT = 60 / BPM;

// [midi note, beats] — 8 bars of 3/4
const MELODY = [
  [76, 1], [79, 1], [84, 1],
  [83, 2], [79, 1],
  [81, 1], [76, 1], [72, 1],
  [74, 3],
  [77, 1], [81, 1], [84, 1],
  [83, 1], [81, 1], [79, 1],
  [76, 2], [74, 1],
  [72, 3],
];
// One chord per bar: [bass, arpeggio notes]
const CHORDS = [
  [48, [64, 67, 72]], // C
  [43, [62, 67, 71]], // G
  [45, [64, 69, 72]], // Am
  [43, [62, 67, 71]], // G
  [41, [65, 69, 72]], // F
  [43, [62, 67, 71]], // G
  [48, [64, 67, 72]], // C
  [48, [64, 67, 72]], // C
];
const PHRASE_BEATS = 24;

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

class MusicBox {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.audioEl = null;
    this.timer = null;
    this.nextTime = 0;
    this.step = 0; // beat index inside phrase
    this.melodyIdx = 0;
    this.melodyBeat = 0;
    this.started = false;
    this.muted = false;
  }

  async start(fileUrl) {
    if (this.started) return;
    this.started = true;

    if (fileUrl && (await fileExists(fileUrl))) {
      this.audioEl = new Audio(fileUrl);
      this.audioEl.loop = true;
      this.audioEl.volume = 0;
      this.audioEl.muted = this.muted;
      try {
        await this.audioEl.play();
        fadeElement(this.audioEl, 0.45, 2500);
        return;
      } catch {
        this.audioEl = null;
      }
    }

    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {});

    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    const reverb = this.ctx.createConvolver();
    reverb.buffer = makeImpulse(this.ctx, 2.8);
    const wet = this.ctx.createGain();
    wet.gain.value = 0.45;
    this.bus = this.ctx.createGain();
    this.bus.connect(this.master);
    this.bus.connect(reverb);
    reverb.connect(wet).connect(this.master);
    this.master.connect(this.ctx.destination);

    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.22, this.ctx.currentTime, 1.2);
    this.nextTime = this.ctx.currentTime + 0.2;
    this.timer = setInterval(() => this.schedule(), 90);

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else this.ctx.resume();
    });
  }

  schedule() {
    const ctx = this.ctx;
    while (this.nextTime < ctx.currentTime + 0.35) {
      const t = this.nextTime;
      const bar = Math.floor(this.step / 3);
      const beatInBar = this.step % 3;
      const [bass, arp] = CHORDS[bar];

      if (beatInBar === 0) this.note(bass, t, 2.6, 0.12, 'triangle');
      this.note(arp[beatInBar], t + BEAT * 0.5, 1.4, 0.035, 'sine');

      if (this.melodyBeat === 0) {
        const [m, len] = MELODY[this.melodyIdx];
        this.note(m, t, 1.2 + len * 0.6, 0.16, 'bell');
        this.melodyBeat = len;
        this.melodyIdx = (this.melodyIdx + 1) % MELODY.length;
      }
      this.melodyBeat -= 1;

      this.step = (this.step + 1) % PHRASE_BEATS;
      this.nextTime += BEAT;
    }
  }

  note(midi, t, dur, vol, type) {
    const ctx = this.ctx;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    env.connect(this.bus);

    const partials = type === 'bell' ? [[1, 1], [2, 0.32], [3.01, 0.08]] : [[1, 1]];
    partials.forEach(([mult, amp]) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type === 'triangle' ? 'triangle' : 'sine';
      osc.frequency.value = freq(midi) * mult;
      g.gain.value = amp;
      osc.connect(g).connect(env);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.audioEl) this.audioEl.muted = muted;
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.25);
    }
  }
}

function makeImpulse(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  return buf;
}

async function fileExists(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok && (res.headers.get('content-type') || '').startsWith('audio');
  } catch {
    return false;
  }
}

function fadeElement(el, target, ms) {
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - start) / ms);
    el.volume = target * p;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export const musicBox = new MusicBox();
