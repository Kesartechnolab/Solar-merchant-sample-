/* A day on your roof: one home, 24 hours. A plain model with every assumption stated.
   Shared by the page (window.DayModel) and by the build and test scripts (module.exports). */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  else { root.DayModel = api; }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Average daily output per kW of panels, kWh. Sample figures, to confirm before launch. */
  var YIELD = Object.freeze({ melbourne: 3.6, sydney: 3.9 });
  var SIZES = Object.freeze([6.6, 10, 13.2]);          /* kW of panels */
  var USES = Object.freeze([12, 20, 30]);              /* kWh used in a day */
  var BATTERIES = Object.freeze([0, 10, 13.5]);        /* usable kWh */
  var SKIES = Object.freeze({ average: 1, dull: 0.4 }); /* a dull day is taken as 40% of the average */
  var STORE_EFFICIENCY = 0.9;                          /* share of stored power that comes back out */
  var SUNRISE = 6, DAYLIGHT = 12;                      /* panels work 6 am to 6 pm */

  /* Share of a day's household use in each hour, midnight first. Illustrative, sums to 1 after scaling. */
  var USE_SHAPE = [22, 22, 22, 22, 22, 22, 35, 50, 45, 35, 30, 30, 32, 30, 30, 35, 45, 65, 85, 85, 70, 55, 40, 30];

  function normalise(list) {
    var total = 0, i;
    for (i = 0; i < list.length; i += 1) { total += list[i]; }
    return list.map(function (v) { return v / total; });
  }

  function sunShape() {
    var out = [], h, x;
    for (h = 0; h < 24; h += 1) {
      x = (h + 0.5 - SUNRISE) / DAYLIGHT;
      out.push(x > 0 && x < 1 ? Math.pow(Math.sin(Math.PI * x), 1.5) : 0);
    }
    return normalise(out);
  }

  var SUN = Object.freeze(sunShape());
  var USE = Object.freeze(normalise(USE_SHAPE));

  function pick(value, allowed, fallback) {
    var n = Number(value);
    return allowed.indexOf(n) === -1 ? fallback : n;
  }

  /* Accepts only the listed choices; anything else falls back to the default. */
  function clean(input) {
    var o = input || {};
    var city = Object.prototype.hasOwnProperty.call(YIELD, o.city) ? o.city : 'melbourne';
    return {
      city: city,
      sky: Object.prototype.hasOwnProperty.call(SKIES, o.sky) ? o.sky : 'average',
      size: pick(o.size, SIZES, 6.6),
      use: pick(o.use, USES, 20),
      battery: pick(o.battery, BATTERIES, 10)
    };
  }

  function round1(n) { return Math.round(n * 10) / 10; }

  function simulate(input) {
    var o = clean(input);
    var made = SUN.map(function (s) { return s * o.size * YIELD[o.city] * SKIES[o.sky]; });
    var used = USE.map(function (s) { return s * o.use; });
    var stored = 0, day, h, hours = [];
    /* Run three days so the night starts with what the day before left in the battery. */
    for (day = 0; day < 3; day += 1) {
      hours = [];
      for (h = 0; h < 24; h += 1) {
        var direct = Math.min(made[h], used[h]);
        var surplus = made[h] - direct;
        var short = used[h] - direct;
        var room = o.battery > 0 ? (o.battery - stored) / STORE_EFFICIENCY : 0;
        var charge = Math.min(surplus, Math.max(0, room));
        stored += charge * STORE_EFFICIENCY;
        var fromBattery = Math.min(short, stored);
        stored -= fromBattery;
        hours.push({
          hour: h, made: made[h], used: used[h], direct: direct,
          charge: charge, fromBattery: fromBattery,
          fromGrid: short - fromBattery, toGrid: surplus - charge,
          stored: stored
        });
      }
    }
    var t = { made: 0, used: 0, direct: 0, charge: 0, fromBattery: 0, fromGrid: 0, toGrid: 0 };
    hours.forEach(function (r) {
      t.made += r.made; t.used += r.used; t.direct += r.direct; t.charge += r.charge;
      t.fromBattery += r.fromBattery; t.fromGrid += r.fromGrid; t.toGrid += r.toGrid;
    });
    var ownShare = t.used > 0 ? (t.direct + t.fromBattery) / t.used : 0;
    return {
      input: o,
      hours: hours,
      totals: {
        made: round1(t.made), used: round1(t.used), direct: round1(t.direct),
        fromBattery: round1(t.fromBattery), fromGrid: round1(t.fromGrid), toGrid: round1(t.toGrid),
        lostInStorage: round1(t.charge - t.fromBattery),
        ownShare: Math.round(ownShare * 100)
      },
      raw: t
    };
  }

  function hourLabel(h) {
    if (h === 0) { return '12 am'; }
    if (h === 12) { return '12 pm'; }
    return h < 12 ? h + ' am' : (h - 12) + ' pm';
  }

  /* One sentence on what the day looked like, built only from the numbers. */
  function reading(result) {
    var t = result.totals, o = result.input;
    var parts = [];
    if (o.sky === 'dull') { parts.push('On a dull day:'); }
    parts.push('The panels make ' + t.made + ' kWh and the home uses ' + t.used + ' kWh.');
    if (o.battery > 0) {
      parts.push(t.direct + ' kWh is used as it is made, ' + t.fromBattery + ' kWh comes back from the battery after dark, and ' + t.fromGrid + ' kWh is bought from the grid.');
    } else {
      parts.push(t.direct + ' kWh is used as it is made and ' + t.fromGrid + ' kWh is bought from the grid.');
    }
    parts.push(t.toGrid + ' kWh is sent to the grid.');
    return parts.join(' ');
  }

  function niceTop(v) {
    var steps = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20], i;
    for (i = 0; i < steps.length; i += 1) { if (v <= steps[i]) { return steps[i]; } }
    return Math.ceil(v / 10) * 10;
  }

  function f(n) { return (Math.round(n * 100) / 100).toString(); }

  /* The chart as SVG text. Built from numbers only: no outside text is ever placed in it.
     compact is the phone drawing: same data, a squarer frame and thinner bars. */
  function chartSvg(result, compact) {
    var g = compact
      ? { W: 360, H: 300, L: 36, R: 356, T: 12, B: 244, bw: 9, labels: [0, 6, 12, 18] }
      : { W: 720, H: 300, L: 46, R: 714, T: 14, B: 246, bw: 20, labels: [0, 3, 6, 9, 12, 15, 18, 21] };
    var L = g.L, R = g.R, T = g.T, B = g.B, bw = g.bw;
    var col = (R - L) / 24, pad = (col - bw) / 2;
    var peak = 0;
    result.hours.forEach(function (r) { peak = Math.max(peak, r.made, r.used); });
    var top = niceTop(peak);
    function y(v) { return B - (v / top) * (B - T); }
    var out = [];
    out.push('<svg' + (compact ? ' class="compact"' : '') + ' viewBox="0 0 ' + g.W + ' ' + g.H + '" role="img" aria-labelledby="day-title day-desc" focusable="false">');
    out.push('<title id="day-title">How one home is powered across 24 hours</title>');
    out.push('<desc id="day-desc">' + reading(result) + '</desc>');
    [0, top / 2, top].forEach(function (v) {
      out.push('<line class="grid" x1="' + L + '" x2="' + R + '" y1="' + f(y(v)) + '" y2="' + f(y(v)) + '"/>');
      out.push('<text x="' + (L - 6) + '" y="' + f(y(v) + 4) + '" text-anchor="end">' + f(v) + '</text>');
    });
    result.hours.forEach(function (r, i) {
      var x = L + i * col + pad, base = B, h;
      h = (r.direct / top) * (B - T);
      if (h > 0.05) { out.push('<rect class="c-direct" x="' + f(x) + '" y="' + f(base - h) + '" width="' + bw + '" height="' + f(h) + '"/>'); base -= h; }
      h = (r.fromBattery / top) * (B - T);
      if (h > 0.05) { out.push('<rect class="c-batt" x="' + f(x) + '" y="' + f(base - h) + '" width="' + bw + '" height="' + f(h) + '"/>'); base -= h; }
      h = (r.fromGrid / top) * (B - T);
      if (h > 1.2) { out.push('<rect class="c-grid" x="' + f(x + 0.5) + '" y="' + f(base - h + 0.5) + '" width="' + (bw - 1) + '" height="' + f(h - 1) + '"/>'); }
      else if (h > 0.05) { out.push('<line class="c-grid" x1="' + f(x) + '" x2="' + f(x + bw) + '" y1="' + f(base - h) + '" y2="' + f(base - h) + '"/>'); }
    });
    var d = 'M' + L + ' ' + f(y(result.hours[0].made));
    result.hours.forEach(function (r, i) {
      d += ' H' + f(L + i * col) + ' V' + f(y(r.made)) + ' H' + f(L + (i + 1) * col);
    });
    out.push('<path class="l-made" d="' + d + '"/>');
    out.push('<line class="axis" x1="' + L + '" x2="' + R + '" y1="' + B + '" y2="' + B + '"/>');
    g.labels.forEach(function (h) {
      out.push('<text x="' + f(L + h * col + col / 2) + '" y="' + (B + 20) + '" text-anchor="middle">' + hourLabel(h) + '</text>');
    });
    out.push('<text x="' + L + '" y="' + (g.H - 8) + '">kWh in each hour</text>');
    out.push('</svg>');
    return out.join('');
  }

  return Object.freeze({
    SKIES: SKIES, chartSvg: chartSvg,
    YIELD: YIELD, SIZES: SIZES, USES: USES, BATTERIES: BATTERIES,
    STORE_EFFICIENCY: STORE_EFFICIENCY, SUN: SUN, USE: USE,
    clean: clean, simulate: simulate, hourLabel: hourLabel, reading: reading
  });
}));
