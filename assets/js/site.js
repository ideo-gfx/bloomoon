/* blooMoon water tec — page behaviour: mobile menu, panel reveals, enquiry form. The scroll scene is in scene.js. */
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

  /* ---------- Panels rise in as their chapter arrives ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  reveals.forEach(function (el) {
    Array.prototype.forEach.call(el.querySelectorAll('li, figure'), function (item, i) { item.style.setProperty('--i', i % 8); });
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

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

  /* ---------- Pause control for the moving background (WCAG 2.2.2) ---------- */
  var motion = document.querySelector('[data-motion]');
  if (motion) {
    var still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var setPaused = function (on) {
      window.__bloomoonPaused = on;
      document.documentElement.classList.toggle('motion-paused', on);
      motion.classList.toggle('is-paused', on);
      var label = on ? 'Play animation' : 'Pause animation';
      motion.setAttribute('aria-label', label);
      motion.title = label;
    };
    motion.addEventListener('click', function () { setPaused(!window.__bloomoonPaused); });
    /* With reduced motion on, nothing moves by itself, so there is nothing to pause. */
    var sync = function () { motion.hidden = !!(still && still.matches); };
    if (still && still.addEventListener) still.addEventListener('change', sync);
    sync();
  }
})();
