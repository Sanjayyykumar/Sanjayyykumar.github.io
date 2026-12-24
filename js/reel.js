// Swaps a still for a short silent clip of the same sample actually working.
// Stills stay for people who ask for less motion, who save data, or who have no JavaScript.
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData) || !('IntersectionObserver' in window);
  var clips = [], paused = false;
  var run = function (v) {
    var hidden = v.closest('.t-panel') && !v.closest('.t-panel').classList.contains('on');
    if (v.inView && !hidden && !paused) { var p = v.play(); if (p) p.catch(function () {}); } else { v.pause(); }
  };
  var watch = calm ? null : new IntersectionObserver(function (list) {
    list.forEach(function (e) { e.target.inView = e.isIntersecting; run(e.target); });
  }, { threshold: 0.25 });

  window.Reel = {
    calm: calm,
    refresh: function (restart) { clips.forEach(function (v) { if (restart && v.closest('.t-panel.on')) v.currentTime = 0; run(v); }); },
    add: function (img, src) {
      if (calm) return;
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
      v.poster = img.src; v.src = src; v.width = img.width; v.height = img.height;
      v.setAttribute('aria-label', img.alt); v.setAttribute('role', 'img'); v.disablePictureInPicture = true;
      img.replaceWith(v); clips.push(v); watch.observe(v);
    },
    button: function (b) {
      if (calm) { b.remove(); return; }
      b.hidden = false;
      b.addEventListener('click', function () { paused = !paused; b.textContent = paused ? 'Play motion' : 'Pause motion'; Reel.refresh(); });
    }
  };

  // Home page strip: drifts sideways as the page scrolls, until someone takes hold of it.
  var strip = document.querySelector('.strip');
  if (!strip) return;
  strip.querySelectorAll('[data-clip]').forEach(function (i) { Reel.add(i, i.dataset.clip); });
  Reel.button(document.querySelector('.strip-pause'));
  var held = calm || matchMedia('(pointer: coarse)').matches;
  ['pointerdown', 'focusin', 'touchstart'].forEach(function (t) { strip.addEventListener(t, function () { held = true; }, { passive: true }); });
  strip.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) held = true; }, { passive: true });
  addEventListener('scroll', function () {
    if (held) return;
    var r = strip.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    strip.scrollLeft = (strip.scrollWidth - strip.clientWidth) * (innerHeight - r.top) / (innerHeight + r.height);
  }, { passive: true });
})();
