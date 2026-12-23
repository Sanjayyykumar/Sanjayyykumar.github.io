/* The animated avatar. Used by the home page and the freelance page. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var pointer = { x: 0, y: 0, t: 0, has: false };
  window.addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now(); pointer.has = true; }, { passive: true });

  var avatars = [];
  function Avatar(el) {
    var q = function (s) { return el.querySelector(s); };
    this.el = el; this.kind = el.dataset.avatar;
    this.tilt = q('.av-tilt'); this.body = q('.av-body'); this.head = q('.av-headgrp');
    this.hA = q('[data-hand="a"]'); this.hB = q('[data-hand="b"]');
    this.eyes = [q('[data-eye="l"]'), q('[data-eye="r"]')];
    this.canvas = q('.av-steam'); this.visible = true;
    this.s = { hx: 0, hy: 0, hr: 0, ex: 0, ey: 0, tx: 0, ty: 0 };
    this.gaze = { x: 0.35, y: -0.05, next: 0 };
    this.jit = { x: 0, y: 0, next: 0 };
    this.blink = { start: -1, next: performance.now() + rand(1500, 3200), dbl: false };
    this.parts = []; this.spawn = 0; this.ctx = null;
    if (this.canvas) { this.ctx = this.canvas.getContext('2d'); }
    var self = this;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { self.visible = en[0].isIntersecting; }, { rootMargin: '80px' }).observe(el);
  }
  Avatar.prototype.rect = function () {
    if (this.dirty !== false || !this.box) {
      var b = this.el.getBoundingClientRect();
      this.box = { l: b.left + window.scrollX, t: b.top + window.scrollY, w: b.width, h: b.height }; this.dirty = false;
    }
    var y = window.scrollY, x = window.scrollX;
    return { left: this.box.l - x, top: this.box.t - y, width: this.box.w, height: this.box.h };
  };
  Avatar.prototype.sizeCanvas = function () {
    if (!this.canvas) return;
    var r = this.el.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width * d));
    if (this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = w; }
  };
  Avatar.prototype.steam = function (dt) {
    var c = this.ctx; if (!c) return;
    var W = this.canvas.width, k = W / 1024;
    this.spawn += dt * 5.5;
    while (this.spawn > 1) { this.spawn -= 1; this.parts.push({ x: 352 + rand(-16, 16), y: 846, age: 0, life: rand(2.6, 3.8), seed: rand(0, 6.28), r: rand(10, 16) }); }
    c.clearRect(0, 0, W, W);
    for (var i = this.parts.length - 1; i >= 0; i--) {
      var p = this.parts[i]; p.age += dt;
      if (p.age > p.life) { this.parts.splice(i, 1); continue; }
      var a = p.age / p.life, x = (p.x + Math.sin(p.age * 1.7 + p.seed) * (8 + a * 22)) * k, y = (p.y - p.age * 34) * k, r = (p.r + a * 34) * k;
      var alpha = 0.2 * Math.min(1, p.age * 2.4) * (1 - a);
      var g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,250,244,' + alpha + ')'); g.addColorStop(1, 'rgba(255,250,244,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
    }
  };
  Avatar.prototype.frame = function (now, dt, t) {
    var s = this.s, r = this.rect();
    var idle = !pointer.has || now - pointer.t > 4500 || !fine;
    var nx, ny;
    if (idle) {
      if (now > this.gaze.next) {
        var spots = [[0.4, -0.05], [0.15, 0.1], [0.65, 0.15], [0.05, -0.12], [-0.25, 0.05], [0.5, -0.25]], sp = spots[(Math.random() * spots.length) | 0];
        this.gaze.x = sp[0]; this.gaze.y = sp[1]; this.gaze.next = now + rand(2000, 4200);
      }
      nx = this.gaze.x; ny = this.gaze.y;
    } else {
      var cx = r.left + r.width * 0.503, cy = r.top + r.height * 0.27;
      nx = clamp((pointer.x - cx) / Math.max(window.innerWidth * 0.42, 460), -1, 1);
      ny = clamp((pointer.y - cy) / Math.max(window.innerHeight * 0.42, 380), -1, 1);
      nx = Math.sign(nx) * Math.pow(Math.abs(nx), 0.78); ny = Math.sign(ny) * Math.pow(Math.abs(ny), 0.78);
    }
    /* micro saccades */
    if (now > this.jit.next) { this.jit.x = rand(-0.7, 0.7); this.jit.y = rand(-0.4, 0.4); this.jit.next = now + rand(500, 1500); }
    var ease = function (cur, tgt, rate) { return cur + (tgt - cur) * (1 - Math.exp(-dt * rate)); };
    var sway = Math.sin(t * 0.7) * (idle ? 0.6 : 0.2);
    s.hx = ease(s.hx, nx * 12, 4.2);
    s.hy = ease(s.hy, ny * 6.5, 4.2);
    s.hr = ease(s.hr, nx * 3.4 + sway, 4.2);
    s.ex = ease(s.ex, clamp(nx * 8.5 - s.hx * 0.12 + this.jit.x, -9, 9), 16);
    s.ey = ease(s.ey, clamp(ny * 3.6 + this.jit.y, -3.6, 3.6), 16);
    s.tx = ease(s.tx, -ny * 3, 3); s.ty = ease(s.ty, nx * 4, 3);
    var bob = Math.sin(t * 1.7 + 0.5);
    this.tilt.style.setProperty('--tx', s.tx.toFixed(3)); this.tilt.style.setProperty('--ty', s.ty.toFixed(3));
    this.body.style.setProperty('--breath', (1 + 0.0045 * Math.sin(t * 1.7)).toFixed(5));
    this.head.style.setProperty('--hx', s.hx.toFixed(2)); this.head.style.setProperty('--hy', (s.hy + bob * 1.4).toFixed(2)); this.head.style.setProperty('--hr', s.hr.toFixed(3));
    if (this.hA) { this.hA.style.setProperty('--har', (1.6 * Math.sin(t * 1.05) + nx * 0.8).toFixed(3)); this.hA.style.setProperty('--hay', (2.6 * Math.sin(t * 1.3 + 1.2)).toFixed(2)); this.hA.style.setProperty('--hax', (1.2 * Math.sin(t * 0.9)).toFixed(2)); }
    if (this.hB) { this.hB.style.setProperty('--har', (-1.9 * Math.sin(t * 0.85 + 2.1)).toFixed(3)); this.hB.style.setProperty('--hay', (2.2 * Math.sin(t * 1.15 + 0.3)).toFixed(2)); this.hB.style.setProperty('--hax', (1.0 * Math.sin(t * 0.7 + 1)).toFixed(2)); }
    /* blink */
    var b = this.blink, lid = 0;
    if (b.start < 0 && now > b.next) { b.start = now; }
    if (b.start >= 0) {
      var e = now - b.start;
      if (e < 75) lid = e / 75; else if (e < 110) lid = 1; else if (e < 240) lid = 1 - (e - 110) / 130; else {
        b.start = -1; b.next = now + (b.dbl ? rand(2600, 5200) : 140); b.dbl = !b.dbl && Math.random() < 0.18 ? true : false;
        if (b.next - now === 140 && !b.dbl) b.next = now + rand(2400, 5600);
      }
    }
    for (var i = 0; i < 2; i++) { var eye = this.eyes[i]; if (!eye) continue; eye.style.setProperty('--ex', s.ex.toFixed(2)); eye.style.setProperty('--ey', s.ey.toFixed(2)); eye.style.setProperty('--lid', lid.toFixed(3)); }
    if (this.ctx) this.steam(dt);
  };
  $$('[data-avatar]').forEach(function (el) { avatars.push(new Avatar(el)); });
  if (avatars.length && !reduce) {
    var last = performance.now(), t0 = last, skip = false;
    avatars.forEach(function (a) { a.sizeCanvas(); });
    window.addEventListener('resize', function () { avatars.forEach(function (a) { a.dirty = true; a.sizeCanvas(); }); });
    window.addEventListener('load', function () { avatars.forEach(function (a) { a.dirty = true; }); });
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var t = (now - t0) / 1000;
      skip = !skip; if (!(root.classList.contains('is-scrolling') && skip)) for (var i = 0; i < avatars.length; i++) if (avatars[i].visible) avatars[i].frame(now, dt, t);
      requestAnimationFrame(loop);
    })(last);
  }
})();
