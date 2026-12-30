/* Motion for samples E, F and G. It only adds and removes class names and one timing value.
   Nothing is hidden unless this file is running: if it fails to load, every part of the page is simply there.
   No scroll listeners are used. The browser tells us when something comes into view. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  if (!root.classList.contains('motion') || !('IntersectionObserver' in window)) { return; }
  function $all(sel, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(sel)); }

  /* Parts that arrive one at a time, and lists whose items arrive in turn. Fixed lists: nothing from the page text decides them. */
  var SINGLE = ['main section:not(.hero) h2', '.kicker', '.lead', '.topics-h', '.rebate-chart', '.panel', '.why-pics', '.apts-pics',
    '.get', '.day-controls', '.day-out', '.reviews', '.qf', '.quote-pitch', '.quote-side', '.also', '.apt-line', '.blds-wrap',
    '.blds-total', '.makers', '.makers-row', '.legend', '.cta-btns', '.rebate-cta', '.zig-pic', '.zig-text', '.work-btns',
    '.lift-card', '.small', '.todo', '.tbl', '.duo-pic', '.duo-text', '.contact-card', '.blk-note', '.sol-pic', '.sol-text', '.day-grid',
    '.quote-aside', '.prose p', '.why-more', '.links-h'].join(',');
  var GROUPS = ['.svc', '.svc-slim', '.trust-grid', '.why-list', '.band-grid', '.steps-row', '.faq-list', '.tiles', '.paths',
    '.yrs', '.bento', '.line', '.get-list', '.faq-cols', '.stats-grid', '.trio', '.quad', '.idx', '.reel',
    '.rows', '.cols', '.stage-list', '.link-cards', '.pgal', '.pstats-grid', '.sol-more', '.prod-grid'].join(',');
  var STEP = 70, MAX_STEPS = 6, DURATION = 900;

  var viewH = window.innerHeight || root.clientHeight || 0;
  function below(el) { return el.getBoundingClientRect().top > viewH * 0.92; }
  function setDelay(el, ms) { el.style.setProperty('--d', ms + 'ms'); }

  var targets = [];
  function claim(el, delay) {
    /* What the reader can already see stays put. Only parts further down wait for their entrance. */
    if (el.classList.contains('rv') || !below(el)) { return; }
    el.classList.add('rv');
    if (delay) { setDelay(el, delay); }
    targets.push(el);
  }
  $all(GROUPS).forEach(function (group) {
    Array.prototype.slice.call(group.children).forEach(function (child, i) { claim(child, Math.min(i, MAX_STEPS) * STEP); });
  });
  /* A label, its heading and the line under it follow one another closely. */
  $all(SINGLE).forEach(function (el) {
    claim(el, el.tagName === 'H2' ? 80 : (el.classList.contains('lead') ? 160 : 0));
  });

  /* Bars and lines inside a chart follow one another. */
  $all('.bars').forEach(function (svg) {
    $all('rect', svg).forEach(function (r, i) { setDelay(r, 120 + Math.floor(i / 2) * 45); });
  });
  $all('.blds .b-bar rect').forEach(function (r, i) { setDelay(r, 100 + i * 70); });

  function settle(el) {
    /* Once the entrance is over the part goes back to its ordinary styles, so hover effects are not held up. */
    el.classList.remove('rv', 'in');
    el.style.removeProperty('--d');
  }
  function arrive(el, atOnce) {
    /* The part moves from wherever it is to its resting place. It never jumps, so a press that is already under way still lands on it. */
    if (el.classList.contains('in')) { return; }
    seen.unobserve(el);
    if (atOnce) { setDelay(el, 0); }
    el.classList.add('in');
    var slow = el.querySelector('svg.bars, svg.stairs, .blds') || el.classList.contains('zig-pic') || el.classList.contains('svc-card') || el.classList.contains('sol-pic') || el.classList.contains('duo-pic');
    var wait = DURATION + (parseInt(el.style.getPropertyValue('--d'), 10) || 0) + (slow ? 1600 : 0);
    window.setTimeout(function () { settle(el); }, wait);
  }
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) { if (entry.isIntersecting) { arrive(entry.target, false); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  targets.forEach(function (el) { seen.observe(el); });

  /* Keyboard users can reach a part before it has scrolled into view. It starts to arrive the moment it has focus, without waiting its turn. */
  doc.addEventListener('focusin', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('.rv') : null;
    while (el) { arrive(el, true); el = el.parentElement ? el.parentElement.closest('.rv') : null; }
  });

  /* Figures count up once, then show exactly the text they started with. */
  function countUp(el) {
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) { return; }
    var full = node.nodeValue;
    var m = /^(\d[\d,]*)(.*)$/.exec(full);
    if (!m) { return; }
    var digits = m[1].replace(/,/g, '');
    var target = Number(digits);
    /* A year is a name, not an amount, so it does not count up. */
    if (!isFinite(target) || target <= 0 || (digits.length === 4 && m[1].indexOf(',') === -1 && target >= 1900 && target <= 2100)) { return; }
    var commas = m[1].indexOf(',') !== -1, tail = m[2], start = null, length = 1300;
    function show(n) {
      var s = String(Math.round(n));
      if (commas) { s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
      node.nodeValue = s + tail;
    }
    function frame(now) {
      if (start === null) { start = now; }
      var t = Math.min(1, (now - start) / length);
      if (t < 1) { show(target * (1 - Math.pow(1 - t, 3))); window.requestAnimationFrame(frame); }
      else { node.nodeValue = full; }
    }
    show(0);
    window.requestAnimationFrame(frame);
  }
  var counters = $all('.band dt, .stats dt, .pstats dt');
  if (counters.length && typeof window.requestAnimationFrame === 'function') {
    var counted = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { counted.unobserve(entry.target); countUp(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { counted.observe(el); });
  }

  /* The header tightens once the page has moved, and looping motion rests while it is off screen. */
  var head = doc.querySelector('.head'), ribbon = doc.querySelector('.ribbon');
  if (head && ribbon) {
    new IntersectionObserver(function (entries) {
      head.classList.toggle('scrolled', !entries[0].isIntersecting);
    }, { threshold: 0 }).observe(ribbon);
  }
  var scene = doc.querySelector('.scene-box, .hero-art');
  if (scene) {
    new IntersectionObserver(function (entries) {
      scene.classList.toggle('live', entries[0].isIntersecting);
    }, { threshold: 0.05 }).observe(scene);
  }
  root.setAttribute('data-motion', 'on');
}());
