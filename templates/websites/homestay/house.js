/* The farmhouse. Every window with data-room is lit while that room is free. */
const HOUSE = (() => {
  const win = (id, x, y, w, h, bars) => `<g class="win" data-room="${id}"><rect class="halo" x="${x - 16}" y="${y - 16}" width="${w + 32}" height="${h + 32}" rx="14"/>
    <rect class="frame" x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${h + 10}"/><rect class="pane" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <path class="bars" d="${Array.from({ length: bars }, (_, i) => `M${x + w * (i + 1) / (bars + 1)} ${y}v${h}`).join('')}M${x} ${y + h * .36}h${w}"/></g>`;
  const tiles = (x1, x2, y, n, gap) => Array.from({ length: n }, (_, i) => `M${x1 - i * gap.x} ${y + i * gap.y}H${x2 + i * gap.x}`).join('');
  const bush = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-62 34C-74 8-48-14-34-10-28-36 6-40 16-20 42-32 66-6 58 12 74 22 66 38 58 38H-56z" fill="#0c3a34"/>
    <path d="M-40 6q12-14 24-4M4-8q14-10 24 4M20 16q14-8 24 4M-22 22q12-10 26 0" fill="none" stroke="#1c5a4c" stroke-width="5" stroke-linecap="round"/>
    <g fill="#c8392b"><circle cx="-24" cy="12" r="4.5"/><circle cx="-15" cy="16" r="4.5"/><circle cx="14" cy="4" r="4.5"/><circle cx="22" cy="9" r="4.5"/><circle cx="38" cy="24" r="4.5"/></g></g>`;
  const fruit = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="13" ry="20" fill="#a9b43a"/><path d="M-6-12v24M1-17v34M7-12v22" stroke="#7f8c25" stroke-width="2" stroke-dasharray="2 4"/></g>`;
  return `<defs><linearGradient id="sky" x1="0" y1=".45" x2="0" y2="1"><stop offset="0" stop-color="#1d4f63"/><stop offset=".55" stop-color="#5b8f95"/><stop offset="1" stop-color="#c9d8c6"/></linearGradient>
  <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe9df" stop-opacity="0"/><stop offset="1" stop-color="#dfe9df" stop-opacity=".75"/></linearGradient></defs>
  <rect x="-1200" y="-900" width="3600" height="1600" fill="url(#sky)"/>
  <path d="M-600 330C-420 250-300 300-140 262S90 190 230 240s190 60 330 10 210-60 330 0 220 40 330-10 280-20 580 60v400H-600z" fill="#4a7f86"/>
  <rect x="-600" y="270" width="2400" height="110" fill="url(#mist)"/>
  <path d="M-600 400C-380 320-180 380-10 344S230 300 370 340s260 20 420-10 260 40 420 0 300 0 590 50v330H-600z" fill="#2d6a68"/>
  <rect x="-600" y="360" width="2400" height="90" fill="url(#mist)" opacity=".7"/>
  <path d="M-600 480C-300 430-60 470 160 446s420-20 640 6 420-30 1000 10v240H-600z" fill="#1b5249"/>
  <g><path d="M238 566c6-60 2-120-2-190h28c-4 70 0 130 8 190z" fill="#4b3a2c"/><path d="M250 420l-52-60M252 400l48-52" stroke="#4b3a2c" stroke-width="12"/>
  <path d="M120 372c-34-40 0-92 40-86 4-52 78-74 112-38 44-22 98 16 88 62 36 28 14 88-32 82-24 34-84 34-108 10-34 22-86 10-100-30z" fill="#0f4a3f"/>
  <path d="M168 316q24-24 48-6M232 280q26-22 50 0M286 340q22-18 42 0M196 366q24-16 44 2" fill="none" stroke="#1f6654" stroke-width="7" stroke-linecap="round"/>${fruit(236, 440, 6)}${fruit(268, 462, -8)}${fruit(240, 492, 4)}</g>
  <path d="M-600 556H1800v150H-600z" fill="#174a3f"/>
  <rect x="428" y="268" width="236" height="84" fill="#e6e2d0"/><path d="M388 284L454 204H638L704 284z" fill="#a63f2a"/><path d="${tiles(440, 652, 220, 5, { x: 11, y: 14 })}" stroke="#8a3020" stroke-width="3"/>
  ${win('attic', 498, 298, 96, 42, 3)}
  <rect x="342" y="420" width="408" height="140" fill="#f0eddf"/><rect x="342" y="532" width="408" height="28" fill="#8e4634"/>
  <path d="M292 436L372 336H720L800 436z" fill="#b8472f"/><path d="${tiles(360, 732, 352, 6, { x: 11.5, y: 14.5 })}" stroke="#96351f" stroke-width="3"/>
  <rect x="292" y="432" width="508" height="9" fill="#7b2c1b"/>
  ${win('pepper', 366, 466, 54, 50, 2)}${win('cardamom', 446, 466, 54, 50, 2)}
  <rect x="524" y="456" width="54" height="104" fill="#5a3423"/><path d="M551 456v104M534 470h10v34h-10zM558 470h10v34h-10z" stroke="#3c2114" stroke-width="3" fill="none"/>
  ${win('jackfruit', 608, 466, 112, 50, 4)}
  <g fill="#6a3b27"><rect x="336" y="440" width="11" height="122"/><rect x="508" y="440" width="9" height="122"/><rect x="586" y="440" width="9" height="122"/><rect x="745" y="440" width="11" height="122"/></g>
  <rect x="318" y="558" width="456" height="12" fill="#6f6a5c"/>
  <rect x="838" y="474" width="136" height="88" fill="#cf8a63"/><path d="M812 484L858 412H954L1000 484z" fill="#93402d"/><path d="${tiles(848, 964, 428, 4, { x: 9, y: 14 })}" stroke="#7a3020" stroke-width="3"/>
  <rect x="852" y="500" width="30" height="62" fill="#4d2d1f"/>${win('cottage', 902, 502, 54, 34, 2)}
  <path d="M530 570h42c10 40 60 70 90 136H410c40-56 110-90 120-136z" fill="#b98f63"/>
  ${bush(120, 620, 1.1)}${bush(300, 640, 1.2)}${bush(400, 600, .75)}${bush(740, 634, 1.2)}${bush(880, 616, 1)}${bush(1030, 640, 1.3)}${bush(-60, 640, 1.3)}${bush(1210, 630, 1.2)}${bush(-240, 630, 1.2)}${bush(1390, 640, 1.3)}`;
})();
const CROPS = { pepper: '330 440 126 84', cardamom: '410 440 126 84', jackfruit: '595 440 138 92', attic: '468 262 156 104', cottage: '832 462 150 100' };
