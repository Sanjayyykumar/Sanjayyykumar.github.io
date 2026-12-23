/* Sanjay Kumar S — portfolio interactions (vanilla JS, zero dependencies) */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  $('#year').textContent = new Date().getFullYear();

  /* ================= intro ================= */
  var intro = $('#intro'), introDone = false;
  function finishIntro() {
    if (introDone) return; introDone = true;
    intro.classList.add('done');
    doc.body.classList.add('ready');
    setTimeout(function () { intro.style.display = 'none'; }, 1800);
    startBubble();
  }
  var seen = false;
  try { seen = sessionStorage.getItem('sk-intro') === '1'; } catch (e) {}
  if (reduce || seen) { intro.style.display = 'none'; introDone = true; doc.body.classList.add('ready'); }
  else {
    setTimeout(finishIntro, 2000);
    $('#introSkip').addEventListener('click', finishIntro);
    intro.addEventListener('click', finishIntro);
    try { sessionStorage.setItem('sk-intro', '1'); } catch (e) {}
  }

  /* ================= reveal on scroll ================= */
  var revealObs;
  function countUp(el) {
    if (!el || el.dataset.done) return; el.dataset.done = 1;
    var to = +el.dataset.to;
    if (reduce) { el.textContent = to; return; }
    var t0 = performance.now(), dur = 1600;
    (function tick(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  if (!('IntersectionObserver' in window)) {
    $$('[data-reveal],[data-chapter]').forEach(function (n) { n.classList.add('in'); });
    $$('.count').forEach(function (c) { c.textContent = c.dataset.to; });
  } else {
    revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.classList.contains('num')) countUp(en.target.querySelector('.count'));
        revealObs.unobserve(en.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    $$('[data-reveal],[data-chapter]').forEach(function (n) { revealObs.observe(n); });
  }

  /* ================= statement: words light up with scroll ================= */
  var stmt = $('#statement'), words = [];
  if (stmt && !reduce) {
    (function split(node, hl) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var s = doc.createElement('span'); s.className = 'w' + (hl ? ' hl' : ''); s.textContent = part;
            words.push(s); frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.classList.contains('hl')) { split(n, true); }
      });
    })(stmt, false);
  }
  var litN = 0;
  function updateStatement() {
    if (!words.length) return;
    var r = stmt.getBoundingClientRect(), vh = window.innerHeight;
    var p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.25), 0, 1), n = Math.round(p * words.length);
    if (n === litN) return; var lo = Math.min(n, litN), hi = Math.max(n, litN); for (var i = lo; i < hi; i++) words[i].classList.toggle('lit', i < n); litN = n;
  }

  /* ================= role rotator ================= */
  var rot = $('#roleRot'), roles = ['Java · Spring Boot', 'React front-ends', 'AI agents & automation', 'Enterprise integrations'], ri = 0;
  if (rot && !reduce) setInterval(function () {
    rot.classList.add('swap');
    setTimeout(function () { ri = (ri + 1) % roles.length; rot.textContent = roles[ri]; rot.classList.remove('swap'); }, 420);
  }, 2900);

  /* ================= marquee: duplicate for a seamless loop ================= */
  var track = $('#marquee'); if (track) track.innerHTML += track.innerHTML;

  /* ================= nav ================= */
  var nav = $('#nav'), bar = $('#progress'), lastY = 0, ticking = false, navLinks = $('#navLinks');
  var sections = ['experience', 'stack', 'work', 'about', 'contact'].map(function (id) { return doc.getElementById(id); });
  var links = $$('.nav-links a');
  var nativeProgress = window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()');
  var tops = [], scrollTimer = 0;
  function measureTops() { var y = window.scrollY; tops = sections.map(function (s) { return s ? s.getBoundingClientRect().top + y : 1e9; }); }
  function onScroll() {
    var y = window.scrollY;
    if (!nativeProgress) { var h = root.scrollHeight - window.innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')'; }
    var sc = y > 40; if (sc !== nav._sc) { nav._sc = sc; nav.classList.toggle('scrolled', sc); }
    var hide = y > lastY && y > 480 && !navLinks.classList.contains('open'); if (hide !== nav._h) { nav._h = hide; nav.classList.toggle('hide', hide); }
    lastY = y;
    var cur = '', line = y + window.innerHeight * 0.4;
    for (var i = 0; i < tops.length; i++) if (tops[i] < line) cur = sections[i].id;
    if (cur !== onScroll.cur) { onScroll.cur = cur; links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + cur && !a.classList.contains('pill')); }); }
    updateStatement(); ticking = false;
  }
  function scrollFlag() { root.classList.add('is-scrolling'); clearTimeout(scrollTimer); scrollTimer = setTimeout(function () { root.classList.remove('is-scrolling'); }, 140); }
  window.addEventListener('scroll', scrollFlag, { passive: true });
  window.addEventListener('load', function () { measureTops(); onScroll(); }); measureTops();
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', function () { measureTops(); onScroll(); }); onScroll();
  var mb = $('#menuBtn');
  mb.addEventListener('click', function () {
    var open = navLinks.classList.toggle('open');
    mb.setAttribute('aria-expanded', open); mb.textContent = open ? 'Close' : 'Menu';
  });
  links.forEach(function (a) { a.addEventListener('click', function () { navLinks.classList.remove('open'); mb.textContent = 'Menu'; mb.setAttribute('aria-expanded', 'false'); }); });

  /* ================= pointer-only polish ================= */
  var pointer = { x: window.innerWidth * 0.7, y: window.innerHeight * 0.4, t: 0, has: false };
  window.addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); pointer.has = true; }, { passive: true });
  if (fine && !reduce) {
    var glow = $('#glow'), gx = pointer.x, gy = pointer.y;
    window.addEventListener('mousemove', function () { glow.classList.add('on'); }, { passive: true, once: true });
    (function loop() { gx += (pointer.x - gx) * 0.08; gy += (pointer.y - gy) * 0.08; glow.style.transform = 'translate3d(' + gx + 'px,' + gy + 'px,0)'; requestAnimationFrame(loop); })();
    $$('[data-magnetic]').forEach(function (b) {
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.2) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.32) + 'px)';
      });
      b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    });
    $$('.shot').forEach(function (c) {
      c.addEventListener('mousemove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'perspective(1000px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg) scale(1.015)';
      });
      c.addEventListener('mouseleave', function () { c.style.transform = ''; });
    });
  }

  /* speech bubble */
  var bubble = $('#bubble'), lines = ["Hi, I'm Sanjay.", 'Java by trade, AI by curiosity.', 'Ship it. Test it. Own it.', 'Coffee first, then code.', 'Ask me about Spring Boot.'], bi = 0, bubbleOn = false;
  function startBubble() {
    if (bubbleOn || !bubble || reduce) return; bubbleOn = true;
    setInterval(function () {
      bubble.classList.add('swap');
      setTimeout(function () { bi = (bi + 1) % lines.length; bubble.textContent = lines[bi]; bubble.classList.remove('swap'); }, 420);
    }, 4600);
  }
  if (introDone) startBubble();

  /* ================= live clock ================= */
  function tick() {
    var t;
    try { t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); }
    catch (e) { t = new Date().toTimeString().slice(0, 5); }
    ['clock', 'clock2'].forEach(function (id) { var el = doc.getElementById(id); if (el) el.textContent = t; });
  }
  tick(); setInterval(tick, 20000);

  /* ================= copy email ================= */
  var cp = $('#copyMail'), toast = $('#toast');
  if (cp) cp.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    var mail = 'sanjayyykumarr23@gmail.com';
    function done(ok) { toast.textContent = ok ? 'Email copied' : mail; toast.classList.add('show'); setTimeout(function () { toast.classList.remove('show'); }, 1900); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });

  /* ================= contact form → prefilled email ================= */
  /* scrolling is native (compositor-driven); parallax lives in CSS scroll timelines */
})();
