/* Runs before the page draws. Marks that scripts work, and lets a tester force a colour scheme with ?theme=dark or ?theme=light. */
(function (d) {
  'use strict';
  var root = d.documentElement;
  root.className = 'js';
  var m = /[?&]theme=(dark|light)(?:&|$)/.exec(String(window.location.search));
  if (m) { root.setAttribute('data-theme', m[1]); }
}(document));
