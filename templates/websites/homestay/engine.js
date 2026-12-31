/* One interface, two homes. connect() uses the real server when there is one;
   otherwise the same rules run in this browser, so the demo opens anywhere. */
const Kitaki = (() => {
  const DAY = 864e5, KEY = 'kitaki-demo-1', HOLD = 10 * 60e3;
  const num = s => Date.UTC(...s.split('-').map((v, i) => i === 1 ? v - 1 : +v)) / DAY;
  const iso = n => new Date(n * DAY).toISOString().slice(0, 10);
  const add = (s, n) => iso(num(s) + n);
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const isWeekend = s => [5, 6].includes(new Date(num(s) * DAY).getUTCDay());
  const nights = (a, b) => Array.from({ length: Math.max(0, num(b) - num(a)) }, (_, i) => add(a, i));
  const priceOf = (r, a, b) => nights(a, b).reduce((t, d) => t + (isWeekend(d) ? r.weekend : r.weekday), 0);
  const advance = t => Math.round(t * .3);
  const refundOf = (paid, now, from) => { const d = num(from) - num(now); return d >= 7 ? paid : d >= 2 ? Math.round(paid / 2) : 0; };
  const digits = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d; };
  class Problem extends Error { constructor(code, message) { super(message); this.code = code; } }
  const no = (code, message) => { throw new Problem(code, message); };

  function browser(seed) {
    let memory = null;
    const load = () => { try { const s = localStorage.getItem(KEY); if (s) memory = JSON.parse(s); } catch { } if (!memory) fresh(); sweep(); return memory; };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { } };
    const live = b => !['CANCELLED', 'EXPIRED'].includes(b.status);
    const sweep = () => memory.bookings.forEach(b => { if (b.status === 'HELD' && b.expiresAt < Date.now()) b.status = 'EXPIRED'; });
    const ref = () => 'KT' + Array.from(crypto.getRandomValues(new Uint8Array(6)), v => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v % 31]).join('');
    const room = id => memory.rooms.find(r => r.id === id) || no('not_found', 'That room does not exist.');
    const clash = (id, a, b) => memory.bookings.some(x => live(x) && x.roomId === id && x.from < b && a < x.to);
    function fresh() {
      memory = { rooms: seed.rooms.map(r => ({ ...r, closed: false })), bookings: [] };
      for (const b of seed.bookings) {
        const from = add(today(), b.start), to = add(from, b.nights), total = b.block ? 0 : priceOf(room(b.room), from, to);
        memory.bookings.push({ ref: ref(), roomId: b.room, from, to, guests: b.guests, name: b.name, phone: b.phone, status: b.block ? 'BLOCKED' : 'CONFIRMED',
          source: b.source || 'owner', total, paid: b.paid === 'full' ? total : b.paid === 'advance' ? advance(total) : 0, refund: 0, arrived: !!b.arrived, expiresAt: null });
      }
      save();
    }
    function dates(a, b) {
      if (!a || !b || a >= b) no('bad_dates', 'Leaving must be after arriving.');
      if (a < today()) no('bad_dates', 'Arrival cannot be in the past.');
      if (num(b) - num(a) > 30) no('bad_dates', 'For more than 30 nights, please call us.');
      if (num(a) - num(today()) > 365) no('bad_dates', 'Bookings open one year ahead.');
    }
    function guest(name, phone) {
      if (!String(name || '').trim() || name.length > 80) no('bad_name', "Enter the guest's name.");
      if (!/^\d{10}$/.test(digits(phone))) no('bad_phone', 'Enter a 10-digit mobile number.');
    }
    function take(s, status, source, paid, expiresAt) {
      load(); dates(s.from, s.to); const r = room(s.roomId);
      if (status !== 'BLOCKED') {
        if (r.closed) no('room_taken', r.name + ' is closed at the moment.');
        if (s.guests < 1 || s.guests > r.sleeps) no('too_many', `${r.name} sleeps up to ${r.sleeps}.`);
      }
      if (clash(s.roomId, s.from, s.to)) no('room_taken', r.name + ' was just taken for one of those nights.');
      const total = status === 'BLOCKED' ? 0 : priceOf(r, s.from, s.to);
      if (paid < 0 || paid > total) no('bad_amount', 'The amount paid cannot be more than the total.');
      const b = { ref: ref(), roomId: s.roomId, from: s.from, to: s.to, guests: s.guests || 0, name: (s.name || 'Closed').trim(), phone: digits(s.phone), status, source, total, paid, refund: 0, arrived: false, expiresAt };
      memory.bookings.push(b); save(); return { ...b };
    }
    const mine = (code, phone) => { load(); const b = memory.bookings.find(x => x.ref === String(code).trim().toUpperCase()); return b && b.phone === digits(phone) ? b : no('not_found', 'Nothing matches that. Check the booking code and phone number.'); };
    const byRef = code => { load(); return memory.bookings.find(x => x.ref === code) || no('not_found', 'That booking no longer exists.'); };
    const cancel = (b, refund) => { if (live(b)) { b.status = 'CANCELLED'; b.refund = refund; save(); } return { ...b }; };
    const sure = b => b.status === 'CONFIRMED' ? b : no('not_confirmed', 'Only a confirmed booking can be changed this way.');
    return {
      where: 'browser',
      rooms: async () => load().rooms.map(r => ({ ...r })),
      availability: async (a, b) => { load(); dates(a, b); return memory.rooms.map(r => ({ roomId: r.id, free: !r.closed && !clash(r.id, a, b), nights: num(b) - num(a), total: priceOf(r, a, b) })); },
      hold: async s => { guest(s.name, s.phone); return take(s, 'HELD', 'site', 0, Date.now() + HOLD); },
      pay: async (code, phone, full, succeed) => {
        const b = mine(code, phone);
        if (b.status === 'CONFIRMED') return { ...b };
        if (b.status !== 'HELD') no('hold_ended', 'The 10 minutes ran out and the room was released. Please choose it again.');
        if (!succeed) no('payment_failed', 'The payment did not go through. Nothing was charged and the room is still held for you.');
        Object.assign(b, { status: 'CONFIRMED', paid: full ? b.total : advance(b.total), expiresAt: null }); save(); return { ...b };
      },
      find: async (code, phone) => ({ ...mine(code, phone) }),
      cancel: async (code, phone) => { const b = mine(code, phone); if (b.arrived) no('already_arrived', 'This stay has started. Please speak to the owner.'); return cancel(b, refundOf(b.paid, today(), b.from)); },
      login: async pin => pin === '2468' ? true : no('wrong_pin', 'That PIN is not right.'),
      all: async () => load().bookings.filter(b => b.status !== 'EXPIRED').map(b => ({ ...b })).sort((a, b) => a.from < b.from ? -1 : 1),
      addPhone: async s => { guest(s.name, s.phone); return take(s, 'CONFIRMED', 'phone', s.paid || 0, null); },
      block: async s => take({ ...s, guests: 0 }, 'BLOCKED', 'owner', 0, null),
      act: async (code, what) => { const b = byRef(code); if (what === 'cancel') return cancel(b, b.paid); sure(b); if (what === 'arrived') b.arrived = true; if (what === 'settle') b.paid = b.total; save(); return { ...b }; },
      price: async (id, p) => { load(); if (![p.weekday, p.weekend].every(v => v >= 100 && v <= 200000)) no('bad_price', 'Enter a price between ₹100 and ₹2,00,000.'); Object.assign(room(id), p); save(); },
      reset: async () => { fresh(); }
    };
  }

  function server() {
    let token = null;
    const call = async (method, path, body) => {
      let r;
      try { r = await fetch('api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { 'X-Owner': token }) }, body: body && JSON.stringify(body) }); }
      catch { no('offline', 'No connection. Check the internet and try again.'); }
      const data = await r.json().catch(() => ({}));
      if (!r.ok) no(data.code || 'error', data.message || 'Something went wrong. Please try again.');
      return data;
    };
    return {
      where: 'server',
      rooms: () => call('GET', '/rooms'),
      availability: (a, b) => call('GET', `/availability?from=${a}&to=${b}`),
      hold: s => call('POST', '/holds', s),
      pay: (code, phone, full, succeed) => call('POST', `/bookings/${encodeURIComponent(code)}/pay`, { phone, full, succeed }),
      find: (code, phone) => call('POST', `/bookings/${encodeURIComponent(code)}/find`, { phone }),
      cancel: (code, phone) => call('POST', `/bookings/${encodeURIComponent(code)}/cancel`, { phone }),
      login: async pin => { token = (await call('POST', '/owner/login', { pin })).token; return true; },
      all: () => call('GET', '/owner/bookings'),
      addPhone: s => call('POST', '/owner/bookings', s),
      block: s => call('POST', '/owner/blocks', s),
      act: (code, what) => call('POST', `/owner/bookings/${code}/${what}`),
      price: (id, p) => call('PUT', '/owner/rooms/' + id, p),
      reset: () => call('POST', '/reset')
    };
  }
  async function connect() {
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || document.documentElement.dataset.api === 'server') {
      try { const r = await fetch('api/health'); if (r.ok && (await r.json()).ok) return server(); } catch { }
    }
    return browser(await (await fetch('seed.json')).json());
  }
  return { connect, browser, today, add, nights, num, isWeekend, advance, refundOf, priceOf };
})();
if (typeof module !== 'undefined') module.exports = Kitaki;
