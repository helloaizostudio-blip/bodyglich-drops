import * as THREE from 'three';

/** Deterministic pseudo-random so the room looks the same every time. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * A soft-focus neon streamer room painted on a canvas: shelves of figurines
 * and plushies, LED strips, a neon cat sign and a desk glow. Drawn rather
 * than photographed so it ships with the app, costs nothing and has no
 * licence attached. 16:9; the stage crops it to fit.
 */
export function makeRoomTexture(): THREE.CanvasTexture {
  const W = 1600;
  const H = 900;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const r = rng(7);

  // wall
  const wall = g.createLinearGradient(0, 0, W, H);
  wall.addColorStop(0, '#3a2a5c');
  wall.addColorStop(0.5, '#5a3a78');
  wall.addColorStop(1, '#2a1f47');
  g.fillStyle = wall;
  g.fillRect(0, 0, W, H);

  const glow = (x: number, y: number, rad: number, color: string, alpha = 1) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = alpha;
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    g.globalAlpha = 1;
  };
  glow(260, 300, 620, 'rgba(255,120,210,0.55)');
  glow(1380, 260, 600, 'rgba(140,120,255,0.55)');
  glow(820, 880, 700, 'rgba(255,150,220,0.35)');

  g.filter = 'blur(7px)';
  // shelving units left and right, centre kept clear for the avatar
  const shelf = (x: number, w: number) => {
    g.fillStyle = 'rgba(244,238,255,0.9)';
    g.fillRect(x, 40, w, 800);
    const rows = 5;
    const cols = Math.max(2, Math.round(w / 190));
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cx = x + 12 + (col * (w - 12)) / cols;
        const cy = 52 + row * 158;
        const cw = (w - 12) / cols - 12;
        const ch = 146;
        g.fillStyle = 'rgba(70,48,110,0.85)';
        g.fillRect(cx, cy, cw, ch);
        // figurines and plushies: little coloured bodies with heads
        const n = 2 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) {
          const hue = [330, 280, 200, 45, 170, 0][Math.floor(r() * 6)];
          const fx = cx + 14 + ((i + 0.5) * (cw - 28)) / n;
          const plush = r() < 0.35;
          const fh = plush ? 46 + r() * 20 : 70 + r() * 40;
          g.fillStyle = `hsl(${hue} 75% ${plush ? 78 : 62}%)`;
          if (plush) {
            g.beginPath();
            g.ellipse(fx, cy + ch - fh / 2, fh * 0.62, fh / 2, 0, 0, Math.PI * 2);
            g.fill();
          } else {
            g.fillRect(fx - 11, cy + ch - fh, 22, fh);
            g.fillStyle = '#ffe2d6';
            g.beginPath();
            g.arc(fx, cy + ch - fh - 6, 13, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = `hsl(${(hue + 40) % 360} 70% 55%)`;
            g.beginPath();
            g.arc(fx, cy + ch - fh - 10, 14, Math.PI, 0);
            g.fill();
          }
        }
      }
    }
  };
  shelf(30, 400);
  shelf(1190, 380);

  // desk with monitor glow on the right, chair hint on the left
  g.fillStyle = 'rgba(245,240,255,0.9)';
  g.fillRect(1010, 690, 590, 30);
  g.fillStyle = 'rgba(30,24,48,0.95)';
  g.fillRect(1090, 470, 300, 190);
  const screen = g.createLinearGradient(1100, 480, 1380, 650);
  screen.addColorStop(0, '#6ad7ff');
  screen.addColorStop(1, '#b06bff');
  g.fillStyle = screen;
  g.fillRect(1102, 482, 276, 166);
  g.fillStyle = 'rgba(24,18,38,0.95)';
  g.beginPath();
  g.ellipse(90, 900, 250, 330, 0.25, 0, Math.PI * 2);
  g.fill();

  // LED strips
  g.filter = 'blur(3px)';
  g.lineCap = 'round';
  const strip = (x1: number, y1: number, x2: number, y2: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = 9;
    g.shadowColor = color;
    g.shadowBlur = 40;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };
  strip(445, 30, 445, 850, '#ff7ad9');
  strip(1175, 30, 1175, 690, '#9f8bff');
  strip(445, 30, 1175, 30, '#ffb3ec');

  // neon cat sign
  g.strokeStyle = '#fff';
  g.shadowColor = '#ff6fd0';
  g.shadowBlur = 36;
  g.lineWidth = 8;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(560, 250);
  g.lineTo(560, 160);
  g.lineTo(600, 200);
  g.lineTo(680, 200);
  g.lineTo(720, 160);
  g.lineTo(720, 250);
  g.quadraticCurveTo(720, 310, 640, 310);
  g.quadraticCurveTo(560, 310, 560, 250);
  g.stroke();
  g.shadowBlur = 0;
  g.filter = 'none';

  // bokeh sparkles
  for (let i = 0; i < 26; i++) {
    const x = r() * W;
    const y = r() * H * 0.9;
    glow(x, y, 14 + r() * 34, ['rgba(255,170,230,0.5)', 'rgba(170,160,255,0.5)', 'rgba(255,255,255,0.4)'][i % 3], 0.6);
  }
  // vignette
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(18,8,36,0.55)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
