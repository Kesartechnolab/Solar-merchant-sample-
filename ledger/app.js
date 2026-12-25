/* Solar Merchants, The Ledger. Design sample. Nothing here sends data anywhere. */
(function () {
  'use strict';
  var doc = document;
  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  /* 1. Margin notes arrive with their entry. */
  var entries = $all('.entry');
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (item) {
        if (item.isIntersecting) { item.target.classList.add('seen'); seen.unobserve(item.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    entries.forEach(function (el) { seen.observe(el); });
  } else {
    entries.forEach(function (el) { el.classList.add('seen'); });
  }

  /* 1b. Paper view and Night view. Follows the device until the reader picks one. Nothing is stored. */
  var themeBtn = $('#theme');
  if (themeBtn) {
    var root = doc.documentElement;
    var deviceDark = function () {
      return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    };
    var isDark = function () {
      var picked = root.getAttribute('data-theme');
      return picked ? picked === 'dark' : deviceDark();
    };
    var themeText = $('#theme-label');
    var label = function () { themeText.textContent = isDark() ? 'Paper view' : 'Night view'; };
    themeBtn.addEventListener('click', function () {
      root.setAttribute('data-theme', isDark() ? 'light' : 'dark');
      label();
    });
    label();
    themeBtn.hidden = false;
  }

  /* 2. One home, 24 hours. */
  var model = window.LedgerModel;
  var dayForm = $('#day-controls');
  if (model && dayForm) {
    var chart = $('#day-chart');
    var readingEl = $('#day-reading');
    var out = {
      made: $('#sum-made'), direct: $('#sum-direct'), fromBattery: $('#sum-battery'),
      fromGrid: $('#sum-grid'), toGrid: $('#sum-export'), ownShare: $('#sum-own')
    };
    var chosen = function (name) {
      var el = $('input[name="' + name + '"]:checked', dayForm);
      return el ? el.value : '';
    };
    var compact = false;
    var draw = function () {
      var result = model.simulate({
        city: chosen('city'), sky: chosen('sky'), size: chosen('size'),
        use: chosen('use'), battery: chosen('battery')
      });
      /* chartSvg is built from numbers only; choices are checked against a fixed list first. */
      compact = chart.clientWidth > 0 && chart.clientWidth < 520;
      chart.innerHTML = model.chartSvg(result, compact);
      Object.keys(out).forEach(function (key) {
        if (out[key]) { out[key].textContent = String(result.totals[key]); }
      });
      readingEl.textContent = model.reading(result);
    };
    dayForm.addEventListener('change', draw);
    dayForm.addEventListener('submit', function (e) { e.preventDefault(); });
    draw();
    if ('ResizeObserver' in window) {
      /* Redraw only when the chart crosses between the phone drawing and the wide one. */
      new ResizeObserver(function () {
        var now = chart.clientWidth > 0 && chart.clientWidth < 520;
        if (now !== compact) { draw(); }
      }).observe(chart);
    }
  }

  /* 3. The bar that follows on phones: shown after the first screen, hidden at the form. */
  var dock = $('#dock');
  var hero = $('#top');
  var quote = $('#quote');
  if (dock && hero && quote && 'IntersectionObserver' in window) {
    var pastHero = false, atQuote = false;
    var setDock = function () {
      var on = pastHero && !atQuote;
      dock.classList.toggle('on', on);
    };
    new IntersectionObserver(function (list) {
      pastHero = !list[0].isIntersecting; setDock();
    }, { threshold: 0 }).observe(hero);
    new IntersectionObserver(function (list) {
      atQuote = list[0].isIntersecting; setDock();
    }, { threshold: 0.05 }).observe(quote);
  }

  /* 4. The quote form. It checks what was typed and then shows it back. It sends nothing. */
  var form = $('#quote-form');
  if (!form) { return; }
  var done = $('#quote-done');
  var summary = $('#quote-errors');
  var summaryList = $('#quote-errors-list');

  var rules = {
    kind: function (v) { return v ? '' : 'Choose the kind of property.'; },
    postcode: function (v) { return /^(0[289]\d{2}|[1-9]\d{3})$/.test(v) ? '' : 'Enter a four-digit Australian postcode.'; },
    want: function (v) { return v ? '' : 'Choose what you would like quoted.'; },
    bill: function (v) {
      if (v === '') { return ''; }
      var n = Number(v);
      return (/^\d{1,5}$/.test(v) && n >= 50 && n <= 20000) ? '' : 'Enter a whole dollar amount from 50 to 20000, or leave this empty.';
    },
    name: function (v) { return (v.length >= 2 && v.length <= 80 && !/[<>]/.test(v)) ? '' : 'Enter your name.'; },
    email: function (v) { return (v.length <= 120 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(v)) ? '' : 'Enter an email address, like name@example.com.'; },
    phone: function (v) {
      var digits = v.replace(/[\s()+-]/g, '');
      return (/^[\d\s()+-]{8,20}$/.test(v) && /^\d{8,12}$/.test(digits)) ? '' : 'Enter a phone number with 8 to 12 digits.';
    }
  };
  var labels = {
    kind: 'Property', postcode: 'Postcode', want: 'Quote for', bill: 'Quarterly bill',
    name: 'Name', email: 'Email', phone: 'Phone'
  };

  function valueOf(name) {
    var radios = $all('input[type="radio"][name="' + name + '"]', form);
    if (radios.length) {
      var picked = radios.filter(function (r) { return r.checked; })[0];
      return picked ? picked.value : '';
    }
    var el = form.elements[name];
    return el ? String(el.value).trim() : '';
  }
  function fieldOf(name) {
    return $('input[name="' + name + '"]', form) || $('select[name="' + name + '"]', form);
  }
  function showError(name, message) {
    var slot = $('#err-' + name);
    if (slot) { slot.textContent = message; }
    $all('[name="' + name + '"]', form).forEach(function (el) {
      if (message) { el.setAttribute('aria-invalid', 'true'); } else { el.removeAttribute('aria-invalid'); }
    });
  }
  function check(name) {
    var message = rules[name](valueOf(name));
    showError(name, message);
    return message;
  }

  Object.keys(rules).forEach(function (name) {
    $all('[name="' + name + '"]', form).forEach(function (el) {
      el.addEventListener('change', function () {
        if ($('#err-' + name) && $('#err-' + name).textContent) { check(name); }
      });
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var problems = [];
    Object.keys(rules).forEach(function (name) {
      var message = check(name);
      if (message) { problems.push({ name: name, message: message }); }
    });
    while (summaryList.firstChild) { summaryList.removeChild(summaryList.firstChild); }
    if (problems.length) {
      problems.forEach(function (p) {
        var a = doc.createElement('a');
        a.href = '#f-' + p.name;
        a.textContent = p.message;
        a.addEventListener('click', function (ev) {
          ev.preventDefault();
          var target = fieldOf(p.name);
          if (target) { target.focus(); }
        });
        summaryList.appendChild(a);
      });
      summary.hidden = false;
      summary.focus();
      return;
    }
    summary.hidden = true;
    var list = $('#quote-done-list');
    while (list.firstChild) { list.removeChild(list.firstChild); }
    Object.keys(labels).forEach(function (name) {
      var v = valueOf(name);
      if (!v) { return; }
      var row = doc.createElement('div');
      var dt = doc.createElement('dt');
      var dd = doc.createElement('dd');
      dt.textContent = labels[name];
      dd.textContent = name === 'bill' ? '$' + v : v;   /* text only: nothing typed is ever read as markup */
      row.appendChild(dt); row.appendChild(dd); list.appendChild(row);
    });
    form.hidden = true;
    done.hidden = false;
    done.focus();
  });

  var again = $('#quote-again');
  if (again) {
    again.addEventListener('click', function () {
      form.reset();
      Object.keys(rules).forEach(function (name) { showError(name, ''); });
      done.hidden = true;
      form.hidden = false;
      var first = fieldOf('kind');
      if (first) { first.focus(); }
    });
  }
}());
