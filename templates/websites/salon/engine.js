/* The appointment rules. They know nothing about hair: change seed.json and the same rules
   run a physio, a yoga studio or a photographer. Times are minutes after midnight, India time. */
const Appointments = (() => {
  const DAY = 864e5, HOLD = 5 * 60e3, STEP = 15, NOTICE = 30, AHEAD = 30, DEPOSIT = 100, FREE_CANCEL = 4 * 60;
  const num = s => Date.UTC(...s.split('-').map((v, i) => i === 1 ? v - 1 : +v)) / DAY;
  const add = (s, n) => new Date((num(s) + n) * DAY).toISOString().slice(0, 10);
  const weekday = s => new Date(num(s) * DAY).getUTCDay();
  const digits = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d; };
  class Problem extends Error { constructor(code, message) { super(message); this.code = code; } }
  const no = (code, message) => { throw new Problem(code, message); };
  const DEAD = ['CANCELLED', 'EXPIRED', 'NOSHOW'];

  /* store: {read, write}. lock: runs one change at a time, even across browser tabs. */
  function create({ seed, store, lock, clock = Date.now }) {
    let m;
    const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(clock());
    const nowMin = () => { const [h, n] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(clock()).split(':'); return +h * 60 + +n; };
    const load = () => { m = store.read(); if (!m) fresh(); m.bookings.forEach(b => { if (b.status === 'HELD' && b.expiresAt <= clock()) b.status = 'EXPIRED'; }); return m; };
    const save = () => store.write(m);
    const change = f => lock(async () => { load(); const r = f(); save(); return r; });
    const look = async f => { load(); return f(); };
    const copy = v => JSON.parse(JSON.stringify(v));
    const live = b => !DEAD.includes(b.status);
    const person = id => m.staff.find(s => s.id === id) || no('not_found', 'That person is not on the team.');
    const picked = ids => { if (!ids?.length) no('no_service', 'Choose at least one service.'); return [...new Set(ids)].map(i => m.services.find(s => s.id === i) || no('not_found', 'That service is not offered.')); };
    const total = list => list.reduce((t, s) => t + s.price, 0);
    /* Several services back to back need only one clean-up, the longest. */
    const length = list => ({ mins: list.reduce((t, s) => t + s.mins, 0), clean: Math.max(...list.map(s => s.clean)) });
    const hours = d => m.hours[weekday(d)];
    const clash = (staffId, date, from, to, skip) => m.bookings.some(b => live(b) && b.ref !== skip && b.staffId === staffId && b.date === date && b.start < to && from < b.until);
    const working = (s, date) => !!hours(date) && !s.off.includes(date);
    const can = (s, list) => list.every(x => s.does.includes(x.id));
    const ref = () => { for (;;) { const r = 'KN' + Array.from(crypto.getRandomValues(new Uint8Array(6)), v => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v % 31]).join(''); if (!m.bookings.some(b => b.ref === r)) return r; } };
    const busy = (id, date) => m.bookings.filter(b => live(b) && b.staffId === id && b.date === date).reduce((t, b) => t + b.until - b.start, 0);
    const openDays = n => { const out = []; for (let d = today(); out.length < n; d = add(d, 1)) if (hours(d)) out.push(d); return out; };

    function fresh() {
      m = { hours: seed.hours, services: copy(seed.services), staff: seed.staff.map(s => ({ ...copy(s), off: [] })), bookings: [] };
      const days = openDays(4), t = nowMin();
      for (const b of seed.bookings) {
        const list = b.services.map(i => m.services.find(s => s.id === i)), l = list.length ? length(list) : { mins: b.mins, clean: 0 }, date = days[b.day], end = b.start + l.mins, past = date === today();
        const sum = total(list), done = past && end <= t && !b.block;
        m.bookings.push({ ref: ref(), staffId: b.staff, date, start: b.start, end, until: end + l.clean, services: b.services, name: b.name, phone: b.phone || '', status: b.block ? 'BLOCKED' : done ? 'DONE' : 'CONFIRMED',
          source: b.source || 'site', total: sum, paid: done ? sum : b.block || b.source === 'phone' ? 0 : DEPOSIT, refund: 0, arrived: done || (past && b.start <= t && !b.block), expiresAt: null });
      }
      save();
    }
    function checkDate(date) {
      if (!/^\d{4}-\d\d-\d\d$/.test(date || '')) no('bad_date', 'Choose a day.');
      if (date < today()) no('bad_date', 'That day has passed.');
      if (num(date) - num(today()) > AHEAD) no('bad_date', `Bookings open ${AHEAD} days ahead.`);
      if (!hours(date)) no('closed', 'We are closed that day.');
    }
    /* Is this person free for this whole job, inside opening hours? */
    function fits(s, date, start, list, skip) {
      const l = length(list), h = hours(date);
      return can(s, list) && working(s, date) && start >= h[0] && start + l.mins <= h[1] && !clash(s.id, date, start, start + l.mins + l.clean, skip);
    }
    function choose(staffId, date, start, list, skip) {
      if (staffId) { const s = person(staffId); if (!can(s, list)) no('cannot', `${s.name} does not do all of those.`); return fits(s, date, start, list, skip) ? s : no('taken', `${s.name} was just booked for that time. Please choose another.`); }
      const free = m.staff.filter(s => fits(s, date, start, list, skip)).sort((a, b) => busy(a.id, date) - busy(b.id, date));
      return free[0] || no('taken', 'That time was just taken. Please choose another.');
    }
    function client(name, phone) {
      if (!String(name || '').trim() || name.length > 60) no('bad_name', 'Enter a name.');
      if (!/^[6-9]\d{9}$/.test(digits(phone))) no('bad_phone', 'Enter a 10-digit mobile number.');
    }
    function online(date, start) { checkDate(date); if (!Number.isInteger(start) || start % STEP) no('bad_time', 'Choose a time from the list.'); if (date === today() && start < nowMin() + NOTICE) no('too_soon', 'That time is too close. Please choose a later one.'); }
    function put(s, date, start, list, more) {
      const l = length(list), b = { ref: ref(), staffId: s.id, date, start, end: start + l.mins, until: start + l.mins + l.clean, services: list.map(x => x.id), total: total(list), paid: 0, refund: 0, arrived: false, expiresAt: null, ...more };
      m.bookings.push(b); return copy(b);
    }
    const mine = (code, phone) => { const b = m.bookings.find(x => x.ref === String(code).trim().toUpperCase()); return b && b.phone && b.phone === digits(phone) ? b : no('not_found', 'Nothing matches that. Check the booking code and phone number.'); };
    const byRef = code => m.bookings.find(x => x.ref === code) || no('not_found', 'That booking no longer exists.');
    const minutesTo = b => (num(b.date) - num(today())) * 1440 + b.start - nowMin();
    const upcoming = b => { if (b.status !== 'CONFIRMED' || b.arrived) no('not_open', 'This booking can no longer be changed online.'); if (minutesTo(b) <= 0) no('started', 'This appointment has started. Please call us.'); return b; };

    return {
      DEPOSIT, today, nowMin, openDays: async n => look(() => openDays(n)),
      shop: async () => look(() => copy({ hours: m.hours, services: m.services, staff: m.staff })),
      /* Who could be sitting free at this minute? Drives the mirrors. */
      freeAt: async (date, minute) => look(() => m.staff.map(s => ({ id: s.id, free: working(s, date) && minute >= hours(date)[0] && minute < hours(date)[1] && !clash(s.id, date, minute, minute + STEP) }))),
      slots: async (date, ids, staffId, skip) => look(() => {
        checkDate(date); const list = picked(ids), h = hours(date), out = [], team = m.staff.filter(s => !staffId || s.id === staffId);
        const soonest = date === today() ? nowMin() + NOTICE : 0;
        for (let t = h[0]; t < h[1]; t += STEP) { if (t < soonest) continue; const free = team.filter(s => fits(s, date, t, list, skip)); if (free.length) out.push({ start: t, staff: free.map(s => s.id) }); }
        return out;
      }),
      hold: async r => change(() => {
        client(r.name, r.phone); online(r.date, r.start); const list = picked(r.services), phone = digits(r.phone);
        m.bookings.forEach(b => { if (b.status === 'HELD' && b.phone === phone) b.status = 'EXPIRED'; }); // one hold per phone, so nobody can block the whole day
        return put(choose(r.staffId, r.date, r.start, list), r.date, r.start, list, { name: r.name.trim(), phone, status: 'HELD', source: 'site', expiresAt: clock() + HOLD });
      }),
      release: async (code, phone) => change(() => { const b = mine(code, phone); if (b.status === 'HELD') b.status = 'EXPIRED'; return true; }),
      pay: async (code, phone, succeed) => change(() => {
        const b = mine(code, phone); if (b.status === 'CONFIRMED') return copy(b);
        if (b.status !== 'HELD') no('hold_ended', 'The 5 minutes ran out and the chair was released. Please choose the time again.');
        if (!succeed) no('payment_failed', 'The payment did not go through. Nothing was charged and your chair is still held.');
        Object.assign(b, { status: 'CONFIRMED', paid: Math.min(DEPOSIT, b.total), expiresAt: null }); return copy(b);
      }),
      find: async (code, phone) => look(() => copy(mine(code, phone))),
      refundFor: b => minutesTo(b) >= FREE_CANCEL ? b.paid : 0,
      cancel: async (code, phone) => change(() => { const b = upcoming(mine(code, phone)); b.refund = minutesTo(b) >= FREE_CANCEL ? b.paid : 0; b.status = 'CANCELLED'; return copy(b); }),
      move: async (code, phone, date, start) => change(() => { const b = upcoming(mine(code, phone)); online(date, start); const list = picked(b.services), l = length(list), s = choose(b.staffId, date, start, list, b.ref); Object.assign(b, { staffId: s.id, date, start, end: start + l.mins, until: start + l.mins + l.clean }); return copy(b); }),
      // Owner
      login: async pin => pin === '2468' ? true : no('wrong_pin', 'That PIN is not right.'),
      day: async date => look(() => copy(m.bookings.filter(b => b.date === date && (live(b) || b.status === 'NOSHOW')).sort((a, b) => a.start - b.start))),
      /* The next gap for someone standing at the door. */
      nextGap: async ids => look(() => { const list = picked(ids), d = today(), h = hours(d); if (!h) return null; for (let t = Math.max(h[0], Math.ceil(nowMin() / 5) * 5); t < h[1]; t += 5) { const s = m.staff.filter(x => fits(x, d, t, list)); if (s.length) return { start: t, staffId: s.sort((a, b) => busy(a.id, d) - busy(b.id, d))[0].id }; } return null; }),
      addByOwner: async r => change(() => { client(r.name, r.phone); checkDate(r.date); const list = picked(r.services); return put(choose(r.staffId, r.date, r.start, list), r.date, r.start, list, { name: r.name.trim(), phone: digits(r.phone), status: 'CONFIRMED', source: r.source || 'phone', arrived: r.source === 'walk-in' && r.start <= nowMin() + 5 }); }),
      block: async (staffId, date, start, mins, name) => change(() => { person(staffId); checkDate(date); if (!(mins > 0)) no('bad_time', 'Choose how long.'); if (clash(staffId, date, start, start + mins)) no('taken', 'There is already a booking in that time.'); const b = { ref: ref(), staffId, date, start, end: start + mins, until: start + mins, services: [], total: 0, paid: 0, refund: 0, arrived: false, expiresAt: null, name: name || 'Break', phone: '', status: 'BLOCKED', source: 'owner' }; m.bookings.push(b); return copy(b); }),
      act: async (code, what) => change(() => {
        const b = byRef(code); if (what === 'unblock') { if (b.status !== 'BLOCKED') no('not_open', 'That is not a break.'); b.status = 'CANCELLED'; return copy(b); }
        if (b.status !== 'CONFIRMED') no('not_open', 'Only a confirmed booking can be changed.');
        if (what === 'arrived') b.arrived = true; else if (what === 'done') Object.assign(b, { status: 'DONE', arrived: true, paid: b.total });
        else if (what === 'noshow') { if (minutesTo(b) > 0) no('too_early', 'Their time has not come yet.'); if (b.arrived) no('not_open', 'They have already arrived.'); b.status = 'NOSHOW'; }
        else if (what === 'cancel') Object.assign(b, { status: 'CANCELLED', refund: b.paid }); else no('bad_action', 'Unknown action.');
        return copy(b);
      }),
      setService: async (id, p) => change(() => { const s = m.services.find(x => x.id === id) || no('not_found', 'That service is not offered.'); if (!(p.price >= 50 && p.price <= 50000)) no('bad_price', 'Enter a price between ₹50 and ₹50,000.'); if (!(p.mins >= 10 && p.mins <= 300)) no('bad_time', 'Enter 10 to 300 minutes.'); s.price = Math.round(p.price); s.mins = Math.round(p.mins); return copy(s); }),
      setOff: async (staffId, date, off) => change(() => { const s = person(staffId); if (off) { const n = m.bookings.filter(b => b.staffId === staffId && b.date === date && ['CONFIRMED', 'HELD'].includes(b.status)).length; if (n) no('has_bookings', `${s.name} has ${n} booking${n > 1 ? 's' : ''} that day. Move or cancel ${n > 1 ? 'them' : 'it'} first.`); if (!s.off.includes(date)) s.off.push(date); } else s.off = s.off.filter(x => x !== date); return true; }),
      reset: async () => lock(async () => { fresh(); return true; })
    };
  }
  /* In a browser: saved on this device, and one tab at a time may change it. */
  function browser(seed) {
    const KEY = 'kannadi-demo-1'; let memory = null, queue = Promise.resolve();
    const store = { read() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : memory; } catch { return memory; } }, write(v) { memory = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { } } };
    const lock = f => navigator.locks ? navigator.locks.request(KEY, f) : (queue = queue.then(f, f));
    return Object.assign(create({ seed, store, lock }), { onChange: f => addEventListener('storage', e => { if (e.key === KEY) f(); }) });
  }
  return { create, browser, num, add, weekday };
})();
if (typeof module !== 'undefined') module.exports = Appointments;
