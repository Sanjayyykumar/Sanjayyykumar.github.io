/* Career / Freelance switch. The two pages share one layout, and the light spreads out from the switch.
   Browsers without cross-page view transitions slide the knob, then open the other page. */
(function () {
  'use strict';
  var root = document.documentElement;
  var side = root.dataset.side;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var smooth = 'onpagereveal' in window && 'CSSViewTransitionRule' in window;
  var store = function (k, v) { try { if (v === undefined) { v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v; } sessionStorage.setItem(k, v); } catch (e) { return null; } };

  // Arriving through the switch: skip the intro and entrance effects, so the page is simply there.
  if (store('sk-via')) root.classList.add('via-switch');

  addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    root.classList.add('vt-to-' + side);
    var track = document.querySelector('.vs-track');
    var r = track ? track.getBoundingClientRect() : { left: innerWidth - 90, top: 180, width: 0, height: 0 };
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var closed = 'circle(0px at ' + x + 'px ' + y + 'px)', open = 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)';
    e.viewTransition.ready.then(function () {
      var light = side === 'freelance';
      root.animate({ clipPath: light ? [closed, open] : [open, closed] }, {
        duration: 900, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both',
        pseudoElement: light ? '::view-transition-new(root)' : '::view-transition-old(root)'
      });
    }).catch(function () {});
    e.viewTransition.finished.finally(function () { root.classList.remove('vt-to-' + side); });
  });

  addEventListener('DOMContentLoaded', function () {
    var box = document.querySelector('.view-switch');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var link = e.target.closest('a');
      if (link && (e.ctrlKey || e.metaKey || e.shiftKey)) return;
      if (!link && e.target.closest('.vs-track')) link = box.querySelector('a:not([aria-current])');
      if (!link) return;
      e.preventDefault();
      if (link.hasAttribute('aria-current')) return;
      store('sk-via', side); store('sk-intro', '1');
      if (smooth || calm) { location.href = link.href; return; }
      box.classList.add('flip');
      setTimeout(function () { location.href = link.href; }, 260);
    });
    addEventListener('pageshow', function () { box.classList.remove('flip'); });
  });
})();
