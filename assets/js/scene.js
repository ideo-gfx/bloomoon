/* blooMoon water tec — scroll-driven water journey.
   One fixed canvas behind the page. Scrolling moves a camera down the treatment line:
   rooftop source, water test, sediment, carbon, RO membrane, UV, clean storage, your tap.
   Each chapter of the page ([data-stage]) holds the camera on its stage while its content scrolls by,
   and the stage's own process advances with the scroll. Layers move at different speeds for depth. */
(function () {
  'use strict';

  var cv = document.getElementById('scene');
  if (!cv || !cv.getContext) return;
  var c = cv.getContext('2d');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
  var N = chapters.length;
  if (!N) return;

  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(mq && mq.matches);
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { reduced = mq.matches; });

  var W = 0, H = 0, DPR = 1, S = 820, u = 1, narrow = false;
  var keys = [], xs = [], q = [];
  var cam = 0, camTo = 0, time = 2, last = 0, px = 0, py = 0, tpx = 0, tpy = 0, L = 0, started = false;
  var INK = [200, 222, 245];

  /* ---------- colours ---------- */
  /* colours can be themed by setting window.BLOOMOON_THEME before this script; defaults are the brand night look */
  var T = window.BLOOMOON_THEME || {};
  function tv(k, d) { return T[k] !== undefined ? T[k] : d; }
  function rgb(k) { return 'rgb(' + k[0] + ',' + k[1] + ',' + k[2] + ')'; }
  var CY = tv('cy', [72, 216, 228]), BL = tv('bl', [72, 108, 240]), VI = tv('vi', [124, 96, 246]), GR = tv('gr', [72, 228, 96]);
  var INK_D = tv('ink0', [200, 222, 245]), INK_L = tv('ink1', [11, 20, 48]);
  var G0 = tv('glass0', [13, 21, 40]), G1 = tv('glass1', [255, 255, 255]), TU0 = tv('tube0', [10, 16, 30]), TU1 = tv('tube1', [255, 255, 255]);
  var BG0 = tv('bg0', [[4, 6, 11], [9, 16, 34]]), BG1 = tv('bg1', [[230, 244, 251], [255, 255, 255]]);
  var ACC1 = tv('acc1', [58, 86, 216]), GOOD1 = tv('good1', [23, 138, 58]);
  var C = {
    far: tv('far', [13, 22, 44]), mid: tv('mid', [9, 15, 31]), bldg: tv('bldg', [10, 17, 33]), parapet: tv('parapet', [17, 29, 54]),
    heat: tv('heat', [22, 38, 70]), box: tv('box', [14, 24, 46]), tank: tv('tank', [[20, 34, 64], [27, 46, 84], [15, 26, 50]]), tankTop: tv('tankTop', [30, 52, 94]),
    moon: tv('moon', [[214, 244, 255], [120, 196, 248], [72, 108, 240]]), star: tv('star', 1), glow: tv('glow', 1),
    carbonBed: tv('carbonBed', [6, 9, 16]), granule: tv('granule', [52, 60, 82]), win: tv('win', 0.07)
  };
  /* water colour leaving each stage: murky at the source, clear at the tap */
  var WATER = [[146, 132, 104], [146, 132, 104], [128, 146, 122], [98, 168, 190], [72, 204, 228], [72, 216, 236], [60, 176, 232], [60, 176, 232]];
  var KIND = {
    A: { c: [190, 150, 96], r: 3.4 },   /* sediment */
    B: { c: [206, 212, 96], r: 2.3 },   /* chlorine, colour, odour */
    C: { c: [210, 198, 255], r: 1.8 },  /* dissolved salts */
    D: { c: [72, 228, 96], r: 2.8 }     /* microbes */
  };
  /* half-heights of each stage (in u) where the pipe enters (t) and leaves (b) */
  var EXT = [{ t: 0, b: 50 }, { t: 160, b: 160 }, { t: 200, b: 200 }, { t: 200, b: 200 }, { t: 200, b: 200 }, { t: 210, b: 210 }, { t: 150, b: 150 }, { t: 178, b: 0 }];

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function fr(x) { return x - Math.floor(x); }
  function rnd(i) { return fr(Math.sin(i * 127.1 + 311.7) * 43758.5453); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function col(k, a) { return 'rgba(' + (k[0] | 0) + ',' + (k[1] | 0) + ',' + (k[2] | 0) + ',' + a + ')'; }
  function ink(a) { return col(INK, a); }
  function glass() { return col(mix(G0, G1, L), 0.94); }
  function accent() { return mix(CY, ACC1, L); }
  function good() { return mix(GR, GOOD1, L); }
  function yo(i) { return narrow && i === 0 ? H * 0.3 : 0; }
  function dirOut(i) { return narrow ? 1 : (xs[i] > W / 2 ? 1 : -1); }

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function dot(x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = fill; c.fill(); }
  function text(str, x, y, size, weight, fill, align, spacing) {
    c.font = weight + ' ' + size + 'px "Space Grotesk", system-ui, sans-serif';
    if ('letterSpacing' in c) c.letterSpacing = (spacing || 0) + 'px';
    c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(str, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
  }
  /* small technical label with a leader line, pointing away from the page content */
  function note(x, y, str, dir, short) {
    var len = (narrow ? 20 : 30) * u, fs = Math.max(10, 10.5 * u);
    if (narrow && short) str = short;
    c.strokeStyle = ink(0.4); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dir * len, y); c.stroke();
    dot(x, y, 2.6 * u, col(accent(), 1));
    text(str, x + dir * (len + 8 * u), y, fs, 600, ink(0.72), dir > 0 ? 'left' : 'right', 1.2);
  }

  /* ---------- layout: where each chapter holds the camera ---------- */
  function layout() {
    W = window.innerWidth; H = window.innerHeight; DPR = Math.min(2, window.devicePixelRatio || 1);
    var cw = Math.round(W * DPR), ch = Math.round(H * DPR);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    narrow = W <= 900;
    S = Math.max(H * 1.25, 820);
    var pad = clamp(W * 0.05, 20, 100), cont = Math.min(W - 2 * pad, 1240), zone = cont * 0.4;
    u = clamp(narrow ? Math.min(W / 470, H / 900) : Math.min(zone / 400, H / 720), 0.55, 1.3);
    var sy = window.pageYOffset;
    chapters.forEach(function (el, i) {
      var side = el.getAttribute('data-side');
      xs[i] = narrow ? W / 2 : (side === 'right' ? (W + cont) / 2 - zone / 2 : (W - cont) / 2 + zone / 2);
      var r = el.getBoundingClientRect(), top = r.top + sy, h = r.height;
      var a = top - 0.2 * H, b = top + h - 0.8 * H;
      if (i === 0) { a = 0; b = Math.max(0, b); }
      if (b < a) { a = b = (a + b) / 2; }
      keys[i] = { a: a, b: b, top: top, h: h };
    });
  }
  function camAt(y) {
    if (y <= keys[0].b) return 0;
    for (var i = 1; i < N; i++) {
      if (y < keys[i].a) { return i - 1 + ease(clamp((y - keys[i - 1].b) / Math.max(1, keys[i].a - keys[i - 1].b), 0, 1)); }
      if (y <= keys[i].b) return i;
    }
    return N - 1;
  }

  /* ---------- background layers ---------- */
  function glows(camY) {
    var k = (1 - L * 0.45) * C.glow;
    var spots = [[0.12, 0.25, VI, 0.20], [0.9, 0.7, CY, 0.13], [0.55, 1.25, BL, 0.16]];
    for (var i = 0; i < spots.length; i++) {
      var sp = spots[i], span = H * 1.9;
      var gx = sp[0] * W + px * 6, gy = fr((sp[1] * H - camY * 0.12) / span + 0.25) * span - H * 0.45, r = Math.max(W, H) * 0.5;
      var g = c.createRadialGradient(gx, gy, 0, gx, gy, r);
      g.addColorStop(0, col(sp[2], sp[3] * k)); g.addColorStop(1, col(sp[2], 0));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
  }
  function sky(camY) {
    var a = 1 - sm(0.5, 1.05, cam);
    if (a <= 0) return;
    c.globalAlpha = a;
    var i, x, y;
    for (i = 0; i < 80 * C.star; i++) {
      x = rnd(i) * W + px * 3; y = rnd(i + 200) * H * 0.85 - camY * 0.06;
      dot(x, y, 0.6 + rnd(i + 400) * 1.1, col(INK_D, 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(time * (0.6 + rnd(i + 5)) + i))));
    }
    /* the blue moon */
    var mr = (narrow ? 38 : 62) * u, mx = xs[0] + (narrow ? 128 : 170) * u + px * 5, my = (narrow ? H / 2 + yo(0) - 170 * u : H * 0.24) - camY * 0.14 + py * 3;
    var g = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4.2);
    g.addColorStop(0, col(C.moon[2], 0.3)); g.addColorStop(1, col(C.moon[2], 0));
    c.fillStyle = g; c.fillRect(mx - mr * 4.2, my - mr * 4.2, mr * 8.4, mr * 8.4);
    g = c.createRadialGradient(mx - mr * 0.35, my - mr * 0.35, mr * 0.1, mx, my, mr);
    g.addColorStop(0, rgb(C.moon[0])); g.addColorStop(0.55, rgb(C.moon[1])); g.addColorStop(1, rgb(C.moon[2]));
    dot(mx, my, mr, g);
    dot(mx + mr * 0.3, my + mr * 0.25, mr * 0.16, col(C.moon[2], 0.22));
    dot(mx - mr * 0.2, my + mr * 0.45, mr * 0.09, col(C.moon[2], 0.2));
    dot(mx + mr * 0.05, my - mr * 0.35, mr * 0.11, col(C.moon[2], 0.16));
    /* skyline, two depths */
    var base = H * 0.5 + yo(0), bw, bh, n;
    n = Math.ceil(W / 90) + 2;
    for (i = 0; i < n; i++) {
      bw = 70 + rnd(i + 30) * 50; bh = (70 + rnd(i + 60) * 190) * u; x = i * 90 - 40 + px * 4; y = base + 150 * u - bh - camY * 0.3;
      c.fillStyle = rgb(C.far); c.fillRect(x, y, bw, H * 3);
      c.fillStyle = col(BL, 0.25); c.fillRect(x, y, bw, 1);
    }
    n = Math.ceil(W / 150) + 2;
    for (i = 0; i < n; i++) {
      bw = 110 + rnd(i + 90) * 60; bh = (20 + rnd(i + 120) * 170) * u; x = i * 150 - 60 + px * 7; y = base + 210 * u - bh - camY * 0.55;
      c.fillStyle = rgb(C.mid); c.fillRect(x, y, bw, H * 3);
      c.fillStyle = col(CY, 0.18); c.fillRect(x, y, bw, 1);
      for (var r = 0; r < 7; r++) for (var k = 0; k < 4; k++) {
        if (rnd(i * 31 + r * 7 + k) > 0.55) continue;
        c.fillStyle = col(rnd(i + r + k * 3) > 0.8 ? CY : INK_D, 0.09);
        c.fillRect(x + 14 + k * (bw - 28) / 4, y + 16 * u + r * 26 * u, (bw - 28) / 4 - 8, 12 * u);
      }
    }
    c.globalAlpha = 1;
  }
  function grid(camY) {
    var a = sm(0.45, 1.0, cam) * 0.07;
    if (a <= 0) return;
    var step = 96, off = fr((camY * 0.7) / step) * step, x, y;
    c.strokeStyle = ink(a); c.lineWidth = 1; c.beginPath();
    for (x = (W / 2) % step + px * 4; x < W; x += step) { c.moveTo(x, 0); c.lineTo(x, H); }
    for (y = -off; y < H; y += step) { c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke();
  }
  function bubbles(camY, depth, n, seed, rMin, rMax, alpha) {
    var a = sm(0.5, 1.0, cam) * alpha;
    if (a <= 0) return;
    var span = H * 1.5, tint = mix(CY, BL, L * 0.6);
    c.lineWidth = 1.2;
    for (var i = 0; i < n; i++) {
      var x = rnd(seed + i) * W + px * 14 * depth + Math.sin(time * 0.5 + i) * 6;
      var y = fr(rnd(seed + i * 3 + 1) - (camY * depth + time * (10 + rnd(seed + i * 5) * 22)) / span) * span - H * 0.25;
      var r = rMin + rnd(seed + i * 7) * (rMax - rMin);
      c.strokeStyle = col(tint, a * (0.5 + rnd(seed + i * 9) * 0.5));
      c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke();
      if (r > 8) { c.beginPath(); c.arc(x, y, r * 0.62, 3.6, 4.6); c.stroke(); }
    }
  }

  /* ---------- particles inside a vessel ---------- */
  function particle(x, y, k, a) {
    var K = KIND[k], r = K.r * u;
    c.globalAlpha = a;
    if (k === 'C') { c.fillStyle = col(K.c, 0.9); c.fillRect(x - r, y - r, r * 2, r * 2); }
    else {
      dot(x, y, r, col(K.c, 0.92));
      if (k === 'D') { c.strokeStyle = col(K.c, 0.5); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r + 2.6 * u, 0, 6.2832); c.stroke(); }
    }
    c.globalAlpha = 1;
  }
  /* kinds drift from the top of the box to the bottom; the kind in `gone` is held at `stop` and fades */
  function flow(x, y, w, h, kinds, gone, stop, n, seed, speed, burst) {
    for (var j = 0; j < n; j++) {
      var k = kinds[j % kinds.length];
      var ph = fr(time * speed * (0.7 + rnd(seed + j) * 0.6) + rnd(seed + j * 3 + 1));
      var xx = x + (rnd(seed + j * 7 + 2) - 0.5) * w + Math.sin(time * 1.1 + j) * 3 * u;
      var a = Math.min(1, ph * 8) * Math.min(1, (1 - ph) * 8);
      if (k === gone && ph > stop) {
        var over = (ph - stop) / 0.2;
        if (over > 1) continue;
        a *= 1 - over;
        if (burst) { c.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - over)) + ')'; c.lineWidth = 1.2; c.beginPath(); c.arc(xx, y - h / 2 + stop * h, (4 + over * 14) * u, 0, 6.2832); c.stroke(); }
        ph = stop + (rnd(seed + j * 11) - 0.5) * 0.015;
      }
      particle(xx, y - h / 2 + ph * h, k, a);
    }
  }
  function capsule(x, y, w, h, top, bot) {
    rr(x - w / 2, y - h / 2, w, h, w / 2); c.fillStyle = glass(); c.fill();
    c.save(); rr(x - w / 2, y - h / 2, w, h, w / 2); c.clip();
    var g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    g.addColorStop(0, col(top, 0.4)); g.addColorStop(1, col(bot, 0.4));
    c.fillStyle = g; c.fillRect(x - w / 2, y - h / 2, w, h);
  }
  function endCapsule(x, y, w, h) {
    c.restore();
    rr(x - w / 2, y - h / 2, w, h, w / 2); c.strokeStyle = ink(0.62); c.lineWidth = 1.6; c.stroke();
    c.lineCap = 'round'; c.strokeStyle = ink(0.16); c.lineWidth = 4 * u;
    c.beginPath(); c.moveTo(x - w / 2 + 14 * u, y - h / 2 + w * 0.42); c.lineTo(x - w / 2 + 14 * u, y + h / 2 - w * 0.42); c.stroke();
    c.lineCap = 'butt';
    /* collars where the pipe meets the vessel */
    c.fillStyle = glass(); c.strokeStyle = ink(0.55); c.lineWidth = 1.4;
    rr(x - 14 * u, y - h / 2 - 7 * u, 28 * u, 12 * u, 3 * u); c.fill(); c.stroke();
    rr(x - 14 * u, y + h / 2 - 5 * u, 28 * u, 12 * u, 3 * u); c.fill(); c.stroke();
  }

  /* ---------- the pipe between stages ---------- */
  function pipes() {
    var tube = col(mix(TU0, TU1, L), 1);
    for (var i = 0; i < N - 1; i++) {
      if (Math.abs(i + 0.5 - cam) > 1.7) continue;
      var x0 = xs[i], y0 = i * S + yo(i) + EXT[i].b * u, x1 = xs[i + 1], y1 = (i + 1) * S + yo(i + 1) - EXT[i + 1].t * u;
      var ym = (y0 + y1) / 2, r = Math.min(46 * u, Math.abs(x1 - x0) / 2);
      var path = function () {
        c.beginPath(); c.moveTo(x0, y0);
        if (r > 1) { c.arcTo(x0, ym, x1, ym, r); c.arcTo(x1, ym, x1, y1, r); }
        c.lineTo(x1, y1);
      };
      c.lineJoin = 'round';
      path(); c.strokeStyle = ink(0.5); c.lineWidth = 15 * u; c.stroke();
      path(); c.strokeStyle = tube; c.lineWidth = 12 * u; c.stroke();
      path(); c.strokeStyle = col(WATER[i], 0.9); c.lineWidth = 7 * u; c.stroke();
      if (!reduced) {
        path(); c.setLineDash([8 * u, 28 * u]); c.lineDashOffset = -time * 110 * u;
        c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2.2 * u; c.stroke(); c.setLineDash([]);
      }
    }
  }

  /* ---------- stage 0: rooftop source ---------- */
  function heroBack() {
    var a = 1 - sm(0.62, 1.08, cam);
    if (a <= 0) return;
    var x = xs[0], y = yo(0), bw = (narrow ? 300 : 380) * u, roof = y + 50 * u, slab = 0.5 * S - 52 * u, i, k;
    c.globalAlpha = a;
    /* building */
    c.fillStyle = rgb(C.bldg); c.fillRect(x - bw / 2, roof, bw, slab - roof);
    c.strokeStyle = ink(0.32); c.lineWidth = 1.3; c.strokeRect(x - bw / 2, roof, bw, slab - roof);
    var cols = 6, ww = 30 * u, wh = 40 * u, gx = (bw - 56 * u - cols * ww) / (cols - 1);
    for (i = 0; i < 12; i++) {
      var wy = roof + 44 * u + i * (wh + 30 * u);
      if (wy + wh > slab - 24 * u) break;
      for (k = 0; k < cols; k++) {
        var lit = rnd(i * 13 + k * 7 + 5) > 0.6;
        c.fillStyle = lit ? col(rnd(i + k * 3) > 0.7 ? VI : CY, 0.2 + 0.1 * Math.sin(time * 0.7 + i * 2 + k)) : col(INK_D, C.win);
        c.fillRect(x - bw / 2 + 28 * u + k * (ww + gx), wy, ww, wh);
      }
    }
    /* parapet */
    c.fillStyle = rgb(C.parapet); c.fillRect(x - bw / 2 - 10 * u, roof - 9 * u, bw + 20 * u, 11 * u);
    c.strokeRect(x - bw / 2 - 10 * u, roof - 9 * u, bw + 20 * u, 11 * u);
    /* solar water heater */
    var sx = x - bw / 2 + 34 * u, syy = roof - 9 * u;
    c.fillStyle = col(BL, 0.3); c.strokeStyle = ink(0.5);
    c.beginPath(); c.moveTo(sx, syy); c.lineTo(sx + 40 * u, syy - 36 * u); c.lineTo(sx + 96 * u, syy - 36 * u); c.lineTo(sx + 56 * u, syy); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(sx + 19 * u, syy); c.lineTo(sx + 59 * u, syy - 36 * u); c.moveTo(sx + 38 * u, syy); c.lineTo(sx + 78 * u, syy - 36 * u); c.stroke();
    rr(sx + 34 * u, syy - 50 * u, 70 * u, 15 * u, 7 * u); c.fillStyle = rgb(C.heat); c.fill(); c.stroke();
    /* stair room */
    c.fillStyle = rgb(C.box); c.fillRect(x + bw / 2 - 86 * u, syy - 46 * u, 56 * u, 46 * u); c.strokeRect(x + bw / 2 - 86 * u, syy - 46 * u, 56 * u, 46 * u);
    c.fillStyle = col(CY, 0.2); c.fillRect(x + bw / 2 - 68 * u, syy - 30 * u, 18 * u, 30 * u);
    /* plant-room slab across the page */
    c.fillStyle = rgb(C.box); c.fillRect(-60, slab, W + 120, 16 * u);
    c.strokeStyle = ink(0.3); c.beginPath(); c.moveTo(-60, slab); c.lineTo(W + 60, slab); c.moveTo(-60, slab + 16 * u); c.lineTo(W + 60, slab + 16 * u); c.stroke();
    c.strokeStyle = ink(0.12); c.beginPath();
    for (i = -60; i < W + 60; i += 18) { c.moveTo(i, slab + 16 * u); c.lineTo(i + 10 * u, slab); }
    c.stroke();
    c.globalAlpha = 1;
  }
  function st0(x, y) {
    var a = 1 - sm(0.62, 1.08, cam);
    if (a <= 0) return;
    c.globalAlpha = a;
    var tw = 150 * u, th = 128 * u, ty = y - 92 * u, ry = 15 * u, i;
    /* legs */
    c.strokeStyle = ink(0.55); c.lineWidth = 1.6; c.beginPath();
    c.moveTo(x - tw * 0.36, ty + th + 4 * u); c.lineTo(x - tw * 0.36, y + 41 * u); c.moveTo(x + tw * 0.36, ty + th + 4 * u); c.lineTo(x + tw * 0.36, y + 41 * u); c.stroke();
    /* body */
    c.beginPath(); c.moveTo(x - tw / 2, ty); c.lineTo(x - tw / 2, ty + th); c.ellipse(x, ty + th, tw / 2, ry, 0, Math.PI, 0, true); c.lineTo(x + tw / 2, ty); c.closePath();
    var g = c.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0);
    g.addColorStop(0, rgb(C.tank[0])); g.addColorStop(0.5, rgb(C.tank[1])); g.addColorStop(1, rgb(C.tank[2]));
    c.fillStyle = g; c.fill(); c.strokeStyle = ink(0.7); c.stroke();
    c.strokeStyle = ink(0.22); c.lineWidth = 1.2;
    for (i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x, ty + th * i / 4, tw / 2, ry, 0, 0, Math.PI); c.stroke(); }
    c.beginPath(); c.ellipse(x, ty, tw / 2, ry, 0, 0, 6.2832); c.fillStyle = rgb(C.tankTop); c.fill(); c.strokeStyle = ink(0.7); c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.ellipse(x, ty, tw * 0.17, ry * 0.36, 0, 0, 6.2832); c.strokeStyle = ink(0.5); c.stroke();
    /* pulsing source marker */
    var p = fr(time * 0.45);
    c.strokeStyle = col(CY, 0.85 * (1 - p)); c.lineWidth = 1.4; c.beginPath(); c.arc(x, ty + th * 0.52, (8 + p * 20) * u, 0, 6.2832); c.stroke();
    dot(x, ty + th * 0.52, 4.2 * u, col(CY, 1));
    c.strokeStyle = col(CY, 0.9); c.beginPath(); c.arc(x, ty + th * 0.52, 9 * u, 0, 6.2832); c.stroke();
    c.globalAlpha = 1;
  }

  /* ---------- stage 1: raw water is tested ---------- */
  function st1(x, y, p) {
    var w = 170 * u, h = 320 * u, d = dirOut(1);
    capsule(x, y, w, h, WATER[0], WATER[1]);
    flow(x, y, w * 0.72, h, ['A', 'B', 'C', 'D', 'A', 'C'], null, 0, 36, 100, 0.16);
    var sy = y - h / 2 + (0.14 + 0.72 * (0.5 - 0.5 * Math.cos(p * Math.PI * 4))) * h;
    var g = c.createLinearGradient(0, sy - 46 * u, 0, sy);
    g.addColorStop(0, col(CY, 0)); g.addColorStop(1, col(CY, 0.3));
    c.fillStyle = g; c.fillRect(x - w / 2, sy - 46 * u, w, 46 * u);
    c.fillStyle = col(CY, 0.95); c.fillRect(x - w / 2, sy - 1, w, 2);
    endCapsule(x, y, w, h);
    c.strokeStyle = col(CY, 0.9); c.lineWidth = 1.6; c.beginPath();
    c.moveTo(x - w / 2 - 12 * u, sy - 7 * u); c.lineTo(x - w / 2 - 12 * u, sy + 7 * u); c.moveTo(x + w / 2 + 12 * u, sy - 7 * u); c.lineTo(x + w / 2 + 12 * u, sy + 7 * u); c.stroke();
    /* readout */
    var rw = 124 * u, rh = 132 * u, rx = d > 0 ? x + w / 2 + 30 * u : x - w / 2 - 30 * u - rw, ry = y - rh / 2;
    if (narrow) { rx = x + w / 2 + 14 * u; rw = 96 * u; }
    c.strokeStyle = ink(0.3); c.lineWidth = 1; c.beginPath(); c.moveTo(d > 0 || narrow ? x + w / 2 : x - w / 2, y); c.lineTo(d > 0 || narrow ? rx : rx + rw, y); c.stroke();
    rr(rx, ry, rw, rh, 12 * u); c.fillStyle = glass(); c.fill(); c.strokeStyle = ink(0.3); c.stroke();
    text('WATER TEST', rx + 14 * u, ry + 20 * u, Math.max(9, 9.5 * u), 600, col(accent(), 1), 'left', 1.2);
    var names = ['A', 'B', 'C', 'D'];
    for (var i = 0; i < 4; i++) {
      var by = ry + 44 * u + i * 21 * u, len = (0.4 + 0.55 * rnd(i + 77)) * sm(0.1 + i * 0.1, 0.45 + i * 0.1, p);
      dot(rx + 18 * u, by, 3.2 * u, col(KIND[names[i]].c, 1));
      c.fillStyle = ink(0.12); c.fillRect(rx + 30 * u, by - 2.5 * u, rw - 44 * u, 5 * u);
      c.fillStyle = col(KIND[names[i]].c, 0.9); c.fillRect(rx + 30 * u, by - 2.5 * u, (rw - 44 * u) * len, 5 * u);
    }
  }

  /* ---------- stage 2: sediment filter ---------- */
  function st2(x, y, p) {
    var w = 200 * u, h = 400 * u, bedTop = y - 6 * u, i;
    capsule(x, y, w, h, WATER[1], WATER[2]);
    c.fillStyle = 'rgba(196,170,120,0.2)'; c.fillRect(x - w / 2, bedTop, w, 74 * u);
    c.fillStyle = 'rgba(120,132,160,0.22)'; c.fillRect(x - w / 2, bedTop + 74 * u, w, 96 * u);
    for (i = 0; i < 110; i++) dot(x + (rnd(i + 900) - 0.5) * w, bedTop + 4 * u + rnd(i + 950) * 68 * u, 1.5 * u, 'rgba(220,196,146,0.6)');
    c.strokeStyle = ink(0.32); c.lineWidth = 1;
    for (i = 0; i < 46; i++) { c.beginPath(); c.arc(x + (rnd(i + 1000) - 0.5) * w, bedTop + 80 * u + rnd(i + 1050) * 84 * u, (3 + rnd(i + 1100) * 3) * u, 0, 6.2832); c.stroke(); }
    /* settled layer grows as you scroll */
    var th = (5 + 22 * p) * u;
    c.fillStyle = col(KIND.A.c, 0.85); c.beginPath(); c.moveTo(x - w / 2, bedTop);
    for (i = 0; i <= 20; i++) c.lineTo(x - w / 2 + w * i / 20, bedTop - th * (0.7 + 0.3 * Math.sin(i * 1.7 + 1)));
    c.lineTo(x + w / 2, bedTop); c.closePath(); c.fill();
    flow(x, y, w * 0.74, h, ['A', 'A', 'B', 'C', 'A', 'D'], 'A', (bedTop - th - (y - h / 2)) / h, 44, 200, 0.14);
    endCapsule(x, y, w, h);
    note(x + dirOut(2) * w / 2, bedTop + 40 * u, 'SAND BED', dirOut(2));
    note(x + dirOut(2) * w / 2, bedTop + 122 * u, 'GRAVEL', dirOut(2));
  }

  /* ---------- stage 3: activated carbon ---------- */
  function st3(x, y, p) {
    var w = 200 * u, h = 400 * u, top = y - 96 * u, bot = y + 140 * u, i;
    capsule(x, y, w, h, WATER[2], WATER[3]);
    c.fillStyle = col(C.carbonBed, 0.5); c.fillRect(x - w / 2, top, w, bot - top);
    for (i = 0; i < 170; i++) {
      var gx = x + (rnd(i + 1300) - 0.5) * w, gy = top + 6 * u + rnd(i + 1400) * (bot - top - 12 * u), gr = (2.6 + rnd(i + 1500) * 2.6) * u;
      c.beginPath(); c.moveTo(gx - gr, gy); c.lineTo(gx - gr * 0.3, gy - gr); c.lineTo(gx + gr, gy - gr * 0.4); c.lineTo(gx + gr * 0.6, gy + gr); c.lineTo(gx - gr * 0.5, gy + gr * 0.8); c.closePath();
      c.fillStyle = rgb(C.granule); c.fill(); c.strokeStyle = 'rgba(200,222,245,0.2)'; c.lineWidth = 0.8; c.stroke();
    }
    /* adsorption front moves down with the scroll */
    var fy = top + (bot - top) * (0.1 + 0.8 * p);
    var g = c.createLinearGradient(0, fy - 30 * u, 0, fy + 30 * u);
    g.addColorStop(0, col(CY, 0)); g.addColorStop(0.5, col(CY, 0.3)); g.addColorStop(1, col(CY, 0));
    c.fillStyle = g; c.fillRect(x - w / 2, fy - 30 * u, w, 60 * u);
    flow(x, y, w * 0.74, h, ['B', 'B', 'C', 'B', 'D'], 'B', (top - (y - h / 2)) / h + 0.1, 44, 300, 0.14);
    endCapsule(x, y, w, h);
    note(x + dirOut(3) * w / 2, y + 20 * u, 'ACTIVATED CARBON', dirOut(3), 'CARBON');
  }

  /* ---------- stage 4: RO membrane ---------- */
  function st4(x, y, p) {
    var w = 200 * u, h = 400 * u, top = y - 104 * u, bot = y + 132 * u, d = dirOut(4), i;
    /* reject line to drain */
    var ry = top - 34 * u, rx0 = x + d * w / 2, rx1 = x + d * (w / 2 + 96 * u);
    c.strokeStyle = ink(0.5); c.lineWidth = 11 * u; c.beginPath(); c.moveTo(rx0, ry); c.lineTo(rx1, ry); c.stroke();
    c.strokeStyle = col(mix(TU0, TU1, L), 1); c.lineWidth = 8.5 * u; c.beginPath(); c.moveTo(rx0, ry); c.lineTo(rx1, ry); c.stroke();
    for (i = 0; i < 5; i++) { var rp = fr(time * 0.35 + i / 5); c.globalAlpha = 1 - rp; c.fillStyle = col(KIND.C.c, 0.95); c.fillRect(rx0 + d * rp * 90 * u - 2 * u, ry - 2 * u + Math.sin(i * 2.1) * 1.5 * u, 4 * u, 4 * u); }
    c.globalAlpha = 1;
    text('REJECT TO DRAIN', (rx0 + rx1) / 2 + d * 14 * u, ry - 16 * u, Math.max(10, 10.5 * u), 600, ink(0.72), 'center', 1.2);
    capsule(x, y, w, h, WATER[3], WATER[4]);
    c.fillStyle = col(BL, 0.16); c.fillRect(x - w / 2, top, w, bot - top);
    c.lineWidth = 1.2;
    for (i = -7; i <= 7; i++) {
      c.strokeStyle = col(CY, 0.2 + 0.14 * (0.5 + 0.5 * Math.sin(time * 1.6 - Math.abs(i) * 0.7)));
      c.beginPath(); c.moveTo(x + i * 13 * u, top); c.lineTo(x + i * 13 * u, bot); c.stroke();
    }
    c.fillStyle = col(CY, 0.3); c.fillRect(x - 8 * u, top, 16 * u, bot - top);
    c.strokeStyle = ink(0.5); c.beginPath(); c.moveTo(x - w / 2, top); c.lineTo(x + w / 2, top); c.moveTo(x - w / 2, bot); c.lineTo(x + w / 2, bot); c.stroke();
    flow(x, y, w * 0.74, h, ['C', 'C', 'C', 'D', 'C'], 'C', (top - (y - h / 2)) / h - 0.015, 50, 400, 0.15);
    endCapsule(x, y, w, h);
    /* pressure gauge */
    var gx = x - d * (w / 2 + 44 * u), gy = y - 120 * u, gr = 26 * u, ang = Math.PI * (0.8 + 1.4 * (0.25 + 0.6 * p)) + Math.sin(time * 3) * 0.03;
    c.strokeStyle = ink(0.4); c.lineWidth = 1; c.beginPath(); c.moveTo(x - d * w / 2, gy); c.lineTo(gx + d * gr, gy); c.stroke();
    dot(gx, gy, gr, glass()); c.strokeStyle = ink(0.6); c.lineWidth = 1.5; c.beginPath(); c.arc(gx, gy, gr, 0, 6.2832); c.stroke();
    c.strokeStyle = col(accent(), 0.9); c.lineWidth = 2.4 * u; c.beginPath(); c.arc(gx, gy, gr - 6 * u, Math.PI * 0.8, ang); c.stroke();
    c.strokeStyle = ink(0.9); c.lineWidth = 1.6; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(ang) * (gr - 8 * u), gy + Math.sin(ang) * (gr - 8 * u)); c.stroke();
    dot(gx, gy, 2.6 * u, ink(0.9));
    note(x + d * w / 2, y + 40 * u, 'RO MEMBRANE', d, 'MEMBRANE');
  }

  /* ---------- stage 5: UV ---------- */
  function st5(x, y, p) {
    var w = 150 * u, h = 420 * u, inten = clamp(0.45 + 0.6 * p + 0.04 * Math.sin(time * 9), 0, 1.1), i;
    var g = c.createRadialGradient(x, y, 10 * u, x, y, 300 * u);
    g.addColorStop(0, col(VI, 0.36 * inten * (1 - L))); g.addColorStop(1, col(VI, 0));
    c.fillStyle = g; c.fillRect(x - 300 * u, y - 300 * u, 600 * u, 600 * u);
    capsule(x, y, w, h, WATER[4], WATER[5]);
    c.fillStyle = col(VI, 0.2 * inten); c.fillRect(x - w / 2, y - h / 2, w, h);
    c.strokeStyle = col([190, 170, 255], 0.3 * inten); c.lineWidth = 1.2;
    for (i = 0; i < 16; i++) {
      var ly = y - 140 * u + i * 19 * u, lp = fr(time * 0.9 + i * 0.37), s = i % 2 ? 1 : -1;
      c.beginPath(); c.moveTo(x + s * (14 + lp * 30) * u, ly); c.lineTo(x + s * (26 + lp * 30) * u, ly); c.stroke();
    }
    flow(x, y, w * 0.72, h, ['D', 'D'], 'D', 0.3, 20, 500, 0.13, true);
    c.shadowColor = 'rgba(170,150,255,0.95)'; c.shadowBlur = 34 * u * inten;
    rr(x - 9 * u, y - 152 * u, 18 * u, 304 * u, 9 * u); c.fillStyle = 'rgba(232,224,255,0.97)'; c.fill();
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    endCapsule(x, y, w, h);
    note(x + dirOut(5) * w / 2, y - 40 * u, 'UV-C LAMP', dirOut(5), 'UV LAMP');
  }

  /* ---------- stage 6: clean water in storage ---------- */
  function st6(x, y, p) {
    var w = 270 * u, h = 300 * u, lvl = 0.3 + 0.48 * p, yw = y + h / 2 - lvl * h, i, wat = WATER[6];
    c.strokeStyle = ink(0.5); c.lineWidth = 1.6; c.beginPath();
    c.moveTo(x - w * 0.34, y + h / 2); c.lineTo(x - w * 0.34, y + h / 2 + 16 * u); c.moveTo(x + w * 0.34, y + h / 2); c.lineTo(x + w * 0.34, y + h / 2 + 16 * u); c.stroke();
    rr(x - w / 2, y - h / 2, w, h, 28 * u); c.fillStyle = glass(); c.fill();
    c.save(); rr(x - w / 2, y - h / 2, w, h, 28 * u); c.clip();
    c.fillStyle = col(wat, 0.8); c.fillRect(x - 3.5 * u, y - h / 2, 7 * u, yw - (y - h / 2) + 6 * u);
    var g = c.createLinearGradient(0, yw, 0, y + h / 2);
    g.addColorStop(0, col(wat, 0.55)); g.addColorStop(1, col(BL, 0.5));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y + h / 2);
    for (i = 0; i <= 30; i++) c.lineTo(x - w / 2 + w * i / 30, yw + Math.sin(i * 0.55 + time * 2) * 3.5 * u + Math.sin(i * 0.21 - time * 1.3) * 2.5 * u);
    c.lineTo(x + w / 2, y + h / 2); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.2;
    for (i = 0; i < 14; i++) {
      var bp = fr(time * (0.12 + rnd(i + 60) * 0.1) + rnd(i + 70)), by = y + h / 2 - bp * lvl * h;
      c.globalAlpha = Math.min(1, (1 - bp) * 4) * 0.8; c.beginPath(); c.arc(x + (rnd(i + 80) - 0.5) * w * 0.8 + Math.sin(time + i) * 4, by, (2 + rnd(i + 90) * 4) * u, 0, 6.2832); c.stroke();
    }
    c.globalAlpha = 1; c.restore();
    rr(x - w / 2, y - h / 2, w, h, 28 * u); c.strokeStyle = ink(0.62); c.lineWidth = 1.6; c.stroke();
    c.fillStyle = glass(); rr(x - 14 * u, y - h / 2 - 7 * u, 28 * u, 12 * u, 3 * u); c.fill(); c.stroke();
    rr(x - 14 * u, y + h / 2 - 5 * u, 28 * u, 12 * u, 3 * u); c.fill(); c.stroke();
    c.strokeStyle = ink(0.35); c.lineWidth = 1; c.beginPath();
    for (i = 1; i < 6; i++) { c.moveTo(x + w / 2 - 22 * u, y + h / 2 - i * h / 6); c.lineTo(x + w / 2 - (i % 2 ? 12 : 8) * u, y + h / 2 - i * h / 6); }
    c.stroke();
    /* quality check */
    var bx = x - dirOut(6) * (w / 2 - 6 * u), by2 = y - h / 2 + 6 * u, br = 22 * u, pulse = fr(time * 0.5);
    c.strokeStyle = col(good(), 0.5 * (1 - pulse)); c.lineWidth = 1.4; c.beginPath(); c.arc(bx, by2, br + pulse * 14 * u, 0, 6.2832); c.stroke();
    dot(bx, by2, br, col(good(), 1));
    c.strokeStyle = '#fff'; c.lineWidth = 3 * u; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    c.moveTo(bx - 9 * u, by2 + 1 * u); c.lineTo(bx - 2.5 * u, by2 + 7 * u); c.lineTo(bx + 9 * u, by2 - 6 * u); c.stroke(); c.lineCap = 'butt';
    note(x + dirOut(6) * w / 2, yw + 30 * u, 'CLEAN WATER', dirOut(6), 'CLEAN');
  }

  /* ---------- stage 7: your tap ---------- */
  function st7(x, y, p) {
    var topY = y - 178 * u, i, wat = WATER[7];
    /* tap */
    rr(x - 17 * u, topY - 2 * u, 34 * u, 30 * u, 6 * u); c.fillStyle = glass(); c.fill(); c.strokeStyle = ink(0.62); c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.moveTo(x - 11 * u, topY + 28 * u); c.lineTo(x + 11 * u, topY + 28 * u); c.lineTo(x + 8 * u, topY + 48 * u); c.lineTo(x - 8 * u, topY + 48 * u); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + 17 * u, topY + 12 * u); c.lineTo(x + 46 * u, topY + 12 * u); c.stroke();
    dot(x + 52 * u, topY + 12 * u, 8 * u, col(accent(), 1));
    /* glass */
    var gt = y - 30 * u, gb = y + 170 * u, wt = 150 * u, wb = 112 * u, lvl = 0.18 + 0.66 * p;
    var yw = gb - (gb - gt) * lvl, halfAt = function (yy) { return (wb + (wt - wb) * (gb - yy) / (gb - gt)) / 2; };
    c.fillStyle = col(INK_L, 0.08); c.beginPath(); c.ellipse(x, gb + 8 * u, wb * 0.62, 7 * u, 0, 0, 6.2832); c.fill();
    c.fillStyle = col(wat, 0.85); c.fillRect(x - 3.5 * u + Math.sin(time * 7) * 0.6, topY + 48 * u, 7 * u, yw - (topY + 48 * u) + 4 * u);
    c.save();
    c.beginPath(); c.moveTo(x - wt / 2, gt); c.lineTo(x + wt / 2, gt); c.lineTo(x + wb / 2, gb); c.lineTo(x - wb / 2, gb); c.closePath(); c.clip();
    c.fillStyle = col(mix(G0, G1, L), 0.55); c.fillRect(x - wt / 2, gt, wt, gb - gt);
    var g = c.createLinearGradient(0, yw, 0, gb);
    g.addColorStop(0, col(wat, 0.6)); g.addColorStop(1, col(BL, 0.55));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - wt / 2, gb);
    for (i = 0; i <= 24; i++) c.lineTo(x - wt / 2 + wt * i / 24, yw + Math.sin(i * 0.8 + time * 3) * 2.5 * u);
    c.lineTo(x + wt / 2, gb); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.2;
    for (i = 0; i < 10; i++) {
      var bp = fr(time * (0.25 + rnd(i + 20) * 0.2) + rnd(i + 30));
      c.globalAlpha = (1 - bp) * 0.9; c.beginPath(); c.arc(x + (rnd(i + 40) - 0.5) * 36 * u * (1 + bp), yw + (1 - bp) * (gb - yw) * 0.7, (1.6 + rnd(i + 50) * 3) * u, 0, 6.2832); c.stroke();
    }
    c.globalAlpha = 1; c.restore();
    for (i = 0; i < 2; i++) {
      var rp = fr(time * 0.6 + i * 0.5);
      c.strokeStyle = col(accent(), 0.5 * (1 - rp)); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, yw, (8 + rp * 44) * u, (2 + rp * 6) * u, 0, 0, 6.2832); c.stroke();
    }
    c.strokeStyle = ink(0.7); c.lineWidth = 1.8; c.lineJoin = 'round'; c.beginPath();
    c.moveTo(x - wt / 2, gt); c.lineTo(x - wb / 2, gb); c.lineTo(x + wb / 2, gb); c.lineTo(x + wt / 2, gt); c.stroke();
    c.strokeStyle = ink(0.18); c.lineWidth = 4 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - halfAt(gt + 24 * u) + 12 * u, gt + 24 * u); c.lineTo(x - halfAt(gb - 30 * u) + 12 * u, gb - 30 * u); c.stroke(); c.lineCap = 'butt';
    note(x + dirOut(7) * halfAt(yw + 40 * u), yw + 40 * u, 'READY TO USE', dirOut(7), 'READY');
  }
  var STAGES = [st0, st1, st2, st3, st4, st5, st6, st7];

  /* ---------- frame ---------- */
  function draw() {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    L = sm(5.36, 5.8, cam);
    INK = mix(INK_D, INK_L, L);
    var camY = cam * S, g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, col(mix(BG0[0], BG1[0], L), 1));
    g.addColorStop(1, col(mix(BG0[1], BG1[1], L), 1));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    glows(camY); sky(camY); grid(camY);
    bubbles(camY, 0.45, 44, 2000, 2, 8, 0.2);

    c.save(); c.translate(px * 10, H / 2 - camY + py * 6);
    heroBack(); pipes();
    for (var i = 0; i < N && i < STAGES.length; i++) {
      if (Math.abs(i - cam) > 1.3) continue;
      STAGES[i](xs[i], i * S + yo(i), q[i] || 0);
    }
    c.restore();

    bubbles(camY, 1.5, 7, 3000, 16, 46, 0.16);
    /* UV bloom: the page turns from dark to light as the water comes out clean */
    var b = sm(5.22, 5.55, cam) * (1 - sm(5.58, 5.9, cam));
    if (b > 0.01) {
      g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(226,218,255,' + (0.6 * b) + ')'); g.addColorStop(1, 'rgba(226,218,255,' + (0.18 * b) + ')');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
  }

  /* ---------- page chrome that follows the journey ---------- */
  var root = document.documentElement;
  var bar = document.querySelector('[data-progress]');
  var rail = Array.prototype.slice.call(document.querySelectorAll('[data-rail]'));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var floats = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var lastStage = -1, lastTone = '';
  function chrome(y) {
    var max = Math.max(1, document.documentElement.scrollHeight - H);
    if (bar) bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')';
    var tone = (L > 0.5 || T.tone === 'light') ? 'light' : 'dark';
    if (tone !== lastTone) { lastTone = tone; root.setAttribute('data-tone', tone); }
    var st = Math.round(camTo);
    if (st !== lastStage) {
      lastStage = st;
      var id = chapters[st] ? chapters[st].id : '';
      rail.forEach(function (a, i) { if (i === st) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      navLinks.forEach(function (a) { if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    if (!reduced && !narrow) {
      for (var i = 0; i < floats.length; i++) {
        var el = floats[i], r = el.parentNode.getBoundingClientRect();
        if (r.bottom < -200 || r.top > H + 200) continue;
        el.style.transform = 'translate3d(0,' + ((r.top - H * 0.45) * -parseFloat(el.getAttribute('data-parallax'))).toFixed(1) + 'px,0)';
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now;
    if (document.hidden) return;
    var y = window.pageYOffset;
    camTo = camAt(y);
    if (reduced || !started || window.__bloomoonPaused) { cam = camTo; started = true; }
    else {
      cam += (camTo - cam) * (1 - Math.exp(-dt * 6.5));
      if (Math.abs(camTo - cam) < 0.0004) cam = camTo;
      time += dt;
      px += (tpx - px) * Math.min(1, dt * 4); py += (tpy - py) * Math.min(1, dt * 4);
    }
    for (var i = 0; i < N; i++) q[i] = i === 0 ? clamp(y / Math.max(1, keys[0].h), 0, 1) : clamp((y - (keys[i].top - H)) / (keys[i].h + H), 0, 1);
    draw();
    chrome(y);
  }

  var relayout = function () { layout(); };
  window.addEventListener('resize', relayout);
  window.addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(document.body);
  if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', function (e) { tpx = (e.clientX / W) * 2 - 1; tpy = (e.clientY / H) * 2 - 1; });
  }
  layout();
  requestAnimationFrame(frame);

  /* test hook: lets automated checks read where the camera is */
  window.__bloomoonScene = { state: function () { return { cam: cam, camTo: camTo, light: L, stages: N }; } };
})();
