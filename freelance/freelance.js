(function () {
  'use strict';
  var items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (n) { n.classList.add('in'); });
  } else {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } });
    }, { threshold: 0.12 });
    items.forEach(function (n) { seen.observe(n); });
  }

  document.getElementById('brief').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(e.target);
    var text = 'Hi Sanjay, I am ' + f.get('name').trim() + '.\n\nWhat I need: ' + f.get('need').trim() + '\nWhen: ' + f.get('when');
    if (e.submitter && e.submitter.value === 'email') {
      location.href = 'mailto:sanjayyykumarr23@gmail.com?subject=' + encodeURIComponent('Project enquiry') + '&body=' + encodeURIComponent(text);
    } else {
      window.open('https://wa.me/919741879958?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }
  });
})();
