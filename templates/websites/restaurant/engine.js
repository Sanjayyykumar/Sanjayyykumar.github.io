/* The restaurant's rules: tables, sittings and the daily menu. Times are minutes after midnight, India time. */
const Tables = (() => {
  const DAY = 864e5, STEP = 30, NOTICE = 15, AHEAD = 30, LAST = 60, BIGGEST = 8;
  const num = s => Date.UTC(...s.split('-').map((v, i) => i === 1 ? v - 1 : +v)) / DAY;
  const add = (s, n) => new Date((num(s) + n) * DAY).toISOString().slice(0, 10);
  const weekday = s => new Date(num(s) * DAY).getUTCDay();
  const digits = p => { const d = String(p || '').replace(/\D/g, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d; };
  const stay = party => party <= 2 ? 75 : party <= 4 ? 90 : 120;
  class Problem extends Error { constructor(code, message) { super(message); this.code = code; } }
  const no = (code, message) => { throw new Problem(code, message); };
  const GONE = ['CANCELLED', 'NOSHOW', 'LEFT'], copy = v => JSON.parse(JSON.stringify(v));

  function create({ seed, store, lock, clock = Date.now }) {
    let m;
    const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(clock());
    const nowMin = () => { const [h, n] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(clock()).split(':'); return +h * 60 + +n; };
    const meals = d => Object.entries(seed.hours).filter(([, h]) => h.days.includes(weekday(d))).map(([name, h]) => ({ name, ...h }));
    const mealAt = (d, t) => meals(d).find(h => t >= h.from && t <= h.to - LAST);
    /* Every morning the portions go back to the number the kitchen set. */
    const load = () => { m = store.read(); if (!m) fresh(); if (m.day !== today()) { m.day = today(); m.dishes.forEach(d => d.left = d.daily); } return m; };
    const save = () => store.write(m), change = f => lock(async () => { load(); const r = f(); save(); return r; }), look = async f => { load(); return f(); };
    const live = b => !GONE.includes(b.status), table = id => m.tables.find(t => t.id === String(id)) || no('not_found', 'That table does not exist.'), dish = id => m.dishes.find(d => d.id === id) || no('not_found', 'That dish is not on the menu.');
    const taken = (id, date, a, b, skip) => m.bookings.some(x => live(x) && x.ref !== skip && x.tableId === id && x.date === date && x.start < b && a < x.until);
    const fits = (t, party) => party <= t.seats && party >= t.min;
    const ref = () => { for (;;) { const r = 'KD' + Array.from(crypto.getRandomValues(new Uint8Array(6)), v => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v % 31]).join(''); if (!m.bookings.some(b => b.ref === r)) return r; } };
    function fresh() {
      const t = today(), n = nowMin(); m = { day: t, note: seed.note, tables: copy(seed.tables), dishes: seed.dishes.map(d => ({ ...copy(d), left: d.daily })), bookings: [] };
      for (const b of seed.bookings) { const date = add(t, b.day); if (!mealAt(date, b.start)) continue; const until = b.start + stay(b.party), now = b.day === 0;
        m.bookings.push({ ref: ref(), tableId: b.table, date, start: b.start, until, party: b.party, name: b.name, phone: b.phone, note: b.note || '', keep: [], source: b.source || 'site', status: now && until <= n ? 'LEFT' : now && b.start <= n ? 'SEATED' : 'CONFIRMED' }); }
      save();
    }
    const dateOk = d => { if (!/^\d{4}-\d\d-\d\d$/.test(d || '')) no('bad_date', 'Choose a day.'); if (d < today()) no('bad_date', 'That day has passed.'); if (num(d) - num(today()) > AHEAD) no('bad_date', `Tables open ${AHEAD} days ahead.`); };
    const partyOk = p => { if (!Number.isInteger(p) || p < 1) no('bad_party', 'How many people?'); if (p > BIGGEST) no('bad_party', `For more than ${BIGGEST} people, please call us.`); };
    const guestOk = (name, phone) => { if (!String(name || '').trim() || name.length > 60) no('bad_name', 'Enter a name.'); if (!/^[6-9]\d{9}$/.test(digits(phone))) no('bad_phone', 'Enter a 10-digit mobile number.'); };
    const timeOk = (d, t) => { if (!Number.isInteger(t) || t % STEP || !mealAt(d, t)) no('closed', 'We are not serving at that time.'); if (d === today() && t < nowMin() + NOTICE) no('too_soon', 'That time is too close. Please choose a later one.'); };
    /* The smallest table that suits the party, so big tables stay free for big groups. */
    function seat(r, byOwner) {
      const until = r.start + stay(r.party);
      if (r.tableId) { const t = table(r.tableId); if (r.party > t.seats || (!byOwner && !fits(t, r.party))) no('wrong_size', r.party > t.seats ? `Table ${t.id} seats ${t.seats}.` : `Table ${t.id} is kept for larger groups.`); if (taken(t.id, r.date, r.start, until)) no('taken', `Table ${t.id} was just taken for that time. Please choose another.`); return t; }
      return m.tables.filter(t => fits(t, r.party) && !taken(t.id, r.date, r.start, until)).sort((a, b) => a.seats - b.seats)[0] || no('taken', 'That time was just taken. Please choose another.');
    }
    function put(r, t, more) {
      const keep = [...new Set(r.keep || [])].map(dish);
      if (keep.length && r.date !== today()) no('bad_keep', 'Dishes can be kept for today only.');
      for (const d of keep) if (!d.on || d.left === 0) no('sold_out', `${d.name} has just finished for today.`);
      keep.forEach(d => { if (d.left !== null) d.left--; });
      const b = { ref: ref(), tableId: t.id, date: r.date, start: r.start, until: r.start + stay(r.party), party: r.party, name: r.name.trim(), phone: digits(r.phone), note: String(r.note || '').trim().slice(0, 140), keep: keep.map(d => d.id), status: 'CONFIRMED', ...more };
      m.bookings.push(b); return copy(b);
    }
    const giveBack = b => { if (b.date === today()) b.keep.forEach(id => { const d = m.dishes.find(x => x.id === id); if (d && d.left !== null) d.left++; }); };
    const mine = (code, phone) => { const b = m.bookings.find(x => x.ref === String(code).trim().toUpperCase()); return b && b.phone === digits(phone) ? b : no('not_found', 'Nothing matches that. Check the booking code and phone number.'); };
    const slots = d => meals(d).flatMap(h => { const o = []; for (let t = h.from; t <= h.to - LAST; t += STEP) o.push({ meal: h.name, start: t }); return o; });
    function dishOk(p) {
      if ('name' in p && (!String(p.name).trim() || p.name.length > 50)) no('bad_name', 'Give the dish a name.');
      if ('price' in p && !(p.price >= 10 && p.price <= 20000)) no('bad_price', 'Enter a price between ₹10 and ₹20,000.');
      for (const k of ['daily', 'left']) if (k in p && p[k] !== null && !(Number.isInteger(p[k]) && p[k] >= 0 && p[k] <= 500)) no('bad_count', 'Enter portions from 0 to 500.');
    }
    return {
      today, nowMin, stay, days: n => Array.from({ length: n }, (_, i) => add(today(), i)),
      shop: async () => look(() => copy({ note: m.note, tables: m.tables, dishes: m.dishes })),
      times: async (date, party) => look(() => { dateOk(date); partyOk(party); return slots(date).filter(s => date !== today() || s.start >= nowMin() + NOTICE).map(s => ({ ...s, free: m.tables.filter(t => fits(t, party) && !taken(t.id, date, s.start, s.start + stay(party))).length })); }),
      room: async (date, start, party) => look(() => m.tables.map(t => ({ ...t, fits: fits(t, party), free: !taken(t.id, date, start, start + stay(party)) }))),
      book: async r => change(() => {
        guestOk(r.name, r.phone); partyOk(r.party); dateOk(r.date); timeOk(r.date, r.start); const meal = mealAt(r.date, r.start).name, p = digits(r.phone);
        if (m.bookings.some(b => live(b) && b.phone === p && b.date === r.date && mealAt(b.date, b.start)?.name === meal)) no('already', `This number already has a table for ${meal} that day.`);
        return put(r, seat(r), { source: 'site' });
      }),
      find: async (code, phone) => look(() => copy(mine(code, phone))),
      cancel: async (code, phone) => change(() => { const b = mine(code, phone); if (b.status !== 'CONFIRMED') no('not_open', 'This booking can no longer be changed online.'); if (b.date < today() || (b.date === today() && b.start <= nowMin())) no('started', 'That time has come. Please call us.'); b.status = 'CANCELLED'; giveBack(b); return copy(b); }),
      // Owner
      login: async pin => pin === '2468' ? true : no('wrong_pin', 'That PIN is not right.'),
      day: async d => look(() => copy(m.bookings.filter(b => b.date === d && b.status !== 'CANCELLED').sort((a, b) => a.start - b.start || a.tableId - b.tableId))),
      addByOwner: async r => change(() => { guestOk(r.name, r.phone); partyOk(r.party); dateOk(r.date); if (!mealAt(r.date, r.start)) no('closed', 'We are not serving at that time.'); return put(r, seat(r, true), { source: 'phone' }); }),
      act: async (code, what) => change(() => {
        const b = m.bookings.find(x => x.ref === code) || no('not_found', 'That booking no longer exists.'), open = b.status === 'CONFIRMED';
        if (what === 'left') { if (b.status !== 'SEATED') no('not_open', 'They are not seated.'); b.status = 'LEFT'; return copy(b); }
        if (!open) no('not_open', 'Only an open booking can be changed.');
        if (what === 'seat') { if (b.date !== today()) no('too_early', 'That booking is for another day.'); b.status = 'SEATED'; }
        else if (what === 'noshow') { if (b.date > today() || (b.date === today() && nowMin() < b.start + 15)) no('too_early', 'Give them 15 minutes from their booking time.'); b.status = 'NOSHOW'; giveBack(b); }
        else if (what === 'cancel') { b.status = 'CANCELLED'; giveBack(b); } else no('bad_action', 'Unknown action.');
        return copy(b);
      }),
      setDish: async (id, p) => change(() => { const d = dish(id); dishOk(p); for (const k of ['name', 'about', 'price', 'on', 'left', 'photo']) if (k in p) d[k] = p[k]; if ('daily' in p) { d.daily = p.daily; d.left = p.daily; } return copy(d); }),
      addDish: async p => change(() => { dishOk({ name: '', price: 0, ...p }); if (!['Fish', 'Vegetarian', 'Sweet'].includes(p.part)) no('bad_part', 'Choose where it goes on the menu.'); const d = { id: 'd' + clock().toString(36) + m.dishes.length, name: p.name.trim(), about: String(p.about || '').trim().slice(0, 140), price: Math.round(p.price), part: p.part, heat: p.heat || 0, daily: p.daily ?? null, left: p.daily ?? null, on: true, photo: p.photo || '' }; m.dishes.unshift(d); return copy(d); }),
      removeDish: async id => change(() => { dish(id); m.dishes = m.dishes.filter(d => d.id !== id); return true; }),
      setNote: async t => change(() => { m.note = String(t || '').trim().slice(0, 160); return m.note; }),
      reset: async () => lock(async () => { fresh(); return true; })
    };
  }
  function browser(seed) {
    const KEY = 'kadal-demo-2'; let memory = null, queue = Promise.resolve(), full = false;
    const store = { read() { if (full) return memory; try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : memory; } catch { return memory; } }, write(v) { memory = v; try { localStorage.setItem(KEY, JSON.stringify(v)); full = false; } catch { full = true; } } };
    const lock = f => navigator.locks ? navigator.locks.request(KEY, f) : (queue = queue.then(f, f));
    return Object.assign(create({ seed, store, lock }), { onChange: f => addEventListener('storage', e => { if (e.key === KEY) f(); }) });
  }
  return { create, browser, num, add, weekday, stay, BIGGEST };
})();
if (typeof module !== 'undefined') module.exports = Tables;
