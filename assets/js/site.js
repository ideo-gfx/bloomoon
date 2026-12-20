/* blooMoon water tec — page behaviour: mobile menu, hero animation, enquiry form. */
(function () {
  'use strict';

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var mobileNav = document.getElementById('mobile-nav');
  if (toggle && mobileNav) {
    var setMenu = function (open) {
      mobileNav.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', function () { setMenu(mobileNav.hidden); });
    mobileNav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mobileNav.hidden) { setMenu(false); toggle.focus(); } });
  }

  /* ---------- Hero animation ---------- */
  var STAGES = [
    { k: 'Arrival', t: 'Every plant starts at your site' },
    { k: 'Stage 01', t: 'Sediment filter: sand, silt and rust settle out' },
    { k: 'Stage 02', t: 'Activated carbon: chlorine, odour and colour removed' },
    { k: 'Stage 03', t: 'RO membrane: dissolved salts rejected' },
    { k: 'Stage 04', t: 'UV sterilisation: bacteria and viruses neutralised' },
    { k: 'Result', t: 'Clean, safe water at every tap' }
  ];

  function initHero(el) {
    var canvas = el.querySelector('canvas');
    if (!canvas || !canvas.getContext || !window.BloomoonHero) return;
    var theme = BloomoonHero.themes[el.getAttribute('data-look')] || BloomoonHero.themes.Blueprint;
    var eng = BloomoonHero.create(theme);
    var ctx = canvas.getContext('2d');
    var kicker = el.querySelector('[data-hero-kicker]');
    var title = el.querySelector('[data-hero-title]');
    var dots = Array.prototype.slice.call(el.querySelectorAll('[data-hero-dot]'));
    var playBtn = el.querySelector('[data-hero-play]');
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var s = { t: 0, time: 3, px: 0, py: 0, tx: 0, ty: 0, fade: 0, drag: false, dragX: 0, last: 0, stage: -1, playing: true, visible: true, reduced: !!(mq && mq.matches) };
    if (s.reduced) s.t = 3;

    function setStage(i) {
      if (i === s.stage) return;
      s.stage = i;
      if (kicker) kicker.textContent = STAGES[i].k;
      if (title) title.textContent = STAGES[i].t;
      dots.forEach(function (d, n) { if (n === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    function setPlaying(on) {
      s.playing = on;
      if (playBtn) { playBtn.setAttribute('aria-pressed', String(!on)); playBtn.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation'); }
    }
    function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, s.last ? (now - s.last) / 1000 : 0); s.last = now;
      if (!s.visible || document.hidden) return;
      if (s.playing && !s.reduced && !s.drag) { s.t = (s.t + dt) % eng.loop; s.time += dt; }
      var ease = Math.min(1, dt * 5), pk = s.reduced ? 0 : 1;
      s.px += (s.tx * pk - s.px) * ease; s.py += (s.ty * pk - s.py) * ease;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      eng.draw(ctx, w, h, s.t, s.time, s.px, s.py);
      if (s.fade > 0.01) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = s.fade; ctx.fillStyle = theme.interior; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; s.fade -= Math.max(dt, 0.016) * 3; }
      setStage(eng.stageAt(s.t));
    }

    canvas.addEventListener('pointerdown', function (e) { s.drag = true; s.dragX = e.clientX; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} });
    canvas.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect(); if (!r.width) return;
      s.tx = ((e.clientX - r.left) / r.width) * 2 - 1; s.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (s.drag) { var dx = e.clientX - s.dragX; s.dragX = e.clientX; s.t = (((s.t - (dx / r.width) * 9) % eng.loop) + eng.loop) % eng.loop; s.time += Math.abs(dx) * 0.004; }
    });
    var endDrag = function () { s.drag = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', function () { if (!s.drag) { s.tx = 0; s.ty = 0; } });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { s.t = eng.jumps[i]; s.fade = 1; setStage(i); }); });
    if (playBtn) playBtn.addEventListener('click', function () { setPlaying(!s.playing); });
    if (mq && mq.addEventListener) mq.addEventListener('change', function () { s.reduced = mq.matches; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) { s.visible = entries[0].isIntersecting; }).observe(el);
    setStage(0);
    requestAnimationFrame(frame);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-hero-anim]'), initHero);

  /* ---------- Enquiry form (front-end validation and states only) ---------- */
  var form = document.querySelector('[data-enquiry-form]');
  if (form) {
    var success = document.querySelector('[data-form-success]');
    var otherField = form.querySelector('[data-other-field]');
    var f = function (id) { return form.querySelector('#' + id); };
    var rules = {
      'name': function (v) { return v.trim() !== ''; },
      'phone': function (v) { return v.replace(/\D/g, '').length >= 10; },
      'email': function (v) { return v.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); },
      'location': function (v) { return v.trim() !== ''; },
      'project-type': function (v) { return v !== ''; },
      'project-other': function (v) { return f('project-type').value !== 'Other' || v.trim() !== ''; }
    };
    var tried = false;
    var check = function (id) {
      var input = f(id), ok = rules[id](input.value), err = f(id + '-error');
      var show = tried && !ok;
      err.hidden = !show;
      if (show) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id + '-error'); }
      else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
      return ok;
    };
    var checkAll = function () { return Object.keys(rules).map(check).every(Boolean); };
    f('project-type').addEventListener('change', function () { otherField.hidden = this.value !== 'Other'; });
    form.addEventListener('input', function () { if (tried) checkAll(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      tried = true;
      if (!checkAll()) { var bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return; }
      /* TODO: POST new FormData(form) to the enquiry endpoint here, then show the success state. */
      form.hidden = true; success.hidden = false; success.focus();
    });
    document.querySelector('[data-form-reset]').addEventListener('click', function () {
      form.reset(); tried = false; otherField.hidden = true; checkAll();
      success.hidden = true; form.hidden = false; f('name').focus();
    });
  }
})();
