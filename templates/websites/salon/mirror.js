/* One salon station: an arched mirror with bulbs, a counter and a chair. Someone sits in it when it is taken. */
const station = (id, tool) => {
  const bulbs = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + Math.PI * i / 10; bulbs.push([150 + Math.cos(a) * 124, 150 + Math.sin(a) * 124]); }
  for (const y of [190, 230, 270, 310]) bulbs.push([26, y], [274, y]);
  const TOOLS = {
    scissors: '<g stroke="#d9dfe6" stroke-width="5" fill="none" stroke-linecap="round"><path d="M52 372 78 330M78 372 52 330"/><circle cx="49" cy="378" r="7"/><circle cx="81" cy="378" r="7"/></g>',
    brush: '<path d="M50 384V348h26v36z" fill="#ff6a45"/><path d="M52 348q-6-20 11-34 17 14 11 34z" fill="#2c0a16"/>',
    jars: '<rect x="42" y="352" width="24" height="32" rx="4" fill="#ffd9cf"/><rect x="42" y="346" width="24" height="9" rx="3" fill="#ff6a45"/><rect x="72" y="362" width="18" height="22" rx="4" fill="#e9b7c0"/>'
  };
  return `<svg viewBox="0 0 300 560" aria-hidden="true" class="station"><defs>
    <linearGradient id="cr${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".35" stop-color="#8d95a1"/><stop offset=".55" stop-color="#f4f6f8"/><stop offset="1" stop-color="#767e8a"/></linearGradient>
    <clipPath id="gl${id}"><path d="M48 340V150a102 102 0 0 1 204 0v190z"/></clipPath></defs>
    <path d="M10 352V150a140 140 0 0 1 280 0v202z" class="back"/><path d="M40 348V150a110 110 0 0 1 220 0v198z" fill="url(#cr${id})"/>
    <g clip-path="url(#gl${id})"><rect x="40" y="30" width="220" height="320" class="glass"/>
      <g class="echo"><rect x="92" y="84" width="132" height="150" rx="4" class="sky"/><path d="M158 84v150M92 156h132" stroke="#fff" stroke-width="6" opacity=".85"/><path d="M20 268h270v90H20z" class="far"/><path d="M226 270c-2-34 8-60 26-76M228 262c6-22 0-46-12-58M230 256c14-14 28-18 40-16" stroke="#3c6b4c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M212 268h36l-6 34h-24z" fill="#b8492f"/></g>
      <g class="who"><path d="M96 352q4-92 54-92t54 92z" class="shade"/><circle cx="150" cy="226" r="33" class="shade"/></g>
      <path d="M60 330 176 40h34L94 330zM112 330 228 40h12L124 330z" fill="#fff" opacity=".2"/></g>
    <g class="bulbs">${bulbs.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8"/>`).join('')}</g>
    <path d="M0 384h300v16H0z" fill="#ffe3dc"/><path d="M0 400h300v9H0z" fill="#d99a93"/>${TOOLS[tool]}
    <ellipse cx="150" cy="540" rx="82" ry="13" fill="#1c040c" opacity=".45"/><path d="M143 478h14v54h-14z" fill="#aeb6c0"/><path d="M104 530h92v10h-92z" fill="#d9dfe6"/>
    <g class="sitter"><circle cx="150" cy="318" r="34" fill="#2c0a16"/><circle cx="150" cy="282" r="17" fill="#2c0a16"/><path d="M137 344h26v20h-26z" fill="#a9674a"/><path d="M74 492q2-134 76-134t76 134z" fill="#f7eef0"/><path d="M150 360v130M118 372q-18 50-20 118M182 372q18 50 20 118" stroke="#dcc6cb" stroke-width="3" fill="none"/></g>
    <g class="chair"><rect x="96" y="392" width="108" height="96" rx="24"/><path d="M112 412q38-16 76 0" stroke="#fff" stroke-width="5" opacity=".35" fill="none" stroke-linecap="round"/><path d="M80 446h20v38H80zM200 446h20v38h-20z"/></g></svg>`;
};
/* The light in the glass follows the clock. */
const daylight = m => {
  const K = [[540, [186, 220, 236]], [720, [222, 239, 246]], [960, [250, 222, 190]], [1080, [244, 150, 112]], [1140, [122, 78, 120]], [1200, [44, 34, 74]]];
  let i = K.findIndex(k => k[0] >= m); if (i < 1) i = i ? K.length - 1 : 1; const [a, b] = [K[i - 1], K[i]], t = Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0])));
  return `rgb(${a[1].map((v, j) => Math.round(v + (b[1][j] - v) * t))})`;
};
