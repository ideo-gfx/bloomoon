/* blooMoon hero animation engine.
   Draws one frame of the 27 second loop on a 2D canvas: drone approach to the
   rooftop tank, push inside, sediment / carbon / RO / UV stages, clean water,
   then a bubble opens back onto the skyline so the loop has no cut.
   Usage: var eng = BloomoonHero.create(BloomoonHero.themes.Blueprint);
          eng.draw(ctx, canvasWidth, canvasHeight, loopTime, clockTime, pointerX, pointerY); */
(function (root) {
  'use strict';
  var themes = {
    "Blueprint": {
      "ink": "11,34,51",
      "accent": "11,110,142",
      "bgTop": "#F3F9FB",
      "bgBot": "#DCEBF0",
      "sun": "rgba(255,255,255,0.75)",
      "cloud": "rgba(255,255,255,0.8)",
      "far": "rgba(11,34,51,0.07)",
      "mid": "#D3E4EA",
      "midLine": 0.16,
      "midWin": 0.07,
      "hero": "#FFFFFF",
      "side": "#E3EEF2",
      "roof": "#F4F9FB",
      "tank": "#EAF4F7",
      "tankTop": "#F6FBFC",
      "winA": 0.1,
      "interior": "#EEF6F9",
      "vessel": "#FFFFFF",
      "gridA": 0.1,
      "murk": 0.16,
      "sandA": 0.2,
      "carbonA": 0.5
    },
    "Aqua": {
      "ink": "14,60,92",
      "accent": "0,136,178",
      "bgTop": "#E4F4FA",
      "bgBot": "#B5DDEC",
      "sun": "rgba(255,255,255,0.85)",
      "cloud": "rgba(255,255,255,0.85)",
      "far": "rgba(0,136,178,0.16)",
      "mid": "#8FC9DE",
      "midLine": 0.1,
      "midWin": 0.1,
      "hero": "#FFFFFF",
      "side": "#C9E6F1",
      "roof": "#E6F4F9",
      "tank": "#CDE9F3",
      "tankTop": "#E6F4F9",
      "winA": 0.22,
      "interior": "#DDF0F7",
      "vessel": "#FFFFFF",
      "gridA": 0.1,
      "murk": 0.2,
      "sandA": 0.22,
      "carbonA": 0.5
    },
    "Night": {
      "ink": "196,228,240",
      "accent": "110,205,232",
      "bgTop": "#081B29",
      "bgBot": "#113349",
      "sun": "rgba(196,228,240,0.12)",
      "cloud": "rgba(196,228,240,0.06)",
      "far": "rgba(196,228,240,0.06)",
      "mid": "#12384F",
      "midLine": 0.18,
      "midWin": 0.08,
      "hero": "#0E2C40",
      "side": "#0A2233",
      "roof": "#16405A",
      "tank": "#16405A",
      "tankTop": "#1B4A66",
      "winA": 0.22,
      "interior": "#0C2638",
      "vessel": "#103146",
      "gridA": 0.1,
      "murk": 0.14,
      "sandA": 0.22,
      "carbonA": 0.45
    }
  };
  function create(theme) {
    const TH = theme;
    const LOOP = 27;
    const ink = (a) => 'rgba(' + TH.ink + ',' + a + ')';
    const acc = (a) => 'rgba(' + TH.accent + ',' + a + ')';
    const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const lerp = (a, b, k) => a + (b - a) * k;
    const sm = (a, b, v) => { const k = c01((v - a) / (b - a)); return k * k * (3 - 2 * k); };
    const eio = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    const win = (x, a, b) => sm(a - 10, a + 50, x) * (1 - sm(b - 50, b + 10, x));
    let seed = 7;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
    const far = []; let bx = -420;
    while (bx < 1420) { const w = 46 + rnd() * 70; far.push({ x: bx, w: w, h: 110 + rnd() * 210 }); bx += w + 4 + rnd() * 18; }
    const mid = []; bx = -380;
    while (bx < 1380) { const w = 90 + rnd() * 90; mid.push({ x: bx, w: w, h: 190 + rnd() * 240, c: 2 + Math.floor(rnd() * 3) }); bx += w + 14 + rnd() * 40; }
    const clouds = []; for (let i = 0; i < 5; i++) clouds.push({ x: rnd() * 1700, y: 70 + rnd() * 170, w: 120 + rnd() * 120, s: 4 + rnd() * 5 });
    const sand = [], gravel = [], carbon = [], parts = [], bubbles = [];
    for (let i = 0; i < 130; i++) sand.push({ x: 528 + rnd() * 144, y: 320 + rnd() * 150, r: 1.6 + rnd() * 1.6 });
    for (let i = 0; i < 44; i++) gravel.push({ x: 530 + rnd() * 140, y: 482 + rnd() * 100, r: 4 + rnd() * 4 });
    for (let i = 0; i < 190; i++) carbon.push({ x: 928 + rnd() * 144, y: 292 + rnd() * 256, r: 2.4 + rnd() * 3 });
    [22, 24, 46, 20, 46].forEach((n, k) => { for (let i = 0; i < n; i++) parts.push({ k: k, off: rnd() * 2190, lane: rnd() * 2 - 1, sp: 0.85 + rnd() * 0.3, ph: rnd() * 6.28, r: rnd() }); });
    for (let i = 0; i < 14; i++) bubbles.push({ x: rnd(), o: rnd(), sp: 0.6 + rnd() * 0.8, r: 3 + rnd() * 4 });
    let kpx = 1;
    const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    const poly = (ctx, pts, close) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); if (close) ctx.closePath(); };
    const ell = (ctx, x, y, rx, ry, a0, a1) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0 === undefined ? 0 : a0, a1 === undefined ? 6.2832 : a1); };

    function drawCity(ctx, u, time, px, py, hud) {
      const g = u < 0 ? 0.18 * u : 0.18 * u + 0.82 * u * u * u * u;
      const z = Math.exp(Math.log(18) * g);
      const fw = sm(0, 0.85, u);
      const fy = lerp(470, 322, fw);
      const calm = 1 - sm(0.55, 0.95, u);
      const sway = Math.sin(time * 0.32) * 7 * calm, bob = Math.cos(time * 0.21) * 4 * calm;
      const sky = ctx.createLinearGradient(0, 0, 0, 800); sky.addColorStop(0, TH.bgTop); sky.addColorStop(1, TH.bgBot);
      ctx.fillStyle = sky; ctx.fillRect(-20, -20, 1040, 840);
      const layer = (zl, par) => { ctx.save(); ctx.translate(500 + px * par + sway * par / 20, 400 + py * par * 0.5 + bob * par / 20); ctx.scale(zl, zl); ctx.translate(-500, -fy); };
      layer(Math.pow(z, 0.12), 3); ctx.fillStyle = TH.sun; ell(ctx, 770, 230, 52, 52); ctx.fill(); ctx.restore();
      layer(Math.pow(z, 0.18), 5); ctx.fillStyle = TH.cloud;
      for (let i = 0; i < clouds.length; i++) { const c = clouds[i]; const cx = ((c.x + time * c.s) % 1900) - 450; rr(ctx, cx, c.y + 100, c.w, 24, 12); ctx.fill(); rr(ctx, cx + c.w * 0.22, c.y + 86, c.w * 0.5, 24, 12); ctx.fill(); }
      ctx.restore();
      layer(Math.pow(z, 0.34), 8); ctx.fillStyle = TH.far;
      for (let i = 0; i < far.length; i++) { const b = far[i]; ctx.fillRect(b.x, 640 - b.h, b.w, 1300); }
      ctx.restore();
      const zm = Math.pow(z, 0.62);
      layer(zm, 14); ctx.lineWidth = 1.2 / zm;
      for (let i = 0; i < mid.length; i++) {
        const b = mid[i]; ctx.fillStyle = TH.mid; ctx.strokeStyle = ink(TH.midLine);
        ctx.fillRect(b.x, 720 - b.h, b.w, 1500); ctx.strokeRect(b.x, 720 - b.h, b.w, 1500);
        ctx.fillStyle = ink(TH.midWin); const cw = (b.w - 24) / b.c;
        for (let r = 0; r < 12; r++) for (let c = 0; c < b.c; c++) ctx.fillRect(b.x + 14 + c * cw, 720 - b.h + 20 + r * 34, cw - 10, 16);
      }
      ctx.restore();
      layer(z, 22);
      const lw = (k) => { ctx.lineWidth = k * Math.pow(z, 0.4) / z; };
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      poly(ctx, [660, 380, 716, 348, 716, 1900, 660, 1900], true); ctx.fillStyle = TH.side; ctx.fill(); lw(1.3); ctx.strokeStyle = ink(0.35); ctx.stroke();
      ctx.fillStyle = TH.hero; ctx.fillRect(340, 380, 320, 1520); lw(1.5); ctx.strokeStyle = ink(0.5); ctx.strokeRect(340, 380, 320, 1520);
      poly(ctx, [340, 380, 396, 348, 716, 348, 660, 380], true); ctx.fillStyle = TH.roof; ctx.fill(); ctx.stroke();
      if (z < 7) {
        lw(0.9);
        for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) { ctx.fillStyle = acc(TH.winA); ctx.fillRect(364 + i * 49, 412 + j * 60, 28, 36); ctx.strokeStyle = ink(0.22); ctx.strokeRect(364 + i * 49, 412 + j * 60, 28, 36); }
        ctx.strokeStyle = ink(0.14); poly(ctx, [679, 372, 679, 1900]); ctx.stroke(); poly(ctx, [698, 361, 698, 1900]); ctx.stroke();
      }
      // solar heater
      lw(1.3); ctx.strokeStyle = ink(0.5);
      poly(ctx, [362, 374, 418, 374, 436, 346, 380, 346], true); ctx.fillStyle = acc(0.2); ctx.fill(); ctx.stroke();
      poly(ctx, [381, 374, 399, 346]); ctx.stroke(); poly(ctx, [400, 374, 418, 346]); ctx.stroke();
      rr(ctx, 378, 334, 62, 12, 6); ctx.fillStyle = TH.hero; ctx.fill(); ctx.stroke();
      // stair bulkhead
      poly(ctx, [636, 330, 654, 320, 654, 360, 636, 370], true); ctx.fillStyle = TH.side; ctx.fill(); ctx.stroke();
      ctx.fillStyle = TH.hero; ctx.fillRect(592, 330, 44, 40); ctx.strokeRect(592, 330, 44, 40);
      poly(ctx, [592, 330, 610, 320, 654, 320, 636, 330], true); ctx.fillStyle = TH.roof; ctx.fill(); ctx.stroke();
      ctx.strokeRect(606, 344, 14, 26);
      // pipes
      lw(2); ctx.strokeStyle = ink(0.5);
      poly(ctx, [548, 340, 574, 340, 574, 370, 640, 370]); ctx.stroke();
      poly(ctx, [452, 330, 432, 330, 432, 366]); ctx.stroke();
      // tank
      lw(1.5); ctx.strokeStyle = ink(0.55);
      poly(ctx, [464, 372, 464, 356]); ctx.stroke(); poly(ctx, [536, 372, 536, 356]); ctx.stroke();
      ctx.fillStyle = TH.tank; ell(ctx, 500, 360, 48, 11); ctx.fill(); ctx.stroke();
      ctx.fillRect(452, 268, 96, 92);
      poly(ctx, [452, 268, 452, 360]); ctx.stroke(); poly(ctx, [548, 268, 548, 360]); ctx.stroke();
      ctx.strokeStyle = ink(0.2); for (let k = 1; k < 5; k++) { ell(ctx, 500, 268 + k * 18.4, 48, 11, 0, 3.1416); ctx.stroke(); }
      ctx.strokeStyle = ink(0.55); ctx.fillStyle = TH.tankTop; ell(ctx, 500, 268, 48, 11); ctx.fill(); ctx.stroke();
      ell(ctx, 500, 266, 14, 4); ctx.stroke();
      const mk = sm(0.02, 0.12, u) * (1 - sm(0.6, 0.8, u));
      if (mk > 0.01) { const pr = (12 + 3 * Math.sin(time * 2.4)) / Math.pow(z, 0.6); ctx.strokeStyle = acc(0.75 * mk); lw(1.6); ell(ctx, 500, 314, pr, pr); ctx.stroke(); ctx.fillStyle = acc(0.9 * mk); ell(ctx, 500, 314, pr * 0.22, pr * 0.22); ctx.fill(); }
      ctx.restore();
      if (hud) {
        const a = 0.34 * sm(0, 0.08, u) * (1 - sm(0.8, 0.95, u));
        if (a > 0.01) {
          ctx.strokeStyle = ink(a); ctx.lineWidth = 1.5; const m = 28, l = 22;
          poly(ctx, [m, m + l, m, m, m + l, m]); ctx.stroke(); poly(ctx, [1000 - m - l, m, 1000 - m, m, 1000 - m, m + l]); ctx.stroke();
          poly(ctx, [m, 800 - m - l, m, 800 - m, m + l, 800 - m]); ctx.stroke(); poly(ctx, [1000 - m - l, 800 - m, 1000 - m, 800 - m, 1000 - m, 800 - m - l]); ctx.stroke();
        }
      }
    }

    function drawPlant(ctx, time, px, py, camX, sc, alpha) {
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.fillStyle = TH.interior; ctx.fillRect(-20, -20, 1040, 840);
      ctx.translate(500, 400); ctx.scale(sc, sc); ctx.translate(-(camX + px * 34), -(440 + py * 10));
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const x0 = camX - 760, x1 = camX + 760;
      ctx.fillStyle = ink(TH.gridA);
      for (let gx = Math.floor(x0 / 50) * 50; gx < x1; gx += 50) for (let gy = 50; gy <= 750; gy += 50) ctx.fillRect(gx - 1, gy - 1, 2, 2);
      ctx.strokeStyle = ink(0.22); ctx.lineWidth = 1.5; poly(ctx, [x0, 642, x1, 642]); ctx.stroke();
      const wg = ctx.createLinearGradient(-200, 0, 2100, 0);
      wg.addColorStop(0, ink(TH.murk)); wg.addColorStop(0.3, ink(TH.murk * 0.7)); wg.addColorStop(0.62, acc(0.14)); wg.addColorStop(1, acc(0.24));
      const OUT = ink(0.6);
      // supports
      ctx.strokeStyle = ink(0.35); ctx.lineWidth = 2;
      [600, 1000].forEach((cx) => { poly(ctx, [cx - 48, 588, cx - 60, 642]); ctx.stroke(); poly(ctx, [cx + 48, 588, cx + 60, 642]); ctx.stroke(); });
      [[1310, 490], [1490, 490], [1720, 462], [1880, 462], [2130, 620], [2370, 620]].forEach((s) => { poly(ctx, [s[0], s[1], s[0], 642]); ctx.stroke(); });
      // pipes
      [[-300, 520], [680, 920], [1080, 1250], [1550, 1670], [1930, 2090]].forEach((s) => {
        ctx.fillStyle = TH.vessel; ctx.fillRect(s[0], 398, s[1] - s[0], 44); ctx.fillStyle = wg; ctx.fillRect(s[0], 398, s[1] - s[0], 44);
        ctx.strokeStyle = OUT; ctx.lineWidth = 2; poly(ctx, [s[0], 398, s[1], 398]); ctx.stroke(); poly(ctx, [s[0], 442, s[1], 442]); ctx.stroke();
      });
      // capsule vessels
      const body = (x, y, w, h, r) => { rr(ctx, x, y, w, h, r); ctx.fillStyle = TH.vessel; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = wg; ctx.fillRect(x, y, w, h); };
      const outline = (x, y, w, h, r) => { ctx.restore(); rr(ctx, x, y, w, h, r); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); };
      const dots = (arr, a) => { ctx.fillStyle = ink(a); ctx.beginPath(); for (let i = 0; i < arr.length; i++) { const d = arr[i]; ctx.moveTo(d.x + d.r, d.y); ctx.arc(d.x, d.y, d.r, 0, 6.2832); } ctx.fill(); };
      body(520, 240, 160, 360, 80); dots(sand, TH.sandA); dots(gravel, TH.sandA * 1.4);
      ctx.setLineDash([5, 7]); ctx.strokeStyle = ink(0.25); ctx.lineWidth = 1.2; poly(ctx, [520, 476, 680, 476]); ctx.stroke(); ctx.setLineDash([]);
      outline(520, 240, 160, 360, 80);
      body(920, 240, 160, 360, 80); dots(carbon, TH.carbonA); outline(920, 240, 160, 360, 80);
      [600, 1000].forEach((cx) => { ctx.fillStyle = TH.vessel; ctx.fillRect(cx - 20, 224, 40, 16); ctx.strokeStyle = OUT; ctx.strokeRect(cx - 20, 224, 40, 16); });
      // RO membrane
      body(1250, 350, 300, 140, 70);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 7; i++) { const y = 372 + i * 16; ctx.strokeStyle = acc(0.42); ctx.beginPath(); for (let xx = 1256; xx <= 1544; xx += 12) { const yy = y + Math.sin(xx * 0.05 - time * 2 + i * 0.9) * 4; if (xx === 1256) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); } ctx.stroke(); }
      ctx.strokeStyle = ink(0.28); poly(ctx, [1304, 350, 1304, 490]); ctx.stroke(); poly(ctx, [1496, 350, 1496, 490]); ctx.stroke();
      outline(1250, 350, 300, 140, 70);
      ctx.setLineDash([6, 8]); ctx.lineDashOffset = -time * 30; ctx.strokeStyle = ink(0.42); ctx.lineWidth = 2; poly(ctx, [1400, 490, 1400, 588, 1470, 588]); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      // UV
      body(1670, 378, 260, 84, 42);
      const pulse = 0.5 + 0.5 * Math.sin(time * 3);
      ctx.strokeStyle = acc(0.5); ctx.lineWidth = 1.5;
      for (let i = 0; i < 10; i++) { const xx = 1710 + i * 20, len = 7 + 5 * Math.sin(time * 4 + i * 1.3); poly(ctx, [xx, 404, xx, 404 - len]); ctx.stroke(); poly(ctx, [xx, 436, xx, 436 + len]); ctx.stroke(); }
      ctx.shadowColor = acc(0.9); ctx.shadowBlur = (16 + 12 * pulse) * kpx * sc; rr(ctx, 1700, 411, 200, 18, 9); ctx.fillStyle = acc(0.55 + 0.25 * pulse); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
      outline(1670, 378, 260, 84, 42);
      // clean tank
      body(2090, 220, 320, 400, 28);
      for (let w = 0; w < 2; w++) { ctx.fillStyle = acc(w ? 0.16 : 0.1); ctx.beginPath(); ctx.moveTo(2090, 620); for (let xx = 2090; xx <= 2410; xx += 10) ctx.lineTo(xx, 306 + w * 8 + Math.sin(xx * 0.03 + time * (1.4 + w * 0.5) + w * 2) * 5); ctx.lineTo(2410, 620); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = acc(0.55); ctx.lineWidth = 1.4;
      for (let i = 0; i < bubbles.length; i++) { const b = bubbles[i]; const yy = 620 - ((b.o * 300 + time * 38 * b.sp) % 300); ell(ctx, 2110 + b.x * 280 + Math.sin(time * 1.5 + i) * 4, yy, b.r, b.r); ctx.stroke(); }
      outline(2090, 220, 320, 400, 28);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2; poly(ctx, [2410, 540, 2462, 540, 2462, 566]); ctx.stroke();
      const dp = (time * 0.55) % 1; ctx.fillStyle = acc(0.8 * (1 - dp)); const dy = 574 + dp * dp * 60; ctx.beginPath(); ctx.moveTo(2462, dy - 9); ctx.quadraticCurveTo(2470, dy + 3, 2462, dy + 5); ctx.quadraticCurveTo(2454, dy + 3, 2462, dy - 9); ctx.fill();
      ctx.strokeStyle = acc(0.85); ctx.lineWidth = 2; ell(ctx, 2250, 186, 15, 15); ctx.stroke(); poly(ctx, [2243, 186, 2248, 192, 2258, 180]); ctx.stroke();
      // numerals
      ctx.fillStyle = ink(0.55); ctx.font = '600 26px Manrope, Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('01', 600, 206); ctx.fillText('02', 1000, 206); ctx.fillText('03', 1400, 330); ctx.fillText('04', 1800, 358);
      // particles
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]; const x = -100 + ((p.off + time * 85 * p.sp) % 2190);
        if (x < x0 || x > x1) continue;
        const spread = 15 + win(x, 520, 680) * 120 + win(x, 920, 1080) * 120 + win(x, 1250, 1550) * 42 + win(x, 1670, 1930) * 14;
        let y = 420 + p.lane * spread + Math.sin(time * 1.6 + p.ph) * 3; let a = sm(-100, -40, x);
        if (p.k === 0) { a *= 1 - sm(560, 640, x); y += sm(540, 640, x) * 70; ctx.fillStyle = ink(0.6 * a); ell(ctx, x, y, 3.5 + p.r * 2.5, 3.5 + p.r * 2.5); ctx.fill(); }
        else if (p.k === 1) { a *= 1 - sm(960, 1040, x); if (a < 0.02) continue; ctx.strokeStyle = ink(0.6 * a); ctx.lineWidth = 1.4; ell(ctx, x, y, 3, 3); ctx.stroke(); }
        else if (p.k === 2) { a *= 1 - sm(1330, 1450, x); ctx.fillStyle = ink(0.6 * a); ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
        else if (p.k === 3) {
          const f = sm(1740, 1860, x); a *= 1 - f;
          if (f > 0.02 && f < 0.98) { ctx.strokeStyle = acc(0.6 * (1 - f)); ctx.lineWidth = 1.4; ell(ctx, x, y, 4 + 10 * f, 4 + 10 * f); ctx.stroke(); }
          if (a < 0.02) continue; const rot = time * 1.2 + p.ph, c = Math.cos(rot) * 4.5, s = Math.sin(rot) * 4.5;
          ctx.strokeStyle = ink(0.62 * a); ctx.lineWidth = 1.5; poly(ctx, [x - c, y - s, x + c, y + s]); ctx.stroke(); poly(ctx, [x + s, y - c, x - s, y + c]); ctx.stroke();
        } else { a *= (0.25 + 0.6 * c01(x / 2090)) * (1 - sm(2050, 2090, x)); ctx.fillStyle = acc(a); ell(ctx, x, y, 2 + p.r * 2, 2 + p.r * 2); ctx.fill(); }
      }
      ctx.restore();
    }

    const KEYS = [[9.3, 330], [12.2, 600], [14.8, 1000], [17.4, 1400], [20.0, 1800], [22.8, 2250], [27.1, 2250]];
    function camAt(t) {
      for (let i = 0; i < KEYS.length - 1; i++) { if (t <= KEYS[i + 1][0]) { const k = c01((t - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])); return lerp(KEYS[i][1], KEYS[i + 1][1], 0.65 * eio(k) + 0.35 * k); } }
      return 2250;
    }
    return {
      loop: LOOP,
      jumps: [0, 12.2, 14.8, 17.4, 20.0, 23.0],
      stageAt: (t) => (t < 9.6 ? 0 : t < 13.5 ? 1 : t < 16.1 ? 2 : t < 18.7 ? 3 : t < 21.4 ? 4 : t < 25.6 ? 5 : 0),
      draw: (ctx, cw, ch, t, time, px, py) => {
        const k = Math.max(cw / 1000, ch / 800); kpx = k;
        ctx.setTransform(k, 0, 0, k, (cw - 1000 * k) / 2, (ch - 800 * k) / 2);
        ctx.globalAlpha = 1;
        if (t < 10.4) drawCity(ctx, t / 10, time, px, py, true);
        if (t >= 9.3) {
          const e = 1 - Math.pow(1 - c01((t - 9.3) / 1.8), 3);
          drawPlant(ctx, time, px, py, camAt(t), lerp(1.8, 1.35, e) * (1 + 0.14 * sm(24.5, 27, t)), sm(9.3, 10.3, t));
        }
        if (t >= 23.4) {
          const cy = lerp(520, 400, eio(c01((t - 23.4) / 1.1)));
          const v = c01((t - 24.5) / 2.5);
          const r = t < 24.5 ? 9 * sm(23.4, 23.8, t) : 9 * Math.exp(Math.log(115) * Math.pow(v, 1.5));
          if (r > 0.5) {
            ctx.beginPath(); ctx.arc(500, cy, r, 0, 6.2832);
            if (r > 12) { ctx.save(); ctx.clip(); drawCity(ctx, (t - LOOP) / 10, time, px, py, false); ctx.restore(); }
            else { ctx.fillStyle = TH.vessel; ctx.fill(); }
            ctx.beginPath(); ctx.arc(500, cy, r, 0, 6.2832); ctx.strokeStyle = acc(0.9 - 0.5 * v); ctx.lineWidth = 2 + 5 * v; ctx.stroke();
            if (v < 0.9) { ctx.beginPath(); ctx.arc(500, cy, r * 0.84, 3.6, 4.5); ctx.strokeStyle = 'rgba(255,255,255,' + 0.7 * (1 - v) + ')'; ctx.lineWidth = 2 + 3 * v; ctx.stroke(); }
          }
        }
      }
    };

  }
  root.BloomoonHero = { create: create, themes: themes };
})(window);
