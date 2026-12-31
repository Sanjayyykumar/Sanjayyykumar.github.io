(async () => {
  const H = Kitaki, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = n => '₹' + Number(n).toLocaleString('en-IN');
  const fmt = (s, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(new Date(H.num(s) * 864e5));
  const day = s => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const view = $('#view'), sheet = $('#sheet'), toastBox = $('#toast');
  const db = await H.connect();
  const ABOUT = {
    pepper: 'Opens straight onto the verandah. One double bed.', cardamom: 'Beside the front door. One double bed.',
    jackfruit: 'The widest window in the house. A double and a single bed.', attic: 'Under the roof tiles, up a steep stair. Two double beds.',
    cottage: 'The old coffee store, on its own across the yard. A kitchen and two double beds, one behind the partition.'
  };
  let rooms = [], find = { from: H.add(H.today(), 4), to: H.add(H.today(), 6), guests: 2 }, signedIn = false, asked = 0, tab = 'today', calStart = H.today(), tick, toastTimer;

  const toast = t => { toastBox.textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => toastBox.textContent = '', 3500); };
  const roomOf = id => rooms.find(r => r.id === id) || { name: id };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(f => setTimeout(f, still ? 0 : ms));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), frame2 = f => requestAnimationFrame(() => requestAnimationFrame(f));

  /* The booking window. With a room it opens on that room's shutters; later steps for the same room keep the view and change only the words. */
  let leaving;
  const open = (html, r) => {
    clearInterval(tick); clearTimeout(leaving); sheet.classList.remove('bye');
    const same = sheet.open && r && $('.look', sheet)?.dataset.room === r.id;
    if (same) { $('.left', sheet)?.remove(); const b = $('.body', sheet); b.innerHTML = html; if (!still) b.animate([{ opacity: 0, transform: 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    else {
      sheet.innerHTML = `<div class="sheet">${r ? `<figure class="look window" data-room="${r.id}"><div class="frame"><div class="glass"><img src="img/room-${r.id}.webp" alt="${esc(r.name)}, lamp lit"></div><i class="shut l"></i><i class="shut r"></i><i class="glow"></i></div></figure>` : ''}<div class="body">${html}</div></div>`;
      sheet.classList.toggle('slim', !r); if (r) frame2(() => $('.look', sheet)?.classList.add('open'));
    }
    if (!sheet.open) sheet.showModal(); $('.sheet', sheet).scrollTop = 0;
  };
  const top = t => `<header><h2 id="sheet-title">${esc(t)}</h2><button class="x" data-close aria-label="Close"><i></i></button></header>`;
  const close = () => { clearInterval(tick); sheet.classList.add('bye'); clearTimeout(leaving); leaving = setTimeout(() => { sheet.classList.remove('bye'); sheet.close(); }, still ? 0 : 190); };
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) close(); });
  sheet.addEventListener('close', () => { clearInterval(tick); film?.wake(); draw(); });
  /* Light follows the finger or cursor across buttons. */
  addEventListener('pointermove', e => { const b = e.target.closest?.('button'); if (!b) return; const q = b.getBoundingClientRect(); b.style.setProperty('--x', e.clientX - q.left + 'px'); b.style.setProperty('--y', e.clientY - q.top + 'px'); }, { passive: true });
  /* Rolls a number to its new value. */
  function roll(el, to) { const from = +el.dataset.v || 0; el.dataset.v = to; if (still || from === to || !from) { el.textContent = rs(to); return; } const t0 = performance.now(); (function f(t) { if (!el.isConnected || +el.dataset.v !== to) return; const k = clamp((t - t0) / 700), e = 1 - (1 - k) ** 4; el.textContent = rs(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(f); })(t0); }
  /* Runs an action once, shows its refusal beside it, and always gives the button back. */
  async function run(btn, work, out) {
    if (btn.disabled) return; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); if (out) out.textContent = '';
    try { return await work(); }
    catch (e) { if (e.code === 'sign_in') { signedIn = false; close(); } if (out) out.textContent = e.message; else toast(e.message); return e; }
    finally { btn.disabled = false; btn.removeAttribute('aria-busy'); }
  }

  // Guest
  const ORDER = ['jackfruit', 'cottage', 'attic', 'cardamom', 'pepper'];
  const art = (n, cls = '', at = '') => `<picture class="${cls}" ${at}><source media="(max-aspect-ratio:19/20)" srcset="img/${n.replace('*', 'tall')}.webp"><img src="img/${n.replace('*', 'wide')}.webp" alt=""></picture>`;
  function guest() {
    film?.close();
    view.innerHTML = `<div class="film" id="film"><div class="stage" id="stage">
      <div id="house" role="img" aria-label="The farmhouse at dusk">${art('house-*')}${rooms.map(r => art('light-*-' + r.id, 'win', `data-room="${r.id}"`)).join('')}</div>
      <div class="title"><h1><span><b>Kitaki</b></span> <span lang="kn"><b>ಕಿಟಕಿ</b></span></h1><p class="sub">See a light, book your stay</p><p lang="kn" class="kn">ಬೆಳಕು ಕಂಡರೆ, ಕೋಣೆ ನಿಮ್ಮದು</p><p class="means">Kitaki means “window” in Kannada. A lit window is a free room, at our farm in Coorg.</p></div>
      <div class="cap" data-at="1"><h2>Four rooms in the farmhouse</h2><p>Tap a lit window to look inside.</p></div>
      <div class="cap right" data-at="2"><h2>One across the yard</h2><p>The old coffee store, now a cottage with its own kitchen.</p></div>
      <div class="cap" data-at="3"><h2>One right under the tiles</h2><p>Climb the steep stair to the attic and its two double beds.</p></div>
      <div class="cap mid" data-at="4.47"><h2>Come in</h2></div>
      <div class="ember"></div><div class="flood"></div><div id="hint" class="pane"></div></div></div>
    <div class="dock pane-host" id="dock"><form id="search" class="pane" novalidate><label class="cell">Arriving<input id="from" type="date" required></label><label class="cell">Leaving<input id="to" type="date" required></label>
      <label class="cell">Guests<select id="guests">${[1, 2, 3, 4].map(n => `<option value="${n}">${plural(n, 'guest')}</option>`).join('')}</select></label><div class="go"><button class="lamp latch">Show rooms</button></div><p class="err" id="search-err" role="alert"></p></form>
      <button type="button" class="pill pane" id="pill" aria-label="Change dates or guests"></button></div>
    <section id="rooms" class="inside"><div class="wrap head"><div><h2 id="count">Checking the windows</h2><p class="lead soft" id="stay"></p></div><div class="arrows"><button data-by="-1" aria-label="Earlier rooms"></button><button data-by="1" aria-label="More rooms"></button></div></div><p class="empty" id="none" hidden>Try leaving a day earlier, or moving the stay by a night or two.</p><div class="rooms" id="list"></div></section>
    <section class="inside day"><div class="wrap"><div class="view"><div class="window"><div class="frame"><div class="glass">${['dawn', 'noon', 'dusk', 'night'].map((d, i) => `<img src="img/day-${d}.webp" alt="" loading="lazy" class="${i ? '' : 'on'}">`).join('')}<canvas id="fog" aria-hidden="true"></canvas></div></div><div class="sill"></div></div></div>
      <div>${[['Six in the morning', 'Wipe the glass', 'Coffee is on the verandah from six. The mist takes its time.'], ['After breakfast', 'Walk the estate, or stay put', 'Go round with whoever is working that morning, or do nothing at all.'], ['Evening', 'Eat what the house eats', 'Rice, a vegetable from the garden, a curry, and jackfruit when the tree allows it. Ask by ten and we cook lunch and dinner for you too.'], ['Night', 'Leave a light on', 'The lamps come on one by one, and the hills go quiet.']].map(([w, h, p], i) => `<div class="step${i ? '' : ' on'}"><p class="when">${w}</p><h2>${h}</h2><p class="lead">${p}</p></div>`).join('')}</div></div></section>
    <section class="inside know"><div class="wrap two"><h2>Good to know</h2><div class="window panes"><div class="frame"><dl><div><dt>Arrive after 1 pm, leave by 11 am</dt><dd>Coming earlier? Leave your bags on the verandah.</dd></div><div><dt>Plans change</dt><dd>Full refund up to 7 days before you arrive, half up to 2 days before. After that there is no refund.</dd></div><div><dt>The last kilometre</dt><dd>It is an estate road. A small car manages; go slowly in the rain.</dd></div><div><dt>Phone signal</dt><dd>Weak in the rooms, fine at the gate. There is Wi-Fi in the main house.</dd></div></dl></div><div class="sill"></div></div></div></section>
    <section class="after"><img src="img/day-night.webp" alt="" loading="lazy"><div class="wrap"><form id="lookup" class="pane" novalidate><h2>Already booked?</h2><p class="soft">See your booking, or cancel it.</p><label>Booking code<input id="l-ref" autocomplete="off" autocapitalize="characters" placeholder="KT…"></label><label>Mobile number<input id="l-phone" type="tel" inputmode="tel"></label><button class="lamp latch">Find my booking</button><p class="err" role="alert"></p></form></div></section>
    <footer><div class="wrap"><p class="big" lang="kn" aria-hidden="true">ಕಿಟಕಿ</p><p>Kitaki is a made-up farm stay. No room, guest or payment here is real, and the pictures are computer drawn.</p><p>Built by Sanjay Kumar S, Idharyn Labs. <a href="https://sanjay-kumar-s.netlify.app/freelance/">Want one for your homestay?</a></p></div></footer>`;
    const f = $('#from'), t = $('#to');
    f.min = H.today(); f.value = find.from; t.min = H.add(find.from, 1); t.value = find.to; $('#guests').value = find.guests;
    f.onchange = () => { if (!f.value) return; t.min = H.add(f.value, 1); if (t.value <= f.value) t.value = H.add(f.value, 1); };
    $('#search').onsubmit = async e => { e.preventDefault(); find = { from: f.value, to: t.value, guests: +$('#guests').value }; if (await list()) { film.dock(false); film.fly($('#rooms')); } };
    $('#lookup').onsubmit = e => { e.preventDefault(); run($('#lookup button'), async () => showBooking(await db.find($('#l-ref').value, $('#l-phone').value), $('#l-phone').value), $('#lookup .err')); };
    $$('.arrows button').forEach(b => b.onclick = () => $('#list').scrollBy({ left: b.dataset.by * ($('.room').offsetWidth + 50), behavior: still ? 'auto' : 'smooth' }));
    film = cinema(); fog(); return list();
  }

  /* The opening film: scroll moves the camera, the last window's light becomes the page. The still picture works without 3D. */
  let film, sceneCode;
  function cinema() {
    const el = $('#film'), box = $('#stage'), dock = $('#dock'), caps = $$('.cap', el), title = $('.title', el), flood = $('.flood', el), ember = $('.ember', el), hint = $('#hint'), rooms_ = $('#rooms'); let stage, gone, held = false, heldAt = 0, seen = true, flight;
    const p = () => el.classList.contains('still') ? 0 : clamp(scrollY / Math.max(1, el.offsetHeight - innerHeight)) * 5;
    const ramp = (v, a, b) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
    function paint() {
      if (gone) return; const v = p(), flat = el.classList.contains('still'), away = flat ? 0 : ramp(v, .12, .55);
      title.style.opacity = 1 - away; title.style.transform = `translateY(${-away * 60}px)`; title.style.visibility = away === 1 ? 'hidden' : '';
      caps.forEach(c => { const n = +c.dataset.at, a = flat ? 0 : ramp(v, n - .42, n - .16) * (1 - ramp(v, n + .2, n + .46)); c.style.opacity = a; c.style.visibility = a ? '' : 'hidden'; c.style.transform = `translateY(${(n - v) * 70}px)`; });
      ember.style.opacity = ramp(v, 3.95, 4.35); flood.style.opacity = ramp(v, 4.5, 4.9);
      if (held && Math.abs(scrollY - heldAt) > 90) held = false; const early = scrollY < innerHeight * .28; dock.classList.toggle('small', !early && !held); dock.classList.toggle('away', rooms_.getBoundingClientRect().bottom < innerHeight * .55);
    }
    const wake = () => stage?.run(seen && !document.hidden && !sheet.open), eye = new IntersectionObserver(e => { seen = e[0].isIntersecting; wake(); }); eye.observe(el);
    const stop = () => { stage?.close(); stage = null; const h = el.offsetHeight, y = scrollY; el.classList.remove('live'); el.classList.add('still'); const d = h - el.offsetHeight; scrollTo(0, y > d ? y - d : 0); paint(); };
    let lit = {}, end = 'jackfruit';
    addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); document.addEventListener('visibilitychange', wake);
    if (still) el.classList.add('still');
    else setTimeout(async () => {
      try { await (sceneCode ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'scene.js?v=3'; s.onload = ok; s.onerror = no; document.head.append(s); })); } catch { return stop(); }
      if (gone) return; const c = document.createElement('canvas'); $('#house').append(c);
      stage = KitakiStage(c, { progress: p, onReady: () => el.classList.add('live'), onSlow: stop,
        onTap: id => { const b = $(`[data-book="${id}"]`); if (b) b.click(); else toast(`${roomOf(id).name} is not free on these dates`); },
        onHover: (id, at) => { el.classList.toggle('over', !!id); hint.classList.toggle('on', !!id); if (!id) return; const b = $(`.room[data-room="${id}"] .price`); hint.innerHTML = `<b>${esc(roomOf(id).name)}</b>${b ? b.textContent : 'Taken on these dates'}`; hint.style.transform = `translate(${clamp(at.x - hint.offsetWidth / 2, 12, box.clientWidth - hint.offsetWidth - 12)}px,${Math.max(80, at.y - 120)}px)`; } });
      if (!stage) return stop(); stage.lights(lit); stage.settle(); stage.aim(end); wake();
    }, 350);
    $('#pill').onclick = () => { held = true; heldAt = scrollY; paint(); $('#from').focus({ preventScroll: true }); };
    paint();
    return {
      wake, close() { gone = true; stage?.close(); eye.disconnect(); removeEventListener('scroll', paint); removeEventListener('resize', paint); document.removeEventListener('visibilitychange', wake); film = null; },
      dock(v) { held = v; heldAt = scrollY; paint(); },
      lights(map, free) { lit = map; end = ORDER.find(id => free.includes(id)) || 'jackfruit'; stage?.lights(map, .14); stage?.aim(end); $$('#house .win').forEach((w, i) => { w.style.transitionDelay = i * .14 + 's'; w.classList.toggle('lit', !!map[w.dataset.room]); }); const n = Object.values(map).filter(Boolean).length; $('#house').setAttribute('aria-label', `The farmhouse at dusk. ${n} of ${rooms.length} windows are lit.`); },
      /* Searching flies the camera through the window to the rooms. Any touch or wheel hands control back. */
      fly(to) {
        const y0 = scrollY, y1 = y0 + to.getBoundingClientRect().top - 40; if (still) return scrollTo(0, y1); const ms = clamp(Math.abs(y1 - y0) / 1.9, 500, 2600), t0 = performance.now(); let off = false; const quit = () => { off = true; }; cancelAnimationFrame(flight);
        for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, quit, { once: true, passive: true });
        flight = requestAnimationFrame(function f(t) { if (off || gone) return; const k = clamp((t - t0) / ms), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; scrollTo(0, y0 + (y1 - y0) * e); if (k < 1) flight = requestAnimationFrame(f); });
      }
    };
  }

  /* Morning mist on the glass: wipe it with a finger or the cursor and it slowly comes back. */
  function fog() {
    const c = $('#fog'), g = c.getContext('2d'), pics = $$('.view img'), steps = $$('.step'), mist = new Image(); let last, run_ = 0, until = 0, auto = 0;
    const watch = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const i = steps.indexOf(e.target); steps.forEach((s, k) => s.classList.toggle('on', k === i)); pics.forEach((s, k) => s.classList.toggle('on', k === i)); c.style.opacity = i ? 0 : 1; c.style.pointerEvents = i ? 'none' : ''; }), { rootMargin: innerWidth < 760 ? '-62% 0px -30%' : '-48% 0px -48%' }); steps.forEach(s => watch.observe(s));
    const mask = document.createElement('canvas'), m = mask.getContext('2d');
    const cover = a => { m.globalCompositeOperation = 'source-over'; m.fillStyle = `rgba(0,0,0,${a})`; m.fillRect(0, 0, mask.width, mask.height); };
    const show = () => { const k = Math.max(c.width / mist.width, c.height / mist.height), w = mist.width * k, h = mist.height * k; g.globalCompositeOperation = 'copy'; g.drawImage(mist, (c.width - w) / 2, (c.height - h) / 2, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); };
    const rub = (x, y) => { const g = m; g.globalCompositeOperation = 'destination-out'; g.lineCap = g.lineJoin = 'round'; for (const [w, a] of [[1.25, .25], [1, .5], [.72, 1]]) { g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = c.width * .17 * w; g.beginPath(); g.moveTo(...(last || [x, y])); g.lineTo(x, y + .1); g.stroke(); } last = [x, y]; until = performance.now() + 14000; if (!run_) run_ = requestAnimationFrame(tick_); };
    let n = 0; function tick_(t) { run_ = 0; if (!c.isConnected) return; if (auto && t < auto + 2200) { const k = (t - auto) / 2200; rub(c.width * (.16 + .68 * k), c.height * (.56 - .2 * Math.sin(k * 9))); if (k > .97) { auto = 0; last = null; } } else if (++n % 9 === 0) cover(.008); show(); if (t < until) run_ = requestAnimationFrame(tick_); }
    mist.onload = () => { const fit = () => { if (!c.clientWidth) return; c.width = Math.min(1000, c.clientWidth); c.height = c.width * c.clientHeight / c.clientWidth; mask.width = c.width; mask.height = c.height; cover(1); show(); }; fit(); new ResizeObserver(fit).observe(c);
      const first = new IntersectionObserver(e => { if (e[0].isIntersecting) { first.disconnect(); if (!still) setTimeout(() => { auto = performance.now(); until = auto + 9000; run_ ||= requestAnimationFrame(tick_); }, 500); } }, { threshold: .95 }); first.observe(c); }; mist.src = 'img/fog.webp';
    const at = e => { const q = c.getBoundingClientRect(); return [(e.clientX - q.left) * c.width / q.width, (e.clientY - q.top) * c.height / q.height]; };
    c.onpointerdown = e => { auto = 0; last = null; rub(...at(e)); }; c.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) { if (auto) { auto = 0; last = null; } rub(...at(e)); } }; c.onpointerleave = c.onpointerup = () => last = null;
  }

  const span = (a, b) => fmt(a, { month: 'short' }) === fmt(b, { month: 'short' }) ? `${fmt(a, { day: 'numeric' })} to ${fmt(b, { day: 'numeric', month: 'long' })}` : `${fmt(a, { day: 'numeric', month: 'short' })} to ${fmt(b, { day: 'numeric', month: 'short' })}`;
  let state = [];
  async function list() {
    const err = $('#search-err'), box = $('#list'); if (!err) return; err.textContent = ''; const mine = ++asked;
    let free; try { [rooms, free] = await Promise.all([db.rooms(), db.availability(find.from, find.to)]); if (mine !== asked || !err.isConnected) return; } catch (e) { if (!err.isConnected) return; err.textContent = e.message; film?.dock(true); return false; }
    state = rooms.map(r => { const a = free.find(x => x.roomId === r.id); return { ...r, ...a, fits: r.sleeps >= find.guests }; });
    const good = state.filter(r => r.free && r.fits), n = H.num(find.to) - H.num(find.from), sorted = [...good, ...state.filter(r => !good.includes(r))];
    $('#count').textContent = good.length ? `${plural(good.length, 'room')} free` : 'Every window is dark'; $('#none').hidden = !!good.length;
    $('#stay').textContent = `${span(find.from, find.to)}, ${plural(n, 'night')} for ${plural(find.guests, 'guest')}. Breakfast is included, and the price you see is all you pay.`;
    $('#pill').innerHTML = `<span>${span(find.from, find.to)}, ${plural(find.guests, 'guest')}</span><em>Change</em>`;
    film?.lights(Object.fromEntries(state.map(r => [r.id, r.free])), good.map(r => r.id));
    if (!box.children.length) box.innerHTML = rooms.map(r => `<article class="room off" data-room="${r.id}"><div class="window"><div class="frame"><div class="glass"><img src="img/room-${r.id}.webp" alt="" loading="lazy"></div><i class="shut l"></i><i class="shut r"></i><p class="card-tag"></p></div><div class="sill"></div></div><h3>${esc(r.name)}</h3><p class="soft">${ABOUT[r.id] || ''} Sleeps ${r.sleeps}.</p><div class="go"></div></article>`).join('');
    const cards = new Map($$('.room', box).map(c => [c.dataset.room, c])), before = new Map([...cards].map(([k, c]) => [k, c.getBoundingClientRect().left]));
    const moved = sorted.some((r, i) => box.children[i] !== cards.get(r.id)); if (moved) box.scrollLeft = 0;
    sorted.forEach((r, i) => { const c = cards.get(r.id), on = good.includes(r), go = $('.go', c); if (box.children[i] !== c) box.insertBefore(c, box.children[i]);
      c.classList.toggle('off', !on);
      if (on) { if (!$('.price', go)) { go.innerHTML = `<p><span class="price"></span><span class="soft nights"></span></p><button class="lamp" data-book="${r.id}">Book</button>`; $('button', go).setAttribute('aria-label', `Book ${r.name}`); $('button', go).onclick = () => details(state.find(x => x.id === r.id)); } roll($('.price', go), r.total); $('.nights', go).textContent = `for ${plural(n, 'night')}`; }
      else { go.innerHTML = ''; $('.card-tag', c).textContent = r.free ? `Sleeps ${r.sleeps}, too small for ${find.guests}` : r.closed ? 'Closed for now' : 'Taken on these dates'; }
      $('.window', c).onclick = on ? () => details(state.find(x => x.id === r.id)) : null; });
    if (moved) box.scrollLeft = 0;
    if (!still && box.dataset.on) for (const [k, c] of cards) { const d = before.get(k) - c.getBoundingClientRect().left; if (Math.abs(d) > 2) c.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    if (box.dataset.on) sorted.forEach(r => $('.window', cards.get(r.id)).classList.toggle('open', good.includes(r)));
    else { box.dataset.on = 1; const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const c = e.target.closest('.room'); $('.window', c).classList.toggle('open', !c.classList.contains('off')); }), { threshold: still ? 0 : .35 }); $$('.window', box).forEach((w, i) => { w.style.setProperty('--d', Math.min(i, 2) * .12 + 's'); io.observe(w); }); }
    return true;
  }
  const stayLines = (r, from, to) => {
    const all = H.nights(from, to), we = all.filter(H.isWeekend).length, wk = all.length - we;
    return `${wk ? `<dt>${plural(wk, 'weekday night')} at ${rs(r.weekday)}</dt><dd>${rs(wk * r.weekday)}</dd>` : ''}${we ? `<dt>${plural(we, 'weekend night')} at ${rs(r.weekend)}</dt><dd>${rs(we * r.weekend)}</dd>` : ''}`;
  };
  function details(r) {
    const s = { ...find };
    open(`${top(r.name)}<p class="lead">${day(s.from)}, 1 pm to ${day(s.to)}, 11 am, for ${plural(s.guests, 'guest')}.</p><dl class="sum">${stayLines(r, s.from, s.to)}<dt class="t">Total</dt><dd class="t">${rs(r.total)}</dd></dl>
      <form novalidate><label>Your name<input id="b-name" autocomplete="name" maxlength="80"></label><label>Mobile number<input id="b-phone" type="tel" inputmode="tel" autocomplete="tel-national"></label><p class="err" role="alert"></p><button class="lamp latch">Hold this room</button><p class="soft">It stays yours for 10 minutes while you pay.</p></form>`, r);
    $('form', sheet).onsubmit = async e => {
      e.preventDefault(); const name = $('#b-name').value, phone = $('#b-phone').value;
      const out = await run($('form button', sheet), async () => { payment(await db.hold({ roomId: r.id, ...s, name, phone }), phone, r); }, $('.err', sheet));
      if (!out) return; $('#b-name')?.setAttribute('aria-invalid', out.code === 'bad_name'); $('#b-phone')?.setAttribute('aria-invalid', out.code === 'bad_phone');
      if (out.code === 'room_taken') { $('form', sheet).innerHTML = `<p class="err" role="alert">${esc(out.message)}</p><button type="button" data-close>See other free rooms</button>`; }
    };
  }
  function payment(b, phone, r) {
    const adv = H.advance(b.total);
    open(`${top('It’s yours for 10 minutes')}<p class="lead">${esc(r.name)}, ${day(b.from)} to ${day(b.to)}.</p>
      <fieldset class="pick"><legend >How much would you like to pay now?</legend><label><input type="radio" name="amt" value="full" checked> <span>All of it, <b>${rs(b.total)}</b></span></label><label><input type="radio" name="amt" value="adv"> <span>${rs(adv)} now, ${rs(b.total - adv)} when you arrive</span></label></fieldset>
      <p class="err" role="alert"></p><button class="lamp latch" id="pay-ok"></button><button class="text" id="pay-bad">Test a payment that fails</button><p class="soft">This is a test payment. No money moves and no card is asked for.</p>`, r);
    $('.look .frame', sheet).insertAdjacentHTML('beforeend', '<p class="left pane" id="left" role="timer"></p>');
    const amount = () => $('[name=amt]:checked', sheet).value === 'full', label = () => $('#pay-ok').textContent = `Pay ${rs(amount() ? b.total : adv)}`; label();
    $$('[name=amt]', sheet).forEach(i => i.onchange = label);
    const go = ok => async e => { const x = await run(e.currentTarget, async () => { showBooking(await db.pay(b.ref, phone, amount(), ok), phone, true); }, $('.err', sheet)); if (x?.code === 'hold_ended') { $('#pay-ok').remove(); $('#pay-bad').remove(); } };
    $('#pay-ok').onclick = go(true); $('#pay-bad').onclick = go(false);
    const count = () => { const s = Math.max(0, Math.round((b.expiresAt - Date.now()) / 1000)), l = $('#left'); if (!l) return; l.style.setProperty('--k', s / 600); l.textContent = s ? `Held for ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Time is up'; if (!s) { clearInterval(tick); $('.look', sheet).classList.remove('open'); $('.err', sheet).textContent = 'The 10 minutes ran out. Close this and choose the room again.'; } };
    count(); tick = setInterval(count, 1000);
  }
  const message = b => `Namaste ${b.name.split(' ')[0]}, your room at Kitaki farm stay is booked.\n${roomOf(b.roomId).name}, ${day(b.from)} (from 1 pm) to ${day(b.to)} (by 11 am), ${plural(b.guests, 'guest')}.\n${b.total > b.paid ? `Paid ${rs(b.paid)}, ${rs(b.total - b.paid)} due on arrival.` : `Paid in full, ${rs(b.paid)}.`}\nBooking code ${b.ref}.`;
  function showBooking(b, phone, fresh) {
    const off = b.status === 'CANCELLED', held = b.status === 'HELD', back = H.refundOf(b.paid, H.today(), b.from);
    if (held) return payment(b, phone, roomOf(b.roomId));
    if (b.status === 'EXPIRED') throw new Error('That hold ran out before payment, so there is no booking. Nothing was charged.');
    open(`${top(off ? 'Booking cancelled' : fresh ? 'Your light is on' : 'Your booking')}<p class="code" id="ref">${b.ref}</p><p class="lead">${fresh ? 'Booked. ' : ''}${esc(roomOf(b.roomId).name)}, ${day(b.from)} to ${day(b.to)}.</p>
      <dl class="sum"><dt>Total</dt><dd>${rs(b.total)}</dd><dt>Paid</dt><dd>${rs(b.paid)}</dd>${off ? `<dt class="t">Refund</dt><dd class="t">${rs(b.refund)}</dd>` : b.total > b.paid ? `<dt class="t">To pay on arrival</dt><dd class="t">${rs(b.total - b.paid)}</dd>` : ''}</dl>
      ${off ? '<p>The room is free for someone else now.</p>' : `${fresh ? `<div><p class="soft">In the real version you would get this on WhatsApp:</p><p class="msg">${esc(message(b))}</p></div>` : ''}<p class="err" role="alert"></p><div class="row">${b.arrived ? '' : '<button class="plain" id="cancel">Cancel booking</button>'}<button data-close>Done</button></div>`}`, roomOf(b.roomId));
    const look = $('.look', sheet); if (fresh) look.classList.add('won'); if (off) frame2(() => look.classList.remove('open'));
    const c = $('#cancel'); if (c) c.onclick = () => { if (!c.dataset.sure) { c.dataset.sure = 1; c.className = 'danger'; c.textContent = `Yes, cancel and refund ${rs(back)}`; return; } run(c, async () => showBooking(await db.cancel(b.ref, phone), phone), $('.err', sheet)); };
  }

  // Owner
  async function owner() {
    if (!signedIn) {
      view.innerHTML = `<div class="after pin-page"><img src="img/day-night.webp" alt=""><form class="pin pane" novalidate><h2>Owner sign in</h2><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label><p class="err" role="alert"></p><button class="lamp latch">Sign in</button><p class="soft">For this demo the PIN is 2468.</p></form></div>`;
      $('.pin').onsubmit = e => { e.preventDefault(); run($('.pin button'), async () => { await db.login($('#pin').value); signedIn = true; await owner(); }, $('.pin .err')); }; return;
    }
    const mine = ++asked; let all; try { [rooms, all] = await Promise.all([db.rooms(), db.all()]); } catch (e) { if (e.code === 'sign_in') { signedIn = false; return owner(); } view.innerHTML = `<div class="wrap own"><p class="err">${esc(e.message)}</p><button id="again">Try again</button></div>`; $('#again').onclick = owner; return; }
    if (mine !== asked || page() !== 'owner') return; // a newer screen has been asked for
    const names = { today: 'Today', calendar: 'Calendar', rooms: 'Rooms', month: 'Money' };
    const keep = $('.cal')?.scrollLeft || 0;
    view.innerHTML = `<div class="own-page"><div class="wrap own"><header><div><p class="soft">${fmt(H.today(), { weekday: 'long', day: 'numeric', month: 'long' })}</p><h2>Kitaki <span lang="kn">ಕಿಟಕಿ</span></h2></div><button id="add">Add a booking</button></header>
      <div class="tabs" role="tablist">${Object.entries(names).map(([k, v]) => `<button role="tab" id="t-${k}" aria-selected="${k === tab}" data-tab="${k}">${v}</button>`).join('')}</div><div id="pane" role="tabpanel" aria-labelledby="t-${tab}">${{ today: paneToday, calendar: paneCal, rooms: paneRooms, month: paneMoney }[tab](all)}</div></div></div>`;
    $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; owner().then(() => $('#t-' + tab)?.focus({ preventScroll: true })); });
    $('#add').onclick = () => adding({ from: H.today() });
    $$('[data-ref]').forEach(b => b.onclick = () => manage(all.find(x => x.ref === b.dataset.ref)));
    $$('[data-act]').forEach(b => b.onclick = () => run(b, async () => { await db.act(b.dataset.on, b.dataset.act); b.closest('li')?.classList.add('gone'); await wait(180); toast(b.dataset.act === 'arrived' ? 'Marked as arrived' : 'Balance marked as paid'); await owner(); }));
    $$('[data-cell]').forEach(b => b.onclick = () => { const [roomId, from] = b.dataset.cell.split('|'); adding({ roomId, from }); });
    $$('[data-move]').forEach(b => b.onclick = () => { calStart = b.dataset.move === '0' ? H.today() : H.add(calStart, +b.dataset.move); owner(); });
    if ($('.cal')) $('.cal').scrollLeft = keep;
    $$('.rate').forEach(f => f.onsubmit = e => { e.preventDefault(); run($('button', f), async () => { await db.price(f.dataset.room, { weekday: +f.weekday.value, weekend: +f.weekend.value, closed: f.closed.checked }); toast(`${roomOf(f.dataset.room).name} saved`); }, $('.err', f)); });
  }
  const live = b => b.status === 'CONFIRMED';
  const item = (b, act) => `<li><p><b>${esc(b.name)}</b>, ${plural(b.guests, 'guest')}</p><p class="soft">${esc(roomOf(b.roomId).name)}, until ${day(b.to)}. ${b.total > b.paid ? `<span class="due">${rs(b.total - b.paid)} due</span>` : '<span class="ok">Paid</span>'}</p><div class="act">${act}</div></li>`;
  function paneToday(all) {
    const t = H.today(), here = all.filter(live), coming = here.filter(b => b.from === t && !b.arrived), staying = here.filter(b => b.arrived && b.to > t), leaving = here.filter(b => b.to === t && b.arrived);
    const late = here.filter(b => b.from < t && b.to > t && !b.arrived), taken = all.filter(b => ['CONFIRMED', 'BLOCKED', 'HELD'].includes(b.status) && b.from <= t && b.to > t).length;
    const due = [...coming, ...late, ...staying, ...leaving].reduce((s, b) => s + b.total - b.paid, 0), more = b => `<button class="plain" data-ref="${b.ref}">Open</button>`;
    const group = (h, l, act, none) => `<div><h3>${h}</h3>${l.length ? `<ul class="list">${l.map(b => item(b, act(b))).join('')}</ul>` : `<p class="soft list">${none}</p>`}</div>`;
    const next = here.filter(b => b.from > t).slice(0, 4);
    return `<dl class="stat"><div class="lit"><dt>Free tonight</dt><dd id="free">${rooms.filter(r => !r.closed).length - taken}</dd></div><div><dt>Arriving</dt><dd id="coming">${coming.length + late.length}</dd></div><div><dt>To collect</dt><dd>${rs(due)}</dd></div></dl><div class="cols">`
      + group('Arriving today', [...late, ...coming], b => `<button data-act="arrived" data-on="${b.ref}">Arrived</button>`, 'Nobody else is due today.')
      + group('Staying', staying, b => b.total > b.paid ? `<button data-act="settle" data-on="${b.ref}">Mark paid</button>` : more(b), 'No guests in the house.')
      + group('Leaving today', leaving, b => b.total > b.paid ? `<button data-act="settle" data-on="${b.ref}">Mark paid</button>` : more(b), 'Nobody leaves today.')
      + `<div><h3>Coming up</h3>${next.length ? `<ul class="list">${next.map(b => `<li><p><b>${esc(b.name)}</b>, ${day(b.from)}</p><p class="soft">${esc(roomOf(b.roomId).name)}, ${plural(H.num(b.to) - H.num(b.from), 'night')}</p><div class="act">${more(b)}</div></li>`).join('')}</ul>` : '<p class="soft list">No later bookings yet.</p>'}</div></div>`;
  }
  function paneCal(all) {
    const days = Array.from({ length: 14 }, (_, i) => H.add(calStart, i)), end = H.add(calStart, 14), on = all.filter(b => b.status !== 'CANCELLED');
    const row = r => { let out = '', d = calStart; while (d < end) { const b = on.find(x => x.roomId === r.id && x.from <= d && x.to > d);
      if (b) { const stop = b.to < end ? b.to : end, span = H.num(stop) - H.num(d); out += `<td colspan="${span}"><button class="bk ${b.status}" data-ref="${b.ref}" title="${esc(b.name)}">${esc(b.name)}</button></td>`; d = stop; }
      else { out += `<td class="${H.isWeekend(d) ? 'we' : ''}">${d < H.today() ? '<span class="was"></span>' : `<button data-cell="${r.id}|${d}" aria-label="${esc(r.name)}, ${day(d)}, free">+</button>`}</td>`; d = H.add(d, 1); } } return `<tr><th scope="row">${esc(r.name)}</th>${out}</tr>`; };
    return `<div class="row"><button class="plain" data-move="-7">Earlier</button><button class="plain" data-move="0">Today</button><button class="plain" data-move="7">Later</button></div>
      <div class="cal" tabindex="0" aria-label="Calendar, scroll sideways"><table><thead><tr><th>${fmt(calStart, { month: 'long' })}</th>${days.map(d => `<th scope="col" class="${H.isWeekend(d) ? 'we' : ''}">${fmt(d, { weekday: 'short' })}<br><b>${fmt(d, { day: 'numeric' })}</b></th>`).join('')}</tr></thead><tbody>${rooms.map(row).join('')}</tbody></table></div>
      <p class="key"><span><i style="background:var(--lamp)"></i>Lit, still free</span><span><i style="background:#3c5f9e"></i>Booked, curtains drawn</span><span><i style="background:#ffcb7c"></i>Being paid for</span><span><i style="background:var(--shutter)"></i>Closed by you</span></p><p class="soft">Tap a lit window to add a phone booking or close the room.</p>`;
  }
  const paneRooms = () => `<p class="soft">Guests see a new price straight away. Bookings already made keep their old price.</p>` + rooms.map(r => `<form class="rate" data-room="${r.id}" novalidate><h3>${esc(r.name)}</h3><div class="pair"><label>Sunday to Thursday, ₹<input name="weekday" id="wd-${r.id}" type="number" inputmode="numeric" value="${r.weekday}"></label><label>Friday and Saturday, ₹<input name="weekend" id="we-${r.id}" type="number" inputmode="numeric" value="${r.weekend}"></label></div><label class="chk"><input type="checkbox" name="closed" id="cl-${r.id}" ${r.closed ? 'checked' : ''}> Stop taking bookings for this room</label><p class="err" role="alert"></p><button>Save</button></form>`).join('');
  function paneMoney(all) {
    const l = all.filter(live), site = l.filter(b => b.source === 'site'), sum = (a, k) => a.reduce((s, b) => s + b[k], 0), fee = 18, value = sum(l, 'total');
    return `<dl class="stat"><div><dt>Booked</dt><dd>${rs(value)}</dd></div><div><dt>Received</dt><dd>${rs(sum(l, 'paid'))}</dd></div><div><dt>Still due</dt><dd>${rs(value - sum(l, 'paid'))}</dd></div></dl>
      <h3>What booking direct saved</h3><p>If these ${l.length} stays had come through a booking platform charging ${fee}%, the fee would have been <b>${rs(Math.round(value * fee / 100))}</b>.</p><p class="soft">18% is an example. We would use the rate on your own platform bills.</p><br><h3>Where bookings came from</h3><dl class="sum"><dt>This website</dt><dd>${plural(site.length, 'stay')}, ${rs(sum(site, 'total'))}</dd><dt>Phone and walk-in</dt><dd>${plural(l.length - site.length, 'stay')}, ${rs(value - sum(site, 'total'))}</dd></dl>`;
  }
  function manage(b) {
    const blk = b.status === 'BLOCKED', held = b.status === 'HELD', due = b.total - b.paid;
    open(`${top(b.name)}<p>${esc(roomOf(b.roomId).name)}, ${day(b.from)} to ${day(b.to)}${blk ? '.' : `, ${plural(b.guests, 'guest')}.`}</p>${blk ? '' : `<dl class="sum"><dt>Mobile</dt><dd>${esc(b.phone)}</dd><dt>Code</dt><dd>${b.ref}</dd><dt>Total</dt><dd>${rs(b.total)}</dd><dt>Paid</dt><dd>${rs(b.paid)}</dd><dt class="t">Due</dt><dd class="t">${rs(due)}</dd></dl>`}
      ${held ? '<p class="note">This guest is paying now. The room frees itself if they do not finish within 10 minutes.</p>' : ''}${live(b) ? `<div><p class="soft">Message for the guest</p><p class="msg">${esc(message(b))}</p></div>` : ''}<p class="err" role="alert"></p>
      <div class="row">${live(b) ? '<button class="plain" id="copy">Copy message</button>' : ''}${live(b) && !b.arrived && b.from <= H.today() ? '<button id="m-arrived">Arrived</button>' : ''}${live(b) && due ? '<button id="m-settle">Mark paid</button>' : ''}<button class="danger" id="m-cancel">${blk ? 'Open the room again' : 'Cancel booking'}</button></div>`);
    $('#copy') && ($('#copy').onclick = async () => { try { await navigator.clipboard.writeText(message(b)); $('#copy').textContent = 'Copied'; } catch { $('.err', sheet).textContent = 'Copying is not allowed here. Press and hold the message instead.'; } });
    const act = (id, what) => { const x = $(id); if (x) x.onclick = () => { if (what === 'cancel' && !blk && !x.dataset.sure) { x.dataset.sure = 1; x.textContent = b.paid ? `Yes, cancel and refund ${rs(b.paid)}` : 'Yes, cancel it'; return; } run(x, async () => { await db.act(b.ref, what); close(); toast('Saved'); }, $('.err', sheet)); }; };
    act('#m-arrived', 'arrived'); act('#m-settle', 'settle'); act('#m-cancel', 'cancel');
  }
  function adding({ roomId, from }) {
    open(`${top('Add to the calendar')}<form novalidate><fieldset class="pick"><legend class="soft">What is it?</legend><label><input type="radio" name="kind" value="phone" checked> Phone or walk-in booking</label><label><input type="radio" name="kind" value="block"> Close the room for a while</label></fieldset>
      <label>Room<select id="a-room">${rooms.map(r => `<option value="${r.id}" ${r.id === roomId ? 'selected' : ''}>${esc(r.name)}, sleeps ${r.sleeps}</option>`).join('')}</select></label><div class="pair"><label>From<input type="date" id="a-from" min="${H.today()}" value="${from}"></label><label>Until<input type="date" id="a-to" value="${H.add(from, 1)}"></label></div>
      <label id="n-label"><span>Guest name</span><input id="a-name" maxlength="80" autocomplete="off"></label><div class="pair ph"><label>Mobile number<input id="a-phone" type="tel" inputmode="tel" autocomplete="off"></label><label>Guests<input id="a-guests" type="number" inputmode="numeric" min="1" value="2"></label></div><label class="ph">Paid so far, ₹<input id="a-paid" type="number" inputmode="numeric" min="0" value="0"></label><p class="err" role="alert"></p><button>Save</button></form>`);
    const block = () => $('[name=kind]:checked', sheet).value === 'block', v = id => $(id).value;
    $$('[name=kind]', sheet).forEach(i => i.onchange = () => { $$('.ph', sheet).forEach(e => e.hidden = block()); $('#n-label span').textContent = block() ? 'Reason' : 'Guest name'; });
    $('#a-from').onchange = () => { if (v('#a-from') && v('#a-to') <= v('#a-from')) $('#a-to').value = H.add(v('#a-from'), 1); };
    $('form', sheet).onsubmit = e => { e.preventDefault(); run($('form>button', sheet), async () => {
      const s = { roomId: v('#a-room'), from: v('#a-from'), to: v('#a-to'), name: v('#a-name'), phone: v('#a-phone'), guests: +v('#a-guests'), paid: +v('#a-paid') };
      await (block() ? db.block({ roomId: s.roomId, from: s.from, to: s.to, name: s.name }) : db.addPhone(s)); close(); toast('Saved'); }, $('.err', sheet)); };
  }

  // Clash
  function clash() {
    view.innerHTML = `<section class="clash"><div class="wrap"><h2>Two guests, one room</h2><p class="lead">Both press Book at the same moment, for the same room and dates. Only one should get it, and the other should hear why.</p><div class="race"><div class="phone" id="p0" aria-live="polite"><div><h3>Anita's phone</h3><p>Ready</p></div></div><div class="phone" id="p1" aria-live="polite"><div><h3>Rahul's phone</h3><p>Ready</p></div></div></div>
      <div class="row"><button class="lamp latch" id="race">Both press Book</button><button class="plain" id="reset">Reset the demo</button></div><p class="soft" style="margin-top:20px">${db.where === 'server' ? 'This is running against the real server. The database allows one booking for each room and night, so a second one cannot be saved.' : 'This copy runs inside your browser with the same rules. In the server version the database itself refuses the second booking, tested with 50 guests at once.'}</p></div></section>`;
    $('#race').onclick = e => run(e.currentTarget, async () => {
      rooms = await db.rooms(); let from = H.add(H.today(), 30), r;
      for (let i = 0; i < 300 && !r; i++, from = r ? from : H.add(from, 1)) { const f = await db.availability(from, H.add(from, 2)); r = rooms.find(x => f.some(a => a.roomId === x.id && a.free)); }
      if (!r) throw new Error('Every room is full. Reset the demo and try again.');
      const to = H.add(from, 2), who = ['Anita', 'Rahul']; who.forEach((_, i) => { const p = $('#p' + i); p.className = 'phone'; p.firstElementChild.lastElementChild.textContent = 'Booking…'; });
      const order = Math.random() < .5 ? [0, 1] : [1, 0];
      const done = await Promise.allSettled(order.map(i => db.hold({ roomId: r.id, from, to, guests: 1, name: who[i], phone: '900000001' + i })));
      order.forEach((i, k) => { const p = $('#p' + i), d = done[k], ok = d.status === 'fulfilled'; p.className = 'phone ' + (ok ? 'won' : 'lost'); p.firstElementChild.lastElementChild.textContent = ok ? `${r.name}, ${day(from)} to ${day(to)}. Held for 10 minutes, code ${d.value.ref}.` : `${d.reason.message} Next, this guest sees the rooms that are still free.`; });
    });
    $('#reset').onclick = e => run(e.currentTarget, async () => { await db.reset(); toast('Demo reset. Sample bookings are back.'); if (page() === 'clash') clash(); });
  }

  const pages = { guest, owner, clash }, page = () => pages[location.hash.slice(1)] ? location.hash.slice(1) : 'guest';
  let shown;
  /* Called on navigation and after a sheet closes; the guest page only refreshes its rooms so nothing typed is lost. */
  async function draw() {
    const p = page(), move = shown && shown !== p, curtain = $('.curtain');
    $$('.demo a').forEach(a => a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); slide();
    if (p === 'guest' && shown === p) return list();
    if (move && !still) { curtain.className = 'curtain shutting'; await wait(300); if (page() !== p) return; }
    if (shown !== p) scrollTo(0, 0); shown = p; if (p !== 'guest') film?.close(); await pages[p]();
    if (move && !still) { curtain.className = 'curtain opening'; await wait(760); if (curtain.className.endsWith('opening')) curtain.className = 'curtain'; }
  }
  const slide = () => { const a = $('.demo [aria-current]'), i = $('.demo i'); if (!a) return; i.style.setProperty('--l', a.offsetLeft + 'px'); i.style.setProperty('--w', a.offsetWidth + 'px'); };
  addEventListener('resize', slide); document.fonts?.ready.then(slide);
  addEventListener('hashchange', () => { if (sheet.open) sheet.close(); draw(); });
  addEventListener('visibilitychange', () => { if (!document.hidden && !sheet.open && shown !== 'clash' && (shown === 'guest' || tab !== 'rooms')) draw(); });
  rooms = await db.rooms(); draw();
})();
