/* Runs before the page draws. Marks that scripts work, decides whether motion is allowed, and lets a tester
   force a colour scheme with ?theme=dark or ?theme=light, or switch motion off with ?motion=off. */
(function (d) {
  'use strict';
  var root = d.documentElement;
  var search = String(window.location.search);
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var off = /[?&]motion=off(?:&|$)/.test(search);
  /* Motion needs a way to know what is on screen. Without it, or when the reader asked for less motion, the page stays still. */
  var motion = !reduce && !off && ('IntersectionObserver' in window);
  root.className = motion ? 'js motion' : 'js';
  var m = /[?&]theme=(dark|light)(?:&|$)/.exec(search);
  if (m) { root.setAttribute('data-theme', m[1]); }
}(document));
