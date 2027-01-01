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
  if (clock) {
  var tick = function () { clock.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); };
  tick(); setInterval(tick, 20000);
  }

  // Sample picker. Without JavaScript they are all simply listed.
  var stage = $('.t-stage');
  if ($('[name=biz]')) stage.classList.add('one');
  // Anything with data-clip plays a short clip of the sample working; the colour spreads from the button that was pressed.
  all('[data-clip]').forEach(function (p) {
    var shots = p.querySelectorAll('img');
    Reel.add(shots.length > 1 ? shots[1] : shots[0], p.dataset.clip);
  });
  Reel.button($('.t-pause'));
  var show = function (id, from) {
    if (from) {
      var a = from.getBoundingClientRect(), b = stage.getBoundingClientRect();
      stage.style.setProperty('--x', (a.left + a.width / 2 - b.left) + 'px');
      stage.classList.add('flood');
    }
    all('.t-panel').forEach(function (p) { p.classList.toggle('was', p.classList.contains('on')); p.classList.toggle('on', p.id === 't-' + id); });
    Reel.refresh(true);
  };
  all('[name=biz]').forEach(function (r) { r.addEventListener('change', function () { show(r.value, r.parentNode); }); if (r.checked) show(r.value); });

  // Homestay payback: nights booked directly until the site has paid for itself
  var price = $('#pb-price'), share = $('#pb-share');
  if (price) {
    var work = function () {
      var keep = Math.round(price.value * share.value / 100), rs = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };
      $('#pb-p').textContent = rs(price.value); $('#pb-s').textContent = share.value + '%'; $('#pb-k').textContent = rs(keep);
      $('#pb-n').textContent = Math.ceil(25000 / keep) + ' nights';
    };
    price.addEventListener('input', work); share.addEventListener('input', work); work();
  }

  var form = $('#brief');
  if (!form) return;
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
