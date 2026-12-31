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
    pepper: 'Ground floor, opens on the verandah. One double bed.', cardamom: 'Ground floor, beside the front door. One double bed.',
    jackfruit: 'The widest window in the house. One double and one single bed.', attic: 'Under the roof tiles, up a steep stair. Two double beds.',
    cottage: 'The old coffee store, on its own across the yard. Two double beds and a small kitchen.'
  };
  let rooms = [], find = { from: H.add(H.today(), 4), to: H.add(H.today(), 6), guests: 2 }, signedIn = false, asked = 0, tab = 'today', calStart = H.today(), tick, toastTimer;

  const toast = t => { toastBox.textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => toastBox.textContent = '', 3500); };
  const roomOf = id => rooms.find(r => r.id === id) || { name: id };
  const open = html => { clearInterval(tick); sheet.innerHTML = `<div class="sheet">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
  const top = t => `<header><h2 id="sheet-title">${esc(t)}</h2><button class="x" data-close aria-label="Close">×</button></header>`;
  const close = () => { clearInterval(tick); sheet.close(); };
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) close(); });
  sheet.addEventListener('close', () => { clearInterval(tick); draw(); });
  /* Runs an action once, shows its refusal beside it, and always gives the button back. */
  async function run(btn, work, out) {
    if (btn.disabled) return; btn.disabled = true; if (out) out.textContent = '';
    try { return await work(); }
    catch (e) { if (e.code === 'sign_in') { signedIn = false; close(); } if (out) out.textContent = e.message; else toast(e.message); return e; }
    finally { btn.disabled = false; }
  }

  // Guest
  const houseSvg = () => `<svg id="house" viewBox="${matchMedia("(min-width:760px)").matches ? "-430 -60 1475 760" : "250 -400 760 1100"}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Farmhouse at dusk. Free rooms have a light in the window.">${HOUSE}</svg>`;
  function guest() {
    view.innerHTML = `<div class="hero">${houseSvg()}<header><div class="wrap"><h1><span>Kitaki</span> <span lang="kn">ಕಿಟಕಿ</span></h1>
      <p class="sub">See a light, book your stay</p><p lang="kn" class="kn">ಬೆಳಕು ಕಂಡರೆ, ಕೋಣೆ ನಿಮ್ಮದು</p><p id="lights">Kitaki means “window” in Kannada. If a window is lit, that room is free for your dates at our farm in Coorg.</p></div></header></div>
    <div class="search"><div class="wrap"><form id="search" novalidate><label>Arriving<input id="from" type="date" required></label><label>Leaving<input id="to" type="date" required></label>
      <label class="g">Guests<select id="guests">${[1, 2, 3, 4].map(n => `<option>${n}</option>`).join('')}</select></label><button class="lamp g">Show free rooms</button></form><p class="err" id="search-err" role="alert"></p></div></div>
    <section id="rooms"><div class="wrap"><h2 id="count">Checking rooms</h2><p class="soft">Breakfast is included. The price below is everything you pay.</p><div class="rooms" id="list"></div></div></section>
    <section class="band"><div class="wrap two"><div><h2>What a day is like</h2></div><div><p>Coffee is on the verandah from six. After breakfast you can walk the estate with whoever is working that morning, or do nothing at all.</p><p>Lunch and dinner are cooked if you ask by ten. It is what the house eats: rice, a vegetable from the garden, a curry, and jackfruit when the tree allows it.</p></div></div></section>
    <section><div class="wrap two"><div><h2>Good to know</h2></div><dl class="facts"><div><dt>Arriving and leaving</dt><dd>Rooms are ready at 1 pm and free up at 11 am.</dd></div><div><dt>If you need to cancel</dt><dd>Full refund up to 7 days before you arrive, half up to 2 days before. After that there is no refund.</dd></div><div><dt>The last kilometre</dt><dd>It is an estate road. A small car manages; go slowly in the rain.</dd></div><div><dt>Phone signal</dt><dd>Weak in the rooms, fine at the gate. There is Wi-Fi in the main house.</dd></div></dl></div></section>
    <section class="band"><div class="wrap two"><div><h2>Already booked?</h2><p class="soft">See your booking or cancel it here.</p></div><form id="lookup" novalidate><label>Booking code<input id="l-ref" autocomplete="off" autocapitalize="characters" placeholder="KT…"></label><label>Mobile number<input id="l-phone" type="tel" inputmode="tel"></label><button>Find my booking</button><p class="err" role="alert"></p></form></div></section>
    <footer><div class="wrap"><p>Kitaki is a made-up farm stay. No room, guest or payment here is real.</p><p>Built by Sanjay Kumar S, Idharyn Labs. <a href="https://sanjay-kumar-s.netlify.app/freelance/">Want one for your homestay?</a></p></div></footer>`;
    const f = $('#from'), t = $('#to');
    f.min = H.today(); f.value = find.from; t.min = H.add(find.from, 1); t.value = find.to; $('#guests').value = find.guests;
    f.onchange = () => { if (!f.value) return; t.min = H.add(f.value, 1); if (t.value <= f.value) t.value = H.add(f.value, 1); };
    $('#search').onsubmit = async e => { e.preventDefault(); find = { from: f.value, to: t.value, guests: +$('#guests').value }; if (await list()) $('#rooms').scrollIntoView(); };
    $('#lookup').onsubmit = e => { e.preventDefault(); run($('#lookup button'), async () => showBooking(await db.find($('#l-ref').value, $('#l-phone').value), $('#l-phone').value), $('#lookup .err')); };
    return list();
  }
  async function list() {
    const err = $('#search-err'); if (!err) return; err.textContent = '';
    let free; try { const mine = ++asked; [rooms, free] = await Promise.all([db.rooms(), db.availability(find.from, find.to)]); if (mine !== asked || !err.isConnected) return; } catch (e) { if (!err.isConnected) return; err.textContent = e.message; $('#count').textContent = 'Choose your dates'; $('#list').innerHTML = ''; $$('#house .win').forEach(w => w.classList.remove('lit')); return false; }
    const state = rooms.map(r => { const a = free.find(x => x.roomId === r.id); return { ...r, ...a, fits: r.sleeps >= find.guests }; });
    const good = state.filter(r => r.free && r.fits), n = H.num(find.to) - H.num(find.from);
    $('#count').textContent = good.length ? `${plural(good.length, 'room')} free, ${day(find.from)} to ${day(find.to)}` : 'No rooms free for those dates';
    $$('#house .win').forEach(w => w.classList.toggle('lit', state.some(r => r.id === w.dataset.room && r.free)));
    $('#list').innerHTML = (good.length ? '' : '<p>Try leaving a day earlier, or moving the stay by a night or two.</p>') + [...good, ...state.filter(r => !good.includes(r))].map(r => {
      const on = good.includes(r);
      return `<article class="room${on ? '' : ' off'}" data-room="${r.id}"><svg viewBox="${CROPS[r.id]}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="crop">${HOUSE}</svg><h3>${esc(r.name)}</h3><p class="soft">${ABOUT[r.id] || ''} Sleeps ${r.sleeps}.</p>
      <div class="go">${on ? `<p><span class="price">${rs(r.total)}</span> <span class="soft">for ${plural(n, 'night')}</span></p><button data-book="${r.id}">Book this room</button>` : `<p class="soft">${r.free ? 'Too small for ' + find.guests : r.closed ? 'Closed at the moment' : 'Taken on these dates'}</p>`}</div></article>`;
    }).join('');
    $$('#list .room').forEach(a => { const s = $('svg', a), w = $(`.win[data-room="${a.dataset.room}"]`, s); s.querySelectorAll('defs').forEach(d => d.remove()); if (!a.classList.contains('off')) w.classList.add('lit'); });
    $$('[data-book]').forEach(b => b.onclick = () => details(state.find(r => r.id === b.dataset.book)));
    return true;
  }
  const stayLines = (r, from, to) => {
    const all = H.nights(from, to), we = all.filter(H.isWeekend).length, wk = all.length - we;
    return `${wk ? `<dt>${plural(wk, 'weekday night')} at ${rs(r.weekday)}</dt><dd>${rs(wk * r.weekday)}</dd>` : ''}${we ? `<dt>${plural(we, 'weekend night')} at ${rs(r.weekend)}</dt><dd>${rs(we * r.weekend)}</dd>` : ''}`;
  };
  function details(r) {
    const s = { ...find };
    open(`${top(r.name)}<p>${day(s.from)}, 1 pm to ${day(s.to)}, 11 am. ${plural(s.guests, 'guest')}.</p><dl class="sum">${stayLines(r, s.from, s.to)}<dt class="t">Total</dt><dd class="t">${rs(r.total)}</dd></dl>
      <form novalidate><label>Your name<input id="b-name" autocomplete="name" maxlength="80"></label><label>Mobile number<input id="b-phone" type="tel" inputmode="tel" autocomplete="tel-national"></label><p class="err" role="alert"></p><button>Hold this room</button><p class="soft">We keep it for you for 10 minutes while you pay.</p></form>`);
    $('form', sheet).onsubmit = async e => {
      e.preventDefault(); const name = $('#b-name').value, phone = $('#b-phone').value;
      const out = await run($('form button', sheet), async () => { payment(await db.hold({ roomId: r.id, ...s, name, phone }), phone, r); }, $('.err', sheet));
      if (!out) return; $('#b-name')?.setAttribute('aria-invalid', out.code === 'bad_name'); $('#b-phone')?.setAttribute('aria-invalid', out.code === 'bad_phone');
      if (out.code === 'room_taken') { $('form', sheet).innerHTML = `<p class="err" role="alert">${esc(out.message)}</p><button type="button" data-close>See other free rooms</button>`; }
    };
  }
  function payment(b, phone, r) {
    const adv = H.advance(b.total);
    open(`${top('Pay for your stay')}<p class="note" id="left"></p><p>${esc(r.name)}, ${day(b.from)} to ${day(b.to)}.</p>
      <fieldset class="pick"><legend class="soft">How much now?</legend><label><input type="radio" name="amt" value="full" checked> <span>All of it, <b>${rs(b.total)}</b></span></label><label><input type="radio" name="amt" value="adv"> <span>${rs(adv)} now, ${rs(b.total - adv)} when you arrive</span></label></fieldset>
      <p class="err" role="alert"></p><button class="lamp" id="pay-ok"></button><button class="text" id="pay-bad">Test a payment that fails</button><p class="soft">This is a test payment. No money moves and no card is asked for.</p>`);
    const amount = () => $('[name=amt]:checked', sheet).value === 'full', label = () => $('#pay-ok').textContent = `Pay ${rs(amount() ? b.total : adv)}`; label();
    $$('[name=amt]', sheet).forEach(i => i.onchange = label);
    const go = ok => async e => { const x = await run(e.currentTarget, async () => { showBooking(await db.pay(b.ref, phone, amount(), ok), phone, true); }, $('.err', sheet)); if (x?.code === 'hold_ended') { $('#pay-ok').remove(); $('#pay-bad').remove(); } };
    $('#pay-ok').onclick = go(true); $('#pay-bad').onclick = go(false);
    const count = () => { const s = Math.max(0, Math.round((b.expiresAt - Date.now()) / 1000)); $('#left').textContent = s ? `The room is held for you for ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'The 10 minutes ran out. Close this and choose the room again.'; if (!s) clearInterval(tick); };
    count(); tick = setInterval(count, 1000);
  }
  const message = b => `Namaste ${b.name.split(' ')[0]}, your room at Kitaki farm stay is booked.\n${roomOf(b.roomId).name}, ${day(b.from)} (from 1 pm) to ${day(b.to)} (by 11 am), ${plural(b.guests, 'guest')}.\n${b.total > b.paid ? `Paid ${rs(b.paid)}, ${rs(b.total - b.paid)} due on arrival.` : `Paid in full, ${rs(b.paid)}.`}\nBooking code ${b.ref}.`;
  function showBooking(b, phone, fresh) {
    const off = b.status === 'CANCELLED', held = b.status === 'HELD', back = H.refundOf(b.paid, H.today(), b.from);
    if (held) return payment(b, phone, roomOf(b.roomId));
    if (b.status === 'EXPIRED') throw new Error('That hold ran out before payment, so there is no booking. Nothing was charged.');
    open(`${top(off ? 'Booking cancelled' : fresh ? 'Your room is booked' : 'Your booking')}<p class="code" id="ref">${b.ref}</p><p>${esc(roomOf(b.roomId).name)}, ${day(b.from)} to ${day(b.to)}.</p>
      <dl class="sum"><dt>Total</dt><dd>${rs(b.total)}</dd><dt>Paid</dt><dd>${rs(b.paid)}</dd>${off ? `<dt class="t">Refund</dt><dd class="t">${rs(b.refund)}</dd>` : b.total > b.paid ? `<dt class="t">To pay on arrival</dt><dd class="t">${rs(b.total - b.paid)}</dd>` : ''}</dl>
      ${off ? '<p>The room is free for someone else now.</p>' : `${fresh ? `<div><p class="soft">In the real version you would get this on WhatsApp:</p><p class="msg">${esc(message(b))}</p></div>` : ''}<p class="err" role="alert"></p><div class="row">${b.arrived ? '' : '<button class="plain" id="cancel">Cancel booking</button>'}<button data-close>Done</button></div>`}`);
    const c = $('#cancel'); if (c) c.onclick = () => { if (!c.dataset.sure) { c.dataset.sure = 1; c.className = 'danger'; c.textContent = `Yes, cancel and refund ${rs(back)}`; return; } run(c, async () => showBooking(await db.cancel(b.ref, phone), phone), $('.err', sheet)); };
  }

  // Owner
  async function owner() {
    if (!signedIn) {
      view.innerHTML = `<form class="pin" novalidate><h2>Owner sign in</h2><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label><p class="err" role="alert"></p><button>Sign in</button><p class="soft">For this demo the PIN is 2468.</p></form>`;
      $('.pin').onsubmit = e => { e.preventDefault(); run($('.pin button'), async () => { await db.login($('#pin').value); signedIn = true; await owner(); }, $('.pin .err')); }; return;
    }
    const mine = ++asked; let all; try { [rooms, all] = await Promise.all([db.rooms(), db.all()]); } catch (e) { if (e.code === 'sign_in') { signedIn = false; return owner(); } view.innerHTML = `<div class="wrap own"><p class="err">${esc(e.message)}</p><button id="again">Try again</button></div>`; $('#again').onclick = owner; return; }
    if (mine !== asked || page() !== 'owner') return; // a newer screen has been asked for
    const names = { today: 'Today', calendar: 'Calendar', rooms: 'Rooms', month: 'Money' };
    const keep = $('.cal')?.scrollLeft || 0;
    view.innerHTML = `<div class="wrap own"><header><div><p class="soft">${fmt(H.today(), { weekday: 'long', day: 'numeric', month: 'long' })}</p><h2>Kitaki <span lang="kn">ಕಿಟಕಿ</span></h2></div><button id="add">Add a booking</button></header>
      <div class="tabs" role="tablist">${Object.entries(names).map(([k, v]) => `<button role="tab" id="t-${k}" aria-selected="${k === tab}" data-tab="${k}">${v}</button>`).join('')}</div><div id="pane" role="tabpanel" aria-labelledby="t-${tab}">${{ today: paneToday, calendar: paneCal, rooms: paneRooms, month: paneMoney }[tab](all)}</div></div>`;
    $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; owner().then(() => $('#t-' + tab)?.focus({ preventScroll: true })); });
    $('#add').onclick = () => adding({ from: H.today() });
    $$('[data-ref]').forEach(b => b.onclick = () => manage(all.find(x => x.ref === b.dataset.ref)));
    $$('[data-act]').forEach(b => b.onclick = () => run(b, async () => { await db.act(b.dataset.on, b.dataset.act); toast(b.dataset.act === 'arrived' ? 'Marked as arrived' : 'Balance marked as paid'); await owner(); }));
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
    const group = (h, l, act, none) => `<h3>${h}</h3>${l.length ? `<ul class="list">${l.map(b => item(b, act(b))).join('')}</ul>` : `<p class="soft list">${none}</p>`}`;
    const next = here.filter(b => b.from > t).slice(0, 4);
    return `<dl class="stat"><div><dt>Free tonight</dt><dd id="free">${rooms.filter(r => !r.closed).length - taken}</dd></div><div><dt>Arriving</dt><dd id="coming">${coming.length + late.length}</dd></div><div><dt>To collect</dt><dd>${rs(due)}</dd></div></dl>`
      + group('Arriving today', [...late, ...coming], b => `<button data-act="arrived" data-on="${b.ref}">Arrived</button>`, 'Nobody else is due today.')
      + group('Staying', staying, b => b.total > b.paid ? `<button data-act="settle" data-on="${b.ref}">Mark paid</button>` : more(b), 'No guests in the house.')
      + group('Leaving today', leaving, b => b.total > b.paid ? `<button data-act="settle" data-on="${b.ref}">Mark paid</button>` : more(b), 'Nobody leaves today.')
      + `<h3>Coming up</h3>${next.length ? `<ul class="list">${next.map(b => `<li><p><b>${esc(b.name)}</b>, ${day(b.from)}</p><p class="soft">${esc(roomOf(b.roomId).name)}, ${plural(H.num(b.to) - H.num(b.from), 'night')}</p><div class="act">${more(b)}</div></li>`).join('')}</ul>` : '<p class="soft list">No later bookings yet.</p>'}`;
  }
  function paneCal(all) {
    const days = Array.from({ length: 14 }, (_, i) => H.add(calStart, i)), end = H.add(calStart, 14), on = all.filter(b => b.status !== 'CANCELLED');
    const row = r => { let out = '', d = calStart; while (d < end) { const b = on.find(x => x.roomId === r.id && x.from <= d && x.to > d);
      if (b) { const stop = b.to < end ? b.to : end, span = H.num(stop) - H.num(d); out += `<td colspan="${span}"><button class="bk ${b.status}" data-ref="${b.ref}" title="${esc(b.name)}">${esc(b.name)}</button></td>`; d = stop; }
      else { out += `<td class="${H.isWeekend(d) ? 'we' : ''}">${d < H.today() ? '' : `<button data-cell="${r.id}|${d}" aria-label="${esc(r.name)}, ${day(d)}, free">+</button>`}</td>`; d = H.add(d, 1); } } return `<tr><th scope="row">${esc(r.name)}</th>${out}</tr>`; };
    return `<div class="row"><button class="plain" data-move="-7">Earlier</button><button class="plain" data-move="0">Today</button><button class="plain" data-move="7">Later</button></div>
      <div class="cal" tabindex="0" aria-label="Calendar, scroll sideways"><table><thead><tr><th>${fmt(calStart, { month: 'long' })}</th>${days.map(d => `<th scope="col" class="${H.isWeekend(d) ? 'we' : ''}">${fmt(d, { weekday: 'short' })}<br><b>${fmt(d, { day: 'numeric' })}</b></th>`).join('')}</tr></thead><tbody>${rooms.map(row).join('')}</tbody></table></div>
      <p class="key"><span><i style="background:var(--deep)"></i>Booked</span><span><i style="background:var(--lamp)"></i>Being paid for</span><span><i style="background:#7d8a84"></i>Closed by you</span></p><p class="soft">Tap a free night to add a phone booking or close the room.</p>`;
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
    view.innerHTML = `<section><div class="wrap"><h2>Two guests want the last room</h2><p>Both press Book at the same moment, for the same room and dates. Only one should get it, and the other should hear why.</p><div class="race"><div class="phone" id="p0" aria-live="polite"><h3>Anita's phone</h3><p>Ready</p></div><div class="phone" id="p1" aria-live="polite"><h3>Rahul's phone</h3><p>Ready</p></div></div>
      <div class="row"><button class="lamp" id="race">Both press Book</button><button class="plain" id="reset">Reset the demo</button></div><p class="soft" style="margin-top:20px">${db.where === 'server' ? 'This is running against the real server. The database allows one booking for each room and night, so a second one cannot be saved.' : 'This copy runs inside your browser with the same rules. In the server version the database itself refuses the second booking, tested with 50 guests at once.'}</p></div></section>`;
    $('#race').onclick = e => run(e.currentTarget, async () => {
      rooms = await db.rooms(); let from = H.add(H.today(), 30), r;
      for (let i = 0; i < 300 && !r; i++, from = r ? from : H.add(from, 1)) { const f = await db.availability(from, H.add(from, 2)); r = rooms.find(x => f.some(a => a.roomId === x.id && a.free)); }
      if (!r) throw new Error('Every room is full. Reset the demo and try again.');
      const to = H.add(from, 2), who = ['Anita', 'Rahul']; who.forEach((_, i) => { const p = $('#p' + i); p.className = 'phone'; p.lastElementChild.textContent = 'Booking…'; });
      const order = Math.random() < .5 ? [0, 1] : [1, 0];
      const done = await Promise.allSettled(order.map(i => db.hold({ roomId: r.id, from, to, guests: 1, name: who[i], phone: '900000001' + i })));
      order.forEach((i, k) => { const p = $('#p' + i), d = done[k], ok = d.status === 'fulfilled'; p.className = 'phone ' + (ok ? 'won' : 'lost'); p.lastElementChild.textContent = ok ? `${r.name}, ${day(from)} to ${day(to)}. Held for 10 minutes, code ${d.value.ref}.` : `${d.reason.message} Next, this guest sees the rooms that are still free.`; });
    });
    $('#reset').onclick = e => run(e.currentTarget, async () => { await db.reset(); toast('Demo reset. Sample bookings are back.'); if (page() === 'clash') clash(); });
  }

  const pages = { guest, owner, clash }, page = () => pages[location.hash.slice(1)] ? location.hash.slice(1) : 'guest';
  let shown;
  /* Called on navigation and after a sheet closes; the guest page only refreshes its rooms so nothing typed is lost. */
  async function draw() {
    const p = page(); $$('.demo a').forEach(a => a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (p === 'guest' && shown === p) return list();
    if (shown !== p) scrollTo(0, 0); shown = p; await pages[p]();
  }
  addEventListener('hashchange', () => { if (sheet.open) sheet.close(); draw(); });
  addEventListener('visibilitychange', () => { if (!document.hidden && !sheet.open && shown !== 'clash' && (shown === 'guest' || tab !== 'rooms')) draw(); });
  rooms = await db.rooms(); draw();
})();
