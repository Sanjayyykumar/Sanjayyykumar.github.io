/* Slide the knob across before opening the other page. Without JavaScript these are ordinary links. */
(function () {
  'use strict';
  var box = document.querySelector('.view-switch');
  if (!box) return;
  var start = box.classList.contains('freelance') ? 'freelance' : 'career';
  var set = function (side) { box.classList.toggle('freelance', side === 'freelance'); box.classList.toggle('career', side === 'career'); };
  var go = function (link) {
    set(link.dataset.side);
    setTimeout(function () { location.href = link.href; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280);
  };
  box.addEventListener('click', function (e) {
    var link = e.target.closest('a');
    if (link && (e.ctrlKey || e.metaKey || e.shiftKey)) return;
    if (!link && e.target.closest('.vs-track')) link = box.querySelector('a:not([aria-current])');
    if (!link) return;
    e.preventDefault();
    if (!link.hasAttribute('aria-current')) go(link);
  });
  window.addEventListener('pageshow', function () { set(start); });
})();
