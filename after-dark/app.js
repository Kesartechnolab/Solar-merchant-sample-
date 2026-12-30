/* Solar Merchants design samples E, F and G. Nothing here sends data anywhere or stores anything. */
(function () {
  'use strict';
  var doc = document;
  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  /* 1. The phone menu. */
  var navBtn = $('#nav-btn'), nav = $('#nav');
  if (navBtn && nav) {
    navBtn.hidden = false;
    var setNav = function (open) {
      nav.classList.toggle('open', open);
      navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    navBtn.addEventListener('click', function () { setNav(navBtn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target && e.target.tagName === 'A') { setNav(false); } });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navBtn.getAttribute('aria-expanded') === 'true') { setNav(false); navBtn.focus(); }
    });
  }

  /* 2. The quote form. It checks what was typed and then shows it back. It sends nothing. */
  var form = $('#quote-form');
  var KINDS = ['home', 'apartment', 'business', 'offgrid'];
  function setKind(kind) {
    if (!form || KINDS.indexOf(kind) === -1) { return; }
    $all('input[name="kind"]', form).forEach(function (r) { r.checked = (r.value === kind); });
  }

  /* A link from another page can carry the kind of property and a postcode in the address.
     Only the four listed kinds and exactly four digits pass. Anything else in the address is ignored. */
  if (form) {
    var asked = String(window.location.search);
    var askedKind = /[?&]kind=(home|apartment|business|offgrid)(?:&|$)/.exec(asked);
    if (askedKind) { setKind(askedKind[1]); }
    var askedPost = /[?&]postcode=(\d{4})(?:&|$)/.exec(asked);
    if (askedPost) { form.elements.postcode.value = askedPost[1]; }
  }

  /* 3. Links and the short starter carry a choice down to the form. Only listed values and digits pass. */
  $all('a[data-kind]').forEach(function (a) {
    a.addEventListener('click', function () { setKind(a.getAttribute('data-kind')); });
  });
  var go = $('#s-go'), sPost = $('#s-postcode');
  if (go && form) {
    var carry = function () {
      var picked = $('input[name="s-kind"]:checked');
      if (picked) { setKind(picked.value); }
      if (sPost) {
        var digits = String(sPost.value).replace(/\D/g, '').slice(0, 4);
        if (digits) { form.elements.postcode.value = digits; }
      }
    };
    go.addEventListener('click', carry);
    if (sPost) {
      sPost.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); carry(); go.click(); }
      });
    }
  }

  /* 4. Sideways photo reel buttons (sample E). */
  var reel = $('#reel'), prev = $('#work-prev'), next = $('#work-next'), btns = $('#work-btns');
  if (reel && prev && next && btns) {
    btns.hidden = false;
    var move = function (dir) {
      var step = Math.max(240, Math.round(reel.clientWidth * 0.8)) * dir;
      if (typeof reel.scrollBy === 'function') { reel.scrollBy({ left: step, behavior: 'smooth' }); }
      else { reel.scrollLeft += step; }
    };
    prev.addEventListener('click', function () { move(-1); });
    next.addEventListener('click', function () { move(1); });
  }

  /* 5. A day on your roof (sample F). */
  var model = window.DayModel;
  var dayForm = $('#day-controls');
  if (model && dayForm) {
    var chart = $('#day-chart');
    var readingEl = $('#day-reading');
    var out = { made: $('#sum-made'), ownShare: $('#sum-own'), fromGrid: $('#sum-grid'), toGrid: $('#sum-export') };
    var chosen = function (name) {
      var el = $('input[name="' + name + '"]:checked', dayForm);
      return el ? el.value : '';
    };
    var compact = false;
    var draw = function () {
      var result = model.simulate({
        city: chosen('city'), sky: chosen('sky'), size: chosen('size'), use: chosen('use'), battery: chosen('battery')
      });
      compact = chart.clientWidth > 0 && chart.clientWidth < 520;
      /* chartSvg is built from numbers only; every choice is checked against a fixed list inside the model first. */
      chart.innerHTML = model.chartSvg(result, compact);
      Object.keys(out).forEach(function (key) { if (out[key]) { out[key].textContent = String(result.totals[key]); } });
      readingEl.textContent = model.reading(result);
    };
    dayForm.addEventListener('change', draw);
    dayForm.addEventListener('submit', function (e) { e.preventDefault(); });
    draw();
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        var now = chart.clientWidth > 0 && chart.clientWidth < 520;
        if (now !== compact) { draw(); }
      }).observe(chart);
    }
  }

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
  var labels = { kind: 'Property', postcode: 'Postcode', want: 'Quote for', bill: 'Quarterly bill', name: 'Name', email: 'Email', phone: 'Phone' };

  function valueOf(name) {
    var radios = $all('input[type="radio"][name="' + name + '"]', form);
    if (radios.length) {
      var picked = radios.filter(function (r) { return r.checked; })[0];
      return picked ? picked.value : '';
    }
    var el = form.elements[name];
    return el ? String(el.value).trim() : '';
  }
  function fieldOf(name) { return $('input[name="' + name + '"]', form) || $('select[name="' + name + '"]', form); }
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
        var slot = $('#err-' + name);
        if (slot && slot.textContent) { check(name); }
      });
    });
  });
  function empty(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var problems = [];
    Object.keys(rules).forEach(function (name) {
      var message = check(name);
      if (message) { problems.push({ name: name, message: message }); }
    });
    empty(summaryList);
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
    empty(list);
    Object.keys(labels).forEach(function (name) {
      var v = valueOf(name);
      if (!v) { return; }
      if (name === 'kind' || name === 'want') {
        /* Show the words the reader chose, not the short code behind them. */
        var src = name === 'kind' ? $('input[name="kind"]:checked', form) : form.elements.want.options[form.elements.want.selectedIndex];
        v = name === 'kind' ? src.parentNode.textContent.trim() : src.textContent;
      }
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
