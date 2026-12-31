(async () => {
  const A = Appointments, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = n => '₹' + Number(n).toLocaleString('en-IN'), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const clock = m => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`;
  const fmt = (d, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...o }).format(new Date(A.num(d) * 864e5));
  const day = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }), near = d => d === db.today() ? 'Today' : d === A.add(db.today(), 1) ? 'Tomorrow' : fmt(d, { weekday: 'long' });
  const seed = await (await fetch('seed.json')).json(), db = A.browser(seed), view = $('#view'), sheet = $('#sheet'), toastBox = $('#toast');
  const TOOLS = ['brush', 'scissors', 'jars'];
  let shop = await db.shop(), pick = { services: [], staffId: null, date: null }, heroDate, signedIn = false, tab = 'day', ownDate = null, tick, toastTimer, asked = 0, after = null;
  const toast = t => { toastBox.textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => toastBox.textContent = '', 3500); };
  const person = id => shop.staff.find(s => s.id === id), service = id => shop.services.find(s => s.id === id) || { name: id, price: 0, mins: 0 }, names = b => b.services.map(i => service(i).name).join(' + ') || b.name;
  const sum = k => pick.services.reduce((t, i) => t + service(i)[k], 0);
  const top = t => `<header><h2 id="sheet-title">${esc(t)}</h2><button class="x" data-close aria-label="Close">×</button></header>`;
  const open = (html, onClose) => { clearInterval(tick); after = onClose || null; sheet.innerHTML = `<div class="sheet">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.close(); });
  sheet.addEventListener('close', () => { clearInterval(tick); const f = after; after = null; f?.(); refresh(); });
  /* Runs an action once, shows its refusal beside it, and gives the button back. */
  async function run(btn, work, out) { if (btn.disabled) return; btn.disabled = true; if (out) out.textContent = ''; try { return await work(); } catch (e) { if (!e.code) console.error(e); const t = e.code ? e.message : 'Something went wrong. Please try again.'; out ? out.textContent = t : toast(t); } finally { btn.disabled = false; } }

  // Client
  async function client() {
    shop = await db.shop(); const days = await db.openDays(14); const last = shop.hours[A.weekday(days[0])][1];
    heroDate = days[0] === db.today() && db.nowMin() > last - 45 ? days[1] : days[0]; if (!days.includes(pick.date) ) pick.date = heroDate;
    const h = shop.hours[A.weekday(heroDate)], from = heroDate === db.today() ? Math.max(h[0], Math.ceil((db.nowMin() + 30) / 15) * 15) : h[0], aim = Math.max(from, Math.min(h[1] - 15, 990)); let start = aim, best = -1;
    for (let t = from; t < h[1]; t += 15) { const n = (await db.freeAt(heroDate, t)).filter(f => f.free).length, score = (n === 2 ? 1e4 : 0) - Math.abs(t - aim); if (score > best) { best = score; start = t; } } // open on a mix of empty and taken chairs
    view.innerHTML = `<div class="hero"><div class="wrap"><h1><span>Kannadi</span> <span lang="kn">ಕನ್ನಡಿ</span></h1><p class="sub">If the chair is empty, it's yours. Kannadi means “mirror”, and we have three.</p>
      <div class="chairs">${shop.staff.map((s, i) => `<button class="seat" data-seat="${s.id}">${station(s.id, TOOLS[i % 3])}<b>${esc(s.name)}</b><small></small></button>`).join('')}</div></div>
      <div class="dial"><div class="wrap"><output id="when" for="time"></output><input id="time" type="range" min="${from}" max="${h[1] - 15}" step="15" value="${start}" aria-label="Time of day"><a class="btn go" href="#book" data-jump>Book a chair</a></div></div></div>
    <section id="book"><div class="wrap"><h2>Book your time</h2><p class="soft">Pay ${rs(db.DEPOSIT)} now to hold your chair, and the rest at the salon.</p>
      <div class="step"><h3>What would you like?</h3><div class="pick" id="services"></div></div><div class="step"><h3>With whom?</h3><div class="pick" id="staff"></div></div>
      <div class="step"><h3>Which day?</h3><div class="days" id="days">${days.map(d => `<button data-day="${d}">${d === db.today() ? 'Today' : fmt(d, { weekday: 'short' })}<b>${fmt(d, { day: 'numeric' })}</b>${fmt(d, { month: 'short' })}</button>`).join('')}</div></div>
      <div class="step"><h3>What time?</h3><div class="times" id="times" aria-live="polite"></div></div><div class="bill" id="bill" hidden></div></div></section>
    <section class="tint"><div class="wrap two"><h2>Good to know</h2><dl class="facts"><div><dt>Opening hours</dt><dd>10 am to 8 pm. Saturday from 9 am, Sunday 9 am to 6 pm. Closed on Tuesday.</dd></div><div><dt>If plans change</dt><dd>Move or cancel it yourself with your booking code. Cancel at least 4 hours before and the ${rs(db.DEPOSIT)} comes back.</dd></div><div><dt>Running late?</dt><dd>We keep your chair for 10 minutes, then we may need to shorten the visit.</dd></div></dl></div></section>
    <section><div class="wrap two"><div><h2>Already booked?</h2><p class="soft">See, move or cancel your appointment.</p></div><form id="lookup" novalidate><label>Booking code<input id="l-ref" autocomplete="off" autocapitalize="characters" placeholder="KN…"></label><label>Mobile number<input id="l-phone" type="tel" inputmode="tel" autocomplete="tel"></label><button>Find my booking</button><p class="err" role="alert"></p></form></div></section>
    <footer><div class="wrap"><p>Kannadi is a made-up salon. No person, booking or payment here is real.</p><p>Built by Sanjay Kumar S, Idharyn Labs. <a href="https://sanjay-kumar-s.netlify.app/freelance/">Want one for your business?</a></p></div></footer>`;
    const time = $('#time'); time.oninput = mirrors; await mirrors();
    $('.hero').onpointermove = e => $('.chairs').style.setProperty('--mx', ((e.clientX / innerWidth - .5) * 2).toFixed(2));
    $('[data-jump]').onclick = e => { e.preventDefault(); $('#book').scrollIntoView(); };
    $$('[data-seat]').forEach(b => b.onclick = () => { const s = person(b.dataset.seat); pick.staffId = s.id; pick.date = heroDate; pick.services = pick.services.filter(i => s.does.includes(i)); choices(); $('#book').scrollIntoView(); });
    $$('[data-day]').forEach(b => b.onclick = () => { pick.date = b.dataset.day; times(); });
    $('#lookup').onsubmit = e => { e.preventDefault(); run($('#lookup button'), async () => { const p = $('#l-phone').value; booking(await db.find($('#l-ref').value, p), p); }, $('#lookup .err')); };
    choices();
  }
  async function mirrors() {
    const m = +$('#time').value, free = await db.freeAt(heroDate, m); if (!$('#when')) return; const n = free.filter(f => f.free).length;
    $('#when').innerHTML = `${near(heroDate)}, ${clock(m)}<small>${n ? `${plural(n, 'chair')} empty` : 'All chairs taken'}</small>`; $('.hero').style.setProperty('--sky', daylight(m));
    free.forEach(f => { const b = $(`[data-seat="${f.id}"]`), s = person(f.id); b.classList.toggle('free', f.free); b.disabled = false; $('small', b).textContent = f.free ? s.about : 'Busy at this time'; b.setAttribute('aria-label', `${s.name}, ${s.about}. ${f.free ? 'Free' : 'Busy'} at ${clock(m)}. Book with ${s.name}.`); });
  }
  function choices() {
    const able = ids => shop.staff.some(s => (!pick.staffId || s.id === pick.staffId) && ids.every(i => s.does.includes(i)));
    $('#services').innerHTML = shop.services.map(s => { const on = pick.services.includes(s.id); return `<label><input type="checkbox" value="${s.id}"${on ? ' checked' : ''}${!on && !able([...pick.services, s.id]) ? ' disabled' : ''}><span>${esc(s.name)}</span><span>${rs(s.price)}</span><small>${s.mins} min</small></label>`; }).join('');
    $('#staff').innerHTML = [{ id: '', name: 'Anyone free', about: 'More times to choose from', does: null }, ...shop.staff].map(s => `<label><input type="radio" name="who" value="${s.id}"${(pick.staffId || '') === s.id ? ' checked' : ''}${s.does && !pick.services.every(i => s.does.includes(i)) ? ' disabled' : ''}><span>${esc(s.name)}</span><small>${esc(s.about)}</small></label>`).join('');
    const keep = f => { const id = document.activeElement?.value, box = document.activeElement?.closest('.pick')?.id; f(); choices(); if (box) $(`#${box} input[value="${id}"]`)?.focus(); };
    $$('#services input').forEach(i => i.onchange = () => keep(() => pick.services = $$('#services input:checked').map(x => x.value)));
    $$('#staff input').forEach(i => i.onchange = () => keep(() => pick.staffId = i.value || null));
    times();
  }
  const groups = (slots, attr) => [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1440]].map(([t, a, b]) => { const l = slots.filter(s => s.start >= a && s.start < b); return l.length ? `<h4>${t}</h4><div>${l.map(s => `<button ${attr}="${s.start}">${clock(s.start)}</button>`).join('')}</div>` : ''; }).join('');
  async function times() {
    const box = $('#times'), bill = $('#bill'); if (!box) return; const mineIs = ++asked;
    $$('[data-day]').forEach(b => b.setAttribute('aria-pressed', b.dataset.day === pick.date)); bill.hidden = !pick.services.length;
    if (!pick.services.length) { box.innerHTML = '<p class="soft">Choose a service to see the free times.</p>'; return; }
    bill.innerHTML = `<p>${esc(pick.services.map(i => service(i).name).join(' + '))}<br><b>${rs(sum('price'))}</b>, about ${sum('mins')} min</p><p>Pick a time to continue</p>`;
    let s; try { s = await db.slots(pick.date, pick.services, pick.staffId); } catch (e) { box.innerHTML = `<p>${esc(e.message)}</p>`; return; } if (mineIs !== asked || !box.isConnected) return;
    box.innerHTML = s.length ? groups(s, 'data-time') : `<p>No free time on ${day(pick.date)}. Try another day${pick.staffId ? ', or choose “Anyone free”' : ''}.</p>`;
    $$('[data-time]', box).forEach(b => b.onclick = () => details(+b.dataset.time));
  }
  const lines = b => `<dl class="sum">${b.services.map(i => `<dt>${esc(service(i).name)}</dt><dd>${rs(service(i).price)}</dd>`).join('')}<dt class="t">Total</dt><dd class="t">${rs(b.total ?? sum('price'))}</dd></dl>`;
  function details(start) {
    open(`${top('Your details')}<p>${day(pick.date)} at ${clock(start)}${pick.staffId ? ` with ${esc(person(pick.staffId).name)}` : ''}</p>${lines({ services: pick.services })}<form id="who" novalidate><label>Your name<input id="n" autocomplete="name" maxlength="60"></label><label>Mobile number<input id="p" type="tel" inputmode="tel" autocomplete="tel"></label><button class="go">Hold this chair</button><p class="err" role="alert"></p></form><p class="soft">For the demo, use any 10-digit number starting with 6 to 9.</p>`);
    $('#who').onsubmit = e => { e.preventDefault(); run($('#who button'), async () => { const b = await db.hold({ ...pick, start, name: $('#n').value, phone: $('#p').value }); pay(b); }, $('#who .err')); };
  }
  function pay(b) {
    const amount = Math.min(db.DEPOSIT, b.total);
    open(`${top('Your chair is held')}<p class="count" id="left" role="timer"></p><p>${esc(person(b.staffId).name)} is yours on ${day(b.date)} at ${clock(b.start)} for ${esc(names(b).toLowerCase())}, once you pay ${rs(amount)}.</p><p class="soft">This is a test payment. No money moves.</p><div class="acts"><button class="go" id="ok">Pay ${rs(amount)}</button><button id="bad">Try a failed payment</button></div><p class="err" role="alert"></p>`, () => { db.release(b.ref, b.phone).catch(() => { }); });
    const err = $('.err', sheet), left = () => { const s = Math.max(0, Math.ceil((b.expiresAt - Date.now()) / 1000)); if (!$('#left')) return; $('#left').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!s) { clearInterval(tick); $('#ok').disabled = $('#bad').disabled = true; err.textContent = 'The 5 minutes ran out and the chair was released. Close this and choose the time again.'; } };
    left(); tick = setInterval(left, 1000);
    $('#bad').onclick = () => run($('#bad'), () => db.pay(b.ref, b.phone, false), err);
    $('#ok').onclick = () => run($('#ok'), async () => { const done = await db.pay(b.ref, b.phone, true); pick.services = []; booking(done, b.phone, true); }, err);
  }
  const ics = b => { const t = m => new Date(A.num(b.date) * 864e5 + (m - 330) * 6e4).toISOString().replace(/[-:]|\.\d+/g, ''); return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kannadi demo//EN', 'BEGIN:VEVENT', `UID:${b.ref}@kannadi.demo`, `DTSTAMP:${t(b.start)}`, `DTSTART:${t(b.start)}`, `DTEND:${t(b.end)}`, `SUMMARY:${names(b)} at Kannadi`, `DESCRIPTION:Booking code ${b.ref}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')); };
  function booking(b, phone, fresh) {
    const s = person(b.staffId).name, openNow = b.status === 'CONFIRMED' && !b.arrived, state = { CANCELLED: b.refund ? `Cancelled. ${rs(b.refund)} is on its way back.` : 'Cancelled. The booking amount was not refundable.', EXPIRED: 'This hold ran out before it was paid.', DONE: 'All done. Thank you for coming.', NOSHOW: 'Marked as missed.', HELD: 'Held, not paid yet.' }[b.status];
    const text = encodeURIComponent(`Kannadi: ${names(b)} with ${s}, ${day(b.date)} at ${clock(b.start)}. Code ${b.ref}.`);
    open(`${top(fresh ? 'You are booked' : 'Your booking')}${b.status === 'CONFIRMED' ? `<div class="fog"><p>See you ${near(b.date).toLowerCase().replace(/^./, c => /day/i.test(near(b.date)) && !/^(Today)$/.test(near(b.date)) ? c.toUpperCase() : c)}, ${esc(b.name.split(' ')[0])}</p><small>${clock(b.start)}, ${esc(s)}</small></div>` : `<p><b>${state}</b></p>`}<dl class="sum"><dt>Booking code</dt><dd><b>${b.ref}</b></dd><dt>${esc(names(b))}</dt><dd>${rs(b.total)}</dd><dt>When</dt><dd>${day(b.date)}, ${clock(b.start)}</dd><dt>Paid</dt><dd>${rs(b.paid)}</dd>${b.status === 'CONFIRMED' ? `<dt class="t">To pay at the salon</dt><dd class="t">${rs(b.total - b.paid)}</dd>` : ''}</dl>
      ${openNow ? `<div class="acts"><a class="btn go" href="${ics(b)}" download="kannadi-${b.ref}.ics">Add to calendar</a><a class="btn" href="https://wa.me/?text=${text}" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a><button id="mv">Move</button><button id="cx">Cancel</button></div>` : ''}<p class="err" role="alert"></p>`);
    if (!openNow) return;
    $('#mv').onclick = () => move(b, phone);
    $('#cx').onclick = () => { const back = db.refundFor(b); $('.acts', sheet).innerHTML = `<p style="width:100%;margin:0">${back ? `You will get ${rs(back)} back.` : 'It is less than 4 hours away, so the booking amount is not refunded.'}</p><button class="go" id="yes">Yes, cancel it</button><button id="keep">Keep my booking</button>`; $('#keep').onclick = () => booking(b, phone); $('#yes').onclick = () => run($('#yes'), async () => booking(await db.cancel(b.ref, phone), phone), $('.err', sheet)); };
  }
  async function move(b, phone) {
    const days = await db.openDays(14); let d = days.includes(b.date) ? b.date : days[0];
    open(`${top('Choose a new time')}<p>${esc(names(b))} with ${esc(person(b.staffId).name)}</p><div class="days">${days.map(x => `<button data-d="${x}">${fmt(x, { weekday: 'short' })}<b>${fmt(x, { day: 'numeric' })}</b>${fmt(x, { month: 'short' })}</button>`).join('')}</div><div class="times" id="mt"></div><p class="err" role="alert"></p>`);
    const show = async () => { $$('[data-d]', sheet).forEach(x => x.setAttribute('aria-pressed', x.dataset.d === d)); const want = d, s = (await db.slots(d, b.services, b.staffId, b.ref)).filter(x => d !== b.date || x.start !== b.start); if (want !== d || !$('#mt')) return; $('#mt').innerHTML = s.length ? groups(s, 'data-m') : '<p>No free time that day.</p>'; $$('[data-m]', sheet).forEach(x => x.onclick = () => run(x, async () => { booking(await db.move(b.ref, phone, d, +x.dataset.m), phone); toast('Moved'); }, $('.err', sheet))); };
    $$('[data-d]', sheet).forEach(x => x.onclick = () => { d = x.dataset.d; show(); }); show();
  }

  // Owner
  async function owner() {
    if (!signedIn) {
      view.innerHTML = `<div class="wrap own"><h2>Owner sign in</h2><p class="soft">The demo PIN is 2468.</p><form id="login" novalidate style="max-width:320px"><label>PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="4"></label><button class="go">Open the day</button><p class="err" role="alert"></p></form></div>`;
      $('#login').onsubmit = e => { e.preventDefault(); run($('#login button'), async () => { await db.login($('#pin').value); signedIn = true; owner(); }, $('#login .err')); }; return;
    }
    shop = await db.shop(); if (!ownDate) ownDate = (await db.openDays(1))[0];
    view.innerHTML = `<div class="wrap own"><h2>${{ day: 'The day', prices: 'Prices and time', team: 'Team' }[tab]}</h2><div class="tabs">${[['day', 'Day'], ['prices', 'Prices'], ['team', 'Team']].map(([k, t]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${t}</button>`).join('')}<button id="reset" style="margin-left:auto">Reset demo</button></div><div id="pane"></div></div>`;
    $$('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; owner(); });
    $('#reset').onclick = () => run($('#reset'), async () => { await db.reset(); ownDate = null; toast('The demo is back to its first day'); owner(); });
    await ({ day: dayPane, prices: pricePane, team: teamPane })[tab]();
  }
  async function dayPane() {
    const d = ownDate, list = await db.day(d), h = shop.hours[A.weekday(d)], isToday = d === db.today(), PX = 1.4, real = list.filter(b => ['CONFIRMED', 'DONE'].includes(b.status)), pane = $('#pane'); if (!pane) return;
    const range = h ? [Math.min(h[0], ...list.map(b => b.start)), Math.max(h[1], ...list.map(b => b.end))] : null;
    pane.innerHTML = `<div class="bar"><button id="prev" aria-label="Day before">‹</button><b style="min-width:9.5em;text-align:center">${isToday ? 'Today, ' + fmt(d, { day: 'numeric', month: 'short' }) : fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })}</b><button id="next" aria-label="Day after">›</button><button class="go" id="walk">Walk-in</button><button id="add">Phone booking</button><button id="rest">Add a break</button></div>
      ${!h ? '<p>Closed on this day.</p>' : `<div class="nums"><p><b>${real.length}</b>bookings</p><p><b>${rs(real.reduce((t, b) => t + b.total, 0))}</b>expected</p><p><b>${rs(real.reduce((t, b) => t + b.paid, 0))}</b>received</p></div>
      <div class="grid"><span></span>${shop.staff.map(s => `<h3>${esc(s.name)}</h3>`).join('')}<div class="hrs" style="height:${(range[1] - range[0]) * PX}px">${Array.from({ length: Math.floor((range[1] - range[0]) / 60) }, (_, i) => i ? `<span style="top:${i * 60 * PX}px">${clock(range[0] + i * 60).replace(':00', '')}</span>` : '').join('')}</div>
      ${shop.staff.map(s => `<div class="col">${s.off.includes(d) ? '<div class="offday">Day off</div>' : ''}${list.filter(b => b.staffId === s.id).map(b => `<button class="bk ${b.status}${b.arrived && b.status === 'CONFIRMED' ? ' in' : ''}${b.end - b.start < 30 ? ' short' : ''}" data-ref="${b.ref}" style="top:${(b.start - range[0]) * PX}px;height:${Math.max(24, (b.end - b.start) * PX - 2)}px" aria-label="${esc(`${clock(b.start)}, ${b.name}, ${names(b)}`)}">${esc(b.name)}<small>${clock(b.start)}${b.services.length ? ' ' + esc(names(b)) : ''}</small></button>`).join('')}${isToday && db.nowMin() >= range[0] && db.nowMin() <= range[1] ? `<div class="now" style="top:${(db.nowMin() - range[0]) * PX}px"></div>` : ''}</div>`).join('')}</div>`}`;
    const step = n => { const x = A.add(d, n); if (Math.abs(A.num(x) - A.num(db.today())) <= 30) { ownDate = x; owner(); } };
    $('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1); $('#walk').onclick = walkIn; $('#add').onclick = () => phoneBooking(d); $('#rest').onclick = () => rest(d); $('#add').disabled = $('#rest').disabled = !h || d < db.today();
    $$('[data-ref]').forEach(b => b.onclick = () => manage(list.find(x => x.ref === b.dataset.ref)));
  }
  function manage(b) {
    const act = (k, t, go) => `<button data-act="${k}"${go ? ' class="go"' : ''}>${t}</button>`, due = b.total - b.paid;
    open(`${top(b.name)}${b.status === 'BLOCKED' ? `<p>${clock(b.start)} to ${clock(b.end)}, ${esc(person(b.staffId).name)}</p><div class="acts">${act('unblock', 'Remove this break')}</div>` : `<p>${esc(names(b))} with ${esc(person(b.staffId).name)}<br>${clock(b.start)} to ${clock(b.end)}</p><dl class="sum"><dt>Phone</dt><dd>${esc(b.phone)}</dd><dt>Booked</dt><dd>${{ site: 'Online', phone: 'By phone', 'walk-in': 'Walk-in' }[b.source]}</dd><dt>Paid</dt><dd>${rs(b.paid)} of ${rs(b.total)}</dd></dl><div class="acts">${b.status === 'CONFIRMED' ? `${b.arrived ? act('done', due ? `Collect ${rs(due)} and finish` : 'Finish', 1) : act('arrived', 'They have arrived', 1) + act('noshow', 'Did not come')}${act('cancel', 'Cancel and refund')}` : `<p>${{ DONE: 'Finished and paid.', NOSHOW: 'Did not come.', HELD: 'Being paid for online now.' }[b.status]}</p>`}</div>`}<p class="err" role="alert"></p>`);
    $$('[data-act]', sheet).forEach(x => x.onclick = () => run(x, async () => { await db.act(b.ref, x.dataset.act); sheet.close(); toast({ arrived: `${b.name} is here`, done: 'Finished and paid', noshow: 'Marked as missed', cancel: 'Cancelled and refunded', unblock: 'Break removed' }[x.dataset.act]); }, $('.err', sheet)));
  }
  const serviceBoxes = () => `<div class="pick">${shop.services.map(s => `<label><input type="checkbox" value="${s.id}"><span>${esc(s.name)}</span><small>${rs(s.price)}, ${s.mins} min</small></label>`).join('')}</div>`;
  const person2 = `<label>Name<input id="n" maxlength="60"></label><label>Mobile number<input id="p" type="tel" inputmode="tel"></label>`;
  function walkIn() {
    open(`${top('Walk-in')}<p>What do they want? You'll see the first free chair.</p><form id="wf" novalidate>${serviceBoxes()}<p id="gap" class="soft" aria-live="polite">Choose a service.</p>${person2}<button class="go" disabled>Seat them</button><p class="err" role="alert"></p></form>`);
    let gap = null; const ids = () => $$('#wf .pick input:checked').map(x => x.value), btn = $('#wf button');
    $$('#wf .pick input').forEach(i => i.onchange = async () => { gap = null; btn.disabled = true; if (!ids().length) { $('#gap').textContent = 'Choose a service.'; return; } gap = await db.nextGap(ids()); const now = db.nowMin(); $('#gap').innerHTML = gap ? `<b>${esc(person(gap.staffId).name)}, ${gap.start - now <= 5 ? 'now' : `at ${clock(gap.start)}`}</b>${gap.start - now > 5 ? ` (${gap.start - now >= 60 ? 'later today' : plural(gap.start - now, 'minute') + ' to wait'})` : ''}` : 'No one is free for that in the rest of today.'; btn.disabled = !gap; });
    $('#wf').onsubmit = e => { e.preventDefault(); run(btn, async () => { await db.addByOwner({ ...gap, date: db.today(), services: ids(), name: $('#n').value, phone: $('#p').value, source: 'walk-in' }); ownDate = db.today(); sheet.close(); toast('Added to today'); }, $('#wf .err')); };
  }
  function phoneBooking(d) {
    open(`${top('Phone booking')}<p>${day(d)}</p><form id="pf" novalidate>${serviceBoxes()}<label>With<select id="w"><option value="">Anyone free</option>${shop.staff.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label>Time<select id="t"><option value="">Choose a service first</option></select></label>${person2}<button class="go">Add booking</button><p class="err" role="alert"></p></form>`);
    const ids = () => $$('#pf .pick input:checked').map(x => x.value), fill = async () => { const s = ids().length ? await db.slots(d, ids(), $('#w').value || null) : []; if ($('#t')) $('#t').innerHTML = s.length ? s.map(x => `<option value="${x.start}">${clock(x.start)}</option>`).join('') : `<option value="">${ids().length ? 'No free time' : 'Choose a service first'}</option>`; };
    $$('#pf .pick input, #w').forEach(i => i.onchange = fill);
    $('#pf').onsubmit = e => { e.preventDefault(); run($('#pf button'), async () => { if (!$('#t').value) { $('#pf .err').textContent = 'Choose a service and a time.'; return; } await db.addByOwner({ date: d, start: +$('#t').value, staffId: $('#w').value || null, services: ids(), name: $('#n').value, phone: $('#p').value }); sheet.close(); toast('Booking added'); }, $('#pf .err')); };
  }
  function rest(d) {
    const h = shop.hours[A.weekday(d)], opts = []; for (let t = h[0]; t < h[1]; t += 15) opts.push(`<option value="${t}">${clock(t)}</option>`);
    open(`${top('Add a break')}<p>${day(d)}. Clients can't book this time.</p><form id="bf" novalidate><label>Who<select id="w">${shop.staff.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><label>From<select id="t">${opts.join('')}</select></label><label>For<select id="m"><option value="30">30 minutes</option><option value="60">1 hour</option><option value="120">2 hours</option></select></label><button class="go">Add break</button><p class="err" role="alert"></p></form>`);
    $('#bf').onsubmit = e => { e.preventDefault(); run($('#bf button'), async () => { await db.block($('#w').value, d, +$('#t').value, +$('#m').value); sheet.close(); toast('Break added'); }, $('#bf .err')); };
  }
  function pricePane() {
    $('#pane').innerHTML = `<p class="soft">New prices and times apply to new bookings. Existing ones keep theirs.</p><div class="rows">${shop.services.map(s => `<form data-s="${s.id}" novalidate><b>${esc(s.name)}</b><label>Price ₹<input name="price" type="number" inputmode="numeric" value="${s.price}"></label><label>Minutes<input name="mins" type="number" inputmode="numeric" value="${s.mins}"></label><button>Save</button></form>`).join('')}</div>`;
    $$('[data-s]').forEach(f => f.onsubmit = e => { e.preventDefault(); run($('button', f), async () => { const s = await db.setService(f.dataset.s, { price: +f.price.value, mins: +f.mins.value }); shop = await db.shop(); toast(`${s.name} saved`); }); });
  }
  async function teamPane() {
    const days = await db.openDays(10);
    $('#pane').innerHTML = `<p class="soft">Tap a day to give someone the day off. Clients stop seeing them at once.</p>${shop.staff.map(s => `<div class="team"><h3>${esc(s.name)}</h3><p class="soft" style="margin:0">${esc(s.does.map(i => service(i).name).join(', '))}</p><div class="days">${days.map(d => `<button data-off="${s.id}" data-date="${d}" aria-pressed="${s.off.includes(d)}">${fmt(d, { weekday: 'short' })}<b>${fmt(d, { day: 'numeric' })}</b>${s.off.includes(d) ? 'Off' : 'In'}</button>`).join('')}</div></div>`).join('')}`;
    $$('[data-off]').forEach(b => b.onclick = () => run(b, async () => { const off = b.getAttribute('aria-pressed') !== 'true'; await db.setOff(b.dataset.off, b.dataset.date, off); b.setAttribute('aria-pressed', off); b.lastChild.textContent = off ? 'Off' : 'In'; shop = await db.shop(); toast(`${person(b.dataset.off).name} is ${off ? 'off' : 'in'} on ${fmt(b.dataset.date, { weekday: 'long' })}`); }));
  }

  // Clash test
  function clash() {
    view.innerHTML = `<div class="wrap own"><h2>Two clients, one chair, one moment</h2><p>Both press “Book” for the same stylist at the same time. A form that only sends you an email would accept both.</p><div class="duel" aria-live="polite"><div id="a"><h3>Asha</h3><p>Ready to book</p></div><div id="b"><h3>Bharat</h3><p>Ready to book</p></div></div><div class="acts"><button class="go" id="once">Both book now</button><button id="many">Run it 200 times</button></div><p id="res" role="status" style="margin-top:16px;font-weight:600"></p></div>`;
    $('#once').onclick = () => run($('#once'), async () => {
      let date, slot; for (const d of await db.openDays(8)) { const s = await db.slots(d, ['cut'], 'rukmini'); if (s.length) { date = d; slot = s[Math.floor(Math.random() * s.length)]; break; } } if (!slot) { $('#res').textContent = 'Rukmini has no free time left. Press Reset demo on the owner page.'; return; }
      const two = [['a', 'Asha', '9811111111'], ['b', 'Bharat', '9822222222']]; if (Math.random() < .5) two.reverse();
      const r = await Promise.allSettled(two.map(([, name, phone]) => db.hold({ date, start: slot.start, services: ['cut'], staffId: 'rukmini', name, phone })));
      two.forEach(([id, name], i) => { const ok = r[i].status === 'fulfilled'; $('#' + id).className = ok ? 'won' : 'lost'; $('#' + id).innerHTML = `<h3>${name}</h3><p>${ok ? 'Got the chair' : esc(r[i].reason.message)}</p>`; if (ok) db.release(r[i].value.ref, r[i].value.phone); });
      $('#res').textContent = `Both wanted Rukmini on ${day(date)} at ${clock(slot.start)}. One booking was made.`;
    });
    $('#many').onclick = () => run($('#many'), async () => {
      let v = null, q = Promise.resolve(), good = 0; const e = A.create({ seed: { ...seed, bookings: [] }, store: { read: () => v && JSON.parse(v), write: x => v = JSON.stringify(x) }, lock: f => q = q.then(f, f) }), date = (await e.openDays(2))[1];
      for (let i = 0; i < 200; i++) { const r = await Promise.allSettled(['9811111111', '9822222222'].map(phone => e.hold({ date, start: 720, services: ['cut'], staffId: 'rukmini', name: 'Test', phone }))), won = r.filter(x => x.status === 'fulfilled'); if (won.length === 1) good++; for (const w of won) await e.release(w.value.ref, w.value.phone); }
      $('#res').textContent = `${good} of 200 rounds gave exactly one booking.`;
    });
  }
  const pages = { client, owner, clash }; let where = '';
  async function show(keep) { const k = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'client'; if (keep && k !== where) return; where = k; $$('.demo a').forEach(a => a.hash === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); await pages[k](); if (!keep) scrollTo({ top: 0, behavior: 'instant' }); }
  /* Something changed, here or in another tab: redraw only what shows bookings. */
  async function refresh() { if (sheet.open) return; if (where === 'client' && $('#time')) { shop = await db.shop(); await mirrors(); choices(); } else if (where === 'owner' && signedIn && tab !== 'prices') { const y = scrollY; await owner(); scrollTo({ top: y, behavior: 'instant' }); } }
  addEventListener('hashchange', () => { if (sheet.open) sheet.close(); show(); }); db.onChange(refresh); setInterval(() => { if (where === 'owner' && tab === 'day') refresh(); }, 60e3);
  show();
})();
