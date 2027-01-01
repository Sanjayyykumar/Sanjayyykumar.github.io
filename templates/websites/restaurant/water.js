/* Pond water. A small height field runs on the processor; the graphics chip bends a picture with it.
   new Water(canvas, paint) where paint(ctx, w, h) draws whatever lies under the surface. */
const Water = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), all = new Set(); let paused = false, frame = 0, last = 0;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0,1);}';
  const FS = `precision mediump float;varying vec2 v;uniform sampler2D pic,ripple;uniform float t,swell,asp;
  void main(){vec2 n=(texture2D(ripple,v).rg*255.-128.)/127.;vec2 q=vec2(v.x*asp,v.y);
  vec2 s=vec2(sin(q.y*23.+t*.9+sin(q.x*9.+t*.5)),cos(q.x*19.-t*.7+sin(q.y*11.-t*.4)))*swell;
  n/=1.+length(n)*1.5;vec2 m=n+s;vec3 c=texture2D(pic,clamp(v+m*vec2(.05/asp,.05),.002,.998)).rgb;
  float l=dot(m,vec2(-.55,-.83));c+=max(l,0.)*vec3(.62,.82,.95)*.85;c*=1.+min(l,0.)*.55;
  c+=pow(clamp(l*1.7,0.,1.),6.)*vec3(.4);gl_FragColor=vec4(c,1.);}`;
  class Water {
    constructor(canvas, paint, { swell = .05, ambient = true, cells = 21000 } = {}) {
      Object.assign(this, { canvas, paint, swell, ambient, cells, drops: [], seen: false, energy: 0, next: 1, t: Math.random() * 40 });
      const gl = this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
      if (gl) this.program(); this.sizer = new ResizeObserver(() => this.size()); this.sizer.observe(canvas);
      this.eye = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; wake(); }, { rootMargin: '60px' }); this.eye.observe(canvas);
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; }); canvas.addEventListener('webglcontextrestored', () => { this.dead = false; this.program(); this.w = 0; this.size(); });
      all.add(this);
    }
    program() {
      const gl = this.gl, mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
      gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      this.u = Object.fromEntries(['pic', 'ripple', 't', 'swell', 'asp'].map(n => [n, gl.getUniformLocation(p, n)]));
      this.tex = [0, 1].map(i => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; });
      gl.uniform1i(this.u.pic, 0); gl.uniform1i(this.u.ripple, 1);
    }
    size(force) {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h || (!force && w === this.w && Math.abs(h - this.h) < 2)) return;
      this.w = w; this.h = h; const k = Math.min(devicePixelRatio || 1, 1.5, 1700 / Math.max(w, h)); this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k);
      const base = document.createElement('canvas'); base.width = this.canvas.width; base.height = this.canvas.height; const c = base.getContext('2d'); c.scale(k, k); this.paint(c, w, h);
      const W = this.W = Math.round(Math.sqrt(this.cells * w / h)), H = this.H = Math.round(this.cells / W); this.a = new Float32Array(W * H); this.b = new Float32Array(W * H); this.px = new Uint8Array(W * H * 4).fill(128);
      const gl = this.gl; if (!gl) { this.canvas.style.background = `url(${base.toDataURL('image/jpeg', .85)}) 0 0/100% 100%`; return; }
      gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, base); this.draw(); wake();
    }
    /* x, y in CSS pixels from the canvas corner; r in CSS pixels; force 0 to 1 */
    drop(x, y, r = 16, force = .5) {
      if (!this.a || calm.matches || paused) return; const { W, H, a } = this, s = W / this.w, cx = x * s, cy = y * s * (H / this.h) / s, R = Math.max(1.6, r * s);
      for (let j = Math.max(1, cy - R * 2 | 0); j < Math.min(H - 1, cy + R * 2 + 1); j++) for (let i = Math.max(1, cx - R * 2 | 0); i < Math.min(W - 1, cx + R * 2 + 1); i++) { const d = ((i - cx) ** 2 + (j - cy) ** 2) / (R * R); a[j * W + i] -= force * Math.exp(-d * 1.6); }
      this.energy = 1; wake();
    }
    slope(x, y) { if (!this.a) return [0, 0]; const { W, H, a } = this, i = Math.max(4, Math.min(W - 5, x / this.w * W | 0)), j = Math.max(4, Math.min(H - 5, y / this.h * H | 0)), o = j * W + i; return [a[o - 4] - a[o + 4], a[o - 4 * W] - a[o + 4 * W]]; }
    step() {
      const { W, H, a, b } = this; let top = 0;
      for (let j = 1; j < H - 1; j++) { let o = j * W + 1; for (let i = 1; i < W - 1; i++, o++) { const v = ((a[o - 1] + a[o + 1] + a[o - W] + a[o + W]) * .5 - b[o]) * .983; b[o] = v; if (v > top) top = v; } }
      this.a = b; this.b = a; this.energy = top;
    }
    draw() {
      const gl = this.gl; if (!gl || this.dead || !this.px) return; const { W, H, a, px } = this;
      for (let j = 1; j < H - 1; j++) { let o = j * W + 1, k = o * 4; for (let i = 1; i < W - 1; i++, o++, k += 4) { const x = 128 + (a[o + 1] - a[o - 1]) * 420, y = 128 + (a[o + W] - a[o - W]) * 420; px[k] = x < 1 ? 1 : x > 255 ? 255 : x; px[k + 1] = y < 1 ? 1 : y > 255 ? 255 : y; } }
      gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.uniform1f(this.u.t, this.t); gl.uniform1f(this.u.swell, this.swell); gl.uniform1f(this.u.asp, this.w / this.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* Follow a pointer over `area` and leave a wake behind it. */
    follow(area = this.canvas) {
      let px, py; const at = e => { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      area.addEventListener('pointermove', e => { const [x, y] = at(e); if (px !== undefined && Math.hypot(x - px, y - py) < 9) return; px = x; py = y; this.drop(x, y, 11, .16); }, { passive: true });
      area.addEventListener('pointerdown', e => { const [x, y] = at(e); this.drop(x, y, 20, .9); }, { passive: true }); return this;
    }
    end() { all.delete(this); this.sizer.disconnect(); this.eye.disconnect(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.a = null; }
  }
  const moving = w => w.seen && !w.dead && w.a && (w.ambient || w.energy > .003);
  function tick(now) {
    frame = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let any = false;
    for (const w of all) { if (!moving(w)) continue; any = true; w.t += dt; w.left = (w.left || 0) + dt * 60; for (let n = 0; w.left >= 1 && n < 3; n++, w.left--) w.step(); if (w.left > 1) w.left = 0; w.each?.(dt); w.draw(); }
    if (any) wake();
  }
  function wake() { if (!frame && !paused && !calm.matches && !document.hidden) { frame = requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
  Water.pause = v => { paused = v; last = performance.now(); wake(); }; Water.still = () => calm.matches; Water.endAll = () => [...all].forEach(w => w.end());
  return Water;
})();
