/* Solar Merchants "Under the Sun" sample. No libraries, no network calls, nothing stored. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var money = function (n) { return '$' + Math.round(n).toLocaleString('en-AU'); };
  var fill = function (r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); };

  /* ---------- Menu ---------- */
  var menuBtn = document.querySelector('.menu-btn'), nav = $('nav');
  function menu(open) { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); }
  menuBtn.addEventListener('click', function () { menu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); menuBtn.focus(); }
  });

  /* ---------- One house, one day (sample model: 6.65 kW of panels, 13.5 kWh battery, sunny day) ---------- */
  var START = 5.5, END = 22, STEP = 0.25, CAP = 13.5;
  function solarAt(h) { return (h <= 5.75 || h >= 19) ? 0 : 5.1 * Math.pow(Math.sin(Math.PI * (h - 5.75) / 13.25), 1.25); }
  var LOAD = [[0, .4], [5.5, .5], [7, 1.9], [8.5, 1.3], [10, .7], [14, .7], [16.5, 1.2], [18.5, 2.6], [20.5, 2.1], [22, 1.1], [24, .5]];
  function loadAt(h) {
    for (var i = 1; i < LOAD.length; i++) {
      if (h <= LOAD[i][0]) { var a = LOAD[i - 1], b = LOAD[i]; return a[1] + (b[1] - a[1]) * (h - a[0]) / (b[0] - a[0]); }
    }
    return .5;
  }
  var day = [];
  (function () {
    var store = 3;
    for (var h = START; h <= END + 1e-9; h += STEP) {
      var s = solarAt(h), l = loadAt(h), net = s - l, flow = 0;
      if (net > 0) flow = Math.min(net, 5, (CAP - store) / STEP); else flow = -Math.min(-net, 5, store / STEP);
      day.push({ h: h, solar: s, load: l, flow: flow, grid: net - flow, pct: Math.round(store / CAP * 100) });
      store = Math.max(0, Math.min(CAP, store + flow * STEP));
    }
  })();

  var SKY = { dawn: [129, 165, 207], noon: [70, 144, 231], dusk: [88, 92, 131], night: [1, 17, 43] };
  var KEYS = [[5.5, 'dawn'], [6.5, 'dawn'], [8.75, 'noon'], [16.25, 'noon'], [18.25, 'dusk'], [19, 'dusk'], [20.25, 'night'], [22, 'night']];
  var scene = $('scene'), arc = $('arc'), hour = $('hour'), pics = {};
  all('.photos img').forEach(function (im) { pics[im.dataset.k] = im; });
  var presets = all('.presets button');

  (function () {
    var d = 'M0 100';
    for (var i = 2; i <= 100; i += 2) d += 'L' + i + ' ' + (100 - 100 * Math.sin(Math.PI * i / 100)).toFixed(2);
    $('arc-path').setAttribute('d', d);
  })();

  function clock(h) {
    var m = Math.round((h % 1) * 60), H = Math.floor(h);
    return ((H + 11) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m + (H < 12 ? ' am' : ' pm');
  }
  function kw(n) { return Math.max(0, n).toFixed(1) + ' kW'; }
  function sentence(d) {
    var buying = d.grid < -.05, selling = d.grid > .05;
    if (d.solar < .05) {
      if (d.flow < -.05) return buying ? 'The battery is running the house, with a little help from the grid.' : (d.h < 12 ? 'Before sunrise, the house is still running on yesterday’s sun.' : 'The sun is down. The house is running on power the roof made today.');
      return 'The battery is resting until the sun comes up.';
    }
    if (d.flow > .05) return selling ? 'The panels are running the house, filling the battery and sending the rest to the grid.' : 'The panels are running the house and filling the battery.';
    if (d.flow < -.05) return 'The panels and the battery are sharing the load.';
    return d.pct > 97 ? 'The panels are running the house, and the battery is full for tonight.' : 'The panels are running the house.';
  }

  function paint(h) {
    h = Math.max(START, Math.min(END, h));
    var i = 1; while (i < KEYS.length - 1 && h > KEYS[i][0]) i++;
    var a = KEYS[i - 1], b = KEYS[i], t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
    Object.keys(pics).forEach(function (k) {
      pics[k].style.opacity = k === a[1] ? 1 : (k === b[1] ? t : 0);
      pics[k].style.zIndex = k === b[1] && a[1] !== b[1] ? 1 : 0;
    });
    var A = SKY[a[1]], B = SKY[b[1]];
    scene.style.setProperty('--sky-now', 'rgb(' + A.map(function (v, n) { return Math.round(v + (B[n] - v) * t); }).join(',') + ')');
    var dark = h >= 17.5;
    scene.style.setProperty('--say', dark ? '#fff' : '#06251b');
    scene.classList.toggle('is-dark', dark);
    scene.classList.toggle('is-night', h >= 19.25);
    var u = (h - START) / (END - START);
    arc.style.setProperty('--u', u.toFixed(4));
    arc.style.setProperty('--v', Math.sin(Math.PI * u).toFixed(4));

    var d = day[Math.round((h - START) / STEP)];
    $('clock').textContent = clock(d.h);
    $('status').textContent = sentence(d);
    $('f-solar').textContent = kw(d.solar);
    $('f-home').textContent = kw(d.load);
    $('f-batt').textContent = d.pct + '%';
    $('f-grid-l').textContent = d.grid < -.05 ? 'From the grid' : 'To the grid';
    $('f-grid').textContent = kw(Math.abs(d.grid) < .05 ? 0 : Math.abs(d.grid));
    hour.setAttribute('aria-valuetext', clock(d.h) + '. ' + sentence(d));
    presets.forEach(function (p) { p.setAttribute('aria-pressed', String(Math.abs(p.dataset.h - h) < .01)); });
  }

  var raf = 0;
  function glide(from, to, ms) {
    cancelAnimationFrame(raf);
    if (calm) { hour.value = to; paint(to); return; }
    var t0 = null;
    (function tick(now) {
      if (t0 === null && now) t0 = now;
      var p = now ? Math.min(1, (now - t0) / ms) : 0, e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      paint(from + (to - from) * e);
      if (p < 1) raf = requestAnimationFrame(tick); else hour.value = to;
    })(0);
  }
  hour.addEventListener('input', function () { cancelAnimationFrame(raf); scene.classList.add('touched'); paint(+hour.value); });
  presets.forEach(function (p) {
    p.addEventListener('click', function () { scene.classList.add('touched'); glide(+hour.value, +p.dataset.h, 1100); hour.value = p.dataset.h; });
  });
  var intro = !calm && window.scrollY < 80 && !location.hash;
  paint(intro ? 5.75 : 13);
  if (intro) {
    var ready = function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); };
    var began = false;
    var begin = function () { if (!began && !scene.classList.contains('touched')) { began = true; glide(5.75, 13, 2800); } };
    Promise.all([ready(pics.dawn), ready(pics.noon)]).then(function () { setTimeout(begin, 350); });
    setTimeout(begin, 6000); // slow connection: move on anyway
  }

  /* ---------- Size planner (package list from the current site, savings are samples) ---------- */
  var KITS = [
    { kw: 6.65, n: 18, cols: 9, w: '46%', kit: 'Trina 370 W panels with a Fronius Primo 5 kW inverter', upto: 15 },
    { kw: 10.36, n: 28, cols: 14, w: '66%', kit: 'Trina 370 W panels with a Fronius Primo 8.2 kW inverter', upto: 26 },
    { kw: 13.32, n: 36, cols: 12, w: '54%', kit: 'Trina 370 W panels with a Fronius Primo 10 kW inverter', upto: 40 },
    { kw: 19.98, n: 54, cols: 18, w: '74%', kit: 'Trina 370 W panels with a Fronius Symo 15 kW inverter', upto: Infinity }
  ];
  var YIELD = { syd: 3.9, mel: 3.6 };
  var planner = $('planner'), bill = $('bill'), array = $('array'), touchedPlan = false, plan = null;
  function round50(n) { return Math.round(n / 50) * 50; }
  function estimate(quarter, city, battery) {
    var use = Math.max(3, (quarter / 91.25 - 1.10) / .35);
    var k = KITS.filter(function (x) { return use < x.upto; })[0];
    var make = k.kw * YIELD[city];
    var direct = Math.min(make * .35, use * .5);
    var self = battery ? Math.min(direct + 12, make * .9, use * .92) : direct;
    var save = Math.min(365 * (self * .35 + (make - self) * .05), quarter * 4 * (battery ? .8 : .5)); // stay well under the yearly bill
    return { kit: k, use: use, make: make, low: round50(save * .75), high: round50(save) };
  }
  function drawPanels(k) {
    var have = array.children.length;
    array.style.setProperty('--cols', k.cols); array.style.setProperty('--w', k.w);
    while (array.children.length > k.n) array.removeChild(array.lastChild);
    for (var i = have; i < k.n; i++) {
      var p = document.createElement('i');
      if (touchedPlan) { p.className = 'new'; p.style.animationDelay = (i - have) * 18 + 'ms'; }
      array.appendChild(p);
    }
  }
  function updatePlan() {
    var f = planner.elements, battery = f.bat.value === '1';
    fill(bill);
    $('bill-out').textContent = money(+bill.value);
    var e = estimate(+bill.value, f.city.value, battery);
    drawPanels(e.kit);
    $('r-kw').textContent = e.kit.kw + ' kW';
    $('r-n').textContent = e.kit.n + ' panels';
    $('r-kit').textContent = e.kit.kit + (battery ? ', plus a 13.5 kWh battery.' : '.');
    $('r-make').textContent = Math.round(e.make) + ' kWh a day';
    $('r-save').textContent = money(e.low) + ' to ' + money(e.high) + ' a year';
    plan = e.kit.kw + ' kW with ' + e.kit.n + ' panels' + (battery ? ' and a battery' : '') + ', for a bill of about ' + money(+bill.value) + ' a quarter';
  }
  planner.addEventListener('input', function () { touchedPlan = true; updatePlan(); });
  planner.addEventListener('submit', function (e) { e.preventDefault(); });

  /* ---------- Battery rebate steps (DCCEEW, page updated 15 Dec 2026) ---------- */
  var T1 = [[14, 1], [28, .6], [50, .15]], T2 = [[14, 1], [28, .3], [50, .15]], T3 = [[14, 1], [25, .3]];
  var PERIODS = [
    ['2026-07-01', '2026-12-31', 'By 31 December 2026', 6.8, T1],
    ['2027-01-01', '2027-02-28', 'January to February 2027', 5.7, T1],
    ['2027-03-01', '2027-03-31', 'March 2027', 5.7, T2],
    ['2027-04-01', '2027-06-30', 'April to June 2027', 5, T3],
    ['2027-07-01', '2027-09-30', 'July to September 2027', 4.4, T3],
    ['2027-10-01', '2027-12-31', 'October to December 2027', 3.9, T3],
    ['2028-01-01', '2028-03-31', 'January to March 2028', 3.4, T3],
    ['2028-04-01', '2028-06-30', 'April to June 2028', 2.9, T3],
    ['2028-07-01', '2028-09-30', 'July to September 2028', 2.4, T3],
    ['2028-10-01', '2028-12-31', 'October to December 2028', 2, T3],
    ['2029-01-01', '2029-03-31', 'January to March 2029', 1.7, T3],
    ['2029-04-01', '2029-06-30', 'April to June 2029', 1.5, T3],
    ['2029-07-01', '2029-09-30', 'July to September 2029', 1.3, T3],
    ['2029-10-01', '2029-12-31', 'October to December 2029', 1, T3]
  ];
  var STC = 38;
  function rebate(kwh, p) {
    var from = 0, eq = 0;
    p[4].forEach(function (t) { if (kwh > from) eq += (Math.min(kwh, t[0]) - from) * t[1]; from = t[0]; });
    return Math.floor(eq * p[3] + 1e-9) * STC;
  }
  // Today's date in Sydney, so the current step is right wherever the page is opened.
  function today() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  var live = PERIODS.filter(function (p) { return p[1] >= today(); });
  var kwh = $('kwh'), chart = $('chart'), tip = $('chart-tip'), body = document.querySelector('#chart-table tbody'), cols = [];
  function el(tag, text, cls) { var n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
  live.forEach(function (p, i) {
    var c = el('div', '', 'col' + (i ? '' : ' on')), b = el('b'), bar = el('i');
    if (i > 3 && i < live.length - 1) b.hidden = true;
    if (i === 1 || i === 2) b.className = 'm-hide';
    c.appendChild(b); c.appendChild(bar); chart.appendChild(c);
    var tr = el('tr'), th = el('th', p[2]), td = el('td'); th.scope = 'row'; tr.appendChild(th); tr.appendChild(td); body.appendChild(tr);
    var show = function () { tip.textContent = p[2] + ': about ' + money(rebate(+kwh.value, p)); };
    c.addEventListener('pointerenter', show); c.addEventListener('click', show);
    cols.push({ p: p, label: b, bar: bar, cell: td });
  });
  (function () {
    var years = el('div', '', 'years'), count = {};
    live.forEach(function (p) { var y = p[0].slice(0, 4); count[y] = (count[y] || 0) + 1; });
    Object.keys(count).forEach(function (y) {
      var s = el('span', count[y] === 1 ? 'Now' : y); s.style.setProperty('--n', count[y]); years.appendChild(s);
    });
    years.setAttribute('aria-hidden', 'true');
    chart.insertAdjacentElement('afterend', years);
  })();
  function updateRebate() {
    var size = +kwh.value; fill(kwh);
    $('kwh-out').textContent = size + ' kWh';
    var top = Math.max(4200, cols.length ? rebate(size, cols[0].p) : 0);
    cols.forEach(function (c) {
      var v = rebate(size, c.p);
      c.label.textContent = money(v); c.cell.textContent = money(v);
      c.bar.style.height = Math.max(1, v / top * 84) + '%';
    });
    var sum = $('bat-sum'); sum.textContent = '';
    if (!cols.length) { sum.textContent = 'The federal battery program has ended.'; chart.hidden = true; return; }
    var now = rebate(size, cols[0].p), drop = cols.filter(function (c) { return rebate(size, c.p) < now; })[0];
    sum.appendChild(document.createTextNode('Installed now, about ')); sum.appendChild(el('b', money(now)));
    if (drop) {
      var d = new Date(drop.p[0] + 'T00:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      sum.appendChild(document.createTextNode('. From ' + d + ', about ')); sum.appendChild(el('b', money(rebate(size, drop.p))));
    }
    sum.appendChild(document.createTextNode('.'));
    tip.textContent = 'Point to a column, or tap it, to see its dates.';
  }
  kwh.addEventListener('input', updateRebate);

  /* ---------- Quote form: checks the answers, sends nothing ---------- */
  var form = $('qform'), step = 1, back = $('q-back'), next = $('q-next');
  var CHECK = {
    post: function (v) { return /^(0[289]|[1-9]\d)\d{2}$/.test(v); },
    name: function (v) { return v.length >= 2 && !/[<>{}]/.test(v); },
    phone: function (v) { var n = v.replace(/[\s()\-.]/g, '').replace(/^\+?61/, '0'); return /^0[2-478]\d{8}$/.test(n) || /^1[38]00\d{6}$/.test(n) || /^13\d{4}$/.test(n); },
    email: function (v) { return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>.]{2,}$/.test(v); }
  };
  function mark(id, ok) {
    $('e-' + id).hidden = ok;
    var f = $(id); if (f) f.setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  function valid(s) {
    var bad = null, want = s === 2 ? ['post'] : s === 3 ? ['name', 'phone', 'email'] : [];
    if (s === 1) { if (!mark('roof', !!form.elements.roof.value)) bad = form.querySelector('input[name=roof]'); }
    want.forEach(function (id) { if (!mark(id, CHECK[id]($(id).value.trim())) && !bad) bad = $(id); });
    if (s === 3 && !mark('ok', $('ok').checked) && !bad) bad = $('ok');
    if (bad) bad.focus();
    return !bad;
  }
  function show(s, focus) {
    step = s;
    all('.pane', form).forEach(function (p) { p.hidden = +p.dataset.pane !== s; });
    var done = s === 4;
    $('q-step').textContent = done ? 'Finished' : 'Step ' + s + ' of 3';
    $('q-fill').style.width = Math.min(100, s * 33.34) + '%';
    back.hidden = s === 1 || done; next.hidden = done;
    next.textContent = s === 3 ? 'Send my enquiry' : 'Next';
    if (s === 2) { var n = $('plan-note'); n.hidden = !touchedPlan; n.textContent = touchedPlan ? 'We’ll start from the system you sized: ' + plan + '.' : ''; }
    if (focus) { var pane = form.querySelector('[data-pane="' + s + '"]'); (pane.querySelector('legend') || pane).focus({ preventScroll: true }); }
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (step > 3 || !valid(step)) return;
    if (step === 3) {
      var roof = { home: 'your home', apartment: 'your building', business: 'your business', offgrid: 'your off-grid property' }[form.elements.roof.value];
      $('done-text').textContent = 'Thanks, ' + $('name').value.trim().split(/\s+/)[0] + '. We have what we need to start a quote for ' + roof + ' in ' + $('post').value.trim() + '.';
      show(4, true); form.reset(); return;
    }
    show(step + 1, true);
  });
  back.addEventListener('click', function () { show(step - 1, true); });
  form.addEventListener('input', function (e) {
    var id = e.target.name; if (id === 'roof' || id === 'ok') { $('e-' + id).hidden = true; return; }
    if (CHECK[id] && e.target.getAttribute('aria-invalid') === 'true') mark(id, CHECK[id](e.target.value.trim()));
  });
  all('a[data-roof]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (step === 4) show(1); // start again after a finished form
      var r = form.querySelector('input[name=roof][value="' + a.dataset.roof + '"]'); if (r) { r.checked = true; $('e-roof').hidden = true; }
    });
  });
  $('r-cta').addEventListener('click', function () {
    touchedPlan = true; updatePlan(); if (step === 4) show(1);
    form.querySelector('input[name=roof][value=home]').checked = true;
    $('need').selectedIndex = planner.elements.bat.value === '1' ? 0 : 1;
    if (step === 2) show(2);
  });

  updatePlan(); updateRebate(); show(1);
})();
