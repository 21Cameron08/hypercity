/* HYPERCITY — pixel-art toolkit. All game art is drawn procedurally through HC.px
   onto small offscreen canvases which are cached and blitted with nearest-neighbour scaling. */
(function () {
  'use strict';
  const HC = window.HC;
  const px = (HC.px = {});

  /* ---------- canvases ---------- */
  px.mk = function (w, h) {
    const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; c.g = g; return c;
  };
  /* px.sprite(w,h,(g,c)=>{...}) -> canvas */
  px.sprite = function (w, h, fn) { const c = px.mk(w, h); fn(c.g, c); return c; };
  const cache = new Map();
  /* memoised sprite: px.cache('key', () => canvas) */
  px.cache = function (key, fn) { let v = cache.get(key); if (v === undefined) { v = fn(); cache.set(key, v); } return v; };
  px.cacheSize = () => cache.size;

  /* ---------- colour ---------- */
  const pc = new Map();
  px.rgb = function (hex) {
    let v = pc.get(hex); if (v) return v;
    let h = hex.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; pc.set(hex, v); return v;
  };
  const hx = (v) => { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); };
  px.hex = (r, g, b) => '#' + hx(r) + hx(g) + hx(b);
  px.mix = function (a, b, t) { const A = px.rgb(a), B = px.rgb(b); return px.hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  /* shade(hex, amt): amt<0 darker (shifted toward cool violet), amt>0 lighter (shifted warm) — gives pixel-art ramps life */
  px.shade = function (hex, amt) {
    if (!amt) return hex;
    return amt < 0 ? px.mix(hex, '#140c26', Math.min(1, -amt)) : px.mix(hex, '#fff4d6', Math.min(1, amt));
  };
  px.rgba = function (hex, a) { const c = px.rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };
  /* ramp(hex) -> [darkest, dark, base, light, lightest] */
  px.ramp = function (hex) { return [px.shade(hex, -0.55), px.shade(hex, -0.28), hex, px.shade(hex, 0.22), px.shade(hex, 0.5)]; };
  px.lum = function (hex) { const c = px.rgb(hex); return (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255; };
  px.hsl = function (h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return px.hex(f(0) * 255, f(8) * 255, f(4) * 255);
  };

  /* master palette — shared by every artist module so the city reads as one painting */
  px.PAL = {
    ink: '#16121f', night: '#1b1a33', shadow: '#2a2440',
    white: '#f4efe6', bone: '#e3d9c6', paper: '#cfc4ad',
    asphalt: '#3b3a45', asphalt2: '#45444f', curb: '#9a968f', walk: '#8d8a84', walk2: '#a09c94',
    concrete: '#7f7e86', steel: '#6d7a8c', steelD: '#465063', chrome: '#b8c4d0',
    brick: '#a2513d', brickD: '#7a3a30', brown: '#6b4a34', brownD: '#4a3226', wood: '#a67444', woodL: '#c99a5e', tan: '#d2b48a',
    red: '#d1423f', redD: '#8f2b3a', orange: '#e2803a', amber: '#f0b443', yellow: '#f6d960', cream: '#f3e3b3',
    green: '#4f9a52', greenD: '#2f6b47', leaf: '#6fb84f', lime: '#a8d45a', teal: '#2f9c95', mint: '#8ed6b8',
    blue: '#3f74c9', blueD: '#2b4a86', sky: '#73b7e6', cyan: '#4fd4e0', navy: '#22305a',
    purple: '#7a4fb8', violet: '#a073e0', pink: '#e56aa8', magenta: '#d43d8f', rose: '#f0a0b4',
    gold: '#e8b830', goldD: '#a8781e', silver: '#c9d0d8', glass: '#5d86a8', glassD: '#33506e', glassL: '#9cc4dc',
    water: '#2a6f9e', waterD: '#1f5580', waterL: '#4a94bf', sand: '#dcc591', grass: '#5a9a4a', grassD: '#3f7a40', dirt: '#8a6a48',
    neonPink: '#ff4fa3', neonCyan: '#3ff0ff', neonLime: '#b6ff3d', neonAmber: '#ffb52e', neonViolet: '#b05cff', neonRed: '#ff4444',
    skin: ['#f6d3b4', '#e9b98f', '#d09a6c', '#a9714a', '#7c4f33', '#553523'],
    hair: ['#1c1714', '#3d2a1e', '#6b4526', '#a86a32', '#d9a84e', '#e8dcc0', '#8a8a90', '#b43a2c', '#2f5fb8', '#d95a9c', '#3f9a6a', '#f2f0ee']
  };

  /* ---------- primitives (all integer-aligned) ---------- */
  px.rect = function (g, x, y, w, h, col) { if (w <= 0 || h <= 0) return; g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  px.pix = function (g, x, y, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); };
  px.hline = function (g, x, y, w, col) { px.rect(g, x, y, w, 1, col); };
  px.vline = function (g, x, y, h, col) { px.rect(g, x, y, 1, h, col); };
  /* outlined box: fill + 1px border */
  px.box = function (g, x, y, w, h, fill, border) { px.rect(g, x, y, w, h, border); px.rect(g, x + 1, y + 1, w - 2, h - 2, fill); };
  /* frame only */
  px.frame = function (g, x, y, w, h, col) { px.rect(g, x, y, w, 1, col); px.rect(g, x, y + h - 1, w, 1, col); px.rect(g, x, y, 1, h, col); px.rect(g, x + w - 1, y, 1, h, col); };
  px.line = function (g, x0, y0, x1, y1, col) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; g.fillStyle = col;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { g.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  };
  /* filled ellipse with crisp edges (cx,cy centre; rx,ry radii, may be .5) */
  px.ellipse = function (g, cx, cy, rx, ry, col) {
    g.fillStyle = col;
    for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++) {
      const t = (y - cy) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - t * t));
      const x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
      if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
    }
  };
  px.circle = (g, cx, cy, r, col) => px.ellipse(g, cx, cy, r, r, col);
  /* rounded rect (r = 1 or 2 px corner cut) */
  px.rrect = function (g, x, y, w, h, col, r) {
    r = r == null ? 1 : r; g.fillStyle = col;
    if (r <= 0) { g.fillRect(x, y, w, h); return; }
    g.fillRect(x + r, y, w - 2 * r, h); g.fillRect(x, y + r, w, h - 2 * r);
    if (r >= 2) { g.fillRect(x + 1, y + 1, w - 2, h - 2); }
  };
  /* ordered dither fill: density 0..1 */
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  px.dither = function (g, x, y, w, h, col, density) {
    g.fillStyle = col; const th = density * 16;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (B4[((y + j) & 3) * 4 + ((x + i) & 3)] < th) g.fillRect(x + i, y + j, 1, 1);
  };
  /* speckle noise fill: each pixel has probability p of col (deterministic by seed) */
  px.speckle = function (g, x, y, w, h, col, p, seed) {
    g.fillStyle = col; seed = seed | 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (HC.rand01(x + i, y + j, seed) < p) g.fillRect(x + i, y + j, 1, 1);
  };
  /* vertical gradient in n hard bands (pixel-art friendly) */
  px.bands = function (g, x, y, w, h, cols) {
    const n = cols.length; for (let i = 0; i < n; i++) { const y0 = y + Math.floor((h * i) / n), y1 = y + Math.floor((h * (i + 1)) / n); px.rect(g, x, y0, w, y1 - y0, cols[i]); }
  };

  /* ---------- sprite post-processing ---------- */
  px.flipX = function (cv) { return px.sprite(cv.width, cv.height, (g) => { g.translate(cv.width, 0); g.scale(-1, 1); g.drawImage(cv, 0, 0); }); };
  /* solid-colour silhouette of the sprite's alpha */
  px.silhouette = function (cv, col) {
    return px.sprite(cv.width, cv.height, (g) => { g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height); });
  };
  /* tint: overlay a colour on the opaque pixels */
  px.tint = function (cv, col, a) {
    return px.sprite(cv.width, cv.height, (g) => { g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a == null ? 0.5 : a; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height); });
  };
  /* add a 1px outline around opaque pixels; returns canvas 2px larger each way unless pad===false */
  px.outline = function (cv, col, pad) {
    const p = pad === false ? 0 : 1, w = cv.width + p * 2, h = cv.height + p * 2;
    const sil = px.silhouette(cv, col || px.PAL.ink);
    return px.sprite(w, h, (g) => { g.drawImage(sil, p - 1, p); g.drawImage(sil, p + 1, p); g.drawImage(sil, p, p - 1); g.drawImage(sil, p, p + 1); g.drawImage(cv, p, p); });
  };
  px.scale = function (cv, s) { return px.sprite(cv.width * s, cv.height * s, (g) => { g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, cv.width * s, cv.height * s); }); };

  /* ---------- bitmap font (3x5, uppercase) ---------- */
  const F = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111',
    0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
    6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
    ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', '!': '010010010000010', '?': '110001010000010',
    '-': '000000111000000', '+': '000010111010000', '$': '011110010011110', '&': '010101010101011', "'": '010010000000000',
    ':': '000010000010000', '/': '001001010100100', '%': '101001010100101', '*': '000101010101000', '#': '101111101111101',
    '(': '001010010010001', ')': '100010010010100', '=': '000111000111000', '<': '001010100010001', '>': '100010001010100',
    '_': '000000000000111', '@': '111101111100011', '"': '101101000000000', '^': '010101000000000', '|': '010010010010010',
    '~': '000011110000000', '♥': '101111111010000', '★': '010111111010101', '→': '010001111001010'
  };
  /* px.text(g, 'HELLO', x, y, col, {scale:1, bold:false, shadow:'#000', sp:1}) ; returns width drawn */
  px.text = function (g, str, x, y, col, o) {
    o = o || {}; const s = o.scale || 1, sp = (o.sp == null ? 1 : o.sp), bold = o.bold;
    str = String(str).toUpperCase();
    const adv = (3 + (bold ? 1 : 0) + sp) * s;
    const pass = (ox, oy, c) => {
      g.fillStyle = c; let cx = x + ox;
      for (let i = 0; i < str.length; i++) {
        const gl = F[str[i]] || F['?'];
        for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (gl[r * 3 + q] === '1') g.fillRect(cx + q * s, y + oy + r * s, bold ? s * 2 : s, s);
        cx += adv;
      }
    };
    if (o.shadow) pass(s, s, o.shadow);
    pass(0, 0, col);
    return str.length * adv - sp * s;
  };
  px.textW = function (str, o) { o = o || {}; const s = o.scale || 1, sp = (o.sp == null ? 1 : o.sp); return String(str).length * (3 + (o.bold ? 1 : 0) + sp) * s - sp * s; };
  /* centred text helper */
  px.textC = function (g, str, cx, y, col, o) { return px.text(g, str, Math.round(cx - px.textW(str, o) / 2), y, col, o); };

  /* ---------- pre-rendered soft lights (used by lighting pass) ---------- */
  /* px.light(radius, hex) -> canvas (2r x 2r) radial falloff in colour; stepped for a pixel look */
  px.light = function (r, hex, steps) {
    return px.cache('light:' + r + hex + (steps || 0), () => px.sprite(r * 2, r * 2, (g) => {
      const n = steps || 7;
      for (let i = 0; i < n; i++) {
        const rr = r * (1 - i / n);
        g.fillStyle = px.rgba(hex, 0.16 + 0.05 * i);
        g.beginPath(); g.arc(r, r, rr, 0, 6.2832); g.fill();
      }
    }));
  };
})();
