const TAU = Math.PI * 2;
const INK = [24, 20, 15];

export function mulberry32(a) {
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const rgba = (a, alpha) => `rgba(${INK[0]},${INK[1]},${INK[2]},${alpha})`;

export function makeGrainURL(size = 180) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const rnd = mulberry32(20261205);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(96,74,44,${0.02 + rnd() * 0.045})`;
    g.lineWidth = 0.5 + rnd();
    const x = rnd() * size;
    const y = rnd() * size;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + rnd() * 24 - 12, y + rnd() * 24 - 12, x + rnd() * 36 - 18, y + rnd() * 36 - 18);
    g.stroke();
  }
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(66,50,28,${0.025 + rnd() * 0.1})`;
    g.beginPath();
    g.arc(rnd() * size, rnd() * size, 0.3 + rnd() * 1.1, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 5; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 5 + rnd() * 14;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(120,92,48,.045)');
    grad.addColorStop(1, 'rgba(120,92,48,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c.toDataURL('image/png');
}

export function brushStroke(ctx, points, opts = {}) {
  if (!points || points.length < 2) return;
  const {
    color = rgba(0, 0.88),
    width = 6,
    alpha = 1,
    seed = 1,
    jitter = 0,
    profile = 'leaf',
  } = opts;
  const rnd = mulberry32(seed);
  const pts = points.map((p) => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y]));
  if (jitter > 0) {
    for (let i = 1; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i - 1][0];
      const dy = pts[i + 1][1] - pts[i - 1][1];
      const len = Math.hypot(dx, dy) || 1;
      const off = (rnd() - 0.5) * jitter;
      pts[i][0] += (-dy / len) * off;
      pts[i][1] += (dx / len) * off;
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha *= alpha;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    let prof = 1;
    if (profile === 'leaf') prof = Math.pow(Math.sin(Math.PI * u), 0.55);
    else if (profile === 'start') prof = Math.pow(1 - u, 0.7) * 0.88 + 0.12;
    else if (profile === 'end') prof = Math.pow(u, 0.7) * 0.88 + 0.12;
    ctx.lineWidth = Math.max(0.6, width * prof);
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function splatter(ctx, x, y, opts = {}) {
  const { count = 12, radius = 26, seed = 1, color = rgba(0, 0.72), alpha = 1 } = opts;
  const rnd = mulberry32(seed);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = rnd() * TAU;
    const d = Math.pow(rnd(), 0.55) * radius;
    const r = 0.8 + rnd() * 3.2;
    ctx.globalAlpha = alpha * (0.2 + rnd() * 0.6);
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r, r * (0.5 + rnd() * 0.7), a, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function stampChar(ctx, x, y, char, size, angle = -0.06) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(157,44,34,.9)';
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = 'rgba(243,234,215,.65)';
  ctx.lineWidth = Math.max(1, size * 0.045);
  ctx.strokeRect(-size / 2 + size * 0.09, -size / 2 + size * 0.09, size * 0.82, size * 0.82);
  ctx.fillStyle = 'rgba(243,234,215,.95)';
  ctx.font = `${Math.round(size * 0.62)}px "Ma Shan Zheng", "Kaiti SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, 0, size * 0.03);
  ctx.restore();
}

/* ─────────────────────────── 标题山水 ─────────────────────────── */

export class TitleScene {
  constructor(canvas, { seed = 7 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed;
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.lastDraw = 0;
    this.specks = [];
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.w = rect.width;
    this.h = rect.height;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    const rnd = mulberry32(this.seed + 91);
    this.specks = Array.from({ length: 14 }, () => ({
      x: rnd(),
      y: rnd(),
      r: 0.6 + rnd() * 1.5,
      sp: 0.4 + rnd() * 1.4,
      ph: rnd() * TAU,
    }));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  draw(ts) {
    if (ts - this.lastDraw < 33) return;
    this.lastDraw = ts;
    if (!this.w) this.resize();
    if (!this.w) return;
    const { ctx, w, h } = this;
    const t = ts * 0.001;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 天光
    const sky = ctx.createRadialGradient(w * 0.22, h * 0.08, 0, w * 0.22, h * 0.08, w * 0.8);
    sky.addColorStop(0, 'rgba(255,251,241,.5)');
    sky.addColorStop(1, 'rgba(255,251,241,0)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 朱砂日
    const sx = w * 0.7;
    const sy = h * 0.26;
    const sr = Math.min(w, h) * 0.082;
    const glow = ctx.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 3.4);
    glow.addColorStop(0, 'rgba(157,44,34,.14)');
    glow.addColorStop(1, 'rgba(157,44,34,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - sr * 3.4, sy - sr * 3.4, sr * 6.8, sr * 6.8);
    const sun = ctx.createRadialGradient(sx - sr * 0.25, sy - sr * 0.25, sr * 0.1, sx, sy, sr);
    sun.addColorStop(0, 'rgba(167,51,39,.66)');
    sun.addColorStop(0.72, 'rgba(157,44,34,.52)');
    sun.addColorStop(0.97, 'rgba(157,44,34,.08)');
    sun.addColorStop(1, 'rgba(157,44,34,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = 'rgba(157,44,34,.5)';
    ctx.beginPath();
    ctx.arc(sx + sr * 0.12, sy + sr * 0.1, sr * 0.92, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;

    this.mountain(0.7, 0.095, this.seed + 3, 0.14, 0.5);
    this.mist(h * 0.685, h * 0.045, 0.55, t * 4);
    this.mountain(0.805, 0.165, this.seed + 9, 0.26, 2.1);
    this.mist(h * 0.79, h * 0.05, 0.62, t * 3 + 30);
    this.mountain(0.93, 0.23, this.seed + 21, 0.5, 4.2);
    this.mountain(1.02, 0.1, this.seed + 33, 0.66, 5.6);

    // 水面
    const water = ctx.createLinearGradient(0, h * 0.88, 0, h);
    water.addColorStop(0, 'rgba(24,20,15,0)');
    water.addColorStop(0.35, 'rgba(24,20,15,.07)');
    water.addColorStop(1, 'rgba(24,20,15,.16)');
    ctx.fillStyle = water;
    ctx.fillRect(0, h * 0.88, w, h * 0.12);
    const wrnd = mulberry32(77);
    for (let i = 0; i < 9; i++) {
      const y = h * (0.91 + wrnd() * 0.08);
      const x = wrnd() * w * 0.9;
      const len = w * (0.05 + wrnd() * 0.16);
      brushStroke(ctx, [[x, y], [x + len, y + (wrnd() - 0.5) * 3]], {
        color: 'rgba(24,20,15,.16)',
        width: 1.4,
        alpha: 0.6,
        profile: 'leaf',
        seed: i + 3,
      });
    }

    // 飞鸟
    ctx.strokeStyle = 'rgba(24,20,15,.5)';
    ctx.lineWidth = 1.4;
    const birds = [
      [0.5, 0.19, 9, 0.4],
      [0.545, 0.165, 7, 0.1],
      [0.575, 0.205, 6, 0.7],
      [0.47, 0.235, 5, 1.1],
    ];
    for (const [bx, by, s, ph] of birds) {
      const bob = Math.sin(t * 0.7 + ph) * 1.6;
      ctx.beginPath();
      ctx.moveTo(bx * w - s, by * h - s * 0.35 + bob);
      ctx.quadraticCurveTo(bx * w - s * 0.4, by * h - s * 0.8 + bob, bx * w, by * h + bob);
      ctx.quadraticCurveTo(bx * w + s * 0.4, by * h - s * 0.8 + bob, bx * w + s, by * h - s * 0.35 + bob);
      ctx.stroke();
    }

    // 漂移墨点
    for (const sp of this.specks) {
      const x = (sp.x * w + Math.sin(t * 0.22 + sp.ph) * 22 + w) % w;
      const y = ((sp.y * h - t * sp.sp * 6) % h + h) % h;
      ctx.globalAlpha = 0.12 + 0.1 * Math.sin(t * 0.6 + sp.ph);
      ctx.fillStyle = rgba(0, 0.7);
      ctx.beginPath();
      ctx.arc(x, y, sp.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 左侧留白，托住题字
    const veil = ctx.createLinearGradient(0, 0, w * 0.6, 0);
    veil.addColorStop(0, 'rgba(243,236,220,.46)');
    veil.addColorStop(1, 'rgba(243,236,220,0)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w * 0.6, h);
  }

  mountain(base, amp, seed, alpha, phase) {
    const { ctx, w, h } = this;
    const rnd = mulberry32(seed);
    const n = 16;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const env = Math.pow(Math.sin(Math.PI * u), 0.8);
      const peak = i % 3 === 0 ? 1 : 0.42 + rnd() * 0.3;
      const y = base * h - amp * h * env * peak;
      pts.push([u * w, y]);
    }

    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineTo(w, h);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, (base - amp) * h, 0, h);
    grad.addColorStop(0, rgba(0, alpha));
    grad.addColorStop(0.5, rgba(0, alpha * 0.58));
    grad.addColorStop(1, rgba(0, alpha * 0.08));
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.clip();
    const trnd = mulberry32(seed + 5);
    for (let i = 0; i < 46; i++) {
      const x = trnd() * w;
      const y = (base - amp * 0.5) * h + trnd() * amp * h * 0.95;
      const len = 10 + trnd() * 34;
      brushStroke(ctx, [[x, y], [x + len * 0.3, y + len]], {
        color: rgba(0, 0.5),
        width: 1.2 + trnd() * 2,
        alpha: 0.16,
        profile: 'leaf',
        seed: i + seed,
      });
    }
    ctx.restore();

    brushStroke(ctx, pts, {
      color: rgba(0, Math.min(1, alpha * 1.5)),
      width: Math.max(2, Math.min(w, h) * 0.0035),
      alpha: 0.9,
      profile: 'leaf',
      seed: seed + 90,
      jitter: 1.6,
    });

    void phase;
  }

  mist(y, height, alpha, drift) {
    const { ctx, w } = this;
    const g = ctx.createLinearGradient(0, y - height, 0, y + height);
    g.addColorStop(0, 'rgba(242,235,219,0)');
    g.addColorStop(0.48, `rgba(242,235,219,${alpha})`);
    g.addColorStop(1, 'rgba(242,235,219,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - height, w, height * 2);
    const driftX = ((Math.sin(drift * 0.02) * 0.5 + 0.5) * w) * 0.5;
    const rg = ctx.createRadialGradient(driftX, y, 0, driftX, y, w * 0.34);
    rg.addColorStop(0, `rgba(242,235,219,${alpha * 0.5})`);
    rg.addColorStop(1, 'rgba(242,235,219,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, y - height * 1.4, w, height * 2.8);
  }
}

/* ─────────────────────────── 战斗水墨 ─────────────────────────── */

export class GamePainter {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.motes = [];
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.w = rect.width;
    this.h = rect.height;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    const rnd = mulberry32(42);
    this.motes = Array.from({ length: 20 }, () => ({
      x: rnd(),
      y: rnd(),
      r: 0.7 + rnd() * 2.1,
      sp: 0.3 + rnd() * 1.2,
      ph: rnd() * TAU,
    }));
  }

  draw(state, latest, now) {
    if (!this.w) this.resize();
    if (!this.w) return;
    const { ctx, w, h } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    this.drawVignette();

    ctx.save();
    if (state.shake > 0.01) {
      const s = state.shake * 10;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this.drawMotes(now);
    this.drawAltar(now, state.shieldUntil > now);
    if (state.shieldUntil > now) this.drawShield(now, state.shieldUntil - now);

    const sorted = [...state.enemies].sort((a, b) => a.y - b.y);
    for (const e of sorted) this.drawEnemy(e, now);
    for (const fx of state.effects) this.drawEffect(fx, now, state);
    ctx.restore();

    const hands = latest?.hands?.length ? latest.hands : (latest?.landmarks ? [latest.landmarks] : []);
    if (hands.length) {
      const sealChar = latest.seal ? this.sealChar(latest.seal) : null;
      hands.forEach((hand, i) => drawHandOverlay(ctx, w, h, hand, i === 0 ? sealChar : null, now));
    }

    if (state.flash > 0.01) {
      const g = ctx.createRadialGradient(w * 0.5, h * 0.55, Math.min(w, h) * 0.2, w * 0.5, h * 0.55, Math.max(w, h) * 0.75);
      g.addColorStop(0, 'rgba(157,44,34,0)');
      g.addColorStop(0.65, `rgba(157,44,34,${0.16 * state.flash})`);
      g.addColorStop(1, `rgba(110,24,18,${0.5 * state.flash})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  sealChar(id) {
    return { sword: '剑', thunder: '雷', orchid: '兰', lotus: '莲' }[id] || null;
  }

  drawVignette() {
    const { ctx, w, h } = this;
    const g = ctx.createRadialGradient(w * 0.5, h * 0.44, Math.min(w, h) * 0.24, w * 0.5, h * 0.44, Math.max(w, h) * 0.82);
    g.addColorStop(0, 'rgba(20,16,12,0)');
    g.addColorStop(0.66, 'rgba(20,16,12,.13)');
    g.addColorStop(1, 'rgba(20,16,12,.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const b = ctx.createLinearGradient(0, h * 0.72, 0, h);
    b.addColorStop(0, 'rgba(20,16,12,0)');
    b.addColorStop(1, 'rgba(20,16,12,.34)');
    ctx.fillStyle = b;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    const top = ctx.createLinearGradient(0, 0, 0, h * 0.18);
    top.addColorStop(0, 'rgba(20,16,12,.3)');
    top.addColorStop(1, 'rgba(20,16,12,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, w, h * 0.18);
    // 角隅墨渍
    const corners = [[0, 0], [w, 0], [0, h], [w, h]];
    for (const [cx, cy] of corners) {
      const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.36);
      cg.addColorStop(0, 'rgba(20,16,12,.2)');
      cg.addColorStop(1, 'rgba(20,16,12,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(cx - Math.min(w, h) * 0.36, cy - Math.min(w, h) * 0.36, Math.min(w, h) * 0.72, Math.min(w, h) * 0.72);
    }
  }

  drawMotes(now) {
    const { ctx, w, h } = this;
    for (const m of this.motes) {
      const x = (m.x * w + Math.sin(now * 0.0002 + m.ph) * 26 + w) % w;
      const y = ((m.y * h - (now * 0.006 * m.sp) % (h + 40)) + h + 40) % (h + 40);
      ctx.globalAlpha = 0.08 + 0.07 * Math.sin(now * 0.001 + m.ph);
      ctx.fillStyle = 'rgba(24,20,15,.8)';
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawAltar(now, shielded) {
    const { ctx, w, h } = this;
    const cx = w * 0.5;
    const cy = h * 0.935;
    const R = Math.min(w, h) * (shielded ? 0.062 : 0.052);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now * 0.00006);
    ctx.strokeStyle = 'rgba(24,20,15,.42)';
    ctx.fillStyle = 'rgba(157,44,34,.6)';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8);
      ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      ctx.stroke();
    }
    ctx.rotate(-now * 0.00006);
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.52, 0, TAU);
    ctx.fillStyle = 'rgba(157,44,34,.34)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,20,15,.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  drawShield(now) {
    const { ctx, w, h } = this;
    const cx = w * 0.5;
    const cy = h * 0.965;
    const base = Math.min(w, h);
    const pulse = 0.78 + 0.22 * Math.sin(now * 0.0035);
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.36;
      const len = base * (0.30 - Math.abs(i) * 0.028) * (0.96 + 0.04 * Math.sin(now * 0.002 + i));
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const px = -dy;
      const py = dx;
      const wdt = base * 0.055;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dx * len * 0.4 + px * wdt, dy * len * 0.4 + py * wdt, dx * len, dy * len);
      ctx.quadraticCurveTo(dx * len * 0.45 - px * wdt * 0.8, dy * len * 0.45 - py * wdt * 0.8, 0, 0);
      ctx.fillStyle = `rgba(157,44,34,${0.055 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(157,44,34,${0.28 * pulse})`;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, base * 0.34, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = `rgba(243,234,215,${0.22 * pulse})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  drawEnemy(e, now) {
    const { ctx, w, h } = this;
    const base = Math.min(w, h);
    const x = e.x * w;
    const y = e.y * h;
    const r = e.r * base * (0.72 + 0.6 * e.y);
    const sway = Math.sin(now * 0.0016 + e.seed) * r * 0.06;
    const rnd = mulberry32(e.seed);
    ctx.save();
    ctx.translate(x + sway, y);

    // 墨滴
    ctx.globalAlpha = 0.6;
    for (let k = 0; k < 3; k++) {
      const dx = (rnd() - 0.5) * r * 1.2;
      const dy = r * (0.4 + rnd() * 0.3);
      const len = r * (0.6 + rnd() * 1.1);
      brushStroke(ctx, [[dx, dy], [dx * 1.1, dy + len]], {
        color: rgba(0, 0.65),
        width: r * 0.1,
        alpha: 0.55,
        profile: 'start',
        seed: e.seed + k,
      });
    }
    ctx.globalAlpha = 1;

    const wob = 1 + Math.sin(now * 0.0018 + e.seed) * 0.035;
    ctx.scale(wob, 1 / wob);

    // 墨团
    const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.08, 0, 0, r * 1.18);
    grad.addColorStop(0, 'rgba(34,28,22,.95)');
    grad.addColorStop(0.62, 'rgba(20,16,12,.9)');
    grad.addColorStop(0.9, 'rgba(20,16,12,.5)');
    grad.addColorStop(1, 'rgba(20,16,12,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const dist = r * (0.62 + rnd() * 0.34);
      const br = r * (0.32 + rnd() * 0.3);
      const bx = Math.cos(a) * dist;
      const by = Math.sin(a) * dist;
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, TAU);
    }
    ctx.fill();

    // 肌理
    for (let i = 0; i < 7; i++) {
      const a = rnd() * TAU;
      const dist = r * (0.5 + rnd() * 0.55);
      brushStroke(ctx, [
        [Math.cos(a) * dist, Math.sin(a) * dist],
        [Math.cos(a) * dist * 1.15, Math.sin(a) * dist * 1.15],
      ], {
        color: 'rgba(10,8,6,.5)',
        width: r * 0.05,
        alpha: 0.4,
        seed: e.seed + i * 3,
      });
    }

    // 魇字
    if (e.max >= 65) {
      ctx.fillStyle = 'rgba(157,44,34,.22)';
      ctx.font = `${Math.round(r * 0.55)}px "Ma Shan Zheng", "Kaiti SC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('魇', 0, r * 0.1);
    }

    // 眼
    const blink = Math.sin(now * 0.0011 + e.seed * 1.7) > 0.982 ? 0.14 : 1;
    const eyeDX = r * 0.3;
    const eyeY = -r * 0.17;
    const eyeR = r * 0.1;
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(239,230,211,.88)';
      ctx.beginPath();
      ctx.ellipse(s * eyeDX, eyeY, eyeR, eyeR * 0.66 * blink, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(20,16,12,.92)';
      ctx.beginPath();
      ctx.arc(s * eyeDX + Math.sin(now * 0.001 + e.seed) * r * 0.02, eyeY, Math.max(1, eyeR * 0.36 * blink), 0, TAU);
      ctx.fill();
    }

    // 伤势
    if (e.hp < e.max) {
      const bw = r * 1.5;
      const bx = -bw / 2;
      const by = r * 1.14;
      ctx.fillStyle = 'rgba(242,235,219,.4)';
      ctx.fillRect(bx, by, bw, 2);
      ctx.fillStyle = 'rgba(157,44,34,.85)';
      ctx.fillRect(bx, by, bw * clamp(e.hp / e.max), 2);
    }

    if (e.flash > 0) {
      ctx.globalAlpha = Math.min(0.7, e.flash * 3.2);
      const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      fg.addColorStop(0, 'rgba(243,234,215,.9)');
      fg.addColorStop(1, 'rgba(243,234,215,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawEffect(fx, now) {
    const { ctx, w, h } = this;
    const base = Math.min(w, h);
    const p = clamp(fx.t / fx.dur);
    switch (fx.type) {
      case 'slash': {
        const e = easeOut(p);
        const half = (fx.len * base) / 2;
        const cos = Math.cos(fx.ang);
        const sin = Math.sin(fx.ang);
        const cx = fx.x * w;
        const cy = fx.y * h;
        const x1 = cx - cos * half;
        const y1 = cy - sin * half;
        const x2 = cx + cos * half;
        const y2 = cy + sin * half;
        const tipX = x1 + (x2 - x1) * e;
        const tipY = y1 + (y2 - y1) * e;
        const rnd = mulberry32(fx.seed);
        const pts = [];
        const n = 11;
        for (let i = 0; i <= n; i++) {
          const u = (i / n) * e;
          const bow = Math.sin(u * Math.PI) * (rnd() - 0.5) * base * 0.03;
          pts.push([
            x1 + (tipX - x1) * u - sin * bow,
            y1 + (tipY - y1) * u + cos * bow,
          ]);
        }
        const fade = 1 - Math.pow(p, 3);
        brushStroke(ctx, pts, {
          color: rgba(0, 0.92),
          width: fx.width * base,
          alpha: fade,
          profile: 'leaf',
          seed: fx.seed,
          jitter: 3,
        });
        brushStroke(ctx, pts, {
          color: 'rgba(243,234,215,.5)',
          width: fx.width * base * 0.16,
          alpha: fade * 0.8,
          profile: 'leaf',
          seed: fx.seed + 1,
        });
        if (p > 0.12) {
          splatter(ctx, tipX, tipY, {
            count: 10,
            radius: base * 0.06,
            seed: fx.seed + 2,
            alpha: fade,
          });
          ctx.save();
          ctx.globalAlpha = fade * 0.4;
          ctx.strokeStyle = 'rgba(157,44,34,.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(tipX, tipY, base * 0.03 + base * 0.05 * e, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'bolt': {
        const flick = 0.72 + 0.28 * Math.sin(now * 0.06 + fx.seed);
        const alpha = (1 - Math.pow(p, 2)) * flick;
        const toPx = (pt) => [pt.x * w, pt.y * h];
        const strokePts = (pts, width, color, a) => {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          pts.forEach((pt, i) => {
            const [x, y] = toPx(pt);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.restore();
        };
        strokePts(fx.pts, base * 0.02, 'rgba(24,20,15,.18)', alpha * 0.8);
        strokePts(fx.pts, base * 0.006, 'rgba(24,20,15,.9)', alpha);
        strokePts(fx.pts, base * 0.0018, 'rgba(246,239,224,.92)', alpha);
        for (const br of fx.branches) {
          strokePts(br, base * 0.0022, 'rgba(24,20,15,.75)', alpha * 0.8);
          strokePts(br, base * 0.0008, 'rgba(246,239,224,.7)', alpha * 0.8);
        }
        const target = fx.pts[fx.pts.length - 1];
        splatter(ctx, target.x * w, target.y * h, {
          count: 12,
          radius: base * 0.055,
          seed: fx.seed + 5,
          alpha: 1 - p,
        });
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.6;
        ctx.strokeStyle = 'rgba(24,20,15,.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(target.x * w, target.y * h, base * 0.045 * (0.4 + p), 0, TAU);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'burst': {
        const rnd = mulberry32(fx.seed);
        const radius = base * (fx.big ? 0.16 : 0.07) * easeOut(p);
        const alpha = 1 - p;
        ctx.save();
        ctx.globalAlpha = alpha * 0.5;
        ctx.strokeStyle = 'rgba(24,20,15,.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(fx.x * w, fx.y * h, radius * 0.8, 0, TAU);
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.fillStyle = 'rgba(24,20,15,.72)';
        for (let i = 0; i < (fx.big ? 26 : 12); i++) {
          const a = rnd() * TAU;
          const d = radius * (0.35 + rnd() * 0.85);
          const r = (fx.big ? 1.4 : 0.8) + rnd() * 3;
          ctx.globalAlpha = alpha * (0.25 + rnd() * 0.6);
          ctx.beginPath();
          ctx.ellipse(fx.x * w + Math.cos(a) * d, fx.y * h + Math.sin(a) * d, r, r * 0.7, a, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case 'rain': {
        const rnd = mulberry32(fx.seed);
        const fade = 1 - Math.pow(p, 2.2);
        for (let i = 0; i < 26; i++) {
          const x = rnd() * w;
          const delay = rnd() * 0.55;
          const local = clamp((p - delay) / (1 - delay));
          if (local <= 0) continue;
          const len = base * (0.12 + rnd() * 0.2);
          const y0 = -len + local * (h + len * 1.4);
          const wd = base * (0.004 + rnd() * 0.011);
          brushStroke(ctx, [[x, y0], [x + 2, y0 + len]], {
            color: rgba(0, 0.82),
            width: wd,
            alpha: fade,
            profile: 'leaf',
            seed: i + fx.seed,
          });
          if (local > 0.92) {
            splatter(ctx, x + 2, y0 + len, {
              count: 3,
              radius: base * 0.02,
              seed: i + fx.seed + 7,
              alpha: fade,
            });
          }
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, 0.5 - p * 0.5);
        ctx.strokeStyle = 'rgba(24,20,15,.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.86, base * (0.12 + p * 0.5), 0, TAU);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'lotus': {
        const e = easeOut(p);
        const cx = fx.x * w;
        const cy = (fx.y ?? 0.95) * h;
        const baseR = base * 0.34 * e;
        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < 8; i++) {
          const a = -Math.PI / 2 + (i - 3.5) * 0.36;
          const len = baseR * (1 - Math.abs(i - 3.5) * 0.09);
          const dx = Math.cos(a);
          const dy = Math.sin(a);
          const px = -dy;
          const py = dx;
          const wd = baseR * 0.22;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(dx * len * 0.42 + px * wd, dy * len * 0.42 + py * wd, dx * len, dy * len);
          ctx.quadraticCurveTo(dx * len * 0.42 - px * wd, dy * len * 0.42 - py * wd, 0, 0);
          ctx.fillStyle = `rgba(157,44,34,${0.1 * (1 - p)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(157,44,34,${0.5 * (1 - p)})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'num': {
        ctx.save();
        const rise = base * 0.06 * easeOut(p);
        ctx.globalAlpha = 1 - Math.pow(p, 2.4);
        ctx.font = `${Math.round(base * (fx.big ? 0.062 : 0.045))}px "Ma Shan Zheng", "Kaiti SC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(242,235,219,.85)';
        ctx.strokeText(fx.text, fx.x * w, fx.y * h - rise);
        ctx.fillStyle = fx.red ? 'rgba(157,44,34,.95)' : 'rgba(24,20,15,.95)';
        ctx.fillText(fx.text, fx.x * w, fx.y * h - rise);
        ctx.restore();
        break;
      }
      default:
        break;
    }
  }
}

/* ─────────────────────────── 手部墨线 ─────────────────────────── */

export function drawHandOverlay(ctx, w, h, landmarks, sealChar, now) {
  if (!landmarks) return;
  const P = (i) => [(1 - landmarks[i].x) * w, landmarks[i].y * h];
  const chains = [
    [0, 1, 2, 3, 4],
    [0, 5, 6, 7, 8],
    [5, 9, 10, 11, 12],
    [9, 13, 14, 15, 16],
    [13, 17, 18, 19, 20],
    [5, 9, 13, 17, 0],
  ];
  ctx.save();
  ctx.shadowColor = 'rgba(243,236,220,.75)';
  ctx.shadowBlur = 7;
  const color = 'rgba(24,20,15,.72)';
  for (let c = 0; c < chains.length; c++) {
    const pts = chains[c].map(P);
    brushStroke(ctx, pts, {
      color,
      width: c === 5 ? 2.6 : 3.6,
      alpha: 0.85,
      profile: 'even',
      seed: c + 3,
    });
  }
  for (let i = 0; i < landmarks.length; i++) {
    const [x, y] = P(i);
    const tip = [4, 8, 12, 16, 20].includes(i);
    ctx.fillStyle = tip ? 'rgba(24,20,15,.82)' : 'rgba(24,20,15,.55)';
    ctx.beginPath();
    ctx.arc(x, y, tip ? 3.3 : 2.1, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  if (sealChar) {
    const palm = P(9);
    const size = Math.max(26, Math.min(w, h) * 0.042);
    let x = palm[0] + size * 1.15;
    let y = palm[1] - size * 1.1;
    x = Math.min(w - size, Math.max(size, x));
    y = Math.min(h - size, Math.max(size, y));
    ctx.save();
    ctx.globalAlpha = 0.9;
    stampChar(ctx, x, y, sealChar, size, -0.05 + Math.sin(now * 0.002) * 0.015);
    ctx.restore();
  }
}

/* ─────────────────────────── 雷电轨迹 ─────────────────────────── */

export function boltPath(a, b, seed) {
  const rnd = mulberry32(seed);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const n = 12;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const edge = Math.sin(Math.PI * t);
    const off = (rnd() - 0.5) * 0.055 * edge;
    pts.push({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off });
  }
  const branches = [];
  for (let k = 0; k < 2; k++) {
    const idx = 3 + Math.floor(rnd() * 5);
    const origin = pts[idx];
    const dir = rnd() > 0.5 ? 1 : -1;
    const br = [];
    let bx = origin.x;
    let by = origin.y;
    const steps = 3 + Math.floor(rnd() * 2);
    for (let s = 0; s < steps; s++) {
      bx += (nx * dir * 0.012) + (rnd() - 0.5) * 0.02 + dx * 0.02;
      by += (ny * dir * 0.012) + (rnd() - 0.5) * 0.02 + dy * 0.02;
      br.push({ x: bx, y: by });
    }
    branches.push([{ x: origin.x, y: origin.y }, ...br]);
  }
  return { pts, branches };
}
