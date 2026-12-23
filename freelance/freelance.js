(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // Reveal on scroll
  if (!('IntersectionObserver' in window)) {
    all('[data-reveal]').forEach(function (n) { n.classList.add('in'); });
  } else {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } });
    }, { threshold: 0.12 });
    all('[data-reveal]').forEach(function (n) { seen.observe(n); });
  }

  var nav = $('#nav');
  var onScroll = function () { nav.classList.toggle('scrolled', scrollY > 40); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var clock = $('#clock');
  var tick = function () { clock.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); };
  tick(); setInterval(tick, 20000);

  // Sample picker. Without JavaScript all ten are simply listed.
  var stage = $('.t-stage');
  stage.classList.add('one');
  var show = function (id) { all('.t-panel').forEach(function (p) { p.classList.toggle('on', p.id === 't-' + id); }); };
  all('[name=biz]').forEach(function (r) { r.addEventListener('change', function () { show(r.value); }); if (r.checked) show(r.value); });

  var form = $('#brief');
  all('[data-ask]').forEach(function (a) {
    a.addEventListener('click', function () { form.need.value = a.dataset.ask + ' '; setTimeout(function () { form.need.focus({ preventScroll: true }); }, 600); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(form);
    var text = 'Hi Sanjay, I am ' + f.get('name').trim() + '.\n\nWhat I need: ' + f.get('need').trim() + '\nWhen: ' + f.get('when');
    if (e.submitter && e.submitter.value === 'email') {
      location.href = 'mailto:sanjayyykumarr23@gmail.com?subject=' + encodeURIComponent('Project enquiry') + '&body=' + encodeURIComponent(text);
    } else {
      window.open('https://wa.me/919741879958?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }
  });
})();
